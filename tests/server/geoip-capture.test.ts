import test from 'node:test';
import assert from 'node:assert/strict';
import { GeoDatabase } from '../../src/server/services/geoip.ts';
import { PersistenceGate } from '../../src/server/persistence-gate.ts';
import { temporaryDirectory, deferred } from './helpers.ts';

test('capture admission pauses background Geo writes without reporting a storage outage', async t => {
    const geo = new GeoDatabase(temporaryDirectory(t), true), gate = new PersistenceGate();
    geo.setPersistenceGate(gate); geo.initialize(); t.after(() => geo.close());
    await geo.save('8.8.8.8', { lat: 1, lon: 2, country: 'NZ' });
    const release = await gate.pause(new AbortController().signal);
    assert.equal((await geo.save('1.1.1.1', { lat: 1, lon: 2, country: 'NZ' })).status, 'cancelled');
    assert.equal(geo.stats().entries, 1);
    assert.equal(geo.get('8.8.8.8')?.country, 'NZ', 'reads continue during capture');
    let fetched = false;
    const update = await geo.update(async () => { fetched = true; return new Response(''); });
    assert.equal(update.success, false); assert.equal(fetched, false);
    release();
    assert.equal((await geo.save('1.1.1.1', { lat: 1, lon: 2, country: 'NZ' })).status, 'saved');
});

test('an already admitted dataset job drains before a capture can start', async t => {
    const geo = new GeoDatabase(temporaryDirectory(t), true), gate = new PersistenceGate(), response = deferred<Response>();
    geo.setPersistenceGate(gate); geo.initialize(); t.after(() => geo.close());
    const updating = geo.update(() => response.promise);
    assert.equal(geo.updateInProgress, true);
    let captured = false;
    const paused = gate.pause(new AbortController().signal).then(release => { captured = true; return release; });
    await Promise.resolve(); assert.equal(captured, false);
    response.resolve(new Response('', { status: 503 }));
    await updating;
    const release = await paused;
    assert.equal(geo.updateInProgress, false); assert.equal(captured, true); release();
});
