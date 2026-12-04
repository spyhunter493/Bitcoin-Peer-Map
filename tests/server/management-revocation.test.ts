import test, { type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { once } from 'node:events';
import { createApplication } from '../../src/server/app.ts';
import { FixtureRuntime, fixtureSettings, FIXTURE_ADMIN_TOKEN } from '../layout_server.ts';
import { deferred, temporaryDirectory } from './helpers.ts';

async function application(t: TestContext) {
    const runtime = new FixtureRuntime(fixtureSettings(temporaryDirectory(t))), app = createApplication(runtime.settings, runtime);
    const address = await app.listen(0, '127.0.0.1'); assert.ok(address && typeof address !== 'string');
    t.after(() => app.close()); const base = `http://127.0.0.1:${address.port}`;
    async function login() {
        const response = await fetch(base + '/api/admin/verify', { method: 'POST', headers: { Authorization: `Bearer ${FIXTURE_ADMIN_TOKEN}`, Origin: base, 'X-BPM-Remember': '1' } });
        assert.equal(response.status, 200); return response.headers.getSetCookie()[0].split(';')[0];
    }
    const logout = (cookie: string) => fetch(base + '/api/admin/logout', { method: 'POST', headers: { Cookie: cookie, Origin: base } });
    return { runtime, app, base, login, logout };
}

const cases = [
    { path: '/api/peer/connect', body: { address: '198.51.100.1:8333' }, target: 'node', method: 'connect' },
    { path: '/api/peer/disconnect', body: { peer_id: 1 }, target: 'node', method: 'disconnect' },
    { path: '/api/peer/ban', body: { peer_id: 1 }, target: 'node', method: 'ban' },
    { path: '/api/peer/unban', body: { address: '198.51.100.1' }, target: 'node', method: 'unban' },
    { path: '/api/geodb/db-only', body: { enabled: true }, target: 'runtime', method: 'setGeoipDbOnly' },
    { path: '/api/geodb/auto-update', body: { enabled: true }, target: 'runtime', method: 'setGeoipAutoUpdate' },
    { path: '/api/config/outbound', body: { preference: 'release_checks', enabled: false }, target: 'runtime', method: 'setOutboundPreference' },
] as const;

for (const scenario of cases) test(`revoked management cannot dispatch ${scenario.path} after a partial body`, async t => {
    const { runtime, app, base, login, logout } = await application(t), cookie = await login();
    let calls = 0;
    if (scenario.target === 'node') {
        const method = scenario.method as 'connect' | 'disconnect' | 'ban' | 'unban', original = runtime.node[method];
        t.mock.method(runtime.node, method, (...args: never[]) => { calls++; return Reflect.apply(original, runtime.node, args); });
    } else {
        const method = scenario.method as 'setGeoipDbOnly' | 'setGeoipAutoUpdate' | 'setOutboundPreference', original = runtime[method];
        t.mock.method(runtime, method, (...args: never[]) => { calls++; return Reflect.apply(original, runtime, args); });
    }
    // Observe the first data chunk after the application's listener has entered
    // body reading. Logout therefore occurs after initial authorization, rather
    // than racing request admission and accidentally testing only the first check.
    const began = deferred<void>();
    app.server.on('request', incoming => { if (incoming.url === scenario.path) incoming.once('data', () => began.resolve()); });
    const body = JSON.stringify(scenario.body), request = http.request(base + scenario.path, { method: 'POST', headers: {
        Cookie: cookie, Origin: base, 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body),
    } });
    t.after(() => request.destroy()); request.flushHeaders(); request.write(body.slice(0, 1)); await began.promise;
    assert.equal((await logout(cookie)).status, 200);
    const responsePromise = once(request, 'response'); request.end(body.slice(1));
    const [incoming] = await responsePromise, response = incoming as http.IncomingMessage;
    assert.equal(response.statusCode, 401); assert.equal(response.headers['cache-control'], 'private, no-store');
    let responseBody = ''; for await (const chunk of response) responseBody += chunk;
    assert.equal(JSON.parse(responseBody).code, 'admin_required'); assert.equal(calls, 0);
    const renewed = await login(), allowed = await fetch(base + scenario.path, { method: 'POST', headers: { Cookie: renewed, Origin: base, 'Content-Type': 'application/json' }, body });
    assert.equal(allowed.status, 200); assert.equal(calls, 1);
});

test('revocation after dispatch leaves an admitted node action running and suppresses its private response', async t => {
    const { runtime, base, login, logout } = await application(t), cookie = await login();
    const began = deferred<void>(), result = deferred<{ success: boolean; address: string }>(); let finished = false, calls = 0;
    t.mock.method(runtime.node, 'connect', async () => { calls++; began.resolve(); const value = await result.promise; finished = true; return value; });
    const response = fetch(base + '/api/peer/connect', { method: 'POST', headers: { Cookie: cookie, Origin: base, 'Content-Type': 'application/json' }, body: '{"address":"198.51.100.1:8333"}' });
    await began.promise; assert.equal((await logout(cookie)).status, 200); assert.equal(finished, false);
    result.resolve({ success: true, address: '198.51.100.1:8333' }); const denied = await response;
    assert.equal(finished, true); assert.equal(calls, 1); assert.equal(denied.status, 401); assert.equal((await denied.json()).code, 'admin_required');
});
