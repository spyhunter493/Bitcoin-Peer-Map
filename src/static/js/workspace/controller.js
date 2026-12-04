import { registerSurfaceProvider, escapeHtml } from '../core/modal.js';

const sections = ['dashboard', 'peers', 'policy', 'monitoring', 'tools', 'inspector'];
const toolTabs = { info: 'Node info', metrics: 'Metrics', blocks: 'Blocks', tips: 'Chain tips', geoip: 'GeoIP', recovery: 'Backup & recovery' };
/** @type {Record<string,string>} */
const tools = { 'node-info-modal': 'info', 'system-info-modal': 'metrics', 'recent-blocks-modal': 'blocks', 'chain-tips-modal': 'tips', 'geodb-modal': 'geoip' };
/** @type {Record<string,string>} */
const toolButtons = { info: 'btn-node-info-peer', metrics: 'mo-row-peers', blocks: 'btn-recent-blocks', tips: 'btn-chain-tips', geoip: 'btn-geoip-db-peer' };
/** @typedef {'dashboard'|'peers'|'policy'|'monitoring'|'tools'|'inspector'} Section */
/** Full-page navigation keeps private route details in authenticated memory.
 * @param {{management:import('../types').ManagementController;document?:Document;onChange?:(section:string)=>void;onRecovery?:(host:HTMLElement|null)=>void}} options */
export function create({ management, document = globalThis.document, onChange = () => {}, onRecovery = () => {} }) {
    const clock = document.defaultView || window;
    const nav = document.getElementById('workspace-nav');
    const main = document.getElementById('operator-workspace');
    const peerPanel = document.getElementById('peer-panel');
    const home = document.createComment('peer table dashboard position');
    peerPanel?.before(home);
    /** @type {Map<string,import('../types').ModalController>} */ const surfaces = new Map();
    /** @type {Map<string,{section:Section;tab:string;focus:Element|null;scroll:number;context?:unknown}>} */ const entries = new Map();
    /** @type {Section} */ let section = 'dashboard';
    let tab = 'info', viewing = false, changing = false, disposed = false;
    /** @type {string} */ let key = crypto.randomUUID();
    /** @type {unknown} */ let context = null;
    const globalStatus = document.getElementById('workspace-global-status');
    const policyStatus = document.getElementById('peer-policy-toolbar');
    if (globalStatus && policyStatus) globalStatus.appendChild(policyStatus);
    /** @type {((event:PopStateEvent)=>void)} */
    const onPop = event => {
        const value = event.state?.bpmWorkspace;
        const remembered = typeof value?.key === 'string' ? entries.get(value.key) : null;
        let target = sections.includes(value?.section) ? value.section : 'dashboard';
        if(target==='inspector'&&!remembered?.context)target='peers';
        if(!management.getState().authenticated&&['policy','monitoring'].includes(target))target='dashboard';
        select(/** @type {Section} */(target), { tab: remembered?.tab || '', history: false, focus: false, context: remembered?.context, restoreKey: value?.key });
        if (remembered) {
            clock.requestAnimationFrame(() => {
                const host = currentHost(); if (host) host.scrollTop = remembered.scroll;
                const focus = remembered.focus;
                if (focus instanceof HTMLElement && focus.isConnected && focus.getClientRects().length) focus.focus({ preventScroll: true });
                else heading()?.focus({ preventScroll: true });
            });
        }
    };
    const heading = () => /** @type {HTMLElement|null} */(document.querySelector(`#workspace-${section}-heading`));
    const sectionScroll = new Map();
    const currentHost = () => section === 'dashboard' || section === 'peers' ? document.querySelector('.peer-table-wrap') : main;
    function remember() { sectionScroll.set(section,currentHost()?.scrollTop || 0); entries.set(key, { section, tab, focus: document.activeElement, scroll: currentHost()?.scrollTop || 0, context }); if (entries.size > 50) { const oldest = entries.keys().next().value; if (oldest) entries.delete(oldest); } }
    /** @param {Section} next @param {{tab?:string;history?:boolean;focus?:boolean;launch?:boolean;context?:unknown;restoreKey?:string}} [options] */
    function select(next, options = {}) {
        if (disposed || !viewing || !sections.includes(next) || changing) return;
        const state = management.getState();
        if (next === 'monitoring' && !state.authenticated) return;
        remember();
        const changed = section !== next || (next === 'tools' && options.tab && tab !== options.tab) || (Object.hasOwn(options,'context') && options.context!==context);
        section = next;
        if (options.restoreKey) key = options.restoreKey;
        if (Object.hasOwn(options, 'context')) context = options.context; else if (changed) context = null;
        if (next === 'tools' && options.tab && Object.hasOwn(toolTabs, options.tab)) tab = options.tab;
        if (changed && options.history !== false) {
            key = crypto.randomUUID();
            clock.history.pushState({ bpmWorkspace: { section, tab: section === 'tools' ? tab : undefined, key } }, '', `#${section}`);
        }
        document.body.dataset.workspace = section;
        if (nav) for (const control of nav.querySelectorAll('[data-workspace]')) control.setAttribute('aria-current', control.getAttribute('data-workspace') === (section === 'inspector' ? 'peers' : section) ? 'page' : 'false');
        if (main) main.hidden = section === 'dashboard';
        for (const target of document.querySelectorAll('[data-workspace-section]')) /** @type {HTMLElement} */(target).hidden = target.getAttribute('data-workspace-section') !== section;
        if (peerPanel) {
            if (section === 'peers') document.getElementById('workspace-peers-host')?.appendChild(peerPanel);
            else if (peerPanel.parentElement?.id === 'workspace-peers-host') home.parentNode?.insertBefore(peerPanel, home.nextSibling);
        }
        const expand = document.getElementById('btn-expand-peers');
        if (expand) expand.textContent = section === 'peers' ? 'Back to Dashboard' : 'Expand peer list';
        if (section !== 'tools' || tab !== 'recovery') onRecovery(null);
        if (section === 'tools') {
            for (const control of document.querySelectorAll('[data-node-tool]')) { const selected=control.getAttribute('data-node-tool')===tab; control.setAttribute('aria-selected',String(selected));control.setAttribute('tabindex',selected?'0':'-1');if(!control.id)control.id=`workspace-tool-tab-${control.getAttribute('data-node-tool')}`;control.setAttribute('aria-controls','workspace-tools-host'); }
            const toolsHost=document.getElementById('workspace-tools-host');toolsHost?.setAttribute('role','tabpanel');toolsHost?.setAttribute('aria-labelledby',`workspace-tool-tab-${tab}`);
            for (const surface of surfaces.values()) if (surface.overlay.dataset.workspaceTool && surface.overlay.dataset.workspaceTool !== tab) surface.overlay.hidden = true;
            const recovery = document.getElementById('workspace-backup-host');
            if (recovery) { recovery.hidden = tab !== 'recovery'; if (tab === 'recovery') onRecovery(recovery); }
        }
        const scrollHost=currentHost();if(scrollHost)scrollHost.scrollTop=sectionScroll.get(section)||0;
        onChange(section);
        document.dispatchEvent(new CustomEvent('bpm:workspace-change', { detail: { section, tab, context } }));
        clock.dispatchEvent(new Event('resize'));
        if (options.launch !== false) {
            changing = true;
            if (section === 'policy' && !surfaces.has('peer-policy-modal')) document.getElementById('btn-inbound-policy')?.click();
            if (section === 'monitoring' && !surfaces.has('monitoring-modal')) document.getElementById('btn-monitoring')?.click();
            if (section === 'tools' && tab !== 'recovery') {
                const id = Object.keys(tools).find(id => tools[id] === tab), surface = id ? surfaces.get(id) : null;
                if (surface) surface.overlay.hidden = false;
                else document.getElementById(toolButtons[tab])?.click();
            }
            changing = false;
        }
        if (options.focus !== false) clock.requestAnimationFrame(() => heading()?.focus({ preventScroll: true }));
    }
    /** @param {import('../types').ModalOptions} options */
    function surface(options) {
        const next = options.id === 'peer-policy-modal' ? 'policy' : options.id === 'monitoring-modal' ? 'monitoring' : Object.hasOwn(tools, options.id) ? 'tools' : null;
        if (!next || !viewing) return null;
        if (surfaces.has(options.id)) surfaces.get(options.id)?.close(false);
        const targetTab = tools[options.id] || '';
        select(next, { tab: targetTab, launch: false });
        const returnFocus=document.activeElement;
        const parent = document.getElementById(`workspace-${next}-host`);
        if (!parent) return null;
        const overlay = document.createElement('div');
        overlay.id = options.id; overlay.className = 'workspace-surface';
        if (targetTab) overlay.dataset.workspaceTool = targetTab;
        overlay.innerHTML = `<div class="${escapeHtml(options.bodyClass || 'modal-body')}" id="${escapeHtml(options.bodyId || options.id + '-body')}">${options.initialHtml || '<p role="status">Loading…</p>'}</div>`;
        parent.appendChild(overlay);
        const body = /** @type {HTMLElement} */(overlay.firstElementChild);
        const controller = new AbortController(); let closed = false;
        /** @type {import('../types').ModalController} */
        const value = { overlay, body, signal: controller.signal, isOpen: () => !closed && overlay.isConnected,
            close(restore = true) { if (closed) return; closed = true; controller.abort(); overlay.remove(); surfaces.delete(options.id); options.onClose?.(); if (restore && section === next) {select('dashboard',{focus:false});clock.requestAnimationFrame(()=>{if(returnFocus instanceof HTMLElement&&returnFocus.isConnected&&returnFocus.getClientRects().length)returnFocus.focus({preventScroll:true});else heading()?.focus({preventScroll:true});});} } };
        surfaces.set(options.id, value);
        return value;
    }
    const unregister = registerSurfaceProvider(document, surface);
    /** @param {MouseEvent} event */
    const onClick = event => {
        const control = event.target instanceof Element ? event.target.closest('button[data-workspace], button[data-node-tool], #btn-expand-peers') : null;
        if (!(control instanceof HTMLElement)) return;
        if (control.id === 'btn-expand-peers') { event.stopPropagation(); select(section === 'peers' ? 'dashboard' : 'peers'); }
        else if (control.dataset.workspace) select(/** @type {Section} */(control.dataset.workspace));
        else if (control.dataset.nodeTool) select('tools', { tab: control.dataset.nodeTool });
    };
    /** @param {Event} event */
    const onNavigate = event => { const detail = /** @type {CustomEvent<{section:Section;tab?:string}>} */(event).detail; if(detail)select(detail.section,{tab:detail.tab}); };
    /** @param {KeyboardEvent} event */
    const onEscape = event => {
        if(event.target instanceof Element && event.target.closest('[data-node-tool]') && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){const controls=[...document.querySelectorAll('button[data-node-tool]')].filter(control=>!control.hasAttribute('hidden'));const index=controls.indexOf(event.target);if(index>=0){event.preventDefault();const next=event.key==='Home'?0:event.key==='End'?controls.length-1:(index+(event.key==='ArrowRight'?1:-1)+controls.length)%controls.length;const control=/** @type {HTMLButtonElement} */(controls[next]);select('tools',{tab:control.dataset.nodeTool});control.focus({preventScroll:true});}return;}
        if(event.key !== 'Escape' || document.body.classList.contains('modal-open') || section === 'dashboard')return; const active = [...surfaces.values()].find(value => !value.overlay.hidden && (section === 'policy' ? value.overlay.id === 'peer-policy-modal' : section === 'monitoring' ? value.overlay.id === 'monitoring-modal' : section === 'tools' && value.overlay.dataset.workspaceTool === tab)); if(active){event.preventDefault();event.stopImmediatePropagation();active.close();} else { event.preventDefault();event.stopImmediatePropagation();clock.history.back(); } };
    document.addEventListener('keydown',onEscape);
    document.addEventListener('bpm:navigate-workspace',onNavigate);
    document.addEventListener('click', onClick, true);
    clock.addEventListener('popstate', onPop);
    const density = document.getElementById('workspace-density');
    try { document.body.dataset.density = clock.localStorage.getItem('bpm.displayDensity') === 'compact' ? 'compact' : 'comfortable'; } catch { document.body.dataset.density = 'comfortable'; }
    if (density instanceof HTMLSelectElement) density.value = document.body.dataset.density;
    const onDensity = () => { if (!(density instanceof HTMLSelectElement)) return; document.body.dataset.density = density.value; try { clock.localStorage.setItem('bpm.displayDensity', density.value); } catch {} clock.dispatchEvent(new Event('resize')); };
    density?.addEventListener('change', onDensity);
    const unsubscribe = management.subscribe(state => {
        const monitoring = nav?.querySelector('[data-workspace="monitoring"]'); if (monitoring instanceof HTMLElement) monitoring.hidden = !state.authenticated;
        const recovery = document.querySelector('[data-node-tool="recovery"]'); if (recovery instanceof HTMLElement) recovery.hidden = !state.authenticated;
        if (!state.authenticated) { entries.clear(); if (section === 'monitoring' || section === 'policy' || (section === 'tools' && tab === 'recovery')) select('dashboard', { history: false }); }
    });
    function clear() { for (const value of [...surfaces.values()]) value.close(false); entries.clear(); sectionScroll.clear(); context = null; onRecovery(null); }
    return Object.freeze({ select, getSection: () => section,
        /** @param {unknown} value */
        updateContext(value) { context = value; },
        /** @param {boolean} value */
        setViewing(value) { viewing = value; if (nav) nav.hidden = !value; if (!value) { clear(); section = 'dashboard'; document.body.dataset.workspace = 'dashboard'; if (main) main.hidden = true; if (peerPanel && home.parentNode) home.parentNode.insertBefore(peerPanel, home.nextSibling); } else { const rawTarget = clock.location.hash.slice(1); const target = rawTarget === 'inspector' ? 'peers' : rawTarget; select(/** @type {Section} */(sections.includes(target) ? target : 'dashboard'), { history: false }); clock.history.replaceState({ bpmWorkspace: { section, key } }, '', `#${section}`); } },
        clear,
        dispose() { clear(); disposed = true; unregister(); unsubscribe(); density?.removeEventListener('change', onDensity); document.removeEventListener('keydown',onEscape); document.removeEventListener('bpm:navigate-workspace',onNavigate); document.removeEventListener('click', onClick, true); clock.removeEventListener('popstate', onPop); },
    });
}
