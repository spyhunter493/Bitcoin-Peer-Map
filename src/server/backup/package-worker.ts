import { workerData, parentPort } from 'node:worker_threads';
import { writeBundle, type BackupManifest } from './format.ts';
import { verifyBackup } from './restore.ts';

const { snapshots, archive, directory, manifest } = workerData as { snapshots: string; archive: string; directory: string; manifest: BackupManifest };
try {
    // SQLite integrity scans run here, never on the dashboard HTTP event loop.
    await writeBundle(snapshots, archive, manifest);
    await verifyBackup(archive, directory);
    parentPort!.postMessage({ result: true });
} catch { parentPort!.postMessage({ error: 'Backup packaging or validation failed.' }); }
