import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer, request as httpRequest } from 'node:http';

/** Isolated browser surface regression: the real API/auth boundary and real
 * snapshot/restore concurrency are tested separately by the server suites. */
export default async function assertRecovery(browser, baseUrl) {
    const upstream = new URL(baseUrl);
    // Native browser downloads bypass Playwright request interception. Give the
    // isolated surface a real streaming fixture endpoint on its own origin.
    const server = createServer((req, res) => {
        if (req.url.startsWith('/api/backups/download?')) {
            res.writeHead(200, { 'Content-Type': 'application/octet-stream', 'Content-Disposition': 'attachment; filename="fixture.bpmbackup"', 'Cache-Control': 'private, no-store' });
            res.end('streamed backup fixture'); return;
        }
        const outgoing = httpRequest(new URL(req.url, upstream), { method: req.method, headers: { ...req.headers, host: upstream.host } }, incoming => { res.writeHead(incoming.statusCode, incoming.headers); incoming.pipe(res); });
        outgoing.on('error', () => { res.writeHead(502); res.end(); }); req.pipe(outgoing);
    });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    baseUrl = `http://127.0.0.1:${server.address().port}`;
    const context = await browser.newContext({ viewport: { width: 900, height: 700 }, acceptDownloads: true });
    const page = await context.newPage();
    let job = null, reads = 0, deletes = 0, delayed = null, resolveRead;
    const received = new Promise(resolve => { resolveRead = resolve; });
    try {
        await page.route(/\/api\/backups(?:\/|\?|$)/, async route => {
            const request = route.request(), url = new URL(request.url());
            if (url.pathname.endsWith('/download')) {
                await route.fulfill({ status: 200, headers: { 'Content-Type': 'application/octet-stream', 'Content-Disposition': 'attachment; filename="fixture.bpmbackup"', 'Cache-Control': 'private, no-store' }, body: Buffer.from('streamed backup fixture') }); return;
            }
            if (url.pathname.endsWith('/delete')) { deletes++; job = null; }
            else if (request.method() === 'POST') job = { id: '11111111-1111-4111-8111-111111111111', state: 'capturing', created_at: Date.now() / 1000, expires_at: null, bytes: null, error: null };
            else { reads++; if (delayed) { resolveRead(); await delayed; } }
            await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(job) }).catch(() => {});
        });
        // A JSON document supplies the fixture origin with no dashboard scripts
        // or background browser work, then imports the production UI modules.
        await page.goto(`${baseUrl}/api/access`);
        await page.evaluate(async () => {
            document.body.replaceChildren();
            document.body.style.margin = '8px';
            const host = document.createElement('section'); host.id = 'recovery-test-host'; host.style.height = '260px'; host.style.maxWidth = '650px'; host.style.overflow = 'auto'; host.style.overflowWrap = 'anywhere'; document.body.append(host);
            let controller = new AbortController(), state = { authenticated: false, available: true, revision: 0, signal: controller.signal };
            const listeners = new Set();
            const management = { getState: () => state, subscribe: listener => { listeners.add(listener); return () => listeners.delete(listener); }, unlock: async () => {}, revalidate: async () => state.authenticated };
            const api = await import('/static/js/core/api.js');
            api.configureAdminAuthentication({ getToken: () => state.authenticated ? 'test-only' : '', isAuthenticated: () => state.authenticated,
                getSignal: () => state.signal, getRevision: () => state.revision, onAuthenticationFailure() {} });
            const recovery = (await import('/static/js/workspace/recovery.js')).create({ management, document });
            window.__recovery = recovery;
            window.__authenticate = () => { controller = new AbortController(); state = { ...state, authenticated: true, revision: state.revision + 1, signal: controller.signal }; for (const listener of listeners) listener(state); };
            window.__lockRecovery = () => { controller.abort(); state = { ...state, authenticated: false, revision: state.revision + 1 }; for (const listener of listeners) listener(state); };
            recovery.mount(host); recovery.mount(host);
            localStorage.setItem('bpm.theme', 'dark');
        });
        assert.match(await page.locator('#recovery-test-host').innerText(), /Unlock management/);
        assert.equal(reads, 0, 'locked recovery must not request private backup status');
        await page.evaluate(() => window.__authenticate());
        await page.getByRole('button', { name: 'Create backup', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('#recovery-status')?.textContent.includes('Capturing'));
        const display = JSON.stringify({ format: 'bpm-display', version: 1, values: { 'bpm.theme': 'light', 'bpm.performancePreset': 'static' } });
        await page.locator('#recovery-display-file').setInputFiles({ name: 'display.json', mimeType: 'application/json', buffer: Buffer.from(display) });
        await page.waitForFunction(() => document.querySelector('#recovery-display-preview')?.textContent.includes('Ready to import'));
        assert.equal(await page.evaluate(() => localStorage.getItem('bpm.theme')), 'dark', 'selection previews rather than applies settings');
        await page.locator('#recovery-delete').focus();
        await page.evaluate(() => { window.__sameFile = document.querySelector('#recovery-display-file'); window.__sameButton = document.activeElement; document.querySelector('#recovery-test-host').scrollTop = 120; });
        assert.equal(await page.evaluate(() => document.querySelector('#recovery-test-host').scrollTop > 0), true, 'fixture must actually scroll before polling');
        job = { ...job, state: 'packaging' };
        await page.waitForFunction(() => document.querySelector('#recovery-status')?.textContent.includes('Validating and packaging'));
        assert.deepEqual(await page.evaluate(() => ({ sameFile: window.__sameFile === document.querySelector('#recovery-display-file'), fileCount: document.querySelector('#recovery-display-file').files.length,
            focused: window.__sameButton === document.activeElement, scrolled: document.querySelector('#recovery-test-host').scrollTop > 0 })), { sameFile: true, fileCount: 1, focused: true, scrolled: true });
        await page.getByRole('button', { name: 'Apply display preferences', exact: true }).click();
        assert.equal(await page.evaluate(() => localStorage.getItem('bpm.theme')), 'light');
        job = { ...job, state: 'ready', bytes: 42, expires_at: Date.now() / 1000 + 600 };
        await page.waitForFunction(() => !document.querySelector('#recovery-download')?.hidden);
        const downloadEvent = page.waitForEvent('download'); await page.getByRole('link', { name: 'Download backup' }).click();
        const download = await downloadEvent;
        assert.match(download.url(), /\/api\/backups\/download\?id=/);
        assert.equal((await readFile(await download.path())).toString(), 'streamed backup fixture');
        await page.getByRole('button', { name: 'Delete backup', exact: true }).click();
        await page.waitForFunction(() => document.querySelector('#recovery-status')?.textContent.includes('No backup'));
        assert.equal(deletes, 1);
        await page.setViewportSize({ width: 360, height: 600 });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'recovery fits a narrow desktop viewport');
        let releaseRead; delayed = new Promise(resolve => { releaseRead = resolve; });
        await page.evaluate(() => window.__authenticate()); await received;
        await page.evaluate(() => window.__lockRecovery()); releaseRead();
        await page.waitForTimeout(50);
        assert.match(await page.locator('#recovery-test-host').innerText(), /Unlock management/);
        assert.equal(await page.locator('#recovery-download').count(), 0, 'lock removes private links and state');
        const afterLock = reads; await page.waitForTimeout(1100); assert.equal(reads, afterLock, 'lock cancels polling');
        await page.evaluate(() => window.__recovery.dispose()); assert.equal(await page.locator('#recovery-test-host').innerText(), '');
    } finally { await context.close(); await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve())); }
}
