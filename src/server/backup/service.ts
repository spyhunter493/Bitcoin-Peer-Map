import { mkdir, chmod, lstat, readdir, rm, statfs } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { Worker } from 'node:worker_threads';
import type { Readable } from 'node:stream';
import { HttpError } from '../http.ts';
import { FILE_IDS, FILE_LIMITS, MAX_BUNDLE, parseManifest, type BackupFile, type BackupManifest } from './format.ts';

export type BackupState = 'preparing' | 'capturing' | 'packaging' | 'ready' | 'failed' | 'cancelled';
export interface BackupJob { id: string; state: BackupState; created_at: number; expires_at: number | null; bytes: number | null; error: string | null }
export interface BackupOptions {
    dataDir: string;
    scope: string;
    network: string;
    build: { version: string; revision: string };
    /** Close admission, finish transmitted RPC outcomes, pause/drain writers.
     * Must resume its partial work itself if it rejects; return idempotent resume. */
    quiesce: (signal: AbortSignal) => Promise<() => void | Promise<void>>;
    captureTimeoutMs?: number;
    packageTimeoutMs?: number;
    ttlMs?: number;
    reserveBytes?: number;
}

/** A single private artifact, never a server-side scheduled backup archive. */
export class BackupService {
    private options: BackupOptions;
    private root: string;
    private job: BackupJob | null = null;
    private controller: AbortController | null = null;
    private work: Promise<void> | null = null;
    private streams = new Set<Readable>();
    private timer: ReturnType<typeof setTimeout> | null = null;
    private initialization: Promise<void> | null = null;
    private closed = false;
    constructor(options: BackupOptions) {
        this.options = options; this.root = join(options.dataDir, 'backup-staging');
        // Remove abandoned partial/expired artifacts even if nobody opens the
        // recovery screen after restart. Errors are surfaced by start().
        void this.initialize().catch(() => {});
    }
    private async initialize() {
        this.initialization ??= (async () => {
            await mkdir(this.root, { recursive: true, mode: 0o700 });
            const stat = await lstat(this.root);
            if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('Invalid backup staging directory.');
            await chmod(this.root, 0o700);
            for (const entry of await readdir(this.root)) await rm(join(this.root, entry), { recursive: true, force: true });
        })();
        return this.initialization;
    }
    status(): BackupJob | null {
        if (this.job?.state === 'ready' && this.job.expires_at !== null && this.job.expires_at <= Date.now() / 1000) {
            void this.remove(this.job.id).catch(() => {});
            return null;
        }
        return this.job ? { ...this.job } : null;
    }
    async start(signal?: AbortSignal): Promise<BackupJob> {
        signal?.throwIfAborted();
        if (this.closed) throw new HttpError(503, 'Recovery is unavailable.', 'backup_unavailable');
        // Claim synchronously before the first await: two requests cannot both
        // pass admission while startup cleanup is in flight.
        if (this.work || this.job?.state === 'ready') throw new HttpError(409, 'A backup already exists. Delete it before creating another.', 'backup_busy');
        const id = randomUUID();
        this.job = { id, state: 'preparing', created_at: Date.now() / 1000, expires_at: null, bytes: null, error: null };
        const controller = new AbortController(); this.controller = controller;
        const abort = () => controller.abort(signal?.reason);
        signal?.addEventListener('abort', abort, { once: true });
        if (signal?.aborted) abort();
        const work = this.run(id, controller.signal).finally(() => {
            signal?.removeEventListener('abort', abort);
            if (this.work === work) { this.work = null; this.controller = null; }
        });
        this.work = work;
        // Return the accepted job promptly; disconnecting after this response
        // must not cancel a separate job. Session revocation is handled by the
        // authenticated owner passing a session-lifetime signal when available.
        await Promise.resolve();
        return { ...this.job };
    }
    private async preflight() {
        let total = 0;
        for (const id of FILE_IDS) {
            let stat;
            try { stat = await lstat(join(this.options.dataDir, id)); } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue; throw error; }
            if (!stat.isFile() || stat.isSymbolicLink() || !stat.size || stat.size > FILE_LIMITS[id]) throw new Error('Saved data is invalid or exceeds backup limits.');
            total += stat.size;
            if (id.endsWith('.db')) for (const suffix of ['-wal', '-shm']) {
                try {
                    const sidecar = await lstat(join(this.options.dataDir, id + suffix));
                    if (!sidecar.isFile() || sidecar.isSymbolicLink()) throw new Error('Invalid SQLite sidecar.');
                    // SQLite's live main file may be tiny while committed pages
                    // exist only in WAL. Use a conservative space upper bound.
                    total += sidecar.size;
                } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
            }
        }
        if (total > MAX_BUNDLE - 64 * 1024) throw new Error('Saved data exceeds the 1 GiB backup limit.');
        const volume = await statfs(this.root, { bigint: true });
        // Sealed files + worst-case gzip artifact + validation extraction.
        const required = BigInt(total) * 3n + BigInt(this.options.reserveBytes ?? 64 * 1024 * 1024);
        if (volume.bavail * volume.bsize < required) throw new Error('Insufficient free data-volume space for a validated backup.');
    }
    private async worker<T>(module: 'capture-worker' | 'package-worker', data: unknown, signal: AbortSignal): Promise<T> {
        signal.throwIfAborted();
        const worker = new Worker(new URL(`./${module}.ts`, import.meta.url), { execArgv: [], workerData: data });
        try {
            return await new Promise((resolve, reject) => {
                let received = false;
                const abort = () => { void worker.terminate().then(() => reject(signal.reason)); };
                signal.addEventListener('abort', abort, { once: true });
                worker.once('message', (message: { result?: T; error?: string }) => {
                    received = true; signal.removeEventListener('abort', abort);
                    if (message.error || message.result === undefined) reject(new Error(message.error ?? 'Backup worker failed.')); else resolve(message.result);
                });
                worker.once('error', error => { signal.removeEventListener('abort', abort); reject(error); });
                worker.once('exit', () => { signal.removeEventListener('abort', abort); if (!received) reject(new Error('Backup worker stopped.')); });
                if (signal.aborted) abort();
            });
        } finally { await worker.terminate(); }
    }
    private async run(id: string, signal: AbortSignal) {
        const directory = join(this.root, id), snapshots = join(directory, 'snapshot'), archive = join(directory, 'backup.bpmbackup');
        let resume: (() => void | Promise<void>) | null = null;
        try {
            await this.initialize(); signal.throwIfAborted(); await this.preflight();
            await mkdir(snapshots, { recursive: true, mode: 0o700 });
            this.job!.state = 'capturing';
            const captureStarted = Date.now() / 1000;
            const captureSignal = AbortSignal.any([signal, AbortSignal.timeout(this.options.captureTimeoutMs ?? 30_000)]);
            resume = await this.options.quiesce(captureSignal);
            captureSignal.throwIfAborted();
            let files: BackupFile[];
            try { files = await this.worker<BackupFile[]>('capture-worker', { source: this.options.dataDir, destination: snapshots }, captureSignal); }
            finally { await resume(); resume = null; }
            const manifest: BackupManifest = parseManifest({ format: 1, created_at: this.job!.created_at,
                capture_started_at: captureStarted, capture_finished_at: Date.now() / 1000,
                build: this.options.build, scope: this.options.scope, network: this.options.network, files });
            this.job!.state = 'packaging';
            const packageSignal = AbortSignal.any([signal, AbortSignal.timeout(this.options.packageTimeoutMs ?? 120_000)]);
            await this.worker<boolean>('package-worker', { snapshots, archive, directory, manifest }, packageSignal);
            packageSignal.throwIfAborted();
            await rm(snapshots, { recursive: true, force: true });
            const stat = await lstat(archive);
            this.job!.bytes = stat.size; this.job!.state = 'ready';
            this.job!.expires_at = (Date.now() + (this.options.ttlMs ?? 600_000)) / 1000;
            this.timer = setTimeout(() => { if (this.job?.id === id) void this.remove(id).catch(() => {}); }, this.options.ttlMs ?? 600_000);
            this.timer.unref();
        } catch (error) {
            if (resume) { try { await resume(); } catch { /* Preserve capture failure; hooks must be exception-safe. */ } }
            await rm(directory, { recursive: true, force: true }).catch(() => {});
            if (this.job?.id === id) {
                this.job.state = signal.aborted ? 'cancelled' : 'failed';
                this.job.error = error instanceof HttpError && ['backup_busy', 'geoip_update_busy'].includes(error.code ?? '') ? 'A saved-data update is in progress. Wait for it to finish, then try again.' :
                    error instanceof Error && ['Insufficient free data-volume space for a validated backup.', 'Saved data exceeds the 1 GiB backup limit.', 'Saved data is invalid or exceeds backup limits.'].includes(error.message) ? error.message :
                    signal.aborted ? 'Backup cancelled.' : 'Backup could not be completed within its limits. Saved data was not changed; check storage and try again.';
            }
        }
    }
    download(id: string): { stream: Readable; bytes: number; filename: string; release: () => void } {
        const job = this.status();
        if (!job || job.id !== id || job.state !== 'ready' || job.bytes === null) throw new HttpError(404, 'Backup is not available.', 'backup_missing');
        const stream = createReadStream(join(this.root, id, 'backup.bpmbackup'));
        this.streams.add(stream);
        const release = () => { this.streams.delete(stream); };
        stream.once('close', release);
        return { stream, bytes: job.bytes, filename: `bpm-${new Date(job.created_at * 1000).toISOString().replace(/[:.]/g, '-')}.bpmbackup`, release };
    }
    async remove(id: string): Promise<void> {
        if (!this.job || id !== this.job.id) throw new HttpError(404, 'Backup is not available.', 'backup_missing');
        if (this.timer) clearTimeout(this.timer); this.timer = null;
        this.controller?.abort(new DOMException('Backup cancelled', 'AbortError'));
        await this.work;
        if (this.job?.id !== id) return;
        // Explicit delete/expiry closes active streams before unlinking. The
        // HTTP handler observes close and destroys its response safely.
        for (const stream of this.streams) stream.destroy();
        this.streams.clear();
        await rm(join(this.root, id), { recursive: true, force: true });
        if (this.job?.id === id) this.job = null;
    }
    async close() {
        this.closed = true;
        if (this.job) await this.remove(this.job.id);
        else { await this.initialization?.catch(() => {}); }
    }
}
