import { createReadStream, createWriteStream, constants, openSync } from 'node:fs';
import { open, lstat, mkdir, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createGzip, createGunzip } from 'node:zlib';

export const MAGIC = Buffer.from('BPMBAK01');
export const MAX_MANIFEST = 64 * 1024;
export const MAX_BUNDLE = 1024 * 1024 * 1024;
export const FILE_LIMITS = {
    'settings.json': 64 * 1024,
    'peer-policy.json': 1024 * 1024,
    'wallet-ticker.json': 64 * 1024,
    'keep-annotations.json': 256 * 1024,
    'saved-views.json': 256 * 1024,
    'geo.db': MAX_BUNDLE,
    'history.db': 256 * 1024 * 1024,
} as const;
export type BackupFileId = keyof typeof FILE_LIMITS;
export const FILE_IDS = Object.keys(FILE_LIMITS) as BackupFileId[];
export interface BackupFile { id: BackupFileId; bytes: number; sha256: string; schema: number }
export interface BackupManifest {
    format: 1;
    created_at: number;
    capture_started_at: number;
    capture_finished_at: number;
    build: { version: string; revision: string };
    scope: string;
    network: string;
    files: BackupFile[];
}
export const invalid = (message = 'Invalid or unsupported BPM backup.') => new Error(message);
function privateRead(path: string, signal?: AbortSignal) {
    const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW);
    return createReadStream('', { fd, autoClose: true, signal });
}
const object = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const exact = (v: Record<string, unknown>, fields: string[]) => Object.keys(v).length === fields.length && fields.every(k => Object.hasOwn(v, k));
const text = (v: unknown, max: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= max && !/[\u0000-\u001f\u007f]/.test(v);
const time = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;

export function parseManifest(value: unknown): BackupManifest {
    if (!object(value) || !exact(value, ['format', 'created_at', 'capture_started_at', 'capture_finished_at', 'build', 'scope', 'network', 'files']) || value.format !== 1 ||
        !time(value.created_at) || !time(value.capture_started_at) || !time(value.capture_finished_at) || value.capture_started_at > value.capture_finished_at ||
        !object(value.build) || !exact(value.build, ['version', 'revision']) || !text(value.build.version, 128) || !text(value.build.revision, 128) ||
        typeof value.scope !== 'string' || !/^[a-f0-9]{64}$/.test(value.scope) || !text(value.network, 32) ||
        !Array.isArray(value.files) || !value.files.length || value.files.length > FILE_IDS.length) throw invalid();
    const seen = new Set<string>();
    let total = 0;
    const files = value.files.map((item): BackupFile => {
        if (!object(item) || !exact(item, ['id', 'bytes', 'sha256', 'schema']) || typeof item.id !== 'string' || !FILE_IDS.includes(item.id as BackupFileId) || seen.has(item.id) ||
            !Number.isSafeInteger(item.bytes) || (item.bytes as number) <= 0 || (item.bytes as number) > FILE_LIMITS[item.id as BackupFileId] ||
            typeof item.sha256 !== 'string' || !/^[a-f0-9]{64}$/.test(item.sha256) ||
            (item.id === 'history.db' ? ![1, 2].includes(item.schema as number) : item.schema !== 1)) throw invalid();
        seen.add(item.id); total += item.bytes as number;
        if (total > MAX_BUNDLE) throw invalid('Backup exceeds the expanded size limit.');
        return { id: item.id as BackupFileId, bytes: item.bytes as number, sha256: item.sha256, schema: item.schema as number };
    });
    if (!seen.has('settings.json')) throw invalid('Backup does not contain saved settings.');
    return { format: 1, created_at: value.created_at, capture_started_at: value.capture_started_at, capture_finished_at: value.capture_finished_at,
        build: { version: value.build.version, revision: value.build.revision }, scope: value.scope, network: value.network, files };
}

export function byteLimit(max = MAX_BUNDLE) {
    let count = 0;
    return new Transform({ transform(chunk: Buffer, _encoding, callback) {
        count += chunk.length;
        callback(count > max ? invalid('Backup exceeds the size limit.') : null, chunk);
    } });
}

export async function describeFile(path: string, id: BackupFileId, schema = 1, signal?: AbortSignal): Promise<BackupFile> {
    const stat = await lstat(path);
    if (!stat.isFile() || stat.isSymbolicLink() || stat.size <= 0 || stat.size > FILE_LIMITS[id]) throw invalid(`Invalid backup source: ${id}.`);
    const hash = createHash('sha256');
    const stream = privateRead(path, signal);
    let bytes = 0;
    for await (const chunk of stream) { bytes += chunk.length; if (bytes > FILE_LIMITS[id]) throw invalid(); hash.update(chunk); }
    if (bytes !== stat.size) throw invalid('Backup source changed while reading.');
    return { id, bytes, sha256: hash.digest('hex'), schema };
}

/** Source paths always come from the private sealed staging directory. */
export async function writeBundle(directory: string, destination: string, value: BackupManifest, signal?: AbortSignal) {
    const manifest = parseManifest(value), json = Buffer.from(JSON.stringify(manifest));
    if (json.length > MAX_MANIFEST) throw invalid();
    const header = Buffer.alloc(12); MAGIC.copy(header); header.writeUInt32BE(json.length, 8);
    const length = manifest.files.reduce((n, f) => n + f.bytes, header.length + json.length);
    if (length > MAX_BUNDLE) throw invalid('Backup exceeds the expanded size limit.');
    async function* records() {
        yield header; yield json;
        for (const file of manifest.files) {
            let bytes = 0; const hash = createHash('sha256');
            for await (const chunk of privateRead(join(directory, file.id), signal)) {
                bytes += chunk.length; if (bytes > file.bytes) throw invalid('Staged backup changed.'); hash.update(chunk); yield chunk;
            }
            if (bytes !== file.bytes || hash.digest('hex') !== file.sha256) throw invalid('Staged backup changed.');
        }
    }
    try {
        await pipeline(Readable.from(records()), createGzip({ level: 6 }), byteLimit(), createWriteStream(destination, { flags: 'wx', mode: 0o600 }), { signal });
    } catch (error) { await rm(destination, { force: true }); throw error; }
}

/** Only fixed identifiers become filesystem names; archive paths and attributes
 * do not exist. Always extract into a newly-created private staging directory. */
export async function readBundle(path: string, directory: string, signal?: AbortSignal): Promise<BackupManifest> {
    const sourceStat = await lstat(path);
    if (!sourceStat.isFile() || sourceStat.size > MAX_BUNDLE || sourceStat.size <= 0) throw invalid();
    await mkdir(directory, { mode: 0o700 });
    const input = privateRead(path);
    const output = new Transform({ transform(chunk, _encoding, callback) { callback(null, chunk); } });
    const copying = pipeline(input, byteLimit(), createGunzip(), byteLimit(), output, { signal });
    // Consume and await the pipeline together, including gzip trailer/checksum errors.
    void copying.catch(() => {});
    let pending = Buffer.alloc(0);
    const iterator = output[Symbol.asyncIterator]();
    const take = async (length: number) => {
        const chunks: Buffer[] = []; let needed = length;
        while (needed) {
            if (!pending.length) {
                const next = await iterator.next();
                if (next.done) throw invalid('Truncated backup.');
                pending = Buffer.from(next.value);
            }
            const size = Math.min(needed, pending.length);
            chunks.push(pending.subarray(0, size)); pending = pending.subarray(size); needed -= size;
        }
        return chunks.length === 1 ? chunks[0] : Buffer.concat(chunks, length);
    };
    try {
        const header = await take(12);
        if (!header.subarray(0, 8).equals(MAGIC)) throw invalid();
        const size = header.readUInt32BE(8);
        if (!size || size > MAX_MANIFEST) throw invalid();
        let parsed: unknown;
        try { parsed = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(await take(size))); } catch { throw invalid(); }
        const manifest = parseManifest(parsed);
        if (manifest.files.reduce((n, f) => n + f.bytes, 12 + size) > MAX_BUNDLE) throw invalid();
        for (const file of manifest.files) {
            const fd = await open(join(directory, file.id), 'wx', 0o600), hash = createHash('sha256');
            try {
                let remaining = file.bytes;
                while (remaining) {
                    const chunk = await take(Math.min(remaining, 64 * 1024));
                    hash.update(chunk); await fd.writeFile(chunk); remaining -= chunk.length;
                }
                await fd.sync();
            } finally { await fd.close(); }
            if (hash.digest('hex') !== file.sha256) throw invalid('Backup checksum does not match.');
        }
        if (pending.length || !(await iterator.next()).done) throw invalid('Backup contains trailing payload.');
        await copying;
        return manifest;
    } catch (error) {
        output.destroy(); input.destroy(); await copying.catch(() => {});
        await rm(directory, { recursive: true, force: true });
        throw error;
    }
}
