import assert from 'node:assert/strict';
import test from 'node:test';
import { create } from '../../src/static/js/core/render-scheduler.js';

function fixture(draw = () => null) {
    let next = 0;
    const frames = new Map(), timers = new Map();
    const scheduler = create({ draw,
        requestFrame: callback => { const id = ++next; frames.set(id, callback); return id; },
        cancelFrame: id => frames.delete(id),
        setTimer: (callback, delay) => { const id = ++next; timers.set(id, { callback, delay }); return id; },
        clearTimer: id => timers.delete(id),
    });
    return { scheduler, frames, timers,
        paint(time = 100) { const entry = frames.entries().next().value; assert.ok(entry); frames.delete(entry[0]); entry[1](time); },
        tick() { const entry = timers.entries().next().value; assert.ok(entry); timers.delete(entry[0]); entry[1].callback(); },
    };
}

test('static surfaces sleep after one frame and coalesce changes', () => {
    let draws = 0;
    const f = fixture(() => { draws++; return null; });
    f.scheduler.start(); f.scheduler.start();
    for (let i = 0; i < 30; i++) f.scheduler.invalidate();
    assert.equal(f.frames.size, 1);
    f.paint();
    assert.equal(draws, 1);
    assert.equal(f.scheduler.pending, false);
    f.scheduler.invalidate(); f.scheduler.invalidate(); f.paint();
    assert.equal(draws, 2); assert.equal(f.scheduler.pending, false);
});

test('covered surfaces cancel work and render the latest state only after uncovering', () => {
    let value = 0;
    const seen = [];
    const f = fixture(() => { seen.push(value); return 1000; });
    f.scheduler.start(); f.paint();
    assert.equal(f.timers.size, 1);
    f.scheduler.setVisible(false);
    assert.equal(f.timers.size, 0);
    value = 1; f.scheduler.invalidate(); value = 2; f.scheduler.invalidate();
    assert.equal(f.frames.size, 0);
    f.scheduler.setVisible(true); f.paint();
    assert.deepEqual(seen, [0, 2]);
    f.scheduler.stop(); assert.equal(f.scheduler.pending, false);
});

test('timed animation budgets do not poll animation frames between deadlines', () => {
    let draws = 0;
    const f = fixture(() => ++draws === 1 ? 65 : null);
    f.scheduler.start(); f.paint();
    assert.equal(f.frames.size, 0);
    assert.equal([...f.timers.values()][0].delay, 65);
    f.tick(); f.paint();
    assert.equal(f.scheduler.pending, false);
    f.scheduler.stop(); f.scheduler.invalidate(); assert.equal(f.frames.size, 0);
});

test('an invalidation during a frame is retained without duplicate work', () => {
    let scheduler, draws = 0;
    const f = fixture(() => { if (++draws === 1) scheduler.invalidate(); return null; });
    scheduler = f.scheduler;
    scheduler.start(); f.paint(); assert.equal(f.frames.size, 1);
    f.paint(); assert.equal(draws, 2); assert.equal(f.scheduler.pending, false);
});
