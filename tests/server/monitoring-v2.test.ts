import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { chmodSync } from 'node:fs';
import { join } from 'node:path';
import { ConnectionHistoryTracker } from '../../src/server/monitoring/connections.ts';
import { MonitoringStore } from '../../src/server/monitoring/store.ts';
import { MonitoringService } from '../../src/server/monitoring/service.ts';
import { historyQuery } from '../../src/server/monitoring/query.ts';
import { parsePeerInfo } from '../../src/server/rpc-types.ts';
import type { HistoryAction, HistoryConnection, HistoryPage, PolicyOutcomeReport, HistoryMarkers, HistoryTrends } from '../../src/server/monitoring/types.ts';
import { OperationalSampler } from '../../src/server/monitoring/operations.ts';
import { temporaryDirectory } from './helpers.ts';

const peer = (id = 1, conntime = 1, address = '198.51.100.1:8333') => parsePeerInfo([{ id, addr: address, conntime, network: 'ipv4', inbound: true,
    connection_type: 'inbound', transport_protocol_type: 'v1', session_id: '', subver: '/Fixture:1/' }])[0];
const event = (id: string, time: number) => ({ id, time, source: 'peer' as const, kind: 'arrived', address: '198.51.100.1:8333', peer_id: 1, reason: 'Observation' });
test('opaque connections distinguish reused IDs and session evidence without merging across continuity gaps', () => {
    const tracker = new ConnectionHistoryTracker(); tracker.setEnabled(true);
    const first = peer(); tracker.observe([first], 1000, 100); const baseline = tracker.current(first)!; tracker.drain();
    assert.equal(baseline.baseline, true);
    const replacement = peer(1, 2); tracker.observe([replacement], 2000, 101);
    const changed = tracker.drain();
    assert.notEqual(tracker.current(replacement)!.id, baseline.id);
    const old = changed.connections.find(row => row.id === baseline.id)!;
    assert.equal(old.departure_observed_at, 101); assert.equal(old.return_connection_id, tracker.current(replacement)!.id);
    tracker.observe(null, 3000, 102); const ended = tracker.drain();
    assert.equal(ended.intervals[0].ended_at, 101);
    tracker.observe([replacement], 4000, 103);
    assert.notEqual(tracker.current(replacement)!.epoch_id, baseline.epoch_id);
    assert.equal(tracker.current(replacement)!.baseline, true);
});
test('shared-host survivors produce ambiguity and incomplete identities never gain a connection reference', () => {
    const tracker = new ConnectionHistoryTracker(); tracker.setEnabled(true);
    const a = peer(), b = peer(2, 1, '198.51.100.1:9000');
    tracker.observe([a, b], 1000, 100); const id = tracker.current(a)!.id; tracker.drain();
    tracker.observe([b], 2000, 101);
    const old = tracker.drain().connections.find(row => row.id === id)!;
    assert.equal(old.return_ambiguous, true);
    tracker.observe([b, peer(3, 3)], 3000, 102);
    assert.ok(!tracker.drain().connections.some(row => row.id === id && row.return_connection_id));
    tracker.observe([{ ...a, session_id: undefined }], 4000, 103);
    assert.equal(tracker.current(a), null);
});
test('an outbound dial to a departed inbound host is not reported as that listener returning', () => {
    const tracker = new ConnectionHistoryTracker(); tracker.setEnabled(true);
    const inbound = peer(); tracker.observe([inbound], 1000, 100); const id = tracker.current(inbound)!.id; tracker.drain();
    tracker.observe([], 2000, 101); tracker.drain();
    const outbound = { ...peer(2, 2), inbound: false, connection_type: 'outbound-full-relay' };
    tracker.observe([outbound], 3000, 102); assert.ok(!tracker.drain().connections.some(row => row.id === id && row.return_observed_at));
});
test('v1 migration retains legacy history and never invents connection/action linkage', async t => {
    const dir = temporaryDirectory(t), path = join(dir, 'history.db'), db = new DatabaseSync(path);
    db.exec(`CREATE TABLE metadata(scope TEXT PRIMARY KEY,history_revision INTEGER NOT NULL DEFAULT 0,enabled INTEGER NOT NULL DEFAULT 0,started_at REAL,dropped INTEGER NOT NULL DEFAULT 0,incomplete INTEGER NOT NULL DEFAULT 0,alert_revision INTEGER NOT NULL DEFAULT 0,rules TEXT NOT NULL);
        CREATE TABLE events(seq INTEGER PRIMARY KEY AUTOINCREMENT,scope TEXT NOT NULL,id TEXT NOT NULL,time REAL NOT NULL,source TEXT NOT NULL,kind TEXT NOT NULL,address TEXT,peer_id INTEGER,reason TEXT NOT NULL,UNIQUE(scope,id));
        CREATE TABLE buckets(scope TEXT NOT NULL,time INTEGER NOT NULL,inbound INTEGER NOT NULL,outbound INTEGER NOT NULL,networks TEXT NOT NULL,rx_bps REAL,tx_bps REAL,PRIMARY KEY(scope,time));
        CREATE TABLE incidents(scope TEXT NOT NULL,id TEXT NOT NULL,rule TEXT NOT NULL,state TEXT NOT NULL,raised_at REAL NOT NULL,resolved_at REAL,acknowledged_at REAL,message TEXT NOT NULL,PRIMARY KEY(scope,id));
        INSERT INTO metadata(scope,enabled,rules) VALUES('node',1,'{}');
        INSERT INTO events(scope,id,time,source,kind,address,peer_id,reason) VALUES('node','old',100,'policy','requested','198.51.100.1',1,'Legacy request'); PRAGMA user_version=1;`);
    db.close(); chmodSync(path, 0o600);
    const store = new MonitoringStore(dir, 'node'); t.after(() => store.close()); await store.start();
    const page = await store.request<HistoryPage>('events', { from: 0, limit: 100 });
    assert.equal(page.events[0].id, 'old'); assert.equal(page.events[0].connection_id, null); assert.equal(page.events[0].linkage, 'legacy_unlinked');
    const byHost = await store.request<HistoryPage>('events', historyQuery(new URLSearchParams('from=0&to=200&host=198.51.100.1'), 200, true));
    assert.equal(byHost.events[0].id, 'old'); assert.equal(byHost.events[0].host, '198.51.100.1'); assert.equal(byHost.events[0].connection_id, null);
    const report = await store.request<PolicyOutcomeReport>('outcomes', { from: 0, to: 200 });
    assert.equal(report.requests.legacy_unlinked, 1); assert.equal(report.cohorts.targets, 0);
    const read = new DatabaseSync(path, { readOnly: true }); assert.equal(read.prepare('PRAGMA user_version').get()!.user_version, 2); read.close();
});
test('absolute event pages bind filters and high-water mark while preserving legacy numeric cursors', async t => {
    const store = new MonitoringStore(temporaryDirectory(t), 'node'); t.after(() => store.close()); await store.start();
    await store.request('configure', { expected_revision: 0, enabled: true, now: 100 });
    await store.request('append', { events: [event('a', 110), event('b', 120), event('c', 200)], now: 200 });
    const q = new URLSearchParams('from=100&to=200&limit=1');
    const first = await store.request<HistoryPage>('events', historyQuery(q, 200, true));
    assert.deepEqual(first.events.map(e => e.id), ['b']); assert.match(first.next_cursor!, /^v2\./);
    await store.request('append', { events: [event('late', 115)], now: 201 });
    q.set('cursor', first.next_cursor!);
    const second = await store.request<HistoryPage>('events', historyQuery(q, 201, true)); assert.deepEqual(second.events.map(e => e.id), ['a']);
    q.set('search', 'other'); assert.throws(() => historyQuery(q, 201, true), { status: 422 });
    assert.throws(() => historyQuery(new URLSearchParams('window=1h&from=100&to=200'), 200, true), { status: 422 });
    const legacy = await store.request<HistoryPage>('events', { from: 100, limit: 1 }); assert.match(legacy.next_cursor!, /^\d+$/);
});

function connection(id: string, epoch: string, departure = 110, returned: number | null = 120): HistoryConnection {
    return { id, epoch_id: epoch, peer_id: 1, address: '198.51.100.1:8333', host: '198.51.100.1', reported_connected_at: 1,
        first_observed_at: 90, last_observed_at: departure - 10, network: 'ipv4', direction: 'inbound', connection_type: 'inbound', transport: 'v1', software: 'Fixture', baseline: true,
        departure_observed_at: departure, departure_lower_at: departure - 10, ended_at: departure, end_reason: 'departure_observed',
        return_connection_id: returned === null ? null : 'replacement', return_observed_at: returned, return_ambiguous: false };
}
function action(id: string, connectionId: string, requested = 100): HistoryAction {
    return { id, source: 'policy', kind: 'disconnect', requested_at: requested, outcome_at: requested + 1, outcome: 'succeeded', connection_id: connectionId,
        host: '198.51.100.1', address: '198.51.100.1:8333', peer_id: 1, epoch_id: 'epoch', linkage: 'exact_connection' };
}
test('return horizons require full retained follow-up, deduplicate targets and censor at the first cohort gap', async t => {
    const store = new MonitoringStore(temporaryDirectory(t), 'node'); t.after(() => store.close()); await store.start();
    await store.request('configure', { expected_revision: 0, enabled: true, now: 90 });
    await store.request('append', { events: [], now: 800,
        connections: [connection('early', 'continuous'), connection('short', 'continuous', 700, 710), connection('gap', 'broken', 110, 300), { ...connection('ambiguous', 'continuous'), return_ambiguous: true, ambiguity_observed_at: 120 }],
        actions: [action('a', 'early'), action('retry', 'early', 105), action('b', 'short', 690), action('c', 'gap'), action('d', 'ambiguous')],
        intervals: [{ id: 'continuous', started_at: 90, last_observed_at: 800, ended_at: null, reason: null }, { id: 'broken', started_at: 90, last_observed_at: 150, ended_at: 150, reason: 'monitoring_gap' }] });
    const report = await store.request<PolicyOutcomeReport>('outcomes', { from: 90, to: 800 });
    assert.equal(report.requests.accepted, 5); assert.equal(report.cohorts.targets, 4);
    assert.equal(report.cohorts.returned, 2); assert.equal(report.cohorts.censored, 1); assert.equal(report.cohorts.ambiguous, 1);
    assert.deepEqual(report.horizons[0], { seconds: 300, eligible: 1, returned: 1, no_return_observed: 0, excluded: 3 });
    assert.equal(report.horizons[1].eligible, 0);
    const beforeReturn = await store.request<PolicyOutcomeReport>('outcomes', { from: 90, to: 115 }); assert.equal(beforeReturn.cohorts.returned, 0);
});

function fixture(dir: string, holdMetrics?: () => Promise<void>) {
    let wall = 1000, clock = 0;
    const svc = new MonitoringService(dir, 'node', { managementEnabled: true, build: { version: 'test', revision: 'test' }, peers: () => ({ peers: [], status: { connected: true, last_success_at: wall, age_seconds: 0 } }),
        rpc: () => ({ active: 0, queued: 0, capacity: 8, queue_limit: 32, calls: 0, failures: 0, methods: [] }), geoip: () => ({ state: 'disabled' }), policy: () => ({ mode: 'off', state: 'disabled', failure: false }),
        metrics: async () => { await holdMetrics?.(); return { uptime: '1h', uptime_sec: 3600, download_bytes: 100, upload_bytes: 100, rx_bps: null, tx_bps: null, ts: wall }; }, wall: () => wall, clock: () => clock });
    return { svc, advance(seconds: number) { wall += seconds; clock += seconds; }, observe(peers = [peer()]) { svc.observe(peers, clock * 1000); } };
}
test('inspection validates the entire cached tuple and passive tracking continues while policy is off', async t => {
    const f = fixture(temporaryDirectory(t)); t.after(() => f.svc.stop()); await f.svc.start(); await f.svc.setHistorySettings({ expected_revision: 0, enabled: true }); f.observe();
    const selected = peer(), payload = Object.fromEntries(['id', 'addr', 'conntime', 'network', 'inbound', 'connection_type', 'transport_protocol_type', 'session_id'].map(key => [key, selected[key]]));
    const inspected = f.svc.inspectConnection(payload); assert.ok(inspected.connection); assert.equal(inspected.linkage, 'exact_connection');
    f.svc.action('disconnect', null, 1, 'requested', 'manual-a'); f.svc.action('disconnect', null, 1, 'succeeded', 'manual-a');
    f.advance(10); f.observe([]); f.advance(10); f.observe([peer(2, 2)]); await f.svc.store.flush();
    const old = await f.svc.historyConnection(new URLSearchParams({ connection_id: inspected.connection!.id })); assert.equal(old.return_observed_at, 1020);
    const events = await f.svc.historyEvents(new URLSearchParams({ window: '1h', action_id: 'manual-a' })); assert.equal(events.events.length, 2); assert.ok(events.events.every(e => e.connection_id === old.id));
    assert.throws(() => f.svc.inspectConnection(payload), { status: 409 }); f.advance(31);
    assert.throws(() => f.svc.inspectConnection({ ...payload, id: 2, conntime: 2 }), { status: 409 });
});
test('losing and restoring complete session metadata records gaps rather than invented departures', async t => {
    const f = fixture(temporaryDirectory(t)); t.after(() => f.svc.stop()); await f.svc.start(); await f.svc.setHistorySettings({ expected_revision: 0, enabled: true }); f.observe();
    f.advance(10); f.observe([{ ...peer(), session_id: undefined }]); f.advance(10); f.observe(); await f.svc.store.flush();
    const page = await f.svc.historyEvents(new URLSearchParams('window=1h'));
    assert.ok(page.events.some(event => event.kind === 'monitoring_gap'));
    assert.ok(!page.events.some(event => ['departed', 'arrived', 'same_address_return'].includes(event.kind)));
});
test('capture cancellation stops waiting for admitted sampling without leaving recording paused', async t => {
    let release!: () => void; const hold = new Promise<void>(resolve => { release = resolve; });
    const f = fixture(temporaryDirectory(t), () => hold); t.after(() => f.svc.stop()); await f.svc.start(); await f.svc.setHistorySettings({ expected_revision: 0, enabled: true }); f.observe();
    const tick = f.svc.tick(), controller = new AbortController();
    const pause = f.svc.pauseCapture(controller.signal); controller.abort(new Error('capture deadline'));
    await assert.rejects(pause, /capture deadline/); release(); await tick;
    f.advance(10); f.observe([peer(), peer(2, 2, '198.51.100.2:8333')]); await f.svc.store.flush();
    assert.ok((await f.svc.historyEvents(new URLSearchParams('window=1h'))).events.some(e => e.kind === 'arrived'));
});

test('capture drains an already-admitted maintenance/incident tick and prevents later durable writes until resumed', async t => {
    const f = fixture(temporaryDirectory(t)); t.after(() => f.svc.stop()); await f.svc.start(); await f.svc.setHistorySettings({ expected_revision: 0, enabled: true }); f.observe(); await f.svc.store.flush();
    let release!: () => void, entered!: () => void;
    const blocked = new Promise<void>(resolve => { release = resolve; }), began = new Promise<void>(resolve => { entered = resolve; });
    const original = f.svc.store.request.bind(f.svc.store); let writes = 0;
    t.mock.method(f.svc.store, 'request', async (op: string, data: Record<string, unknown> = {}, optional = false, signal?: AbortSignal) => {
        if (['append', 'prune', 'incident'].includes(op)) writes++;
        if (op === 'prune') { entered(); await blocked; }
        return original(op, data, optional, signal);
    });
    f.advance(3600); const tick = f.svc.tick(); await began;
    let completed = false; const pause = f.svc.pauseCapture().then(resume => { completed = true; return resume; });
    await Promise.resolve(); assert.equal(completed, false);
    release(); await tick; const resume = await pause, before = writes;
    f.advance(10); f.observe(); await f.svc.tick(); assert.equal(writes, before);
    resume(); f.advance(10); f.observe(); await f.svc.store.flush(); assert.ok(writes > before);
});

test('absolute charts remain bounded at non-aligned ranges, preserve unknown traffic, and aggregate markers', async t => {
    const dir = temporaryDirectory(t); let store = new MonitoringStore(dir, 'node'); await store.start();
    await store.request('configure', { expected_revision: 0, enabled: true, now: 0 }); await store.close();
    const db = new DatabaseSync(join(dir, 'history.db')); db.exec('BEGIN');
    const insert = db.prepare('INSERT INTO buckets VALUES(?,?,?,?,?,?,?)');
    for (let time = 0; time < 180060; time += 60) insert.run('node', time, 5, 4, '{"ipv4":9}', time === 120 ? null : 10, 20);
    db.exec('COMMIT'); db.close();
    store = new MonitoringStore(dir, 'node'); t.after(() => store.close()); await store.start();
    const events = Array.from({ length: 1000 }, (_, i) => ({ ...event('marker' + i, i * 180 + 30), source: i % 2 ? 'policy' as const : 'peer' as const, kind: i % 2 ? 'succeeded' : 'monitoring_gap' }));
    await store.request('append', { events, now: 180010 });
    const query = historyQuery(new URLSearchParams('from=10&to=180010'), 180010);
    const trends = await store.request<HistoryTrends>('trends', query); assert.ok(trends.buckets.length <= 1000); assert.equal(trends.buckets[0].rx_bps, null);
    assert.equal(trends.buckets[0].sample_count, 3);
    const markers = await store.request<HistoryMarkers>('markers', query); assert.ok(markers.markers.length <= 200); assert.equal(markers.markers.reduce((n, marker) => n + marker.count, 0), 1000);
});

test('operational snapshots distinguish BPM volume/database capacity and reads never probe or expose paths', async t => {
    const dir = temporaryDirectory(t), store = new MonitoringStore(dir, 'node'); t.after(() => store.close()); await store.start();
    let now = 1000; const sampler = new OperationalSampler(dir, store, () => now); t.after(() => sampler.close());
    const request = t.mock.method(store, 'request'); await sampler.sample(); const calls = request.mock.callCount();
    const snapshot = sampler.snapshot(); assert.ok(snapshot.process!.heap_limit_bytes > 0); assert.ok(snapshot.volume!.total_bytes > 0);
    assert.equal(snapshot.storage!.database_limit_bytes, 256 * 1024 * 1024); assert.equal(snapshot.storage!.connection_limit, 100000);
    assert.equal(snapshot.stale, false); assert.doesNotMatch(JSON.stringify(snapshot), /history\.db|rpc_url|Authorization/); assert.ok(!JSON.stringify(snapshot).includes(dir));
    now += 121; for (let i = 0; i < 10; i++) assert.equal(sampler.snapshot().stale, true); assert.equal(request.mock.callCount(), calls);
});
