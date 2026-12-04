import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, mkdir, copyFile, writeFile, rm } from 'node:fs/promises';
import { createWriteStream } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { setTimeout as delay } from 'node:timers/promises';

const execute = promisify(execFile);

/** Exercise the shipped Docker-only helper, including ordinary Compose startup
 * against its restored volume. All names, settings, RPC and data are fixtures. */
export async function runRecoveryHelperSmoke({ image, platform } = {}) {
    assert.ok(image, 'A production test image is required');
    assert.ok(!platform || ['linux/amd64', 'linux/arm64'].includes(platform));
    const platformArgs = platform ? ['--platform', platform] : [];
    const directory = await mkdtemp(join(tmpdir(), 'bpm-recovery-compose-'));
    const project = `bpm-recovery-${randomUUID()}`, sourceVolume = `${project}-source`, restoredVolume = `${project}-restored`;
    const environment = { ...Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^(BPM_|BITCOIN_RPC_|COMPOSE_)/.test(key))),
        COMPOSE_PROJECT_NAME: project, COMPOSE_FILE: `${join(directory, 'compose.yaml')}:${join(directory, 'compose.override.yaml')}`,
        BPM_IMAGE: image, BPM_DATA_VOLUME: sourceVolume, BPM_NODE_BIN: '/no-host-node-required', TMPDIR: directory };
    const docker = async (args, overrides = {}) => {
        const result = await execute('docker', args, { cwd: directory, env: { ...environment, ...overrides }, timeout: 60000, maxBuffer: 1024 * 1024 });
        return result.stdout.trim();
    };
    const compose = (...args) => docker(['compose', ...args]);
    const admin = 'recovery-helper-test-admin';
    let calls = 0, mutations = 0;
    const rpc = createServer(async (req, res) => {
        const chunks = []; for await (const chunk of req) chunks.push(chunk);
        const body = JSON.parse(Buffer.concat(chunks).toString()); calls++;
        if (['addnode','disconnectnode','setban','clearbanned'].includes(body.method)) mutations++;
        const values = { getnetworkinfo: { connections: 0, subversion: '/Satoshi:30/', networks: [], localaddresses: [] },
            getblockchaininfo: { chain: 'main', blocks: 100, bestblockhash: 'fixture-block', initialblockdownload: false },
            getblockheader: { height: 100, time: 1000 }, getnettotals: { totalbytesrecv: 2048, totalbytessent: 4096 },
            getindexinfo: {}, getmempoolinfo: { size: 0 }, getpeerinfo: [], getnodeaddresses: [], uptime: 3600 };
        res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify({ id: body.id, result: values[body.method] ?? null, error: null }));
    });
    let base;
    const request = async (path, body) => {
        const response = await fetch(base + path, { method: body === undefined ? 'GET' : 'POST', headers: { Authorization: `Bearer ${admin}`, 'Content-Type': 'application/json' },
            ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(10000) });
        assert.equal(response.status, 200, `${path}: ${await response.clone().text()}`); return response.json();
    };
    const ready = async () => {
        const deadline = Date.now() + 30000;
        while (Date.now() < deadline) { try { if ((await request('/healthz')).status === 'ok') return; } catch { /* Wait for the isolated fixture. */ } await delay(100); }
        throw new Error('Recovery Compose fixture did not start.');
    };
    const fingerprint = async volume => JSON.parse(await docker(['run', ...platformArgs, '--rm', '--network', 'none', '-v', `${volume}:/var/lib/bitcoin-peer-map:ro`, image, 'node', '--input-type=module', '-e',
        "import {readFileSync} from 'node:fs';import {createHash} from 'node:crypto';const files=['settings.json','peer-policy.json','history.db','keep-annotations.json'];console.log(JSON.stringify(Object.fromEntries(files.map(f=>[f,createHash('sha256').update(readFileSync('/var/lib/bitcoin-peer-map/'+f)).digest('hex')]))));"]));
    try {
        await mkdir(join(directory, 'scripts'));
        await copyFile(new URL('../../compose.yaml', import.meta.url), join(directory, 'compose.yaml'));
        await copyFile(new URL('../../scripts/recovery.sh', import.meta.url), join(directory, 'scripts/recovery.sh'));
        await writeFile(join(directory, '.env'), '');
        rpc.listen(0, '127.0.0.1'); await once(rpc, 'listening');
        const probe = createServer(); probe.listen(0, '127.0.0.1'); await once(probe, 'listening');
        const port = probe.address().port; await new Promise(resolve => probe.close(resolve)); base = `http://127.0.0.1:${port}`;
        await writeFile(join(directory, 'compose.override.yaml'), `services:
  bpm:
${platform ? `    platform: ${JSON.stringify(platform)}\n` : ''}    network_mode: host
    # Recovery must override an inherited pull policy for local release images.
    pull_policy: always
    ports: !reset []
    restart: "no"
    environment:
      BITCOIN_RPC_HOST: 127.0.0.1
      BITCOIN_RPC_PORT: "${rpc.address().port}"
      BITCOIN_RPC_USER: recovery-test
      BITCOIN_RPC_PASSWORD: recovery-test
      BITCOIN_RPC_TIMEOUT: "5"
      BITCOIN_NETWORK: main
      BPM_RPC_STARTUP_TIMEOUT: "5"
      BPM_LISTEN_ADDRESS: 127.0.0.1
      BPM_LISTEN_PORT: "${port}"
      BPM_ADMIN_TOKEN: ${admin}
      BPM_VIEW_MODE: public
      BPM_OUTBOUND_ENABLED: "false"
      BPM_GEOIP_ENABLED: "false"
      BPM_GEOIP_AUTO_UPDATE: "false"
`);
        await compose('up', '--detach', '--pull', 'never', '--no-build', '--no-deps', 'bpm'); await ready();
        const policy = await request('/api/peer-policy');
        await request('/api/peer-policy', { expected_revision: policy.revision, config: { ...policy.config, mode: 'preview', keep_addresses: ['198.51.100.9'] } });
        const notes = await request('/api/peer-policy/annotations');
        await request('/api/peer-policy/annotations', { expected_revision: notes.revision, address: '198.51.100.9', label: 'Compose recovery', note: 'Source volume must remain unchanged.' });
        const recording = await request('/api/history/settings'); await request('/api/history/settings', { expected_revision: recording.revision, enabled: true });
        let job = await request('/api/backups', {}); const captureDeadline = Date.now() + 155000;
        while (['preparing','capturing','packaging'].includes(job.state) && Date.now() < captureDeadline) { await delay(50); job = await request('/api/backups'); }
        assert.equal(job.state, 'ready', job.error || 'backup failed');
        const archive = join(directory, 'operator download.bpmbackup');
        const download = await fetch(`${base}/api/backups/download?id=${job.id}`, { headers: { Authorization: `Bearer ${admin}` }, signal: AbortSignal.timeout(10000) });
        assert.equal(download.status, 200); await pipeline(Readable.fromWeb(download.body), createWriteStream(archive, { mode: 0o600, flags: 'wx' }));
        // The helper must refuse an active service before creating any target.
        await assert.rejects(execute('sh', ['scripts/recovery.sh', 'restore', archive, restoredVolume], { cwd: directory, env: environment, timeout: 60000 }), /Stop BPM/);
        await compose('stop', '--timeout', '10', 'bpm');
        const original = await fingerprint(sourceVolume), callsBefore = calls;
        const verified = await execute('sh', ['scripts/recovery.sh', 'verify', archive], { cwd: directory, env: environment, timeout: 60000 });
        assert.match(verified.stdout, /Backup verified/);
        const restored = await execute('sh', ['scripts/recovery.sh', 'restore', archive, restoredVolume], { cwd: directory, env: environment, timeout: 60000 });
        assert.match(restored.stdout, /policy is Off/); assert.equal(calls, callsBefore, 'offline verify/restore never contacts RPC');
        assert.deepEqual(await fingerprint(sourceVolume), original, 'the real helper preserves rollback data');
        // This catches Compose ownership-label conflicts hidden by docker-run
        // CLI tests: start normally using the newly selected data volume.
        await docker(['compose', 'up', '--detach', '--pull', 'never', '--no-build', '--no-deps', 'bpm'], { BPM_DATA_VOLUME: restoredVolume }); await ready();
        const after = await request('/api/peer-policy'); assert.equal(after.config.mode, 'off'); assert.deepEqual(after.config.keep_addresses, ['198.51.100.9']);
        assert.equal((await request('/api/history/settings')).enabled, true);
        assert.equal((await request('/api/peer-policy/annotations')).annotations[0].label, 'Compose recovery');
        assert.deepEqual(await fingerprint(sourceVolume), original, 'subsequent Compose startup uses only the restored volume');
        assert.equal(mutations, 0);
        console.log('Docker-only recovery helper smoke passed: stopped-service guard, complete verification, empty-volume restore, subsequent Compose startup, unchanged rollback data, no RPC during recovery.');
    } finally {
        await docker(['compose', 'down', '--remove-orphans', '--volumes']).catch(() => {});
        await docker(['volume', 'rm', sourceVolume, restoredVolume]).catch(() => {});
        rpc.closeAllConnections(); await new Promise(resolve => rpc.close(resolve));
        await rm(directory, { recursive: true, force: true });
    }
}
