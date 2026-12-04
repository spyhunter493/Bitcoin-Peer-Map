// Linux Docker smoke test of the production entrypoint and persistent volume.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';
import { runMountedSecretsSmoke } from './deployment/mounted-secrets-smoke.js';
import { runRecoveryHelperSmoke } from './deployment/recovery-helper-smoke.js';
import { createWriteStream } from 'node:fs';
import { mkdtemp, copyFile, chmod, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { createHash } from 'node:crypto';

const execute = promisify(execFile);
const docker = async (...args) => {
    const result = await execute('docker', args, { timeout: 60000 });
    return (result.stdout + (args[0] === 'logs' ? result.stderr : '')).trim();
};
const image = process.env.BPM_TEST_IMAGE || 'bitcoin-peer-map:test';
const platform = process.env.BPM_TEST_PLATFORM;
if (platform && !['linux/amd64', 'linux/arm64'].includes(platform)) throw new Error('BPM_TEST_PLATFORM must be linux/amd64 or linux/arm64');
const platformArgs = platform ? ['--platform', platform] : [];
const name = `bpm-runtime-test-${process.pid}`;
const volume = `${name}-data`;
const recoveryVolume = `${name}-recovered`;
const recoveryDirectory = await mkdtemp(join(tmpdir(), 'bpm-container-recovery-'));
const values = {
    getnetworkinfo: { connections: 1, subversion: '/Satoshi:30/', networks: [], localaddresses: [] },
    getblockchaininfo: { chain: 'main', blocks: 100, bestblockhash: 'block-100' },
    getblockheader: { height: 100, time: 1000 }, getindexinfo: {},
    getnettotals: { totalbytesrecv: 2048, totalbytessent: 4096 }, getmempoolinfo: { size: 5 },
    getpeerinfo: [{ id: 1, addr: '8.8.8.8:8333', network: 'ipv4', subver: '/Satoshi:30/' }],
    getnodeaddresses: [{ address: '8.8.8.8', port: 8333 }],
};
const nodeMutations = [];
const rpc = createServer(async (req, res) => {
    const chunks = []; for await (const chunk of req) chunks.push(chunk);
    const body = JSON.parse(Buffer.concat(chunks).toString());
    if (['addnode', 'disconnectnode', 'setban', 'clearbanned'].includes(body.method)) nodeMutations.push(body.method);
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ id: body.id, error: null, result: values[body.method] ?? null }));
});
rpc.listen(0, '127.0.0.1'); await once(rpc, 'listening');
const rpcPort = rpc.address().port;
const probe = createServer(); probe.listen(0, '127.0.0.1'); await once(probe, 'listening');
const port = probe.address().port; await new Promise(resolve => probe.close(resolve));
const base = `http://127.0.0.1:${port}`;
const adminToken = 'admin';
const viewToken = 'view-only';
const get = async (path, method = 'GET', body) => {
    const headers = { Authorization: `Bearer ${adminToken}`, ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}) };
    const response = await fetch(base + path, { method, headers, ...(method === 'POST' ? { body: body === undefined ? undefined : JSON.stringify(body) } : {}), signal: AbortSignal.timeout(5000) });
    assert.equal(response.status, 200, path); return response.json();
};
async function start(dataVolume = volume) {
    await docker('run', ...platformArgs, '-d', '--name', name, '--network', 'host', '--read-only', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges',
        '--tmpfs', '/tmp:rw,noexec,nosuid,size=64m', '-v', `${dataVolume}:/var/lib/bitcoin-peer-map`,
        '-e', 'BITCOIN_RPC_HOST=127.0.0.1', '-e', `BITCOIN_RPC_PORT=${rpcPort}`, '-e', 'BITCOIN_RPC_USER=test', '-e', 'BITCOIN_RPC_PASSWORD=test',
        '-e', `BPM_ADMIN_TOKEN=${adminToken}`,
        '-e', `BPM_VIEW_TOKEN=${viewToken}`,
        '-e', 'BPM_LOG_LEVEL=info',
        '-e', `BPM_LISTEN_PORT=${port}`, '-e', 'BPM_LISTEN_ADDRESS=127.0.0.1', image);
    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
        try { if ((await get('/healthz')).status === 'ok') return; } catch { /* Wait for startup. */ }
        await delay(100);
    }
    console.error('Readiness timeout:', { image, platform, name, port, rpcPort });
    console.error('Container state:', await docker('inspect', '--format', '{{json .State}}', name).catch(error => error.message));
    throw new Error('Container did not become ready');
}
async function stop() {
    await docker('stop', '--time', '10', name);
    const state = JSON.parse(await docker('inspect', '--format', '{{json .State}}', name));
    assert.equal(state.ExitCode, 0, 'SIGTERM should shut down cleanly');
    const logs = await docker('logs', name);
    assert.match(logs, /\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z INFO \[startup\] Bitcoin RPC is available/);
    assert.match(logs, /INFO \[startup\] Bitcoin Peer Map listening on/);
    assert.match(logs, /INFO \[shutdown\] Bitcoin Peer Map stopped/);
    assert.equal(logs.includes('DEBUG ['), false, 'default logging excludes routine RPC diagnostics');
    await docker('rm', name);
}
async function volumeFingerprint(dataVolume) {
    return JSON.parse(await docker('run', ...platformArgs, '--rm', '--network', 'none', '-v', `${dataVolume}:/var/lib/bitcoin-peer-map:ro`, image, 'node', '--input-type=module', '-e', `
        import {readFileSync} from 'node:fs'; import {createHash} from 'node:crypto';
        const files=['settings.json','peer-policy.json','wallet-ticker.json','keep-annotations.json','saved-views.json','geo.db','history.db'];
        console.log(JSON.stringify(Object.fromEntries(files.map(file=>[file,createHash('sha256').update(readFileSync('/var/lib/bitcoin-peer-map/'+file)).digest('hex')]))));
    `));
}
async function recoveryRoundTrip() {
    const history = await get('/api/history/settings');
    await get('/api/history/settings', 'POST', { expected_revision: history.revision, enabled: true });
    const annotations = await get('/api/peer-policy/annotations');
    await get('/api/peer-policy/annotations', 'POST', { expected_revision: annotations.revision, address: '198.51.100.8', label: 'Container recovery', note: 'Survives validated offline restore.' });
    const views = await get('/api/saved-views');
    await get('/api/saved-views', 'POST', { expected_revision: views.revision, operation: 'create', name: 'Container view', kind: 'peers',
        state: { query: '', networks: ['ipv4'], filter: null, private_mode: false, columns: ['id', 'addr'], sort: { key: 'id', direction: 'ascending' } } });
    await get('/api/wallets/preferences', 'POST', { selected_wallets: [], unit: 'sats', rotation_seconds: 15, paused: true });
    const rules = await get('/api/alerts/settings');
    await get('/api/alerts/settings', 'POST', { expected_revision: rules.revision, rules: { ...rules.rules, peer_data: false } });
    const accepted = await get('/api/backups', 'POST', {});
    let job = accepted;
    const deadline = Date.now() + 155000;
    while (['preparing', 'capturing', 'packaging'].includes(job.state) && Date.now() < deadline) { await delay(50); job = await get('/api/backups'); }
    assert.equal(job.state, 'ready', job.error || 'backup did not finish');
    const path = `/api/backups/download?id=${accepted.id}`;
    const viewerDownload = await fetch(base + path, { headers: { Authorization: `Bearer ${viewToken}` } });
    assert.equal(viewerDownload.status, 401, 'viewer credentials do not expose backups'); await viewerDownload.arrayBuffer();
    const response = await fetch(base + path, { headers: { Authorization: `Bearer ${adminToken}` }, signal: AbortSignal.timeout(15000) });
    assert.equal(response.status, 200); assert.match(response.headers.get('cache-control'), /private.*no-store/);
    assert.equal(Number(response.headers.get('content-length')), job.bytes);
    const archive = join(recoveryDirectory, 'download.bpmbackup');
    await pipeline(Readable.fromWeb(response.body), createWriteStream(archive, { flags: 'wx', mode: 0o600 }));
    const sourcePolicy = JSON.parse(await docker('exec', name, 'cat', '/var/lib/bitcoin-peer-map/peer-policy.json'));
    assert.equal(sourcePolicy.config.mode, 'preview', 'backup itself does not change policy authority');
    await stop();
    const sourceFingerprint = await volumeFingerprint(volume);
    const readable = join(recoveryDirectory, 'input.bpmbackup'); await copyFile(archive, readable); await chmod(readable, 0o644);
    const runCLI = (...args) => docker('run', ...platformArgs, '--rm', '--network', 'none', '--read-only', '--cap-drop', 'ALL', '--security-opt', 'no-new-privileges',
        '-v', `${recoveryVolume}:/var/lib/bitcoin-peer-map`, '-v', `${readable}:/backup.bpmbackup:ro`,
        '-e', 'BITCOIN_RPC_HOST=127.0.0.1', '-e', `BITCOIN_RPC_PORT=${rpcPort}`, '-e', 'BITCOIN_RPC_USER=test', '-e', 'BITCOIN_RPC_PASSWORD=test', '-e', 'BPM_VIEW_MODE=public',
        image, 'node', 'src/server/backup/cli.ts', ...args);
    const common = ['--archive', '/backup.bpmbackup', '--target', '/var/lib/bitcoin-peer-map'];
    assert.equal(JSON.parse(await runCLI('verify', ...common)).verified, true, 'the packaged image verifies the complete archive');
    const wrongScope = createHash('sha256').update('another node').digest('hex');
    await assert.rejects(runCLI('restore', ...common, '--scope', wrongScope, '--network', 'main', '--service-stopped'), /scope/);
    assert.equal(JSON.parse(await runCLI('restore-configured', ...common, '--service-stopped')).restored, true, 'configured image CLI restores into a fresh volume');
    await assert.rejects(runCLI('restore-configured', ...common, '--service-stopped'), /empty/, 'a second restore never overlays existing files');
    const installed = JSON.parse(await docker('run', ...platformArgs, '--rm', '--network', 'none', '-v', `${recoveryVolume}:/var/lib/bitcoin-peer-map:ro`, image, 'node', '--input-type=module', '-e', `
        import {readFileSync,statSync} from 'node:fs';
        const base='/var/lib/bitcoin-peer-map/'; const policy=JSON.parse(readFileSync(base+'peer-policy.json','utf8'));
        console.log(JSON.stringify({policy,mode:statSync(base+'peer-policy.json').mode&511,uid:statSync(base+'peer-policy.json').uid}));
    `));
    assert.equal(installed.policy.config.mode, 'off'); assert.deepEqual(installed.policy.state, sourcePolicy.state, 'restore retains reserved policy attempts and budgets');
    assert.equal(installed.mode, 0o600); assert.equal(installed.uid, 10001);
    assert.deepEqual(await volumeFingerprint(volume), sourceFingerprint, 'offline restore leaves the entire source volume unchanged');
    await start(recoveryVolume);
    assert.equal((await get('/api/peer-policy')).config.mode, 'off');
    assert.deepEqual((await get('/api/peer-policy')).config.keep_addresses, ['198.51.100.8']);
    assert.equal((await get('/api/history/settings')).enabled, true);
    assert.equal((await get('/api/peer-policy/annotations')).annotations[0].label, 'Container recovery');
    assert.equal((await get('/api/saved-views')).views[0].name, 'Container view');
    assert.equal((await get('/api/wallets/preferences')).preferences.unit, 'sats');
    assert.equal((await get('/api/alerts/settings')).rules.peer_data, false);
    assert.deepEqual(await volumeFingerprint(volume), sourceFingerprint, 'restarting with the restored volume never touches the rollback source');
}
try {
    const productionNodeVersion = await docker('run', ...platformArgs, '--rm', '--network', 'none', image,
        'node', '-p', 'process.versions.node');
    assert.equal(productionNodeVersion.split('.')[0], process.versions.node.split('.')[0],
        `Production Node.js ${productionNodeVersion} must match test runner Node.js ${process.versions.node}`);
    if (platform) assert.equal(await docker('run', ...platformArgs, '--rm', '--network', 'none', image, 'node', '-p', 'process.arch'), platform === 'linux/amd64' ? 'x64' : 'arm64', 'Smoke test must execute the requested architecture');
    const imageConfig = JSON.parse(await docker('image', 'inspect', ...platformArgs, '--format', '{{json .Config}}', image));
    const buildEnvironment = Object.fromEntries(imageConfig.Env.map(value => {
        const split = value.indexOf('='); return [value.slice(0, split), value.slice(split + 1)];
    }));
    assert.equal(imageConfig.Labels['org.opencontainers.image.source'], 'https://github.com/spyhunter493/Bitcoin-Peer-Map');
    assert.equal(imageConfig.Labels['org.opencontainers.image.version'], buildEnvironment.BPM_BUILD_VERSION);
    assert.equal(imageConfig.Labels['org.opencontainers.image.revision'], buildEnvironment.BPM_BUILD_REVISION);
    if (process.env.BPM_TEST_EXPECT_VERSION) assert.equal(buildEnvironment.BPM_BUILD_VERSION, process.env.BPM_TEST_EXPECT_VERSION);
    if (process.env.BPM_TEST_EXPECT_REVISION) assert.equal(buildEnvironment.BPM_BUILD_REVISION, process.env.BPM_TEST_EXPECT_REVISION);
    assert.match(buildEnvironment.BPM_BUILD_VERSION, /^(dev|v(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*))$/);
    // Prepare the existing on-disk formats with SQLite, without running the server.
    await docker('run', ...platformArgs, '--rm', '--network', 'none', '-v', `${volume}:/var/lib/bitcoin-peer-map`, image, 'node', '--input-type=module', '-e', `
        import { DatabaseSync } from 'node:sqlite';
        import { writeFileSync } from 'node:fs';
        import { GEO_SCHEMA } from './src/server/services/geoip-schema.ts';
        const db = new DatabaseSync('/var/lib/bitcoin-peer-map/geo.db'); db.exec(GEO_SCHEMA);
        db.prepare('INSERT INTO geo_cache (ip, city, country, countryCode, lat, lon, last_updated) VALUES (?, ?, ?, ?, ?, ?, ?)').run('8.8.8.8', 'Auckland', 'New Zealand', 'NZ', -36.85, 174.76, 100);
        db.close(); writeFileSync('/var/lib/bitcoin-peer-map/settings.json', JSON.stringify({geoip_auto_update:false, geoip_db_only:true}), {mode:0o600});
        if (process.env.BPM_BUILD_VERSION !== 'dev') writeFileSync('/var/lib/bitcoin-peer-map/update-check.json', JSON.stringify({repository:'spyhunter493/Bitcoin-Peer-Map', version:process.env.BPM_BUILD_VERSION, checked_at:Date.now()/1000, latest_version:process.env.BPM_BUILD_VERSION, check_failed:false}), {mode:0o600});
    `);
    await start();
    const access = await (await fetch(base + '/api/access')).json();
    assert.deepEqual(access, {
        mode: 'authenticated', authentication_available: true,
        viewing_authenticated: false, management_authenticated: false,
        management_available: true, management_expires_in_seconds: null,
    });
    for (const path of ['/api/peers?include_status=true', '/api/info', '/api/config', '/api/stream/system']) {
        const anonymous = await fetch(base + path);
        assert.equal(anonymous.status, 401, `${path}: default private viewing blocks anonymous reads`);
        assert.equal((await anonymous.json()).code, 'view_required');
        assert.match(anonymous.headers.get('cache-control'), /no-store/);
        assert.match(anonymous.headers.get('vary'), /Authorization/i);
    }
    const viewerPeers = await fetch(base + '/api/peers', { headers: { Authorization: `Bearer ${viewToken}` } });
    assert.equal(viewerPeers.status, 200, 'the viewing credential permits detailed monitoring');
    assert.ok(Array.isArray(await viewerPeers.json()));
    const viewerMutation = await fetch(base + '/api/geodb/db-only', {
        method: 'POST', headers: { Authorization: `Bearer ${viewToken}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: false }),
    });
    assert.equal(viewerMutation.status, 401, 'the viewing credential cannot change settings');
    const viewerPolicy = await fetch(base + '/api/peer-policy', { headers: { Authorization: `Bearer ${viewToken}` } });
    assert.equal(viewerPolicy.status, 401, 'viewing credentials cannot inspect policy state');
    assert.equal((await viewerPolicy.json()).code, 'admin_required');
    const policy = await get('/api/peer-policy');
    assert.equal(policy.config.mode, 'off');
    const previewPolicy = await get('/api/peer-policy', 'POST', { expected_revision: policy.revision,
        config: { mode: 'preview', listener_allowance: 0, keep_addresses: ['198.51.100.8:18333'] } });
    assert.equal(previewPolicy.config.mode, 'preview');
    assert.deepEqual(previewPolicy.config.keep_addresses, ['198.51.100.8']);
    await docker('exec', name, 'node', '--input-type=module', '-e', `
        import assert from 'node:assert/strict';
        import { readFileSync, statSync } from 'node:fs';
        const path = '/var/lib/bitcoin-peer-map/peer-policy.json';
        assert.equal(statSync(path).mode & 0o777, 0o600);
        assert.equal(JSON.parse(readFileSync(path, 'utf8')).config.mode, 'preview');
    `);
    const outbound = await get('/api/config/outbound');
    assert.equal(outbound.preferences.optional_outbound, false, 'legacy files lacking the new preference default to local-only');
    assert.deepEqual(outbound.effective, { geoip_lookups: false, dataset_downloads: false, release_checks: false, reachability_probes: false });
    const config = await get('/api/config'), build = config.build;
    assert.equal(config.server.log_level, 'info');
    assert.equal(build.version, buildEnvironment.BPM_BUILD_VERSION);
    assert.equal(build.revision, buildEnvironment.BPM_BUILD_REVISION);
    assert.equal(build.updates.update_available, false);
    if (build.version === 'dev') assert.equal(build.updates.checked_at, null);
    else {
        assert.ok(build.updates.checked_at > 0);
        assert.equal(build.updates.latest_version, build.version);
        assert.equal(build.updates.check_failed, false);
    }
    assert.equal(await docker('exec', name, 'id', '-u'), '10001');
    await docker('exec', name, 'sh', '-c', 'test -z "$(command -v python)" && test -z "$(command -v python3)" && test ! -d /app/node_modules');
    // Checked-in browser assets must ship intact without runtime dependencies.
    await docker('exec', name, 'node', '--input-type=module', '-e', `
        import assert from 'node:assert/strict';
        import { readFileSync } from 'node:fs';
        import { createHash } from 'node:crypto';
        const root = './src/static/vendor/';
        const manifest = JSON.parse(readFileSync(root + 'manifest.json', 'utf8'));
        assert.equal(manifest.packages.length, 2);
        for (const package_ of manifest.packages) for (const file of package_.files) {
            const bytes = readFileSync(root + file.path);
            assert.equal(bytes.length, file.bytes);
            assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256);
        }
    `);
    const docs = await fetch(base + '/docs');
    assert.equal(docs.status, 200);
    assert.equal(docs.headers.get('X-Frame-Options'), 'DENY');
    assert.match(docs.headers.get('Content-Security-Policy'), /script-src 'self'/);
    const documentation = await docs.text();
    assert.equal(/https?:\/\//.test(documentation), false);
    for (const [, asset] of documentation.matchAll(/(?:src|href)="([^"]+)"/g)) {
        const response = await fetch(base + asset);
        assert.equal(response.status, 200, asset);
        assert.equal(response.headers.get('Cache-Control'), 'public, max-age=31536000, immutable');
        await response.arrayBuffer();
    }
    assert.equal((await get('/api/connectivity')).geo_db_only_mode, true);
    assert.equal((await fetch(base + '/api/geodb/db-only', { method: 'POST', body: '{"enabled":false}' })).status, 401);
    assert.equal((await get('/api/connectivity')).geo_db_only_mode, true, 'unauthenticated request cannot change saved settings');
    const info = await get('/api/info');
    assert.deepEqual(info.bitcoin_network, { chain: 'main', default_peer_port: 8333 });
    assert.equal(info.blockchain.ibd, null, 'missing IBD never reports a synced node');
    assert.equal(info.blockchain.txindex_status, 'disabled');
    assert.equal(info.blockchain.txindex_height, null);
    assert.equal(info.connected, 1); assert.equal(info.geo_db_stats.entries, 1); assert.equal(info.geo_db_stats.auto_update, false);
    let peers;
    for (let i = 0; i < 20; i++) {
        peers = await get('/api/peers'); if (peers[0]?.location_status === 'ok') break;
        await delay(100);
    }
    assert.equal(peers[0].location, 'Auckland, NZ');
    assert.equal(peers[0].ping_ms, null);
    const retired = await fetch(base + '/api/geodb/toggle-db-only', { method: 'POST', headers: { Authorization: `Bearer ${adminToken}` } });
    assert.equal(retired.status, 410);
    assert.match((await retired.json()).detail, /Reload the dashboard/);
    assert.equal((await get('/api/geodb/db-only', 'POST', { enabled: false })).geo_db_only_mode, false);
    assert.equal((await get('/api/geodb/db-only', 'POST', { enabled: true })).geo_db_only_mode, true);
    assert.equal((await get('/api/geodb/db-only', 'POST', { enabled: true })).geo_db_only_mode, true);
    const saved = JSON.parse(await docker('exec', name, 'cat', '/var/lib/bitcoin-peer-map/settings.json'));
    assert.deepEqual(saved, { geoip_auto_update: false, geoip_db_only: true, optional_outbound: false,
        geoip_dataset_downloads: true, release_checks: true, reachability_checks: true });
    const health = JSON.parse(await docker('inspect', '--format', '{{json .Config.Healthcheck.Test}}', name));
    await docker('exec', name, 'sh', '-c', health[1]);
    await stop(); await start();
    const restoredPolicy = await get('/api/peer-policy');
    assert.equal(restoredPolicy.config.mode, 'preview');
    assert.deepEqual(restoredPolicy.config.keep_addresses, ['198.51.100.8']);
    assert.equal(restoredPolicy.preview_remaining_seconds, 1800, 'recreation requires fresh observations');
    const earlyAutomatic = await fetch(base + '/api/peer-policy', { method: 'POST', headers: {
        Authorization: `Bearer ${adminToken}`, 'Content-Type': 'application/json',
    }, body: JSON.stringify({ expected_revision: restoredPolicy.revision, config: { ...restoredPolicy.config, mode: 'automatic' } }) });
    assert.equal(earlyAutomatic.status, 409);
    assert.equal((await earlyAutomatic.json()).code, 'peer_policy_preview_required');
    await recoveryRoundTrip();
    assert.equal((await get('/api/peer-policy', 'POST', { expected_revision: restoredPolicy.revision,
        config: { ...restoredPolicy.config, mode: 'off' } })).config.mode, 'off');
    assert.equal((await get('/api/connectivity')).geo_db_only_mode, true);
    assert.equal((await get('/api/info')).geo_db_stats.entries, 1);
    await stop();
    assert.deepEqual(nodeMutations, [], 'Preview and restart never mutate the node');
    console.log('Production container smoke test passed: private viewing, viewer/admin separation, local-only defaults, inbound policy persistence, local browser assets, no Python, non-root/read-only operation, existing SQLite/preferences, health check, recreation, validated app backup/offline restore, unchanged rollback volume, and clean shutdown');
} catch (error) {
    console.error(await docker('logs', name).catch(() => 'Container unavailable'));
    throw error;
} finally {
    await docker('rm', '-f', name).catch(() => {});
    await docker('volume', 'rm', volume).catch(() => {});
    await docker('volume', 'rm', recoveryVolume).catch(() => {});
    await rm(recoveryDirectory, { recursive: true, force: true });
    rpc.closeAllConnections(); await new Promise(resolve => rpc.close(resolve));
}
await runMountedSecretsSmoke({ image, platform });
await runRecoveryHelperSmoke({ image, platform });
