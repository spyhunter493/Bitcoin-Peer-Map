// Repeatable, synthetic browser profile for the dashboard's large-peer path.
// Run with: npm run benchmark:dashboard
import fs from 'fs';
import http from 'http';
import path from 'path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright';

// A frozen checkout can be compared using the same harness and instrumentation.
const root = path.resolve(process.env.BPM_BENCHMARK_ROOT || path.resolve(import.meta.dirname, '..'));
const staticRoot = path.join(root, 'src/static');
const html = fs.readFileSync(path.join(root, 'src/templates/index.html'), 'utf8')
    .replaceAll('{{ repository_url }}', '#')
    .replaceAll('{{ version }}', 'dev')
    .replaceAll('{{ repository_discussions_url }}', '#');
const contentTypes = {
    '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2',
};

function peersForCount(count) {
    const connectedAt = Math.floor(Date.now() / 1000);
    return Array.from({ length: count }, (_, index) => {
        const id = index + 1;
        const address = `198.51.${Math.floor(index / 250) % 250}.${index % 250 + 1}`;
        const provider = `Provider ${index % 20}`;
        return {
            id, network: 'ipv4', is_public: true, addr: `${address}:8333`, ip: address, port: 8333,
            direction: index % 2 ? 'IN' : 'OUT',
            connection_type: index % 2 ? 'inbound' : 'manual',
            conntime: connectedAt - id * 137, conntime_fmt: `${id + 2}m`,
            subver: '/Satoshi:29.1.0/', services: ['NETWORK', 'WITNESS'],
            city: 'City', region: 'Region', regionName: 'Region',
            country: 'Country', countryCode: 'CO', continent: 'Europe', continentCode: 'EU',
            isp: provider, org: provider, as: `AS${index % 20 + 1}`, asname: provider,
            lat: -70 + (index * 41 % 140), lon: -180 + (index * 67 % 360),
            location_status: 'ok', ping_ms: 40 + index % 100,
            bytessent: id * 100000, bytesrecv: id * 120000,
            bytessent_fmt: `${id * 100}KB`, bytesrecv_fmt: `${id * 120}KB`,
            in_addrman: index % 3 === 0, addrman_status: index % 3 === 0 ? 'present' : 'not_returned', hosting: true, mobile: false, proxy: false,
        };
    });
}

export function createServer() {
    let revision = 'benchmark';
    let peers = [];
    let peerRequests = 0;
    const server = http.createServer((request, response) => {
        const pathname = new URL(request.url, 'http://localhost').pathname;
        if (pathname === '/') {
            response.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' });
            response.end(html.replaceAll('{{ asset_revision }}', revision));
            return;
        }
        if (pathname.startsWith('/static/')) {
            const assetPath = pathname.slice('/static/'.length);
            if (assetPath.startsWith('v/') && !assetPath.startsWith(`v/${revision}/`)) {
                response.writeHead(404); response.end(); return;
            }
            const filename = path.resolve(staticRoot, assetPath.startsWith('v/') ? assetPath.slice(`v/${revision}/`.length) : assetPath);
            if (!filename.startsWith(staticRoot + path.sep)) {
                response.writeHead(403); response.end(); return;
            }
            fs.readFile(filename, (error, body) => {
                if (error) { response.writeHead(404); response.end(); return; }
                response.writeHead(200, {
                    'Content-Type': contentTypes[path.extname(filename)] || 'application/octet-stream',
                    'Cache-Control': assetPath.startsWith('v/') ? 'public, max-age=31536000, immutable' : 'no-cache',
                });
                response.end(body);
            });
            return;
        }
        let body = {};
        if (pathname === '/api/access') {
            body = { mode: 'public', authentication_available: false };
        } else if (pathname === '/api/peers') {
            peerRequests++;
            body = { peers, status: {
                connected: true, last_success_at: Date.now() / 1000,
                age_seconds: 0, stale_after_seconds: 30,
            } };
        } else if (pathname === '/api/info') {
            body = {
                blockchain: { ibd: false }, internet_state: 'green', api_available: true,
                node_traffic: {}, network_scores: {}, network_details: {},
            };
        } else if (pathname === '/api/stats') {
            body = { system_stats: {} };
        }
        response.writeHead(200, { 'Content-Type': 'application/json' });
        response.end(JSON.stringify(body));
    });
    return {
        server,
        setRevision(value) { revision = value; },
        setPeerCount(count) { peers = peersForCount(count); peerRequests = 0; },
        get peerRequests() { return peerRequests; },
    };
}

async function main() {
    const fixture = createServer();
    await new Promise(resolve => fixture.server.listen(0, '127.0.0.1', resolve));
    const baseUrl = `http://127.0.0.1:${fixture.server.address().port}`;
    let browser;
    try {
        browser = await chromium.launch();
        console.log('Preset / OS motion | Peers | Main-thread task time / 3 s | DOM nodes | Mounted rows | JS heap | Map frame callbacks | Canvas redraws | Unchanged-poll table mutations');
        const scenarios = [
            { preset: 'full', reducedMotion: 'no-preference' },
            { preset: 'reduced', reducedMotion: 'no-preference' },
            { preset: 'static', reducedMotion: 'no-preference' },
            { preset: 'full', reducedMotion: 'reduce' },
        ];
        for (const { preset, reducedMotion } of scenarios) {
            for (const count of [14, 125, 500]) {
                fixture.setPeerCount(count);
                const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, reducedMotion });
                try {
                    await context.addInitScript(preset => {
                        localStorage.setItem('bpm.antarcticaDisclaimerSeen', 'true');
                        localStorage.setItem('bpm.performancePreset', preset);
                        window.benchmarkFrames = 0;
                        const request = window.requestAnimationFrame.bind(window);
                        window.requestAnimationFrame = callback => {
                            const tracked = /\/(?:map\/renderer|core\/render-scheduler)\.js/.test(new Error().stack || '');
                            return request(time => { if (tracked) window.benchmarkFrames++; callback(time); });
                        };
                    }, preset);
                    const page = await context.newPage();
                    const errors = [];
                    page.on('pageerror', error => errors.push(error.message));
                    await page.route('https://fonts.googleapis.com/**', route => route.abort());
                    await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
                    await page.waitForFunction(expected => Number(document.getElementById('peer-tbody').dataset.peerCount) === expected,
                        count, { timeout: 30000 });
                    await page.waitForTimeout(6000); // Let arrival effects settle.
                    if (await page.locator('[data-modal-overlay]').count()) throw new Error('Benchmark is covered by a dialog');
                    await page.evaluate(() => {
                        window.benchmarkRedraws = 0; window.benchmarkFrames = 0;
                        const clear = CanvasRenderingContext2D.prototype.clearRect;
                        CanvasRenderingContext2D.prototype.clearRect = function (...args) {
                            if (this.canvas.id === 'worldmap') window.benchmarkRedraws++;
                            return clear.apply(this, args);
                        };
                    });
                    const session = await context.newCDPSession(page);
                    await session.send('Performance.enable');
                    const metrics = async () => Object.fromEntries(
                        (await session.send('Performance.getMetrics')).metrics.map(metric => [metric.name, metric.value])
                    );
                    const before = await metrics();
                    await page.waitForTimeout(3000);
                    const after = await metrics();
                    const redraws = await page.evaluate(() => window.benchmarkRedraws);
                    const frames = await page.evaluate(() => window.benchmarkFrames);
                    await page.evaluate(() => {
                        window.benchmarkTableMutations = 0;
                        new MutationObserver(records => { window.benchmarkTableMutations += records.length; })
                            .observe(document.getElementById('peer-tbody'), {
                                subtree: true, childList: true, characterData: true, attributes: true,
                            });
                    });
                    // Observe an actual refresh after attaching the mutation observer.
                    // Earlier polls may already have finished during the idle sample.
                    const requestsBefore = fixture.peerRequests;
                    const refreshed = page.waitForResponse(response => new URL(response.url()).pathname === '/api/peers');
                    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
                    await refreshed;
                    if (fixture.peerRequests <= requestsBefore) throw new Error('Peer poll did not run');
                    await page.waitForTimeout(250);
                    const dom = await page.evaluate(() => ({
                        nodes: document.getElementsByTagName('*').length,
                        rows: document.querySelectorAll('#peer-tbody tr[data-id]').length,
                        mutations: window.benchmarkTableMutations,
                    }));
                    if (errors.length) throw new Error(`Page errors at ${count} peers: ${errors.join('; ')}`);
                    console.log(`${preset} / ${reducedMotion} | ${count} | ${(after.TaskDuration - before.TaskDuration).toFixed(3)} s | ` +
                        `${dom.nodes} | ${dom.rows} | ${(after.JSHeapUsedSize / 1048576).toFixed(1)} MB | ${frames} | ${redraws} | ${dom.mutations}`);
                } finally {
                    await context.close();
                }
            }
        }
    } finally {
        if (browser) await browser.close();
        fixture.server.closeAllConnections();
        await new Promise(resolve => fixture.server.close(resolve));
    }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    main().catch(error => { console.error(error); process.exitCode = 1; });
}
