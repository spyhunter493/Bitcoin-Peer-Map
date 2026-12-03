import assert from 'assert';
import http from 'http';
import net from 'net';
import path from 'path';
import { once } from 'events';
import { spawn } from 'child_process';
import test from 'node:test';
import { chromium } from 'playwright';
import assertPeerViews from './test_peer_views.js';
import assertPeerSearchExport from './test_peer_search_export.js';
import assertPeerBandwidth from './test_peer_bandwidth.js';
import assertPeerLifecycle from './test_peer_lifecycle.js';
import assertTableDom from './test_peer_table_dom.js';
import assertPeerAccuracy from './test_peer_accuracy.js';
import assertNarrowManagementDialogs from './test_narrow_management_dialogs.js';
import assertPeerActionGeometry from './test_peer_action_geometry.js';
import assertModules from './test_modules.js';
import assertMapGroups from './test_map_groups.js';
import assertMapInput from './test_map_input.js';
import assertDashboardPerformance from './test_dashboard_performance.js';
import assertGeoIPSettings from './test_geoip_settings.js';
import assertOutboundSettings from './test_outbound_settings.js';
import assertPeerPolicy from './test_peer_policy.js';
import assertMonitoring from './test_monitoring.js';
import assertOperatorWorkspace from './test_operator_workspace.js';
import assertOperatorInspector from './test_operator_inspector.js';
import assertRecovery from './test_recovery.js';
import assertSavedViews from './test_saved_views.js';
import assertPerformancePresets from './test_performance_presets.js';
import assertNodeServices from './test_node_services.js';
import assertNodeMetrics from './test_node_metrics.js';
import assertSharedDialogs from './test_shared_dialogs.js';
import assertSupport from './test_support.js';
import assertPrivateNodeComponents from './test_private_node_components.js';
import assertNavigation from './test_navigation.js';
import assertPrivateViewNavigation from './test_private_view_navigation.js';
import assertAdminAuthentication from './test_admin_auth.js';
import assertPersistentAuthentication from './test_persistent_auth.js';
import assertManagementFeedback from './test_management_feedback.js';
import assertNetworkExamples from './test_network_examples.js';
import assertTableSettings from './test_table_settings.js';
import assertKeyboardNavigation from './test_keyboard_navigation.js';
import assertDistributionCoverage from './test_distribution_coverage.js';
import assertDistributionLifecycle from './test_distribution_lifecycle.js';

const repoRoot = path.resolve(import.meta.dirname, '..');

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function freePort() {
    return new Promise((resolve, reject) => {
        const server = net.createServer();
        server.on('error', reject);
        server.listen(0, '127.0.0.1', () => {
            const address = server.address();
            server.close(() => resolve(address.port));
        });
    });
}

function requestStatus(url) {
    return new Promise(resolve => {
        const req = http.get(url, response => {
            response.resume();
            resolve(response.statusCode);
        });
        req.on('error', () => resolve(0));
        req.setTimeout(500, () => {
            req.destroy();
            resolve(0);
        });
    });
}

function startServer(port) {
    const env = Object.assign({}, process.env, {
        BPM_LAYOUT_TEST_PORT: String(port),
    });
    const child = spawn(process.execPath, ['tests/layout_server.ts'], {
        cwd: repoRoot,
        env,
        stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.output = '';
    child.stdout.on('data', chunk => { child.output += chunk.toString(); });
    child.stderr.on('data', chunk => { child.output += chunk.toString(); });
    return child;
}

async function waitForServer(baseUrl, child) {
    for (let attempt = 0; attempt < 100; attempt++) {
        if (child && child.exitCode !== null) {
            throw new Error(`layout server exited early:\n${child.output}`);
        }
        if (await requestStatus(`${baseUrl}/healthz`) === 200) return;
        await delay(100);
    }
    const output = child ? child.output : 'external layout server was not reachable';
    throw new Error(`layout server did not become ready:\n${output}`);
}

async function stopServer(child) {
    if (!child || child.exitCode !== null || child.signalCode !== null) return;
    const exited = once(child, 'exit');
    const deadline = setTimeout(() => child.kill('SIGKILL'), 3000).unref();
    child.kill('SIGTERM');
    try { await exited; }
    finally { clearTimeout(deadline); }
}

async function waitForDashboardReady(page) {
    await page.waitForFunction(() => {
        const asSegments = document.querySelectorAll('#as-donut .as-donut-segment');
        const privateDonut = document.getElementById('pn-mini-donut');
        const rows = document.querySelectorAll('#peer-tbody tr');
        return (
            asSegments.length > 0 &&
            privateDonut &&
            privateDonut.classList.contains('visible') &&
            privateDonut.offsetHeight > 0 &&
            rows.length >= 10
        );
    }, null, { timeout: 15000 });
    await page.waitForTimeout(700);
}

async function donutLayout(page) {
    return page.evaluate(() => {
        const container = document.getElementById('as-distribution-container');
        const panel = document.getElementById('peer-panel');
        const privateDonut = document.getElementById('pn-mini-donut');
        const containerRect = container.getBoundingClientRect();
        const panelRect = panel.getBoundingClientRect();
        const style = getComputedStyle(container);
        return {
            gap: panelRect.top - containerRect.bottom,
            scale: parseFloat(style.getPropertyValue('--as-donut-fit-scale')) || 1,
            containerBottom: containerRect.bottom,
            containerRight: containerRect.right,
            panelTop: panelRect.top,
            privateVisible: privateDonut.classList.contains('visible'),
            viewportWidth: window.innerWidth,
        };
    });
}

async function assertDonutFits(page, label) {
    await page.waitForFunction(() => {
        const container = document.getElementById('as-distribution-container');
        const panel = document.getElementById('peer-panel');
        if (!container || !panel) return false;
        const containerRect = container.getBoundingClientRect();
        const panelRect = panel.getBoundingClientRect();
        const moving = [...panel.getAnimations(), ...container.getAnimations()]
            .some(animation => animation.playState === 'running');
        return !moving && panelRect.top - containerRect.bottom >= 8;
    }, null, { timeout: 2500 }).catch(async error => {
        error.message += '\n' + label + ': ' + JSON.stringify(await donutLayout(page));
        throw error;
    });

    const layout = await donutLayout(page);
    assert.ok(layout.privateVisible, `${label}: private donut should be visible`);
    assert.ok(layout.scale <= 1, `${label}: scale should not exceed 1, got ${layout.scale}`);
    assert.ok(layout.gap >= 8, `${label}: donut/table gap too small: ${layout.gap}`);
    assert.ok(
        layout.containerRight <= layout.viewportWidth,
        `${label}: donut stack spills off the right edge: ${layout.containerRight}`
    );
}

async function applyTablePreferences(page) {
    await page.evaluate(() => document.getElementById('btn-table-settings').click());
    await page.waitForSelector('#table-settings-popup');
    await page.evaluate(() => {
        const rows = document.getElementById('tsp-rows');
        rows.value = '13';
        rows.dispatchEvent(new Event('input', { bubbles: true }));

        const opacity = document.getElementById('tsp-opacity');
        opacity.value = '35';
        opacity.dispatchEvent(new Event('input', { bubbles: true }));

        const latColumn = document.querySelector('input[data-col="lat"]');
        latColumn.checked = true;
        latColumn.dispatchEvent(new Event('change', { bubbles: true }));

        const antToggle = document.getElementById('tsp-antarctica');
        antToggle.checked = false;
        antToggle.dispatchEvent(new Event('change', { bubbles: true }));
    });
}

async function assertTablePreferencesRestored(page) {
    await page.evaluate(() => document.getElementById('btn-table-settings').click());
    await page.waitForSelector('#table-settings-popup');
    const restored = await page.evaluate(() => {
        const saved = JSON.parse(localStorage.getItem('bpm.peerTable.display'));
        return {
            rows: document.getElementById('tsp-rows').value,
            opacity: document.getElementById('tsp-opacity').value,
            latChecked: document.querySelector('input[data-col="lat"]').checked,
            antChecked: document.getElementById('tsp-antarctica').checked,
            savedRows: saved.maxPeerRows,
            savedOpacity: saved.panelOpacity,
            savedLat: saved.visibleColumns.includes('lat'),
            savedAntarctica: saved.showAntarcticaPeers,
        };
    });
    assert.deepStrictEqual(restored, {
        rows: '13',
        opacity: '35',
        latChecked: true,
        antChecked: false,
        savedRows: 13,
        savedOpacity: 35,
        savedLat: true,
        savedAntarctica: false,
    });
}

async function assertFetchedModalRequestIsolation(
    page,
    { routePattern, buttonId, bodyId, responseFor }
) {
    const tool = { 'btn-recent-blocks': 'blocks', 'btn-chain-tips': 'tips' }[buttonId];
    assert.ok(tool, 'the fetched long panel has a visible Node tools tab');
    const open = async () => {
        await page.locator('#workspace-nav button[data-workspace="tools"]').click();
        await page.locator(`button[data-node-tool="${tool}"]`).click();
    };
    const close = async () => {
        await page.keyboard.press('Escape');
        await page.locator(`#${bodyId}`).waitFor({ state: 'detached' });
        await page.waitForFunction(() => document.body.dataset.workspace === 'dashboard');
    };
    let requestNumber = 0;
    let firstRequestStarted;
    let secondRequestStarted;
    const firstStarted = new Promise(resolve => { firstRequestStarted = resolve; });
    const secondStarted = new Promise(resolve => { secondRequestStarted = resolve; });

    await page.route(routePattern, async route => {
        const current = ++requestNumber;
        if (current === 1) {
            firstRequestStarted();
            await delay(500);
        } else {
            secondRequestStarted();
            await delay(25);
        }
        await route.fulfill({
            contentType: 'application/json',
            body: JSON.stringify(responseFor(current)),
        }).catch(() => {}); // The deliberately closed first request is aborted.
    });

    await open();
    await firstStarted;
    await close();
    await open();
    await secondStarted;
    await page.waitForFunction(selector => (
        document.querySelector(selector)?.textContent === '2'
    ), `#${bodyId} .modal-summary-val`);
    await delay(550);

    const finalTip = await page.locator(`#${bodyId} .modal-summary-val`).first().textContent();
    assert.strictEqual(finalTip, '2', `an older response replaced ${bodyId}`);
    assert.strictEqual(requestNumber, 2);
    await close();
    await page.unroute(routePattern);
}

async function assertChainTipsModal(page) {
    await page.click('#btn-chain-tips');
    await page.waitForSelector('#chain-tips-body .chain-tip-status');

    const modal = await page.evaluate(() => ({
        labels: Array.from(
            document.querySelectorAll('#chain-tips-body .modal-summary-label'),
            element => element.textContent
        ),
        rows: document.querySelectorAll('#chain-tips-body .chain-tip-table tbody tr').length,
        role: document.querySelector('#chain-tips-modal [role="dialog"]')?.getAttribute('role'),
        ariaModal: document.querySelector('#chain-tips-modal [role="dialog"]')?.getAttribute('aria-modal'),
        labelledBy: document.querySelector('#chain-tips-modal [role="dialog"]')?.getAttribute('aria-labelledby'),
        titleId: document.querySelector('#chain-tips-modal .modal-title')?.id,
        closeLabel: document.getElementById('chain-tips-close')?.getAttribute('aria-label'),
        focusedId: document.activeElement?.id,
    }));
    assert.ok(modal.labels.includes('Latest Non-active Tip'));
    assert.strictEqual(modal.rows, 2);
    assert.strictEqual(modal.role, 'dialog');
    assert.strictEqual(modal.ariaModal, 'true');
    assert.strictEqual(modal.labelledBy, modal.titleId);
    assert.strictEqual(modal.closeLabel, 'Close Chain Tips');
    assert.strictEqual(modal.focusedId, 'chain-tips-close');
    const blockLinks = await page.locator('#chain-tips-body a.modal-link').evaluateAll(links => links.map(link => link.href));
    assert.ok(blockLinks.length > 0);
    assert.ok(blockLinks.every(url => url.startsWith('https://mempool.guide/block/')));

    await page.keyboard.press('Escape');
    await page.waitForSelector('#chain-tips-modal', { state: 'detached' });
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), 'btn-chain-tips');
}

async function assertPeerActionInteractions(page) {
    const disconnectRoute = '**/api/peer/disconnect';
    let disconnectBody = null;
    await page.route(disconnectRoute, async route => {
        disconnectBody = route.request().postDataJSON();
        await route.fulfill({
            contentType: 'application/json',
            body: JSON.stringify({ success: true }),
        });
    });

    const actionButton = page.locator('#peer-tbody .peer-action-btn[data-action="disconnect"]').first();
    await actionButton.focus();
    await actionButton.click();
    await page.waitForSelector('#disconnect-dialog');
    const dialog = await page.evaluate(() => ({
        role: document.querySelector('#disconnect-dialog [role="dialog"]')?.getAttribute('role'),
        ariaModal: document.querySelector('#disconnect-dialog [role="dialog"]')?.getAttribute('aria-modal'),
        ariaLabel: document.querySelector('#disconnect-dialog [role="dialog"]')?.getAttribute('aria-label'),
        focusedChoice: document.activeElement?.dataset.choice,
    }));
    assert.strictEqual(dialog.role, 'dialog');
    assert.strictEqual(dialog.ariaModal, 'true');
    assert.ok(dialog.ariaLabel.startsWith('Disconnect peer '));
    assert.strictEqual(dialog.focusedChoice, 'disconnect');

    await page.keyboard.press('Shift+Tab');
    assert.strictEqual(
        await page.evaluate(() => document.activeElement?.dataset.choice),
        'cancel'
    );
    await page.keyboard.press('Tab');
    assert.strictEqual(
        await page.evaluate(() => document.activeElement?.dataset.choice),
        'disconnect'
    );

    await page.keyboard.press('Escape');
    await page.waitForSelector('#disconnect-dialog', { state: 'detached' });
    assert.strictEqual(
        await page.evaluate(() => document.activeElement?.dataset.action),
        'disconnect'
    );

    await actionButton.click();
    await page.click('#disconnect-dialog [data-choice="disconnect"]');
    await page.waitForSelector('#action-notification[role="status"]');
    assert.strictEqual(disconnectBody.peer_id > 0, true);
    assert.match(
        await page.locator('#action-notification').textContent(),
        /^Disconnected peer /,
    );
    await page.unroute(disconnectRoute);

    const bansRoute = '**/api/bans';
    await page.route(bansRoute, route => route.fulfill({
        contentType: 'application/json',
        body: JSON.stringify({ success: true, bans: [] }),
    }));
    await page.click('#btn-bans');
    await page.waitForSelector('#ban-modal .ban-list-empty');
    const banModal = await page.evaluate(() => ({
        role: document.querySelector('#ban-modal [role="dialog"]')?.getAttribute('role'),
        ariaModal: document.querySelector('#ban-modal [role="dialog"]')?.getAttribute('aria-modal'),
        focusedId: document.activeElement?.id,
    }));
    assert.strictEqual(banModal.role, 'dialog');
    assert.strictEqual(banModal.ariaModal, 'true');
    assert.strictEqual(banModal.focusedId, 'ban-modal-close');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#ban-modal', { state: 'detached' });
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), 'btn-bans');
    await page.unroute(bansRoute);
}

async function assertDistributionPeerDetailInteractions(page) {
    const peerId = await page.evaluate(() => {
        const rows = Array.from(document.querySelectorAll('#peer-tbody tr[data-id]'));
        const publicRow = rows.find(row => !['onion', 'i2p', 'cjdns'].includes(row.dataset.net));
        if (!publicRow) throw new Error('No public peer row available for peer-detail test');
        publicRow.click();
        return Number(publicRow.dataset.id);
    });
    await page.waitForSelector('.peer-detail-popup.visible');

    const popup = await page.evaluate(() => {
        const element = document.querySelector('.peer-detail-popup');
        return {
            role: element?.getAttribute('role'),
            ariaModal: element?.getAttribute('aria-modal'),
            labelledBy: element?.getAttribute('aria-labelledby'),
            titleId: element?.querySelector('.peer-popup-name')?.id,
            closeLabel: element?.querySelector('.peer-popup-close')?.getAttribute('aria-label'),
            focusedClass: document.activeElement?.className,
            disconnectIsButton: element?.querySelector('.peer-popup-disconnect')?.tagName,
        };
    });
    assert.deepStrictEqual(popup, {
        role: 'dialog',
        ariaModal: 'false',
        labelledBy: 'peer-popup-title',
        titleId: 'peer-popup-title',
        closeLabel: 'Close peer details',
        focusedClass: 'peer-popup-close',
        disconnectIsButton: 'BUTTON',
    });
    assert.strictEqual(
        await page.locator('.peer-popup-name').textContent(),
        `Peer #${peerId}`
    );

    await page.click('.peer-detail-popup .peer-popup-disconnect');
    await page.waitForSelector('#disconnect-dialog');
    assert.strictEqual(
        await page.evaluate(() => document.activeElement?.dataset.choice),
        'disconnect'
    );

    await page.keyboard.press('Escape');
    await page.waitForSelector('#disconnect-dialog', { state: 'detached' });
    assert.strictEqual(
        await page.evaluate(() => document.activeElement?.classList.contains('peer-popup-disconnect')),
        true
    );
    assert.strictEqual(await page.locator('.peer-detail-popup').count(), 1);

    await page.keyboard.press('Escape');
    await page.waitForSelector('.peer-detail-popup', { state: 'detached' });
}

async function assertDistributionNetworkPanelInteractions(page) {
    await page.click('.fd-net-chip[data-net="ipv4"]');
    await page.waitForFunction(() => {
        const panel = document.getElementById('as-detail-panel');
        return panel?.classList.contains('visible') &&
            panel.querySelector('.as-detail-asn')?.textContent.includes('IPv4');
    });

    const panel = await page.evaluate(() => {
        const element = document.getElementById('as-detail-panel');
        const firstRow = element.querySelector('.as-summary-row');
        return {
            heading: element.querySelector('.as-detail-asn')?.textContent.trim(),
            peerCount: element.querySelector('.as-detail-org')?.textContent.trim(),
            sections: Array.from(
                element.querySelectorAll('.modal-section-title'),
                section => section.textContent.trim()
            ),
            rowRole: firstRow?.getAttribute('role'),
            rowTabIndex: firstRow?.getAttribute('tabindex'),
        };
    });
    assert.strictEqual(panel.heading, 'IPv4 Network');
    assert.match(panel.peerCount, /^\d+ peers? connected$/);
    assert.deepStrictEqual(panel.sections, [
        'Stats',
        'IPv4 Connections by Provider',
        'Hosting',
        'Countries',
        'Software',
        'Services',
    ]);
    assert.strictEqual(panel.rowRole, null);
    assert.strictEqual(panel.rowTabIndex, null);
    assert.strictEqual(await page.locator('#as-detail-panel .as-summary-row').first().evaluate(row => row.tagName), 'BUTTON');

    const firstRow = page.locator('#as-detail-panel .as-summary-row').first();
    await firstRow.focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('#as-sub-tooltip', { state: 'visible' });
    assert.strictEqual(await firstRow.evaluate(row => row.classList.contains('sub-filter-active')), true);

    await page.keyboard.press('Escape');
    await page.waitForFunction(() => (
        document.getElementById('as-sub-tooltip')?.style.display === 'none'
    ));
    assert.strictEqual(await firstRow.evaluate(row => row.classList.contains('sub-filter-active')), false);

    await page.keyboard.press('Escape');
    await page.waitForSelector('#as-detail-panel .as-detail-asn.as-summary-title');
}

async function assertAdvancedDisplaySettings(page) {
    await page.click('#topbar-gear');
    await page.waitForSelector('#display-settings-popup');
    await page.click('#dsp-advanced-btn');
    await page.waitForSelector('#adv-panel');

    const panel = await page.evaluate(() => ({
        role: document.getElementById('adv-panel')?.getAttribute('role'),
        ariaModal: document.getElementById('adv-panel')?.getAttribute('aria-modal'),
        labelledBy: document.getElementById('adv-panel')?.getAttribute('aria-labelledby'),
        titleId: document.querySelector('#adv-panel .adv-titlebar-text')?.id,
        closeLabel: document.getElementById('adv-close')?.getAttribute('aria-label'),
        focusedId: document.activeElement?.id,
        shimmerLabel: document.getElementById('adv-shimmer')?.getAttribute('aria-label'),
    }));
    assert.deepStrictEqual(panel, {
        role: 'dialog',
        ariaModal: 'false',
        labelledBy: 'adv-panel-title',
        titleId: 'adv-panel-title',
        closeLabel: 'Close Advanced Display',
        focusedId: 'adv-close',
        shimmerLabel: 'Shimmer',
    });

    await page.evaluate(() => {
        const slider = document.getElementById('adv-shimmer');
        slider.value = '0.42';
        slider.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await page.keyboard.press('Escape');
    await page.waitForSelector('#adv-panel', { state: 'detached' });
    assert.strictEqual(await page.evaluate(() => document.activeElement?.id), 'topbar-gear');

    await page.click('#topbar-gear');
    await page.click('#dsp-advanced-btn');
    await page.waitForSelector('#adv-panel');
    assert.strictEqual(await page.locator('#adv-shimmer').inputValue(), '0.42');
    await page.keyboard.press('Escape');
}

async function pollPeers(page) {
    const response = page.waitForResponse(response => response.url().includes('/api/peers?include_status=true'));
    await page.evaluate(() => window.testPeerPoll());
    await response;
    await page.waitForTimeout(100);
}

async function assertDistributionSummaryInteractions(page) {
    await page.waitForSelector('#as-detail-panel .as-detail-asn.as-summary-title');
    const category = page.locator('#as-detail-panel .as-summary-row[data-cat-label="IPv4"]');
    await category.hover();
    await page.waitForSelector('#as-sub-tooltip .as-provider-row');
    assert.strictEqual(await category.evaluate(row => row.classList.contains('sub-filter-active')), false);
    await page.mouse.move(10, 10);
    await page.waitForSelector('#as-sub-tooltip', { state: 'hidden' });

    await category.focus();
    await page.keyboard.press('Space');
    await page.waitForSelector('#as-sub-tooltip .as-provider-row');
    const provider = page.locator('#as-sub-tooltip .as-provider-peer-list').first();
    await provider.click();
    await page.waitForSelector('#as-sub-sub-tooltip .as-sub-tt-id-link');

    // Polling must preserve the actual pinned DOM and its source row for toggling.
    await page.evaluate(() => {
        const body = document.querySelector('#as-detail-panel .as-detail-body');
        const row = body.querySelector('[data-cat-label="IPv4"]');
        const tip = document.getElementById('as-sub-tooltip');
        const peerLink = document.querySelector('#as-sub-sub-tooltip .as-sub-tt-id-link');
        const peerId = Number(peerLink.dataset.peerId);
        const scrollTop = body.scrollTop;
        window.testPinnedElements = { body, row, tip, peerLink, peerId, scrollTop };
    });
    await pollPeers(page);
    const preserved = await page.evaluate(() => {
        const { body, row, tip, peerLink, peerId, scrollTop } = window.testPinnedElements;
        return {
            rowPreserved: row === body.querySelector('[data-cat-label="IPv4"]'),
            providerPreserved: tip.querySelector('.as-provider-row-selected') !== null,
            peerPreserved: peerLink === document.querySelector('#as-sub-sub-tooltip .as-sub-tt-id-link'),
            scrollPreserved: scrollTop === body.scrollTop,
            peerId,
        };
    });
    assert.strictEqual(preserved.rowPreserved, true);
    assert.strictEqual(preserved.providerPreserved, true);
    assert.strictEqual(preserved.peerPreserved, true);
    assert.strictEqual(preserved.scrollPreserved, true);

    await page.locator('#as-sub-sub-tooltip .as-sub-tt-id-link').first().click();
    await page.waitForSelector('.peer-detail-popup.visible');
    assert.strictEqual(await page.locator('.peer-popup-name').textContent(), `Peer #${preserved.peerId}`);
    await page.keyboard.press('Escape');
    await page.waitForSelector('.peer-detail-popup', { state: 'detached' });
    await page.keyboard.press('Escape');
    await page.waitForSelector('#as-sub-sub-tooltip', { state: 'hidden' });
    assert.strictEqual(await page.locator('#as-sub-tooltip').isVisible(), true);
    await category.click();
    await page.waitForSelector('#as-sub-tooltip', { state: 'hidden' });
    assert.strictEqual(await category.evaluate(row => row.classList.contains('sub-filter-active')), false);

    // Connections, outbound subtypes, and the Others bucket use distinct drill-down paths.
    for (const selector of ['.as-conn-prov-row', '.as-conn-out-row', '.as-conn-dir-row', '.as-conn-others-row']) {
        const row = page.locator('#as-detail-panel ' + selector).first();
        await row.click();
        await page.waitForSelector('#as-sub-tooltip', { state: 'visible' });
        if (selector === '.as-conn-others-row') {
            await page.locator('#as-sub-tooltip').locator('.as-provider-peer-list, button.as-provider-row').first().click();
            await page.waitForSelector('#as-sub-sub-tooltip', { state: 'visible' });
            await page.keyboard.press('Escape');
        } else {
            assert.ok(await page.locator('#as-sub-tooltip .as-sub-tt-id-link').count() > 0);
        }
        await page.keyboard.press('Escape');
        await page.waitForSelector('#as-sub-tooltip', { state: 'hidden' });
    }

    // All three insight formats must remain interactive after moving into their own module.
    for (const selector of ['.as-stable-link', '.as-fastest-link', '.as-data-providers-link[data-field="bytessent"]', '.as-data-providers-link[data-field="bytesrecv"]']) {
        await page.locator('#as-detail-panel ' + selector).click();
        await page.waitForSelector('#as-sub-tooltip', { state: 'visible' });
        if (selector !== '.as-stable-link') {
            await page.locator('#as-sub-tooltip').locator('.as-provider-peer-list, button.as-provider-row').first().click();
            await page.waitForSelector('#as-sub-sub-tooltip .as-sub-tt-rank');
            await pollPeers(page);
            assert.strictEqual(await page.locator('#as-sub-sub-tooltip').isVisible(), true);
            await page.keyboard.press('Escape');
        }
        await page.keyboard.press('Escape');
        await page.waitForSelector('#as-sub-tooltip', { state: 'hidden' });
    }

    // Provider navigation returns to summary, whose scroll position survives polling.
    await page.locator('#as-detail-panel .as-detail-body .as-all-providers-link').click();
    await page.locator('#as-sub-tooltip .as-provider-click').first().click();
    await page.waitForSelector('#as-detail-panel .as-detail-asn:not(.as-summary-title)');
    await page.locator('#as-detail-panel .as-detail-back').click();
    await page.waitForSelector('#as-detail-panel .as-detail-asn.as-summary-title');
    const summaryScroll = await page.locator('#as-detail-panel .as-detail-body').evaluate(body => {
        body.scrollTop = 100;
        const scrollTop = body.scrollTop;
        return scrollTop;
    });
    await pollPeers(page);
    assert.strictEqual(await page.locator('#as-detail-panel .as-detail-body').evaluate(body => body.scrollTop), summaryScroll);

    await page.locator('.as-lens-btn[data-lens="country"]').click();
    await page.waitForSelector('#as-detail-panel .as-country-summary-row');
    assert.match(await page.locator('#as-detail-panel .as-detail-asn').textContent(), /PEER COUNTRY/);
    await page.locator('#as-detail-panel .as-country-summary-row').first().click();
    await page.waitForSelector('#as-detail-panel .as-detail-asn:not(.as-summary-title)');
    await page.locator('#as-detail-panel .as-detail-back').click();
    await page.waitForSelector('#as-detail-panel .as-country-summary-row');
    await page.locator('.as-lens-btn[data-lens="provider"]').click();
    await page.waitForSelector('#as-detail-panel .as-summary-row');
}

async function assertPeerControlsResponsive(browser, baseUrl) {
    const context = await browser.newContext({ viewport: { width: 3840, height: 728 } });
    await context.addInitScript(() => {
        localStorage.setItem('bpm.antarcticaDisclaimerSeen', 'true');
    });
    const page = await context.newPage();
    try {
        await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
        await waitForDashboardReady(page);
        // A full node's three-digit totals must fit the compact desktop row too.
        await page.evaluate(() => {
            const counts = { all: 125, ipv4: 88, ipv6: 1, tor: 2, i2p: 34, cjdns: 0 };
            for (const [network, count] of Object.entries(counts)) {
                document.getElementById(`bc-${network}`).textContent = String(count);
            }
            document.getElementById('peer-match-count').textContent = '125 of 125 peers';
        });
        const searchWidths = new Map();
        for (const width of [3840, 2048, 1920, 1440, 1366, 1280]) {
            await page.setViewportSize({ width, height: 728 });
            const layout = await page.evaluate(() => {
                const row = document.querySelector('.handle-row1');
                const rect = selector => document.querySelector(selector).getBoundingClientRect();
                const filters = rect('.peer-toolbar-filters');
                const search = rect('#peer-search');
                const actions = rect('.peer-toolbar-actions');
                return {
                    clientWidth: row.clientWidth, scrollWidth: row.scrollWidth,
                    filtersRight: filters.right, filtersCenter: filters.y + filters.height / 2,
                    searchLeft: search.left, searchRight: search.right, searchWidth: search.width,
                    searchCenter: search.y + search.height / 2,
                    actionsLeft: actions.left, actionsCenter: actions.y + actions.height / 2,
                    lastRight: rect('#btn-table-settings').right,
                };
            });
            assert.ok(layout.scrollWidth <= layout.clientWidth, `${width}px peer toolbar must not overflow`);
            assert.ok(Math.abs(layout.filtersCenter - layout.searchCenter) < 1 &&
                Math.abs(layout.actionsCenter - layout.searchCenter) < 1,
                `${width}px filters, search and actions must share one row`);
            assert.ok(layout.searchLeft > layout.filtersRight && layout.searchRight < layout.actionsLeft,
                `${width}px search must stay between the filters and Connect Peer`);
            assert.ok(layout.searchWidth >= 86, `${width}px search must retain usable input space`);
            assert.ok(layout.lastRight <= width, `${width}px final toolbar action must stay visible`);
            searchWidths.set(width, layout.searchWidth);
        }
        assert.ok(searchWidths.get(1440) < searchWidths.get(1920) &&
            searchWidths.get(1280) < searchWidths.get(1366), 'the middle search must shrink with the panel');

        async function assertNarrowPanel(label) {
            const layout = await page.evaluate(() => {
                const panel = document.getElementById('peer-panel').getBoundingClientRect();
                const row = document.querySelector('.handle-row1');
                const actions = document.querySelector('.peer-toolbar-actions');
                actions.scrollLeft = actions.scrollWidth;
                const last = document.getElementById('btn-table-settings').getBoundingClientRect();
                const search = document.getElementById('peer-search').getBoundingClientRect();
                return {
                    clientWidth: row.clientWidth, scrollWidth: row.scrollWidth,
                    overflowX: getComputedStyle(actions).overflowX,
                    lastRight: last.right, panelLeft: panel.left, panelRight: panel.right,
                    searchLeft: search.left, searchRight: search.right,
                };
            });
            assert.ok(layout.scrollWidth <= layout.clientWidth, `${label} peer toolbar must not overflow`);
            assert.strictEqual(layout.overflowX, 'auto');
            assert.ok(layout.lastRight <= layout.panelRight, `${label} final action must be reachable by scrolling`);
            assert.ok(layout.searchLeft >= layout.panelLeft && layout.searchRight <= layout.panelRight,
                `${label} search must remain visible while actions are scrolled`);
        }
        for (const width of [1080, 768, 720, 375]) {
            await page.setViewportSize({ width, height: 728 });
            await assertNarrowPanel(`${width}px`);
        }
        await page.setViewportSize({ width: 1920, height: 728 });
        await page.evaluate(() => { document.getElementById('peer-panel').style.right = '820px'; });
        await page.waitForFunction(() => Math.abs(document.getElementById('peer-panel').getBoundingClientRect().width - 1100) < 1);
        await assertNarrowPanel('1100px panel beside details');
    } finally {
        await context.close();
    }
}

async function assertPeerRefreshReliability(browser, baseUrl) {
    const context = await browser.newContext({ viewport: { width: 1638, height: 728 } });
    await context.addInitScript(() => {
        localStorage.setItem('bpm.antarcticaDisclaimerSeen', 'true');
        const original = window.setInterval;
        window.setInterval = (handler, interval, ...args) =>
            original(handler, interval === 10000 ? 100 : interval, ...args);
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const response = await page.request.get(`${baseUrl}/api/peers?include_status=true`);
    const seed = await response.json();
    let phase = 'live';
    await page.route('**/api/peers?include_status=true', route => {
        if (phase === 'dashboard-down') {
            return route.fulfill({ status: 503, json: { detail: 'Unavailable' } });
        }
        return route.fulfill({ json: {
            peers: phase === 'empty' ? [] : seed.peers,
            status: {
                ...seed.status,
                connected: phase !== 'node-down',
                age_seconds: phase === 'node-down' ? 120 : 0,
                last_success_at: phase === 'empty' ? seed.status.last_success_at + 10 : seed.status.last_success_at,
            },
        } });
    });
    try {
        await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
        await waitForDashboardReady(page);
        await page.waitForSelector('#status-dot[data-state="live"]');
        const peerCount = await page.locator('#peer-tbody tr').count();
        phase = 'node-down';
        await page.waitForSelector('#status-dot[data-state="node-unavailable"]');
        assert.strictEqual(await page.locator('#peer-tbody tr').count(), peerCount);
        assert.match(await page.locator('#status-dot').getAttribute('title'), /Showing the last successful peer snapshot/);
        await page.locator('#peer-tbody tr').first().evaluate(row => { row.dataset.preserved = 'yes'; });
        phase = 'dashboard-down';
        await page.waitForSelector('#status-dot[data-state="dashboard-unavailable"]');
        assert.strictEqual(await page.locator('#peer-tbody tr').first().getAttribute('data-preserved'), 'yes');
        assert.match(await page.locator('#status-dot').getAttribute('title'), /Last successful peer snapshot:/);
        phase = 'empty';
        await page.waitForSelector('#status-dot[data-state="live"]');
        await page.waitForFunction(() => document.querySelectorAll('#peer-tbody tr').length === 0);
        assert.strictEqual(await page.locator('#status-dot').evaluate(dot => dot.classList.contains('online')), true);
        assert.match(await page.locator('#status-dot').getAttribute('title'), /Connection status/);
        assert.equal(await page.locator('#status-dot').getAttribute('aria-label'), 'Peer data: Live');
        assert.deepStrictEqual(errors, []);
    } finally {
        await context.close();
    }
}

async function assertDashboardLifecycle(browser, baseUrl) {
    const context = await browser.newContext({
        viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce',
    });
    await context.addInitScript(() => {
        localStorage.setItem('bpm.antarcticaDisclaimerSeen', 'true');
        window.testDashboardHidden = false;
        Object.defineProperty(document, 'hidden', {
            configurable: true, get: () => window.testDashboardHidden,
        });
        window.testDashboardIntervals = new Map();
        const originalSetInterval = window.setInterval.bind(window);
        const originalClearInterval = window.clearInterval.bind(window);
        window.setInterval = (callback, interval, ...args) => {
            const id = originalSetInterval(callback, interval, ...args);
            window.testDashboardIntervals.set(id, interval);
            return id;
        };
        window.clearInterval = id => {
            window.testDashboardIntervals.delete(id);
            originalClearInterval(id);
        };
    });
    const page = await context.newPage();
    const errors = [];
    const requests = { peers: 0, info: 0, price: 0, stats: 0, stream: 0 };
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => {
        const pathname = new URL(request.url()).pathname;
        if (pathname === '/api/peers') requests.peers++;
        if (pathname === '/api/info') requests.info++;
        if (pathname === '/api/price') requests.price++;
        if (pathname === '/api/stats') requests.stats++;
        if (pathname === '/api/stream/system') requests.stream++;
    });
    try {
        await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
        await waitForDashboardReady(page);
        const motion = await page.evaluate(() => ({
            requested: matchMedia('(prefers-reduced-motion: reduce)').matches,
            animation: getComputedStyle(document.getElementById('status-dot')).animationName,
        }));
        assert.deepStrictEqual(motion, { requested: true, animation: 'none' });

        await page.evaluate(() => {
            window.testDashboardHidden = true;
            document.dispatchEvent(new Event('visibilitychange'));
        });
        const hiddenIntervals = await page.evaluate(() => Array.from(window.testDashboardIntervals.values()));
        assert.strictEqual(hiddenIntervals.filter(interval => interval === 60000).length, 2);
        assert.ok(!hiddenIntervals.includes(10000) && !hiddenIntervals.includes(15000) &&
            !hiddenIntervals.includes(30000));

        await page.route('**/api/info', async route => {
            await delay(400);
            await route.continue();
        });
        const before = { ...requests };
        await page.evaluate(() => {
            window.testDashboardHidden = false;
            for (let i = 0; i < 3; i++) document.dispatchEvent(new Event('visibilitychange'));
        });
        await page.waitForTimeout(650);
        assert.ok(requests.peers > before.peers && requests.info > before.info);
        assert.strictEqual(requests.info, before.info + 1, 'node-info requests should not overlap');
        assert.strictEqual(requests.price, 0, 'price requests are removed');
        assert.strictEqual(requests.stats, 0, 'node metrics use the node-info poll');
        assert.strictEqual(requests.stream, 0, 'the dashboard does not open a system stream');
        const visibleIntervals = await page.evaluate(() => Array.from(window.testDashboardIntervals.values()));
        assert.ok(visibleIntervals.includes(10000) && visibleIntervals.includes(15000));
        assert.ok(!visibleIntervals.includes(30000), 'the separate system-metrics poll is removed');

        const segment = page.locator('#as-donut .as-donut-segment').first();
        await segment.click();
        const settledPath = await segment.getAttribute('d');
        await page.waitForTimeout(100);
        assert.strictEqual(await segment.getAttribute('d'), settledPath,
            'reduced-motion donut should settle without animated frames');
        assert.deepStrictEqual(errors, []);
    } finally {
        await context.close();
    }
}

async function assertDashboardInteractions(browser, baseUrl) {
    const context = await browser.newContext({
        viewport: { width: 1638, height: 728 },
        deviceScaleFactor: 1.25,
    });
    await context.addInitScript(() => {
        localStorage.setItem('bpm.antarcticaDisclaimerSeen', 'true');
        const original = window.setInterval.bind(window);
        window.setInterval = (handler, interval, ...args) => {
            if (interval === 10000) {
                window.testPeerPoll = handler;
                return original(handler, 3600000, ...args);
            }
            return original(handler, interval, ...args);
        };
    });
    try {
        const page = await context.newPage();
        const pageErrors = [];
        page.on('pageerror', error => pageErrors.push(error.stack || error.message));

        await page.goto(baseUrl, { waitUntil: 'domcontentloaded' });
        await waitForDashboardReady(page);
        await assertDonutFits(page, 'initial render');
        await assertFetchedModalRequestIsolation(page, {
            routePattern: '**/api/blocks/recent?limit=25',
            buttonId: 'btn-recent-blocks',
            closeId: 'recent-blocks-close',
            bodyId: 'recent-blocks-body',
            responseFor: current => ({
                success: true,
                summary: { chain: 'main', tip_height: current, count: 0 },
                blocks: [],
                error: null,
            }),
        });
        await assertFetchedModalRequestIsolation(page, {
            routePattern: '**/api/chain-tips',
            buttonId: 'btn-chain-tips',
            closeId: 'chain-tips-close',
            bodyId: 'chain-tips-body',
            responseFor: current => ({
                success: true,
                summary: { chain: 'main', best_height: current, total: 0 },
                tips: [],
                error: null,
            }),
        });
        await assertChainTipsModal(page);
        await assertDistributionNetworkPanelInteractions(page);
        await assertDistributionSummaryInteractions(page);
        await assertDistributionPeerDetailInteractions(page);
        await assertPeerActionInteractions(page);
        await assertAdvancedDisplaySettings(page);

        await applyTablePreferences(page);
        await assertDonutFits(page, 'after row-count change');
        await page.keyboard.press('Escape');
        await page.locator('#topbar-gear').click();
        await page.locator('#dsp-donut-legends').focus();
        await page.keyboard.press('Space');
        await page.keyboard.press('Escape');
        await page.locator('#as-legend .as-legend-item').first().focus();
        assert.equal(await page.locator('#as-legend .as-legend-item').first().evaluate(button => button === document.activeElement), true);
        await assertDonutFits(page, 'with keyboard legend controls revealed');

        await page.reload({ waitUntil: 'domcontentloaded' });
        await waitForDashboardReady(page);
        await assertTablePreferencesRestored(page);
        assert.deepStrictEqual(pageErrors, []);
    } finally {
        await context.close();
    }
}

const workers = Number(process.env.BPM_LAYOUT_TEST_WORKERS ?? 2);
if (!Number.isInteger(workers) || workers < 1 || workers > 8) {
    throw new Error('BPM_LAYOUT_TEST_WORKERS must be an integer between 1 and 8');
}
const shard = process.env.BPM_LAYOUT_TEST_SHARD ?? '1/1';
if (!/^[1-8]\/[1-8]$/.test(shard)) {
    throw new Error('BPM_LAYOUT_TEST_SHARD must be INDEX/TOTAL with integers between 1 and 8');
}
const [shardIndex, shardTotal] = shard.split('/').map(Number);
if (shardIndex > shardTotal) {
    throw new Error('BPM_LAYOUT_TEST_SHARD index must not exceed its total');
}

const suites = [
    ['dashboard interactions and layout', assertDashboardInteractions],
    ['responsive peer controls', assertPeerControlsResponsive],
    ['table settings and Antarctic visibility', assertTableSettings],
    ['peer refresh reliability', assertPeerRefreshReliability],
    ['peer views and safe rendering', assertPeerViews],
    ['peer search and export', assertPeerSearchExport],
    ['per-peer bandwidth rates', assertPeerBandwidth],
    ['peer lifecycle', assertPeerLifecycle],
    ['peer table DOM updates', assertTableDom],
    ['peer accuracy and coordinate sorting', assertPeerAccuracy],
    ['narrow management dialogs', assertNarrowManagementDialogs],
    ['peer action pointer geometry', assertPeerActionGeometry],
    ['dashboard polling and reduced motion', assertDashboardLifecycle],
    ['GeoIP settings', assertGeoIPSettings],
    ['optional outbound settings', assertOutboundSettings],
    ['inbound policy controls', assertPeerPolicy],
    ['administrator monitoring and history', assertMonitoring],
    ['operator full-page workspace and investigation', assertOperatorWorkspace],
    ['operator inspector identity and private lifecycle', assertOperatorInspector],
    ['backup and browser display recovery controls', assertRecovery],
    ['shared saved views and policy annotations', assertSavedViews],
    ['performance presets and static rendering', assertPerformancePresets],
    ['distribution coverage', assertDistributionCoverage],
    ['distribution controller lifecycle', assertDistributionLifecycle],
    ['node services', assertNodeServices],
    ['RPC node metrics', assertNodeMetrics],
    ['shared accessible dialogs', assertSharedDialogs],
    ['private and node component lifecycle', assertPrivateNodeComponents],
    ['revisioned modules', assertModules],
    ['map groups', assertMapGroups],
    ['map pan, zoom, touch, and canvas rendering', assertMapInput],
    ['large peer tables and static map rendering', assertDashboardPerformance],
    ['tooltip refresh and navigation', assertNavigation],
    ['private view navigation', assertPrivateViewNavigation],
    ['keyboard exploration', assertKeyboardNavigation],
    ['admin authentication', assertAdminAuthentication],
    ['persistent authentication', assertPersistentAuthentication],
    ['management feedback', assertManagementFeedback],
    ['network connection examples', assertNetworkExamples],
    ['Support dialog and responsive entry points', assertSupport],
];

// Assign every suite to exactly one shard before applying a focused-run filter.
const selected = suites.filter(([name], index) =>
    index % shardTotal === shardIndex - 1 &&
    (!process.env.BPM_LAYOUT_TEST_FILTER || name.includes(process.env.BPM_LAYOUT_TEST_FILTER)));
assert.ok(selected.length, 'Layout shard and filter must select at least one suite');

await test('browser layout regressions', { concurrency: workers }, async t => {
    const externalBaseUrl = process.env.BPM_LAYOUT_TEST_BASE_URL;
    const port = externalBaseUrl ? null : await freePort();
    const baseUrl = externalBaseUrl || `http://127.0.0.1:${port}`;
    const server = externalBaseUrl ? null : startServer(port);
    let browser;
    t.after(async () => {
        try { if (browser) await browser.close(); }
        finally { await stopServer(server); }
    });

    await waitForServer(baseUrl, server);
    browser = await chromium.launch();
    // Each suite owns its browser context; interactions on a shared page remain serial.
    await Promise.all(selected.map(([name, run]) => t.test(name, { timeout: 120000 }, () => run(browser, baseUrl))));
});
