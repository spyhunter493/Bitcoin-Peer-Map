import { spawnSync } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { realpathSync, statSync, mkdtempSync, copyFileSync, chmodSync, rmSync, constants } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** Offline Docker orchestration lives outside the application. Never mount the
 * Docker socket in BPM or give the web process deployment authority. */
export function composeRecovery(args: string[], execute = (arguments_: string[]) => {
    const result = spawnSync('docker', arguments_, { encoding: 'utf8', maxBuffer: 4 * 1024 * 1024 });
    if (result.status !== 0) throw new Error(result.stderr.trim() || 'Docker recovery command failed.');
    return result.stdout;
}) {
    const [command, input, volume] = args;
    if (!['verify', 'restore'].includes(command ?? '') || !input || args.length !== (command === 'restore' ? 3 : 2)) throw new Error('Usage: scripts/recovery.sh verify ARCHIVE | restore ARCHIVE NEW_VOLUME');
    const archive = realpathSync(input);
    if (!statSync(archive).isFile() || statSync(archive).size > 1024 * 1024 * 1024) throw new Error('Archive must be a regular file no larger than 1 GiB.');
    if (command === 'restore' && (!volume || !/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$/.test(volume))) throw new Error('Choose a new Docker volume name.');
    // Do not print resolved Compose configuration: it can contain credentials.
    const config = JSON.parse(execute(['compose', 'config', '--format', 'json']));
    const service = config.services?.bpm;
    if (!service || typeof service.image !== 'string') throw new Error('Run recovery from the BPM Compose project with its configured image.');
    if (execute(['compose', 'ps', '--status', 'running', '--quiet', 'bpm']).trim()) throw new Error('Stop BPM with docker compose stop bpm before recovery.');
    const environment = service.environment || {};
    const host = String(environment.BITCOIN_RPC_HOST || 'bitcoin'), scheme = String(environment.BITCOIN_RPC_SCHEME || 'http'), port = String(environment.BITCOIN_RPC_PORT || '8332');
    const network = String(environment.BITCOIN_NETWORK || 'main');
    const url = `${scheme}://${host.includes(':') && !host.startsWith('[') ? `[${host}]` : host}:${port}`;
    const scope = createHash('sha256').update(JSON.stringify([url, network])).digest('hex');
    const name = command === 'restore' ? volume! : `bpm-recovery-verify-${randomUUID()}`;
    const existing = execute(['volume', 'ls', '--format', '{{.Name}}']).trim().split('\n');
    if (existing.includes(name)) throw new Error('Recovery requires a new, unused Docker volume name. The existing volume was not changed.');
    // A normal private download may be0600 owned by the operator, whereas the
    // image runs as uid10001. Bind a stable copy readable inside a host0700
    // directory; never weaken the original backup file's permissions.
    const privateDirectory = mkdtempSync(join(tmpdir(), 'bpm-offline-recovery-'));
    const readableArchive = join(privateDirectory, 'input.bpmbackup');
    const ownershipKey = 'io.bitcoin-peer-map.recovery', ownership = randomUUID();
    const ownsVolume = () => JSON.parse(execute(['volume', 'inspect', '--format', '{{json .Labels}}', name]))?.[ownershipKey] === ownership;
    let installed = false;
    let created = false;
    try {
        copyFileSync(archive, readableArchive, constants.COPYFILE_EXCL); chmodSync(readableArchive, 0o644);
        execute(['volume', 'create', '--label', `${ownershipKey}=${ownership}`, name]);
        // Docker's create operation is idempotent, not exclusive. A different
        // operator could have created the name after our list preflight; do not
        // restore into it or delete it in failure cleanup.
        if (!ownsVolume()) throw new Error('The selected volume was created by another operation. Choose another new name.');
        created = true;
        if (execute(['compose', 'ps', '--status', 'running', '--quiet', 'bpm']).trim() || execute(['ps', '--quiet', '--filter', `volume=${name}`]).trim())
            throw new Error('A service started during recovery preparation. Stop it before trying again.');
        const output = execute(['run', '--rm', '--network', 'none', '--read-only', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges:true',
            '--mount', `type=bind,src=${readableArchive},dst=/backup.bpmbackup,readonly`, '--mount', `type=volume,src=${name},dst=/var/lib/bitcoin-peer-map`,
            '--entrypoint', 'node', service.image, 'src/server/backup/cli.ts', command, '--archive', '/backup.bpmbackup', '--target', '/var/lib/bitcoin-peer-map',
            ...(command === 'restore' ? ['--scope', scope, '--network', network, '--service-stopped'] : [])]);
        installed = command === 'restore';
        return output.trim() + (installed ? `\nRestored into ${name}; policy is Off. The previous volume remains unchanged.\nStart: BPM_DATA_VOLUME='${name}' docker compose up -d bpm\nRollback: docker compose stop bpm, then start with the previous BPM_DATA_VOLUME value.\n` : '\nBackup verified.\n');
    } finally {
        rmSync(privateDirectory, { recursive: true, force: true });
        if (created && !installed && ownsVolume()) execute(['volume', 'rm', name]);
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
    try { process.stdout.write(composeRecovery(process.argv.slice(2))); }
    catch (error) { process.stderr.write((error instanceof Error ? error.message : 'Recovery failed.') + '\n'); process.exitCode = 1; }
}
