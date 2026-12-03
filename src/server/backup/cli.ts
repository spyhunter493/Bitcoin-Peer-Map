import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { verifyBackup, restoreBackup } from './restore.ts';

export async function recoveryMain(args: string[]) {
    const [command, ...rest] = args;
    if (!['verify', 'restore'].includes(command ?? '')) throw new Error('Usage: node src/server/backup/cli.ts verify|restore --archive FILE --target EMPTY_DIRECTORY [--scope SHA256 --network CHAIN --service-stopped]');
    const options = new Map<string, string>();
    for (let i = 0; i < rest.length; i++) {
        const key = rest[i];
        if (!['--archive', '--target', '--scope', '--network', '--service-stopped'].includes(key) || options.has(key)) throw new Error('Unknown or repeated recovery option.');
        if (key === '--service-stopped') options.set(key, 'true');
        else { const value = rest[++i]; if (!value || value.startsWith('--')) throw new Error('Missing recovery option value.'); options.set(key, value); }
    }
    const archive = options.get('--archive'), target = options.get('--target');
    if (!archive || !target) throw new Error('Both --archive and --target are required.');
    const signal = AbortSignal.timeout(120_000);
    if (command === 'verify') {
        const manifest = await verifyBackup(resolve(archive), resolve(target), signal);
        return { verified: true, files: manifest.files.length, created_at: manifest.created_at, scope: manifest.scope, network: manifest.network };
    }
    const scope = options.get('--scope'), network = options.get('--network');
    if (!scope || !/^[a-f0-9]{64}$/.test(scope) || !network || !/^[a-z0-9_-]{1,32}$/.test(network) || options.get('--service-stopped') !== 'true')
        throw new Error('Restore requires --scope SHA256, --network CHAIN and --service-stopped. Use scripts/recovery.sh to verify the stopped service and a new volume.');
    const manifest = await restoreBackup(resolve(archive), resolve(target), scope, network, signal);
    return { restored: true, files: manifest.files.length, policy: 'off', scope: manifest.scope, network: manifest.network };
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    try { process.stdout.write(JSON.stringify(await recoveryMain(process.argv.slice(2))) + '\n'); }
    catch (error) { process.stderr.write((error instanceof Error ? error.message : 'Recovery failed.') + '\n'); process.exitCode = 1; }
}
