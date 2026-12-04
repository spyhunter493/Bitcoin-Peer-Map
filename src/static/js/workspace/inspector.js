import { getAdminJson, postAdminJson, errorMessage, HttpError } from '../core/api.js';
import { escapeHtml as escape } from '../core/modal.js';
import { renderPeerDetails } from '../peers/detail.js';
import serviceFlags from '../peers/service-flags.js';
import { connectionTypes } from '../core/format.js';
import { coverage, eventRows, date } from '../monitoring/presentation.js';

/** @typedef {import('../../../server/monitoring/types').HistoryConnection} Connection */
/** @typedef {{peer:import('../types').Peer|null;connection:Connection|null;origin:unknown;tab:string;from:number;to:number;ended?:boolean;timelineScope?:'connection'|'address';noteDraft?:{address:string;label:string;note:string;revision:number}}} Selection */
/** @param {{management:import('../types').ManagementController;workspace:ReturnType<typeof import('./controller.js').create>;getPeer:(id:number)=>import('../types').Peer|undefined;document?:Document}} options */
export function create({ management, workspace, getPeer, document = globalThis.document }) {
    const host = document.getElementById('workspace-inspector-host');
    let state = management.getState(), generation = 0, requests = new AbortController();
    /** @type {Selection|null} */ let selection = null;
    let loading = false;
    /** @type {unknown} */ let pendingOrigin = null;
    const tabs = { overview: 'Overview', timeline: 'Timeline', policy: 'Policy', notes: 'Keep & notes' };
    /** @param {import('../types').Peer} peer */
    const identity = peer => JSON.stringify([peer.id, peer.addr, peer.conntime, peer.network, peer.direction, peer.connection_type, peer.transport_protocol_type || '', peer.session_id || '']);
    /** @param {number} current */
    function active(current) { return generation === current && !requests.signal.aborted && workspace.getSection() === 'inspector' && !document.hidden; }
    function currentPeer() {
        if (!selection?.peer || selection.ended) return null;
        const current = getPeer(selection.peer.id);
        return current && identity(current) === identity(selection.peer) ? current : null;
    }
    function context() { if (selection) workspace.updateContext(selection); }
    function build() {
        if (!host || !selection) return;
        const peer = currentPeer(), connection = selection.connection;
        host.innerHTML = `<div class="workspace-inspector-header"><button type="button" class="dialog-btn" id="inspector-back">Back</button><code>${escape(selection.peer?.addr || connection?.address || 'Historical connection')}</code></div>` +
            `<div class="workspace-inspector-tabs" role="tablist" aria-label="Peer inspector">${Object.entries(tabs).map(([key, label]) => `<button type="button" class="dialog-btn" role="tab" data-inspector-tab="${key}" aria-selected="${selection?.tab === key}" tabindex="${selection?.tab === key ? 0 : -1}">${label}</button>`).join('')}</div>` +
            `<p id="inspector-status" role="status" class="workspace-inspector-note"${selection.peer && !peer ? '' : ' hidden'}>This connection ended or changed. Historical details remain available; current actions are disabled.</p>` +
            '<p id="inspector-message" role="alert"></p><div id="inspector-content" role="tabpanel"></div>';
        host.querySelector('#inspector-back')?.addEventListener('click', () => document.defaultView?.history.back());
        host.querySelector('.workspace-inspector-tabs')?.addEventListener('click', event => {
            const value = event.target instanceof Element ? event.target.closest('[data-inspector-tab]')?.getAttribute('data-inspector-tab') : null;
            if (value && selection && Object.hasOwn(tabs, value)) { selection.tab = value; context(); build(); void load(); }
        });
        host.querySelector('.workspace-inspector-tabs')?.addEventListener('keydown', event => {
            if (!(event instanceof KeyboardEvent) || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key) || !selection) return;
            event.preventDefault(); const keys = Object.keys(tabs), index = keys.indexOf(selection.tab);
            selection.tab = keys[event.key === 'Home' ? 0 : event.key === 'End' ? keys.length - 1 : (index + (event.key === 'ArrowRight' ? 1 : -1) + keys.length) % keys.length];
            context(); build(); /** @type {HTMLElement|null} */(host.querySelector(`[data-inspector-tab="${selection.tab}"]`))?.focus(); void load();
        });
    }
    /** @param {string} message */
    function message(message) { const target = host?.querySelector('#inspector-message'); if (target) target.textContent = message; }
    /** @param {boolean} [force] */
    async function identify(force = false) {
        if (!selection?.peer || (selection.connection && !force) || !state.authenticated) return;
        const peer = selection.peer;
        const data = await /** @type {Promise<import('../../../server/monitoring/types').HistoryInspection>} */(postAdminJson('/api/history/inspection', {
            id: peer.id, addr: peer.addr, conntime: peer.conntime, network: peer.network, inbound: peer.direction === 'IN',
            connection_type: peer.connection_type || null, transport_protocol_type: peer.transport_protocol_type || null, session_id: peer.session_id || null,
        }, { signal: AbortSignal.any([requests.signal,state.signal]) }, 15000));
        if (selection?.peer && identity(selection.peer) === identity(peer)) { if(selection.connection && data.connection?.id !== selection.connection.id)throw new HttpError('Recording continuity changed. Reopen this connection to inspect its new observation interval.',409,null); selection.connection = data.connection; context(); }
    }
    async function load() {
        if (!host || !selection) return;
        const current = ++generation; requests.abort(); requests = new AbortController(); loading = true;
        const target = /** @type {HTMLElement|null} */(host.querySelector('#inspector-content')); if (!target) return;
        const tab = selection.tab;
        if (tab === 'overview') {
            const peer = currentPeer() || selection.peer;
            target.innerHTML = peer ? `<div class="workspace-inspector-details">${renderPeerDetails(peer,{serviceFlags,connectionTypeLabels:connectionTypes,privateNetwork:peer.is_public===false}).html}</div>` +
                (currentPeer() ? '<button type="button" class="dialog-btn" id="inspector-disconnect">Disconnect…</button>' : '') :
                `<h2>Recorded connection</h2><dl>${Object.entries(selection.connection || {}).filter(([key]) => !['epoch_id','id','return_connection_id'].includes(key)).map(([key,value]) => `<dt>${escape(key.replaceAll('_',' '))}</dt><dd>${escape(value === null ? 'Unknown' : String(value))}</dd>`).join('')}</dl>`;
            target.querySelector('#inspector-disconnect')?.addEventListener('click', () => { const peer = currentPeer(); if (peer) document.dispatchEvent(new CustomEvent('bpm:inspect-disconnect', { detail: { peer } })); });
            loading = false; return;
        }
        if (!state.authenticated || state.signal.aborted) {
            target.innerHTML = '<p>Unlock management to inspect private history, policy evidence, and Keep notes.</p><button type="button" class="dialog-btn" id="inspector-unlock">Unlock management</button>';
            target.querySelector('#inspector-unlock')?.addEventListener('click', async () => { try { await management.unlock(requests.signal); if (active(current)) void load(); } catch (error) { if (active(current)) message(errorMessage(error)); } });
            loading = false; return;
        }
        target.setAttribute('aria-busy', 'true');
        try {
            await identify();
            if (!active(current) || !selection) return;
            if (tab === 'timeline') {
                const selectedHost=selection.connection?.host || selection.peer?.ip || '';
                const scoped=Boolean(selection.connection) && selection.timelineScope!=='address';
                const query = new URLSearchParams({ from: String(selection.from), to: String(selection.to), limit: '50' });
                if(scoped&&selection.connection)query.set('connection_id',selection.connection.id);else if(selectedHost)query.set('host',selectedHost);
                const [data, related] = await Promise.all([
                    /** @type {Promise<import('../../../server/monitoring/types').HistoryPage>} */(getAdminJson(`/api/history/events?${query}`, { signal: AbortSignal.any([requests.signal,state.signal]) },15000)),
                    !scoped&&selectedHost ? /** @type {Promise<import('../../../server/monitoring/types').HistoryConnectionsPage>} */(getAdminJson(`/api/history/connections?from=${selection.from}&to=${selection.to}&host=${encodeURIComponent(selectedHost)}&limit=20`,{signal:AbortSignal.any([requests.signal,state.signal])},15000)) : Promise.resolve(null),
                ]);
                if (!active(current)||!selection) return;
                target.innerHTML = `<label class="monitoring-form">Timeline scope<select id="inspector-timeline-scope"><option value="connection"${scoped?' selected':''}${selection.connection?'':' disabled'}>This observed connection</option><option value="address"${scoped?'':' selected'}>Same address</option></select></label>` +
                    `<p>${scoped ? 'Exact recorded connection. Reported connection time and first observation are separate.' : 'These records are related only by address; they may describe another client. Shared addresses and legacy unlinked records do not establish connection identity.'}</p>` +
                    (selection.connection ? `<p>Reported connected: ${escape(date(selection.connection.reported_connected_at))} · First observed: ${escape(date(selection.connection.first_observed_at))}</p>` : '<p>Exact connection linkage is unavailable.</p>') +
                    (related ? '<h2>Other retained connections at this address</h2><p class="monitoring-note">Up to 20 records in this interval. Selecting one opens its own observed connection; it does not identify a returning client.</p>' + (related.connections.length ? related.connections.map(connection=>`<article class="monitoring-event"><code>${escape(connection.address)}</code><p>${escape(connection.software)} · First observed ${escape(date(connection.first_observed_at))}</p><button type="button" class="dialog-btn" data-inspect-connection="${escape(connection.id)}">Inspect recorded connection</button></article>`).join('') : '<p>No linked connection records remain in this interval. Unlinked events may still appear below.</p>') : '') + coverage(data.coverage) + eventRows(data.events) + '<button type="button" class="dialog-btn" id="inspector-all-history">Open full history</button>';
                target.querySelector('#inspector-timeline-scope')?.addEventListener('change',event=>{if(!selection)return;selection.timelineScope=/** @type {HTMLSelectElement} */(event.currentTarget).value==='address'?'address':'connection';context();void load();});
                target.querySelector('#inspector-all-history')?.addEventListener('click', () => document.dispatchEvent(new CustomEvent('bpm:open-monitoring', { detail: { tab: 'history', connection_id: scoped?selection?.connection?.id:undefined, host: scoped?undefined:selectedHost, from: selection?.from, to: selection?.to } })));
                for(const button of target.querySelectorAll('[data-inspect-connection]'))button.addEventListener('click',()=>document.dispatchEvent(new CustomEvent('bpm:inspect-connection',{detail:{connection_id:button.getAttribute('data-inspect-connection')}})));
            } else {
                const [policy, annotations] = await Promise.all([
                    /** @type {Promise<import('../../../shared/api.generated').PeerPolicySnapshot>} */(getAdminJson('/api/peer-policy', { signal: AbortSignal.any([requests.signal,state.signal]) }, 15000)),
                    /** @type {Promise<{revision:number;annotations:{address:string;label:string;note:string}[]}>} */(getAdminJson('/api/peer-policy/annotations', { signal: AbortSignal.any([requests.signal,state.signal]) }, 15000)),
                ]);
                if(tab === 'policy')await identify(true);
                if (!active(current) || !selection) return;
                const peer = currentPeer(), address = selection.connection?.host || selection.peer?.ip || '';
                const assessment = peer ? policy.peers.find(value => value.peer_id === peer.id && value.address === peer.addr) : null;
                if (tab === 'policy') target.innerHTML = assessment ? `<h2>${escape(assessment.status)}</h2><p>${escape(assessment.reason)}</p><dl><dt>Quiet observation</dt><dd>${escape(assessment.observed_seconds)} seconds</dd><dt>Further observation needed</dt><dd>${escape(assessment.remaining_seconds)} seconds</dd></dl><button type="button" class="dialog-btn" id="inspector-open-policy">Open inbound policy</button>` : '<p>Current policy evidence is unavailable for this connection. Off collects no policy evidence; an ended connection is not joined to a replacement.</p>';
                else {
                    const kept = policy.config.keep_addresses.includes(address), savedNote = annotations.annotations.find(value => value.address === address);
                    const draft = selection.noteDraft?.address === address ? selection.noteDraft : null;
                    const note = draft || savedNote;
                    target.innerHTML = `<p>Keep applies to this address across connections, including other clients sharing it. Names and notes do not change policy.</p><p><code>${escape(address)}</code> · ${kept ? 'Kept' : 'No Keep exception'}</p>` +
                        `<button type="button" class="dialog-btn" id="inspector-keep"${!address ? ' disabled' : ''}>${kept ? 'Remove Keep exception' : 'Add Keep exception'}</button>` +
                        (kept ? `<form id="inspector-notes"><label>Name<input name="label" maxlength="80" value="${escape(note?.label || '')}"></label><label>Note<textarea name="note" maxlength="512">${escape(note?.note || '')}</textarea></label><button class="dialog-btn" type="submit">Save name / note</button><button class="dialog-btn" type="button" id="inspector-notes-reset">Use latest saved notes</button></form>` : '<p>Add an explicit Keep exception before editing its name or note.</p>');
                    target.querySelector('#inspector-keep')?.addEventListener('click', () => void save('/api/peer-policy', { expected_revision: policy.revision, config: { ...policy.config, keep_addresses: kept ? policy.config.keep_addresses.filter(value => value !== address) : [...policy.config.keep_addresses, address] } }));
                    target.querySelector('#inspector-notes')?.addEventListener('input', () => { if(!active(current)||!selection)return;const form=/** @type {HTMLFormElement|null} */(target.querySelector('#inspector-notes'));if(!form)return;const values=new FormData(form);selection.noteDraft={address,label:String(values.get('label')||''),note:String(values.get('note')||''),revision:draft?.revision??annotations.revision};context(); });
                    target.querySelector('#inspector-notes-reset')?.addEventListener('click',()=>{if(selection)delete selection.noteDraft;void load();});
                    target.querySelector('#inspector-notes')?.addEventListener('submit', event => { event.preventDefault(); const form = /** @type {HTMLFormElement} */(event.currentTarget); const values = new FormData(form); void save('/api/peer-policy/annotations', { expected_revision: selection?.noteDraft?.revision ?? annotations.revision, address, label: values.get('label'), note: values.get('note') }); });
                }
                target.querySelector('#inspector-open-policy')?.addEventListener('click', () => workspace.select('policy'));
            }
        } catch (error) {
            if (!active(current)) return;
            message(error instanceof HttpError && error.status === 409 ? 'This connection changed. Return to the peer list to inspect its replacement.' : errorMessage(error));
            if (!target.childElementCount) target.innerHTML = '<p>This section is unavailable.</p>';
            const retry = document.createElement('button'); retry.type = 'button'; retry.className = 'dialog-btn'; retry.textContent = 'Retry'; retry.addEventListener('click', () => void load()); target.appendChild(retry);
        } finally { if (active(current)) { target.removeAttribute('aria-busy'); loading = false; } }
    }
    /** @param {string} url @param {unknown} payload */
    async function save(url, payload) {
        if (loading || !state.authenticated) return;
        const current = generation; loading = true;
        try { await postAdminJson(url, payload, { signal: AbortSignal.any([requests.signal,state.signal]) }, 15000); if (active(current)) { if(url==='/api/peer-policy/annotations'&&selection)delete selection.noteDraft;message('Saved.'); await load(); } }
        catch (error) { if (active(current)) { message(error instanceof HttpError && error.status === 409 ? 'Changed in another browser. Review the latest values before saving again.' : `Save could not be confirmed: ${errorMessage(error)}`); await load(); } }
        finally { if(current===generation)loading = false; }
    }
    /** @param {Event} event */
    const onWorkspace = event => {
        const detail = /** @type {CustomEvent<{section:string;context?:Selection}>} */(event).detail;
        if (detail.section !== 'inspector') { if(detail.section==='dashboard'&&pendingOrigin){document.dispatchEvent(new CustomEvent('bpm:restore-inspection-origin',{detail:{origin:pendingOrigin}}));pendingOrigin=null;} generation++; requests.abort(); return; }
        if (detail.context) { selection = detail.context; pendingOrigin=selection.origin; build(); void load(); }
    };
    function onPeersUpdated() {
        if(!selection?.peer || workspace.getSection()!=='inspector')return;
        const peer=currentPeer();const ended = !peer;
        if(ended){selection.ended=true;context();}
        if(peer&&selection.tab==='overview'){const details=host?.querySelector('.workspace-inspector-details');if(details){const html=renderPeerDetails(peer,{serviceFlags,connectionTypeLabels:connectionTypes,privateNetwork:peer.is_public===false}).html;if(details.innerHTML!==html)details.innerHTML=html;}}
        const status = host?.querySelector('#inspector-status'); if(status instanceof HTMLElement)status.hidden=!ended;
        const disconnect = host?.querySelector('#inspector-disconnect'); if(disconnect instanceof HTMLButtonElement)disconnect.disabled=ended;
    }
    function onVisibility() {
        if(document.hidden){generation++;requests.abort();host?.replaceChildren();loading=false;}
        else if(selection&&workspace.getSection()==='inspector'){build();void load();}
    }
    document.addEventListener('visibilitychange',onVisibility);
    document.addEventListener('bpm:peers-updated',onPeersUpdated);
    document.addEventListener('bpm:workspace-change', onWorkspace);
    const unsubscribe = management.subscribe(next => { const lost = state.authenticated && !next.authenticated; state = next; if (lost) { generation++; requests.abort(); selection = null; pendingOrigin=null; host?.replaceChildren(); if(workspace.getSection()==='inspector')workspace.select('peers',{history:false}); } });
    return Object.freeze({
        /** @param {{peer?:import('../types').Peer|null;connection?:Connection|null;origin?:unknown;tab?:string}} options */
        open({ peer = null, connection = null, origin = 'peers', tab = 'overview' }) {
            const to = Math.floor(Date.now()/1000); selection = { peer, connection, origin, tab, from: to - 30*86400, to };
            workspace.select('inspector', { context: selection });
        },
        clear() { generation++; requests.abort(); selection = null; pendingOrigin=null; host?.replaceChildren(); },
        dispose() { generation++; requests.abort(); selection = null; pendingOrigin=null; host?.replaceChildren(); unsubscribe(); document.removeEventListener('visibilitychange',onVisibility); document.removeEventListener('bpm:peers-updated',onPeersUpdated); document.removeEventListener('bpm:workspace-change', onWorkspace); },
    });
}
