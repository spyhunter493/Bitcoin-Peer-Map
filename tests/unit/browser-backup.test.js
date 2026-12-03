import test from 'node:test';
import assert from 'node:assert/strict';
import { exportDisplayPreferences, importDisplayPreferences } from '../../src/static/js/settings/browser-backup.js';

function storage(initial = {}) {
    const map = new Map(Object.entries(initial));
    return { getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: key => map.delete(key), map };
}
test('browser display export is portable and excludes auth broadcasts/private data', () => {
    const source = storage({ 'bpm.theme': 'oled', 'bpm.performancePreset': 'static', 'bpm.displayDensity': 'compact', 'bpm.distribution.direction': 'inbound',
        'bpm.peerTable.display': JSON.stringify({ visibleColumns: ['id', 'addr'], userColumnWidths: { addr: 220 }, landHue: 120, panelOpacity: 40, gridVisible: true }),
        'bpm.system.display': JSON.stringify({ 'mo-row-netin': false }),
        'bpm.management-event': '{"type":"unlock"}', 'admin_token': 'secret', 'bpm.private.query': '198.51.100.8' });
    const exported = exportDisplayPreferences(source), destination = storage();
    assert.equal(exported.includes('secret'), false); assert.equal(exported.includes('198.51.100.8'), false); assert.equal(exported.includes('management-event'), false);
    assert.equal(importDisplayPreferences(exported, destination).imported.length, 6);
    assert.equal(destination.getItem('bpm.distribution.direction'), 'inbound');
    assert.equal(destination.getItem('bpm.theme'), 'oled'); assert.equal(destination.getItem('bpm.performancePreset'), 'static');
    assert.deepEqual(JSON.parse(destination.getItem('bpm.peerTable.display')), JSON.parse(source.getItem('bpm.peerTable.display')));
});
test('invalid imports make no partial changes or arbitrary storage writes', () => {
    const destination = storage({ 'bpm.theme': 'dark' });
    for (const values of [
        { 'bpm.theme': 'light', 'bpm.management-event': 'unlock' },
        { 'bpm.theme': 'light', 'bpm.peerTable.display': { query: 'private' } },
        { 'bpm.theme': 'light', 'bpm.peerTable.display': { landHue: 361 } },
        { 'bpm.theme': '<img onerror=alert(1)>' },
        { 'bpm.system.display': { 'secret-row': true } },
        { 'bpm.performancePreset': 'fast' },
        { 'bpm.distribution.direction': 'private-query' },
    ]) {
        assert.throws(() => importDisplayPreferences(JSON.stringify({ format: 'bpm-display', version: 1, values }), destination));
        assert.equal(destination.getItem('bpm.theme'), 'dark'); assert.equal(destination.map.size, 1);
    }
    assert.throws(() => importDisplayPreferences(' '.repeat(65537), destination));
    assert.throws(() => importDisplayPreferences('{"format":"bpm-display","version":2,"values":{}}', destination));
});
test('storage quota failure rolls back previously applied choices', () => {
    const target = storage({ 'bpm.theme': 'dark' });
    const original = target.setItem;
    target.setItem = (key, value) => { if (key === 'bpm.performancePreset') throw new Error('Quota'); return original(key, value); };
    assert.throws(() => importDisplayPreferences(JSON.stringify({ format: 'bpm-display', version: 1, values: { 'bpm.theme': 'light', 'bpm.performancePreset': 'static' } }), target), /Quota/);
    assert.equal(target.getItem('bpm.theme'), 'dark'); assert.equal(target.getItem('bpm.performancePreset'), null);
});
