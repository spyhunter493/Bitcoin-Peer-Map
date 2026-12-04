import test from 'node:test';
import assert from 'node:assert/strict';
import { quiesceApplication } from '../../src/server/backup-integration.ts';
import { PersistenceGate } from '../../src/server/persistence-gate.ts';
import { deferred } from './helpers.ts';

test('capture waits for admitted nested outcomes and flushes reconciliation before reopening admission', async () => {
    const gate = new PersistenceGate(), outcome = deferred<void>(), events: string[] = [];
    const request = gate.run(async () => { await outcome.promise; await gate.run(() => { events.push('rpc outcome'); }); });
    const capture = quiesceApplication({ gate, geo: { updateInProgress: false },
        policy: { suspendDispatch: async () => () => { events.push('dispatch resumed'); },
            beginCapture: () => { events.push('policy deferred'); return () => { assert.equal(gate.isPaused, true); events.push('reconciled'); }; } },
        monitoring: { pauseCapture: async () => { events.push('history drained'); return () => { events.push('history resumed'); }; } },
    }, new AbortController().signal);
    await assert.rejects(gate.run(() => {}), /pausing changes/);
    assert.deepEqual(events, []);
    outcome.resolve(); await request;
    const resume = await capture;
    assert.deepEqual(events, ['rpc outcome', 'policy deferred', 'history drained']);
    assert.equal(gate.isPaused, true);
    await resume(); await resume();
    assert.deepEqual(events, ['rpc outcome', 'policy deferred', 'history drained', 'reconciled', 'history resumed', 'dispatch resumed']);
    assert.equal(gate.isPaused, false);
});

test('partial failure releases every acquired participant', async () => {
    const gate = new PersistenceGate(), events: string[] = [];
    await assert.rejects(quiesceApplication({ gate, geo: { updateInProgress: false },
        policy: { suspendDispatch: async () => () => { events.push('dispatch'); }, beginCapture: () => () => { events.push('policy'); } },
        monitoring: { pauseCapture: async () => { throw new Error('history unavailable'); } },
    }, new AbortController().signal), /history unavailable/);
    assert.equal(gate.isPaused, false); assert.deepEqual(events, ['policy', 'dispatch']);
});

test('a dataset import refuses capture without closing mutation admission', async () => {
    const gate = new PersistenceGate();
    await assert.rejects(quiesceApplication({ gate, geo: { updateInProgress: true },
        policy: { suspendDispatch: async () => { throw new Error('must not suspend'); }, beginCapture: () => () => {} },
        monitoring: { pauseCapture: async () => () => {} },
    }, new AbortController().signal), /update in progress/);
    assert.equal(gate.isPaused, false);
});

test('capture cancellation reopens admission while an earlier operation continues', async () => {
    const gate = new PersistenceGate(), pending = deferred<void>(), controller = new AbortController();
    const request = gate.run(() => pending.promise);
    const capture = quiesceApplication({ gate, geo: { updateInProgress: false },
        policy: { suspendDispatch: async () => () => {}, beginCapture: () => () => {} },
        monitoring: { pauseCapture: async () => () => {} },
    }, controller.signal);
    controller.abort(new Error('capture expired'));
    await assert.rejects(capture, /capture expired/);
    assert.equal(gate.isPaused, false);
    pending.resolve(); await request;
});
