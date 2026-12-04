import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync, readdirSync, statSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';
import { setTimeout as delay } from 'node:timers/promises';
import { PersistenceGate } from '../../src/server/persistence-gate.ts';
import { DEFAULT_PREFERENCES } from '../../src/server/preferences.ts';
import { PeerPolicyStore } from '../../src/server/peer-policy/store.ts';
import { BackupService, type BackupJob } from '../../src/server/backup/service.ts';
import { MAGIC, FILE_IDS, describeFile, writeBundle, readBundle, parseManifest, MAX_BUNDLE, type BackupManifest } from '../../src/server/backup/format.ts';
import { verifyBackup, restoreBackup } from '../../src/server/backup/restore.ts';
import { composeRecovery } from '../../src/server/backup/compose-helper.ts';
import { GEO_SCHEMA, GEO_PROVENANCE_SCHEMA } from '../../src/server/services/geoip-schema.ts';
import { spawnSync } from 'node:child_process';

const scope = 'a'.repeat(64);
function workspace(t: { after: (fn: () => void) => void }) {
    const dir = mkdtempSync(join(tmpdir(), 'bpm-backup-test-'));
    t.after(() => rmSync(dir, { recursive: true, force: true }));
    return dir;
}
function settings(dir: string) { writeFileSync(join(dir, 'settings.json'), JSON.stringify(DEFAULT_PREFERENCES), { mode: 0o600 }); }
async function bundle(dir: string, destination: string): Promise<BackupManifest> {
    const files = [];
    for (const id of FILE_IDS) {
        try { files.push(await describeFile(join(dir, id), id)); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
    }
    const manifest: BackupManifest = { format: 1, created_at: 100, capture_started_at: 100, capture_finished_at: 101, build: { version: 'test', revision: 'unknown' }, scope, network: 'main', files };
    await writeBundle(dir, destination, manifest); return manifest;
}
function rewriteEnvelope(path: string, change: (manifest: Record<string, any>, payload: Buffer) => [Record<string, any>, Buffer]) {
    const raw = gunzipSync(readFileSync(path)), size = raw.readUInt32BE(8);
    const [manifest, payload] = change(JSON.parse(raw.subarray(12, 12 + size).toString()), raw.subarray(12 + size));
    const json = Buffer.from(JSON.stringify(manifest)), header = Buffer.alloc(12); MAGIC.copy(header); header.writeUInt32BE(json.length, 8);
    writeFileSync(path, gzipSync(Buffer.concat([header, json, payload])));
}
async function completed(service: BackupService): Promise<BackupJob> {
    for (let i = 0; i < 500; i++) {
        const job = service.status();
        if (job && ['ready', 'failed', 'cancelled'].includes(job.state)) return job;
        await delay(10);
    }
    throw new Error('Backup did not finish.');
}

test('admission barrier drains accepted work, permits nested outcome writes and rejects new work', async () => {
    const gate = new PersistenceGate();
    let finish!: () => void, nested = false;
    const active = gate.run(async () => {
        await new Promise<void>(resolve => { finish = resolve; });
        assert.equal(gate.canWrite, true, 'an admitted async operation may complete its synchronous writes');
        await gate.run(() => { nested = true; });
    });
    const pausing = gate.pause(new AbortController().signal);
    assert.equal(gate.canWrite, false, 'new synchronous mutations cannot bypass closed admission');
    await assert.rejects(gate.run(() => 'new'), { status: 503 });
    let sealed = false; void pausing.then(() => { sealed = true; });
    await delay(5); assert.equal(sealed, false);
    finish(); await active;
    const release = await pausing; assert.equal(nested, true); assert.equal(gate.isPaused, true);
    release(); release(); assert.equal(await gate.run(() => 'resumed'), 'resumed');
});
test('aborted barrier admission resumes without cancelling admitted work', async () => {
    const gate = new PersistenceGate(), abort = new AbortController();
    let finish!: () => void;
    const active = gate.run(() => new Promise<void>(resolve => { finish = resolve; }));
    const paused = gate.pause(abort.signal); abort.abort(new Error('deadline'));
    await assert.rejects(paused, /deadline/); assert.equal(gate.isPaused, false);
    assert.equal(await gate.run(() => 1), 1); finish(); await active;
});
test('fixed format round trips private records with hashes and rejects source symlinks', async t => {
    const dir = workspace(t), source = join(dir, 'source'); mkdirSync(source); settings(source);
    const path = join(dir, 'backup.bpmbackup'), manifest = await bundle(source, path);
    const extracted = join(dir, 'extracted'); assert.deepEqual(await readBundle(path, extracted), manifest);
    assert.deepEqual(JSON.parse(readFileSync(join(extracted, 'settings.json'), 'utf8')), DEFAULT_PREFERENCES);
    assert.equal(statSync(path).mode & 0o777, 0o600); assert.equal(statSync(extracted).mode & 0o777, 0o700);
    symlinkSync(join(source, 'settings.json'), join(source, 'saved-views.json'));
    await assert.rejects(describeFile(join(source, 'saved-views.json'), 'saved-views.json'));
});
test('bundle parser rejects path IDs, duplicates, unknown schemas, oversized records and checksum/trailing/truncated payloads', async t => {
    const dir = workspace(t), source = join(dir, 'source'); mkdirSync(source); settings(source);
    const original = join(dir, 'original.bpmbackup'); await bundle(source, original);
    const variants: [string, (manifest: Record<string, any>, payload: Buffer) => [Record<string, any>, Buffer]][] = [
        ['traversal', (m, p) => { m.files[0].id = '../settings.json'; return [m, p]; }],
        ['duplicate', (m, p) => { m.files.push(m.files[0]); return [m, p]; }],
        ['schema', (m, p) => { m.files[0].schema = 99; return [m, p]; }],
        ['size', (m, p) => { m.files[0].bytes = MAX_BUNDLE + 1; return [m, p]; }],
        ['hash', (m, p) => { m.files[0].sha256 = '0'.repeat(64); return [m, p]; }],
        ['trailing', (m, p) => [m, Buffer.concat([p, Buffer.from('extra')])]],
        ['truncated', (m, p) => [m, p.subarray(0, p.length - 1)]],
    ];
    for (const [name, mutate] of variants) {
        const path = join(dir, `${name}.bpmbackup`); writeFileSync(path, readFileSync(original)); rewriteEnvelope(path, mutate);
        const output = join(dir, name); await assert.rejects(readBundle(path, output), name);
        assert.equal(readdirSync(dir).includes(name), false, `partial ${name} extraction removed`);
    }
    const oversizedManifest = Buffer.alloc(12); MAGIC.copy(oversizedManifest); oversizedManifest.writeUInt32BE(65537, 8);
    const bad = join(dir, 'header'); writeFileSync(bad, gzipSync(oversizedManifest)); await assert.rejects(readBundle(bad, join(dir, 'bad')));
    assert.throws(() => parseManifest({ format: 1 }));
});
test('verify rejects well-hashed invalid JSON settings and corrupt databases before restore', async t => {
    const dir = workspace(t), source = join(dir, 'source'); mkdirSync(source); settings(source);
    const path = join(dir, 'bad.bpmbackup');
    writeFileSync(join(source, 'settings.json'), '{"secret":"not a supported settings document"}', { mode: 0o600 });
    await bundle(source, path); await assert.rejects(verifyBackup(path, dir), /schema/);
    settings(source); writeFileSync(join(source, 'geo.db'), 'not sqlite', { mode: 0o600 });
    await bundle(source, path + '2'); await assert.rejects(verifyBackup(path + '2', dir));
});
test('offline restore validates scope/empty target and disables authority while retaining reserved budgets', async t => {
    const dir = workspace(t), source = join(dir, 'source'); mkdirSync(source); settings(source);
    const store = new PeerPolicyStore(source, scope);
    store.configure({ mode: 'automatic', listener_allowance: 2, keep_addresses: ['198.51.100.7'] }, 0);
    store.updateState({ attempts: [{ id: 'attempt', time: 100, peer_id: 7, address: '198.51.100.7', identity: 'epoch:identity', outcome: 'uncertain' }], events: [], last_wall_time: 100 });
    const path = join(dir, 'good.bpmbackup'); await bundle(source, path);
    const target = join(dir, 'target'); mkdirSync(target);
    await assert.rejects(restoreBackup(path, target, 'b'.repeat(64), 'main'), /scope/); assert.deepEqual(readdirSync(target), []);
    writeFileSync(join(target, 'sentinel'), 'keep'); await assert.rejects(restoreBackup(path, target, scope, 'main'), /empty/);
    assert.equal(readFileSync(join(target, 'sentinel'), 'utf8'), 'keep'); rmSync(join(target, 'sentinel'));
    await restoreBackup(path, target, scope, 'main');
    const restored = new PeerPolicyStore(target, scope).snapshot();
    assert.equal(restored.config.mode, 'off'); assert.deepEqual(restored.state, store.snapshot().state); assert.deepEqual(restored.config.keep_addresses, ['198.51.100.7']);
    assert.equal(statSync(join(target, 'peer-policy.json')).mode & 0o777, 0o600);
});
test('online service seals JSON and committed WAL data, resumes before packaging and streams the artifact', async t => {
    const dir = workspace(t); settings(dir);
    const db = new DatabaseSync(join(dir, 'geo.db'));
    db.exec(GEO_SCHEMA + GEO_PROVENANCE_SCHEMA + "PRAGMA wal_autocheckpoint=0; INSERT INTO geo_cache(ip,lat,lon,countryCode,last_updated) VALUES('198.51.100.8',1,2,'US',100)");
    t.after(() => db.close());
    let paused = false, resumed = 0;
    const service = new BackupService({ dataDir: dir, scope, network: 'main', build: { version: 'test', revision: 'unknown' }, quiesce: async () => { paused = true; return () => { paused = false; resumed++; }; } });
    t.after(() => service.close());
    const accepted = await service.start(); await assert.rejects(service.start(), { status: 409 });
    const job = await completed(service); assert.equal(job.state, 'ready', job.error || ''); assert.equal(paused, false); assert.equal(resumed, 1);
    const download = service.download(accepted.id), chunks = [];
    for await (const chunk of download.stream) chunks.push(chunk); download.release();
    const path = join(dir, 'download.bpmbackup'); writeFileSync(path, Buffer.concat(chunks));
    const output = join(dir, 'snapshot'); const manifest = await readBundle(path, output); assert.ok(manifest.files.some(file => file.id === 'geo.db'));
    const restored = new DatabaseSync(join(output, 'geo.db'), { readOnly: true });
    try { assert.equal(restored.prepare('SELECT COUNT(*) count FROM geo_cache').get()!.count, 1); } finally { restored.close(); }
    await service.remove(job.id); assert.equal(service.status(), null); assert.throws(() => service.download(job.id), { status: 404 });
});
test('capture deadline releases partial hooks; cancellation and startup cleanup remove artifacts', async t => {
    const dir = workspace(t); settings(dir);
    const stage = join(dir, 'backup-staging'); mkdirSync(stage); mkdirSync(join(stage, 'abandoned')); writeFileSync(join(stage, 'abandoned', 'secret'), 'old');
    let active = false;
    const service = new BackupService({ dataDir: dir, scope, network: 'main', build: { version: 'test', revision: 'unknown' }, captureTimeoutMs: 20,
        quiesce: async signal => {
            active = true;
            try { await delay(10000, null, { signal }); } catch (error) { active = false; throw error; }
            return () => { active = false; };
        } });
    t.after(() => service.close());
    await service.start(); const job = await completed(service); assert.equal(job.state, 'failed'); assert.equal(active, false); assert.deepEqual(readdirSync(stage), []);
    await service.remove(job.id); const next = await service.start(); await service.remove(next.id); assert.equal(service.status(), null); assert.equal(active, false);
});
test('archive expiry removes ready file and closes active download', async t => {
    const dir = workspace(t); settings(dir);
    const service = new BackupService({ dataDir: dir, scope, network: 'main', build: { version: 'test', revision: 'unknown' }, ttlMs: 30, quiesce: async () => () => {} });
    t.after(() => service.close()); await service.start(); const job = await completed(service); assert.equal(job.state, 'ready');
    const download = service.download(job.id); download.stream.on('error', () => {});
    await delay(100); assert.equal(service.status(), null); assert.equal(download.stream.destroyed, true);
});
test('offline helper refuses running service and existing volumes without invoking a recovery container', t => {
    const dir = workspace(t), path = join(dir, 'input.bpmbackup'); writeFileSync(path, 'fixture');
    const calls: string[][] = [];
    const fake = (args: string[]) => { calls.push(args); if (args[0] === 'compose' && args[1] === 'config') return JSON.stringify({ services: { bpm: { image: 'bpm:test', environment: {} } } }); if (args.includes('ps')) return 'running-id'; return ''; };
    assert.throws(() => composeRecovery(['restore', path, 'new-volume'], fake), /Stop BPM/); assert.equal(calls.some(args => args[0] === 'run'), false);
    const existing = (args: string[]) => args.includes('ps') ? '' : args[0] === 'volume' ? 'existing-volume\n' : fake(args);
    assert.throws(() => composeRecovery(['restore', path, 'existing-volume'], existing), /unused/);
    assert.equal(calls.some(args => args[0] === 'run'), false);
});
test('manifest file hashes protect the exact bytes rather than only parsed JSON meaning', async t => {
    const dir = workspace(t), source = join(dir, 'source'); mkdirSync(source); settings(source);
    const path = join(dir, 'bytes.bpmbackup'), manifest = await bundle(source, path);
    assert.equal(manifest.files[0].sha256, createHash('sha256').update(readFileSync(join(source, 'settings.json'))).digest('hex'));
    writeFileSync(join(source, 'settings.json'), JSON.stringify(DEFAULT_PREFERENCES, null, 2));
    await assert.rejects(writeBundle(source, path + 'changed', manifest), /changed/);
});
test('offline helper claims volume ownership and never deletes a name won by a concurrent operation', t => {
    const dir = workspace(t), path = join(dir, 'private.bpmbackup'); writeFileSync(path, 'private bytes', { mode: 0o600 });
    for (const raced of [false, true]) {
        let ownership = ''; const calls: string[][] = [];
        const execute = (args: string[]) => {
            calls.push(args);
            if (args[0] === 'compose' && args[1] === 'config') return JSON.stringify({ services: { bpm: { image: 'bpm:test', environment: {} } } });
            if (args[0] === 'volume' && args[1] === 'create') { ownership = args[args.indexOf('--label') + 1].split('=')[1]; return 'new-volume'; }
            if (args[0] === 'volume' && args[1] === 'inspect') return JSON.stringify({ 'io.bitcoin-peer-map.recovery': raced ? 'another-owner' : ownership });
            if (args[0] === 'run') {
                const mount = args.find(value => value.startsWith('type=bind,'))!;
                const copied = mount.slice(mount.indexOf('src=') + 4, mount.indexOf(',dst='));
                assert.equal(readFileSync(copied, 'utf8'), 'private bytes');
                assert.equal(statSync(join(copied, '..')).mode & 0o777, 0o700);
                assert.equal(statSync(path).mode & 0o777, 0o600, 'original private archive permissions are unchanged');
                return '{"verified":true}';
            }
            return '';
        };
        if (raced) {
            assert.throws(() => composeRecovery(['restore', path, 'new-volume'], execute), /another operation/);
            assert.equal(calls.some(args => args[0] === 'run' || (args[0] === 'volume' && args[1] === 'rm')), false);
        } else {
            assert.match(composeRecovery(['verify', path], execute), /Backup verified/);
            assert.equal(calls.filter(args => args[0] === 'run').length, 1);
            assert.equal(calls.filter(args => args[0] === 'volume' && args[1] === 'rm').length, 1);
        }
    }
});
test('image CLI configured restore derives scope from deployment settings without RPC or host tooling', async t => {
    const dir = workspace(t), source = join(dir, 'source'), target = join(dir, 'target'); mkdirSync(source); mkdirSync(target); settings(source);
    const initial = join(dir, 'initial.bpmbackup'), manifest = await bundle(source, initial);
    manifest.scope = createHash('sha256').update(JSON.stringify(['http://rpc-fixture:8332', 'main'])).digest('hex');
    const archive = join(dir, 'configured.bpmbackup'); await writeBundle(source, archive, manifest);
    const result = spawnSync(process.execPath, ['src/server/backup/cli.ts', 'restore-configured', '--archive', archive, '--target', target, '--service-stopped'], {
        cwd: new URL('../../', import.meta.url), encoding: 'utf8', env: { BITCOIN_RPC_HOST: 'rpc-fixture', BITCOIN_RPC_USER: 'test', BITCOIN_RPC_PASSWORD: 'test', BPM_DATA_DIR: target, BPM_VIEW_MODE: 'public' }
    });
    assert.equal(result.status, 0, result.stderr); assert.equal(JSON.parse(result.stdout).restored, true);
    assert.deepEqual(JSON.parse(readFileSync(join(target, 'settings.json'), 'utf8')), DEFAULT_PREFERENCES);
});
