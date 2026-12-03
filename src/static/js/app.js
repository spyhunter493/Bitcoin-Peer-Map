import { create as createAdminAuthentication } from './core/admin-auth.js';
import { create as createViewingAuthentication } from './core/viewer-auth.js';
import * as support from './core/support.js';
import { create as createWalletTicker } from './wallets/ticker.js';
import { create as createInboundPolicy } from './peers/policy.js';
import { create as createMonitoring } from './monitoring/controller.js';
import { init as initPerformance } from './core/performance.js';
import { create as createSavedViews } from './peers/saved-views.js';
import { create as createWorkspace } from './workspace/controller.js';
import { create as createInspector } from './workspace/inspector.js';
import { getAdminJson } from './core/api.js';
import { create as createRecovery } from './workspace/recovery.js';

initPerformance();
support.init();
const management = createAdminAuthentication();
management.init();
const recovery = createRecovery({ management });
/** @type {ReturnType<typeof import('./map/controller.js').create> | null} */
let dashboard = null;
const workspace = createWorkspace({ management,
    onChange: section => dashboard?.setVisible(section === 'dashboard'),
    onRecovery: host => { if (host) recovery.mount(host); else recovery.unmount(); },
});
const inspector = createInspector({ management, workspace, getPeer: id => dashboard?.getPeer(id) });
const walletTicker = createWalletTicker({ management });
walletTicker.init();
const inboundPolicy = createInboundPolicy({ management });
inboundPolicy.init();
const monitoring = createMonitoring({ management });
monitoring.init();
const savedViews = createSavedViews({ management,
    capturePeers: () => dashboard?.captureView() ?? null,
    applyPeers: state => {
        if (!dashboard) throw new Error('The peer dashboard is unavailable.');
        return dashboard.applyView(state);
    },
    capturePolicy: () => inboundPolicy.captureView(),
    applyPolicy: state => inboundPolicy.applyView(state),
});
savedViews.init();
let generation = 0;
document.addEventListener('bpm:inspect-disconnect', event => {
    const peer = /** @type {CustomEvent<{peer:import('./types').Peer}>} */(event).detail.peer;
    const current = dashboard?.getPeer(peer.id);
    if (current && current.addr === peer.addr && current.conntime === peer.conntime && current.session_id === peer.session_id) dashboard?.requestDisconnect(peer.id, peer.network);
});
document.addEventListener('bpm:inspect-peer', event => {
    const detail = /** @type {CustomEvent<{peer_id:number;address:string;origin?:string}>} */(event).detail;
    const peer = dashboard?.getPeer(detail.peer_id);
    if (peer && peer.addr === detail.address) inspector.open({ peer, origin: detail.origin || 'policy' });
});
document.addEventListener('bpm:inspect-connection', async event => {
    const detail = /** @type {CustomEvent<{connection_id:string}>} */(event).detail;
    const current = generation, signal = management.getState().signal;
    try {
        const connection = await /** @type {Promise<import('../../server/monitoring/types').HistoryConnection>} */(getAdminJson(`/api/history/connection?connection_id=${encodeURIComponent(detail.connection_id)}`, { signal }, 15000));
        if (current === generation && !signal.aborted) inspector.open({ connection, origin: workspace.getSection(), tab: 'timeline' });
    } catch { /* The originating view retains its content on a failed historical lookup. */ }
});
const viewing = createViewingAuthentication({
    onAccess(access, elapsedMs) { management.restore(access, elapsedMs); },
    onSignOut(phase) { management.signOutViewing(phase); },
    async onAuthorized() {
        const current = ++generation;
        const { create } = await import('./map/controller.js');
        if (current !== generation) return;
        dashboard = create({ onInspectPeer: (peer, origin) => inspector.open({ peer, origin: String(origin || 'peers') }) });
        dashboard.start();
        workspace.setViewing(true);
        dashboard.setVisible(workspace.getSection() === 'dashboard');
    },
    onLock() {
        generation++;
        support.close();
        inspector.clear();
        workspace.setViewing(false);
        recovery.unmount();
        management.reset();
        inboundPolicy.close(false);
        monitoring.close(false);
        savedViews.close(false);
        walletTicker.dispose();
        dashboard?.dispose();
        dashboard = null;
    },
});
void viewing.start();
