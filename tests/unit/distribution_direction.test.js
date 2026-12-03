import assert from 'node:assert/strict';
import test from 'node:test';
import { create as createDashboard } from '../../src/static/js/core/dashboard-state.js';
import { create as createModel } from '../../src/static/js/distribution/model.js';
import { captureFilter, resolveSavedFilter } from '../../src/static/js/peers/view-state.js';
import { scopeDirection } from '../../src/static/js/distribution/data.js';
import fixture from '../fixtures/dashboard.json' with { type: 'json' };

const base = fixture.peers.find(peer => peer.is_public);
test('direction changes recalculate known coverage and concentration without another snapshot', () => {
    const dashboard = createDashboard();
    const model = createModel({ dashboard, palette: ['red', 'blue'], maxSegments: 8, connectionTypeLabels: {} });
    const peers = [
        { ...base, id: 1, direction: 'IN', as: 'AS1 Alpha', countryCode: 'NZ' },
        { ...base, id: 2, direction: 'IN', as: '', countryCode: '' },
        { ...base, id: 3, direction: 'OUT', as: 'AS2 Beta', countryCode: 'AU' },
        { ...base, id: 4, direction: 'OUT', as: 'AS3 Gamma', countryCode: 'NZ' },
        { ...base, id: 5, direction: 'OUT', is_public: false, network: 'onion', as: '', countryCode: '' },
    ];
    model.update(peers); assert.equal(model.providerTotal, 3);
    dashboard.distribution.direction = 'inbound';
    assert.equal(model.update(peers), true);
    assert.equal(model.providerTotal, 1);
    assert.deepEqual(model.providerGroups[0].peerIds, [1]);
    assert.equal(model.getActiveCoverage().unknown, 1);
    assert.match(model.buildActiveScoreTooltip(model.providerScore), /Direction: inbound/);
    assert.equal(model.providerGroups[0].riskLabel, 'Majority Concentration');
    dashboard.distribution.direction = 'outbound';
    assert.equal(model.update(peers), true);
    assert.equal(model.providerTotal, 2);
    assert.equal(model.getActiveCoverage().eligible, 2, 'overlay transports stay outside geographic coverage');
    assert.equal(model.providerScore, 5);
    assert.equal(model.update(peers), false);
    assert.equal(dashboard.peers.length, 5, 'analysis never replaces the shared snapshot with a subset');
    assert.equal(scopeDirection(peers, 'inbound').length, 2);
});

test('saved directional Others excludes the top providers within the same direction', () => {
    const peers = [];
    for (let provider = 1; provider <= 8; provider++) {
        for (let i = 0; i < 20; i++) peers.push({ ...base, id: peers.length + 1, direction: 'IN', as: `AS${provider} Incoming` });
    }
    for (let provider = 9; provider <= 17; provider++) peers.push({ ...base, id: peers.length + 1, direction: 'OUT', as: `AS${provider} Outgoing` });
    const filter = { kind: 'all', filters: [{ kind: 'others', key: 'provider' }, { kind: 'direction', key: 'OUT' }] };
    assert.deepEqual(resolveSavedFilter(peers, filter).map(peer => peer.as), ['AS17 Outgoing']);
    const dashboard = createDashboard(); dashboard.replace(peers);
    dashboard.distribution.direction = 'outbound'; dashboard.distribution.selectedProvider = 'Others';
    dashboard.interaction.asFilterPeerIds = [peers.at(-1).id];
    assert.deepEqual(captureFilter(dashboard), { kind: 'all', filters: [{ kind: 'direction', key: 'OUT' }, { kind: 'others', key: 'provider' }] });
    assert.equal(resolveSavedFilter([...peers, { ...base, id: 999, direction: 'IN', as: 'AS99 New incoming' }], captureFilter(dashboard)).length, 1);
});
