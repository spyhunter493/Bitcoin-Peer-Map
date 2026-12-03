import { chmod, lstat, mkdir, readdir, readFile, writeFile, rename, rm, open } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { readBundle, invalid, type BackupManifest } from './format.ts';
import { validateSnapshot } from './validate.ts';

export async function verifyBackup(path: string, stagingParent: string, signal?: AbortSignal) {
    const directory = join(stagingParent, `.bpm-verify-${randomUUID()}`);
    const manifest = await readBundle(path, directory, signal);
    try { validateSnapshot(directory, manifest); return manifest; }
    finally { await rm(directory, { recursive: true, force: true }); }
}

/** Caller must hold an exclusive stopped-volume lock. We additionally require
 * an empty real directory and stage/validate everything before installing. */
export async function restoreBackup(path: string, target: string, scope: string, network: string, signal?: AbortSignal): Promise<BackupManifest> {
    const targetStat = await lstat(target);
    if (!targetStat.isDirectory() || targetStat.isSymbolicLink() || (await readdir(target)).length) throw invalid('Restore requires a new, empty data directory.');
    const staging = join(target, `.bpm-restore-${randomUUID()}`);
    let manifest: BackupManifest;
    const installed: string[] = [];
    try {
        manifest = await readBundle(path, staging, signal);
        if (manifest.scope !== scope || manifest.network !== network) throw invalid('Backup node/network scope does not match the configured node.');
        validateSnapshot(staging, manifest);
        const policy = manifest.files.find(file => file.id === 'peer-policy.json');
        if (policy) {
            const policyPath = join(staging, policy.id), document = JSON.parse(await readFile(policyPath, 'utf8'));
            // Preserve reserved attempts, cooldowns, failures and evidence. Only
            // disable authority; a restart already requires fresh observations.
            document.config.mode = 'off';
            await writeFile(policyPath, JSON.stringify(document) + '\n', { mode: 0o600 });
        }
        signal?.throwIfAborted();
        // Reject unexpected files added to the target while validation ran.
        if ((await readdir(target)).some(name => name !== staging.slice(target.length + 1))) throw invalid('Restore target is no longer empty.');
        await chmod(target, 0o700);
        for (const file of manifest.files) {
            const destination = join(target, file.id);
            // Exclusive creation is essential: rename alone could overwrite a
            // file introduced after the empty-volume check.
            const fd = await open(destination, 'wx', 0o600);
            installed.push(destination);
            try {
                const source = await open(join(staging, file.id), 'r');
                try {
                    const buffer = Buffer.alloc(64 * 1024);
                    for (;;) {
                        signal?.throwIfAborted();
                        const { bytesRead } = await source.read(buffer, 0, buffer.length, null);
                        if (!bytesRead) break;
                        await fd.writeFile(buffer.subarray(0, bytesRead));
                    }
                    await fd.sync();
                } finally { await source.close(); }
            } finally { await fd.close(); }
        }
        // This receipt is deliberately separate from live policy authority.
        const receipt = join(staging, 'restore-receipt.json');
        await writeFile(receipt, JSON.stringify({ format: 1, restored_at: Date.now() / 1000, source_created_at: manifest.created_at, policy_forced_off: true }) + '\n', { mode: 0o600 });
        const receiptTarget = join(target, 'restore-receipt.json');
        await rename(receipt, receiptTarget); installed.push(receiptTarget);
        const directory = await open(target, 'r'); try { await directory.sync(); } finally { await directory.close(); }
        return manifest;
    } catch (error) {
        await Promise.all(installed.map(file => rm(file, { force: true })));
        throw error;
    } finally { await rm(staging, { recursive: true, force: true }); }
}

export async function ensureRecoveryParent(path: string) { await mkdir(dirname(path), { recursive: true, mode: 0o700 }); }
