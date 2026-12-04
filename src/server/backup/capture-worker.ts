import { workerData, parentPort } from 'node:worker_threads';
import { backup, DatabaseSync } from 'node:sqlite';
import { lstat, copyFile, chmod } from 'node:fs/promises';
import { constants } from 'node:fs';
import { join } from 'node:path';
import { FILE_IDS, FILE_LIMITS, MAX_BUNDLE, describeFile, type BackupFile } from './format.ts';

const { source, destination } = workerData as { source: string; destination: string };
try {
    const files: BackupFile[] = [];
    let bytes = 0;
    for (const id of FILE_IDS) {
        const path = join(source, id);
        let stat;
        try { stat = await lstat(path); } catch (error) { if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue; throw error; }
        if (!stat.isFile() || stat.isSymbolicLink() || stat.size > FILE_LIMITS[id] || !stat.size || bytes + stat.size > MAX_BUNDLE) throw new Error('Invalid backup source.');
        const target = join(destination, id);
        let schema = 1;
        if (id.endsWith('.db')) {
            const db = new DatabaseSync(path, { readOnly: true });
            try {
                db.exec('PRAGMA trusted_schema=OFF;');
                if (id === 'history.db') schema = Number(db.prepare('PRAGMA user_version').get()!.user_version);
                await backup(db, target, { rate: 256 });
            } finally { db.close(); }
        } else await copyFile(path, target, constants.COPYFILE_EXCL);
        await chmod(target, 0o600);
        const file = await describeFile(target, id, schema);
        bytes += file.bytes;
        if (bytes > MAX_BUNDLE) throw new Error('Backup is too large.');
        files.push(file);
    }
    parentPort!.postMessage({ result: files });
} catch { parentPort!.postMessage({ error: 'Could not snapshot saved data. Check storage permissions, size and availability.' }); }
