import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { join } from 'node:path';
import { MonitoringStore } from '../../src/server/monitoring/store.ts';
import { HistoryV2 } from '../../src/server/monitoring/storage-v2.ts';
import { ConnectionHistoryTracker } from '../../src/server/monitoring/connections.ts';
import { parsePeerInfo } from '../../src/server/rpc-types.ts';
import type { HistoryConnection, HistoryAction, ObservationInterval, HistoryCoverage } from '../../src/server/monitoring/types.ts';
import { temporaryDirectory } from './helpers.ts';

const completeCoverage: HistoryCoverage = { recording: true, started_at: 0, oldest_at: 0, newest_at: 10000, gaps: 0, dropped: 0, incomplete: false };
async function database(t: TestContext) {
    const directory = temporaryDirectory(t), store = new MonitoringStore(directory, 'node');
    await store.start(); await store.close();
    const db = new DatabaseSync(join(directory, 'history.db')); t.after(() => db.close());
    for (const scope of ['old-node', 'unaffected']) db.prepare('INSERT INTO metadata(scope,rules) VALUES(?,?)').run(scope, '{}');
    return db;
}
function row(id: string, epoch = 'epoch-' + id, ended: number | null = 90): HistoryConnection {
    return { id, epoch_id: epoch, peer_id: 1, address: '8.8.8.8:8333', host: '8.8.8.8', reported_connected_at: 1,
        first_observed_at: 10, last_observed_at: ended ?? 10, network: 'ipv4', direction: 'inbound', connection_type: 'inbound', transport: 'v1', software: 'Fixture', baseline: true,
        departure_observed_at: ended, departure_lower_at: ended === null ? null : ended - 1, ended_at: ended, end_reason: ended === null ? null : 'departure_observed',
        return_connection_id: null, return_observed_at: null, return_ambiguous: false };
}
function seed(db: DatabaseSync, scope: string, connection: HistoryConnection, last = 1000, closed = false) {
    new HistoryV2(db, scope).append({ now: last, connections: [connection], intervals: [{ id: connection.epoch_id, started_at: 10, last_observed_at: last, ended_at: closed ? last : null, reason: closed ? 'monitoring_gap' : null }] });
}
function metadata(db: DatabaseSync, scope: string) { return db.prepare('SELECT incomplete,coverage_lost_before FROM metadata WHERE scope=?').get(scope)!; }

test('connection caps retain oldest still-live rows and their open intervals instead of deleting by insertion age', async t => {
    const db = await database(t), v2 = new HistoryV2(db, 'node', { connections: 3, intervals: 10 });
    seed(db, 'old-node', row('old-live', 'old-open', null));
    for (let index = 0; index < 3; index++) seed(db, 'node', row('closed-' + index, undefined, 100 + index), 100 + index, true);
    v2.prune(1000);
    assert.ok(new HistoryV2(db, 'old-node').connection('old-live'));
    assert.equal(new HistoryV2(db, 'old-node').connection('old-live')!.ended_at, null);
    assert.equal(db.prepare('SELECT COUNT(*) n FROM connections').get()!.n, 3);
    assert.equal(db.prepare("SELECT ended_at FROM observation_intervals WHERE id='old-open'").get()!.ended_at, null);
    assert.equal(metadata(db, 'old-node').incomplete, 0); assert.equal(metadata(db, 'node').incomplete, 1);
});
test('global connection and action pruning marks each deleted row owner at its retained-time loss boundary', async t => {
    const db = await database(t), v2 = new HistoryV2(db, 'node', { connections: 2, actions: 1, intervals: 20 });
    seed(db, 'old-node', row('old-ended', undefined, 50), 50, true);
    seed(db, 'node', row('new-live', undefined, null));
    seed(db, 'node', row('new-ended-a', undefined, 60), 60, true);
    seed(db, 'node', row('new-ended-b', undefined, 70), 70, true);
    const action = (id: string, requested: number): HistoryAction => ({ id, source: 'policy', kind: 'disconnect', requested_at: requested, outcome_at: requested + 1, outcome: 'succeeded', connection_id: null, host: '8.8.8.8', address: '8.8.8.8:8333', peer_id: 1, epoch_id: null, linkage: 'legacy_unlinked' });
    new HistoryV2(db, 'old-node').append({ now: 1000, actions: [action('old-action', 40)] });
    v2.append({ now: 1000, actions: [action('new-action-a', 55), action('new-action-b', 80)] });
    v2.prune(1000);
    assert.deepEqual({ ...metadata(db, 'old-node') }, { incomplete: 1, coverage_lost_before: 50 });
    assert.deepEqual({ ...metadata(db, 'node') }, { incomplete: 1, coverage_lost_before: 60 });
    assert.deepEqual({ ...metadata(db, 'unaffected') }, { incomplete: 0, coverage_lost_before: null });
    assert.ok(v2.connection('new-live')); assert.equal(db.prepare('SELECT COUNT(*) n FROM actions').get()!.n, 1);
});
test('interval caps preserve open intervals and materialize closed-session ends before removing their interval', async t => {
    const db = await database(t), v2 = new HistoryV2(db, 'node', { intervals: 1, connections: 10 });
    seed(db, 'node', row('live', 'open', null));
    // This models a process restart closing the stored epoch before the old
    // connection payload has received a separate final observation.
    seed(db, 'old-node', row('restart-session', 'closed-restart', null), 75, true);
    v2.prune(1000);
    assert.equal(db.prepare("SELECT ended_at FROM observation_intervals WHERE id='open'").get()!.ended_at, null);
    assert.equal(db.prepare("SELECT id FROM observation_intervals WHERE id='closed-restart'").get(), undefined);
    const ended = new HistoryV2(db, 'old-node').connection('restart-session')!;
    assert.equal(ended.ended_at, 75); assert.equal(ended.last_observed_at, 75); assert.equal(ended.end_reason, 'monitoring_gap');
    assert.equal(metadata(db, 'old-node').coverage_lost_before, 75); assert.equal(metadata(db, 'node').incomplete, 0);
});
test('storage pressure and unfulfillable row budgets fail visibly while retaining protected live data', async t => {
    const db = await database(t);
    seed(db, 'old-node', row('old-live', 'old-open', null)); seed(db, 'node', row('new-live', 'new-open', null));
    seed(db, 'old-node', row('historical', undefined, 50), 50, true);
    const pressured = new HistoryV2(db, 'node', { softBytes: 1 });
    assert.throws(() => pressured.prune(1000), /storage budget/);
    assert.ok(new HistoryV2(db, 'old-node').connection('old-live')); assert.ok(pressured.connection('new-live'));
    assert.equal(db.prepare('SELECT COUNT(*) n FROM observation_intervals WHERE ended_at IS NULL').get()!.n, 2);
    assert.equal(new HistoryV2(db, 'old-node').connection('historical'), null); assert.equal(metadata(db, 'old-node').incomplete, 1);
    assert.throws(() => new HistoryV2(db, 'node', { connections: 1 }).prune(1000), /row budget/);
    assert.equal(db.prepare('SELECT COUNT(*) n FROM connections').get()!.n, 2);
});

for (const completedHorizon of [false, true]) test(`departed-buffer exhaustion censors follow-up while preserving ${completedHorizon ? 'completed' : 'incomplete'} earlier horizons honestly`, async t => {
    const db = await database(t), tracker = new ConnectionHistoryTracker(); tracker.setEnabled(true);
    const start = 1000, target = parsePeerInfo([{ id: 1, addr: '8.8.8.8:8333', conntime: 1, network: 'ipv4', inbound: true, connection_type: 'inbound', transport_protocol_type: 'v1', session_id: '' }])[0];
    let targetId = '', targetRow: HistoryConnection | null = null;
    const intervals = new Map<string, ObservationInterval>();
    const observe = (peers: typeof target[], wall: number) => {
        tracker.observe(peers, (wall - start) * 1000, wall);
        const changes = tracker.drain();
        for (const connection of changes.connections) if (connection.id === targetId) targetRow = connection;
        for (const interval of changes.intervals) intervals.set(interval.id, interval);
        return changes;
    };
    tracker.observe([target], 0, start); targetId = tracker.current(target)!.id;
    const initial = tracker.drain(); targetRow = initial.connections[0]; for (const interval of initial.intervals) intervals.set(interval.id, interval);
    observe([], start + 0.01); let wall = start + 0.01;
    if (completedHorizon) for (let index = 0; index < 60; index++) { wall += 10; observe([], wall); }
    for (let index = 0; index < 4000; index++) {
        const other = { ...target, id: index + 2, addr: `198.18.${Math.floor(index / 256)}.${index % 256}:8333` };
        wall += 0.01; observe([other], wall); wall += 0.01; observe([], wall);
    }
    const lost = [...intervals.values()].find(interval => interval.reason === 'followup_capacity'); assert.ok(lost);
    const returned = { ...target, id: 9000, conntime: 2 }; wall += 0.01; observe([returned], wall);
    for (let index = 0; index < 400; index++) { wall += 10; observe([returned], wall); }
    assert.equal(targetRow!.return_observed_at, null); assert.equal(tracker.current(returned)!.baseline, true);
    const action: HistoryAction = { id: 'request', source: 'policy', kind: 'disconnect', requested_at: start, outcome_at: start + 0.001, outcome: 'succeeded', connection_id: targetId, host: '8.8.8.8', address: target.addr, peer_id: 1, epoch_id: targetRow!.epoch_id, linkage: 'exact_connection' };
    const v2 = new HistoryV2(db, 'node'); v2.append({ now: wall, connections: [targetRow!], intervals: [...intervals.values()], actions: [action] });
    const report = v2.outcomes({ from: start - 1, to: wall }, completeCoverage);
    assert.equal(report.cohorts.censored, 1); assert.equal(report.cohorts.returned, 0);
    assert.equal(report.horizons[0].eligible, completedHorizon ? 1 : 0);
    assert.equal(report.horizons[0].no_return_observed, completedHorizon ? 1 : 0);
    assert.equal(report.horizons[1].eligible, 0); assert.equal(report.horizons[2].eligible, 0);
});

test('a pruned linked connection is censored rather than relabelled as legacy history', async t => {
    const db = await database(t), v2 = new HistoryV2(db, 'node');
    const action: HistoryAction = { id: 'request', source: 'policy', kind: 'disconnect', requested_at: 100, outcome_at: 101, outcome: 'succeeded', connection_id: 'lost', host: '8.8.8.8', address: '8.8.8.8:8333', peer_id: 1, epoch_id: 'lost-epoch', linkage: 'exact_connection' };
    v2.append({ now: 1000, actions: [action] });
    const report = v2.outcomes({ from: 0, to: 1000 }, completeCoverage);
    assert.equal(report.requests.legacy_unlinked, 0); assert.equal(report.cohorts.targets, 1); assert.equal(report.cohorts.censored, 1);
    assert.ok(report.horizons.every(horizon => horizon.eligible === 0 && horizon.excluded === 1));
});
