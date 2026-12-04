import { getAdminJson, postAdminJson, errorMessage } from '../core/api.js';
import { exportDisplayPreferences, importDisplayPreferences, inspectDisplayPreferences, MAX_DISPLAY_BACKUP_BYTES } from '../settings/browser-backup.js';

/** @typedef {{id:string,state:string,created_at:number,expires_at:number|null,bytes:number|null,error:string|null}} BackupJob */
/** @param {{management:import('../types').ManagementController;document?:Document}} options */
export function create({ management, document = globalThis.document }) {
    const view = document.defaultView || window;
    /** @type {HTMLElement|null} */ let host = null;
    /** @type {BackupJob|null} */ let job = null;
    let generation = 0, busy = false, message = '', built = false, pendingDisplay = '', displayMessage = '';
    let requests = new AbortController();
    /** @type {number|null} */ let timer = null;
    /** @type {(()=>void)|null} */ let unsubscribe = null;
    /** @param {string} id @returns {HTMLElement} */
    function element(id) { const value = host?.querySelector(`#${id}`); if (!(value instanceof HTMLElement)) throw new Error('Recovery control unavailable.'); return value; }
    function stop() { if (timer !== null) view.clearTimeout(timer); timer = null; requests.abort(); requests = new AbortController(); generation++; }
    function allowed() { const state = management.getState(); return Boolean(host && state.authenticated && !state.signal.aborted); }
    function build() {
        if (!host) return;
        // Constant markup; private values use textContent. Controls stay mounted
        // across polling so keyboard focus, file selection and scroll survive.
        host.innerHTML = '<h2>Backup and recovery</h2>' +
            '<p>Download saved settings, policy budgets, monitoring, wallet selections, notes, views and Geo cache. Capture briefly pauses changes for up to 30 seconds. Credentials and browser preferences are separate.</p>' +
            '<p id="recovery-status" role="status" aria-live="polite"></p><p id="recovery-details" hidden></p>' +
            '<a id="recovery-download" class="dialog-btn" download="bpm.bpmbackup" hidden>Download backup</a> ' +
            '<button id="recovery-create" class="dialog-btn" type="button">Create backup</button> ' +
            '<button id="recovery-delete" class="dialog-btn" type="button" hidden>Delete backup</button> ' +
            '<button id="recovery-retry" class="dialog-btn" type="button" hidden>Retry status</button>' +
            '<p>Restore offline with scripts/recovery.sh into a new empty volume while BPM is stopped. The helper verifies the complete archive and disables automatic policy actions. Keep the old volume for rollback.</p>' +
            '<h3>This browser’s display preferences</h3><p>Theme, density, table layout, Advanced display and performance preset only. Import applies after reloading.</p>' +
            '<button id="recovery-display-export" class="dialog-btn" type="button">Export display preferences</button> ' +
            '<label>Import display preferences <input id="recovery-display-file" type="file" accept=".json,application/json" aria-label="Import browser display preferences"></label>' +
            '<p id="recovery-display-preview" role="status" aria-live="polite"></p>' +
            '<button id="recovery-display-apply" type="button" class="dialog-btn" hidden>Apply display preferences</button> ' +
            '<button id="recovery-display-reload" type="button" class="dialog-btn" hidden>Reload to apply display</button>';
        built = true;
        element('recovery-create').addEventListener('click', () => { void mutate(false); });
        element('recovery-delete').addEventListener('click', () => { void mutate(true); });
        element('recovery-retry').addEventListener('click', () => { void refresh(); });
        element('recovery-display-export').addEventListener('click', () => {
            try {
                const text = exportDisplayPreferences(view.localStorage), url = view.URL.createObjectURL(new Blob([text], { type: 'application/json' }));
                const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'bpm-display.json'; anchor.click(); view.setTimeout(() => view.URL.revokeObjectURL(url), 1000);
            } catch (error) { displayMessage = errorMessage(error); renderDisplay(); }
        });
        const input = /** @type {HTMLInputElement} */ (element('recovery-display-file'));
        input.addEventListener('change', async () => {
            const file = input.files?.[0], current = generation;
            pendingDisplay = ''; displayMessage = '';
            if (!file) { renderDisplay(); return; }
            try {
                if (file.size > MAX_DISPLAY_BACKUP_BYTES) throw new Error('Display preference file exceeds 64 KiB.');
                const text = await file.text(); if (current !== generation || !allowed()) return;
                const preview = inspectDisplayPreferences(text);
                const labels = { 'bpm.theme': 'theme', 'bpm.displayDensity': 'density', 'bpm.peerTable.display': 'table and Advanced display', 'bpm.system.display': 'system display rows', 'bpm.performancePreset': 'performance preset', 'bpm.distribution.direction': 'distribution direction' };
                pendingDisplay = preview.keys.length ? text : '';
                displayMessage = preview.keys.length ? `Ready to import: ${preview.keys.map(key => /** @type {Record<string,string>} */ (labels)[key]).join(', ')}. Review, then Apply.` : 'This file contains no display changes.';
                renderDisplay();
            } catch (error) { if (current === generation && allowed()) { displayMessage = errorMessage(error); renderDisplay(); } }
        });
        element('recovery-display-apply').addEventListener('click', () => {
            if (!allowed() || !pendingDisplay) return;
            try {
                importDisplayPreferences(pendingDisplay, view.localStorage); pendingDisplay = ''; input.value = '';
                displayMessage = 'Display preferences imported. Reload to apply them.';
                element('recovery-display-reload').hidden = false; renderDisplay();
            } catch (error) { displayMessage = errorMessage(error); renderDisplay(); }
        });
        element('recovery-display-reload').addEventListener('click', () => view.location.reload());
    }
    function renderDisplay() {
        if (!built || !allowed()) return;
        const target = element('recovery-display-preview'); if (target.textContent !== displayMessage) target.textContent = displayMessage;
        element('recovery-display-apply').hidden = !pendingDisplay;
    }
    function render() {
        if (!host) return;
        if (!allowed()) {
            if (built || !host.childNodes.length) { host.replaceChildren(); const p = document.createElement('p'); p.textContent = 'Unlock management to access saved-data backups.'; host.append(p); }
            built = false; return;
        }
        if (!built) build();
        const labels = { preparing: 'Checking storage…', capturing: 'Capturing a consistent backup; changes are briefly paused…', packaging: 'Validating and packaging; normal changes have resumed…', ready: 'Backup ready.', failed: 'Backup failed.', cancelled: 'Backup cancelled.' };
        const status = message || (job ? /** @type {Record<string,string>} */ (labels)[job.state] || 'Backup status unavailable.' : 'No backup is stored.');
        const statusElement = element('recovery-status'), text = status + (job?.error && !message ? ` ${job.error}` : '');
        if (statusElement.textContent !== text) statusElement.textContent = text;
        const details = element('recovery-details'), download = /** @type {HTMLAnchorElement} */ (element('recovery-download'));
        const ready = job?.state === 'ready'; details.hidden = download.hidden = !ready;
        if (ready && job) {
            const description = `${((job.bytes || 0) / 1024 / 1024).toFixed(1)} MiB. Expires ${job.expires_at ? new Date(job.expires_at * 1000).toLocaleTimeString() : 'shortly'}. Store the download separately from this deployment.`;
            if (details.textContent !== description) details.textContent = description;
            download.href = `/api/backups/download?id=${encodeURIComponent(job.id)}`;
        } else download.removeAttribute('href');
        const createButton = /** @type {HTMLButtonElement} */ (element('recovery-create'));
        createButton.disabled = busy || Boolean(job && ['preparing', 'capturing', 'packaging', 'ready'].includes(job.state));
        const remove = /** @type {HTMLButtonElement} */ (element('recovery-delete'));
        remove.hidden = !job; remove.disabled = busy;
        const removeLabel = job && ['preparing', 'capturing', 'packaging'].includes(job.state) ? 'Cancel backup' : 'Delete backup';
        if (remove.textContent !== removeLabel) remove.textContent = removeLabel;
        element('recovery-retry').hidden = !message; renderDisplay();
    }
    function schedule() { if (timer !== null) view.clearTimeout(timer); if (allowed() && !document.hidden) timer = view.setTimeout(() => { timer = null; void refresh(); }, job && ['preparing', 'capturing', 'packaging'].includes(job.state) ? 1000 : 10000); }
    async function refresh() {
        if (!allowed() || busy || document.hidden) return;
        const current = generation;
        try {
            const result = await /** @type {Promise<BackupJob|null>} */ (getAdminJson('/api/backups', { signal: requests.signal }, 15000));
            if (current !== generation || !allowed()) return;
            job = result; message = ''; render();
        } catch (error) { if (current === generation && allowed()) { message = `Backup status unavailable. ${errorMessage(error)}`; render(); } }
        if (current === generation) schedule();
    }
    /** @param {boolean} remove */
    async function mutate(remove) {
        if (!allowed() || busy) return;
        const current = generation; busy = true; message = ''; render();
        try {
            if (remove && job) { await postAdminJson('/api/backups/delete', { id: job.id }, { signal: requests.signal }, 35000); if (current !== generation || !allowed()) return; job = null; }
            else {
                const result = await /** @type {Promise<BackupJob>} */ (postAdminJson('/api/backups', {}, { signal: requests.signal }, 15000));
                if (current !== generation || !allowed()) return; job = result;
            }
        } catch (error) { if (current === generation && allowed()) message = errorMessage(error); }
        finally { if (current === generation && allowed()) { busy = false; render(); schedule(); } }
    }
    function visibility() { if (document.hidden) { if (timer !== null) view.clearTimeout(timer); timer = null; } else if (allowed()) void refresh(); }
    function unmount() { stop(); document.removeEventListener('visibilitychange', visibility); if (host) host.replaceChildren(); host = null; job = null; busy = false; message = ''; built = false; pendingDisplay = displayMessage = ''; unsubscribe?.(); unsubscribe = null; }
    /** @param {HTMLElement} target */
    function mount(target) {
        if (host === target) return;
        unmount(); host = target; document.addEventListener('visibilitychange', visibility);
        unsubscribe = management.subscribe(() => { stop(); job = null; busy = false; message = ''; pendingDisplay = displayMessage = ''; render(); if (allowed()) void refresh(); });
        render(); void refresh();
    }
    return { mount, unmount, dispose: unmount };
}
