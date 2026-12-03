import { getAdminJson, errorMessage } from '../core/api.js';
import { escapeHtml as escape } from '../core/modal.js';
import { coverage, date } from './presentation.js';

/** @param {number} [seconds] */
export function fixedRange(seconds = 86400) { const to = Math.floor(Date.now()/1000); return { from: to - seconds, to }; }
/** Policy results describe retained observations, never causal attribution.
 * @param {HTMLElement} host @param {{signal:AbortSignal}} options */
export function mount(host, { signal }) {
    let range = fixedRange(), cursor = '';
    /** @type {string|null} */ let nextCursor = null;
    let generation = 0, reads = new AbortController();
    /** @type {string[]} */ const previous = [];
    host.innerHTML = '<form class="monitoring-form" id="policy-results-filters"><label>Request period<select name="period"><option value="86400">Last 24 hours</option><option value="604800">Last 7 days</option><option value="2592000">Last 30 days</option></select></label><button type="submit" class="dialog-btn">Show results</button></form>' +
        '<p class="monitoring-note">Requests are selected in a fixed interval. Follow-up starts at the first observed departure. An address may represent several clients; a later departure or return does not establish identity or cause.</p><p id="policy-results-message" role="alert"></p><div id="policy-results-summary"></div><h2>Recorded requests</h2><div id="policy-results-attempts"></div><div class="monitoring-pagination"><button type="button" class="dialog-btn" id="policy-results-previous">Previous</button><span id="policy-results-page"></span><button type="button" class="dialog-btn" id="policy-results-next">Next</button><button type="button" class="dialog-btn" id="policy-results-retry">Refresh</button></div>';
    /** @param {string} id */
    const element = id => host.querySelector(`#${id}`);
    async function load() {
        const current = ++generation; reads.abort(); reads = new AbortController();
        const active = AbortSignal.any([signal, reads.signal]);
        const query = new URLSearchParams({ from: String(range.from), to: String(range.to), limit: '50' }); if (cursor) query.set('cursor', cursor);
        host.setAttribute('aria-busy','true');
        try {
            const [report, page, legacy] = await Promise.all([
                /** @type {Promise<import('../../../server/monitoring/types').PolicyOutcomeReport>} */(getAdminJson(`/api/history/policy-outcomes?from=${range.from}&to=${range.to}`, { signal: active },15000)),
                /** @type {Promise<import('../../../server/monitoring/types').HistoryAttemptsPage>} */(getAdminJson(`/api/history/policy-attempts?${query}`, { signal: active },15000)),
                /** @type {Promise<import('../../../server/monitoring/types').HistorySummary>} */(getAdminJson(`/api/history/summary?from=${range.from}&to=${range.to}`, {signal:active},15000)),
            ]);
            if (active.aborted || generation !== current) return;
            /** @type {Record<string,string>} */
            const labels = { requested: 'Requests', accepted: 'RPC accepted', failed: 'Failed', uncertain: 'Uncertain', pending: 'Pending', legacy_unlinked: 'Legacy, unlinked' };
            /** @type {Record<string,string>} */
            const cohortLabels = { targets: 'Distinct targets', departed: 'Departure observed', returned: 'Same-address return observed', none_yet: 'No return observed yet', ambiguous: 'Ambiguous', censored: 'Follow-up interrupted' };
            const summary = element('policy-results-summary');
            if (summary) summary.innerHTML = `<p>Request interval: ${escape(date(report.from))} — ${escape(date(report.to))}. Linkage began ${escape(date(report.linkage_started_at))}.</p>` + coverage(report.coverage) +
                `<h3>Retained outcome events</h3><div class="monitoring-summary"><span>RPC accepted: <strong>${legacy.accepted_requests}</strong></span><span>Observed departures: <strong>${legacy.observed_departures}</strong></span><span>Same-address returns: <strong>${legacy.same_host_returns}</strong></span></div><p class="monitoring-note">These retained event totals include legacy unlinked records. They are separate from distinct linked targets and follow-up denominators below.</p>` +
                '<h3>Request lifecycle</h3><div class="monitoring-summary">' + Object.entries(report.requests).map(([key,value])=>`<span>${escape(labels[key] || key)}: <strong>${escape(value)}</strong></span>`).join('') + '</div>' +
                '<h3>Distinct target follow-up</h3><div class="monitoring-summary">' + Object.entries(report.cohorts).map(([key,value])=>`<span>${escape(cohortLabels[key] || key)}: <strong>${escape(value)}</strong></span>`).join('') + '</div>' +
                `<h3>Observed return bands</h3><p>Under 5 minutes: ${report.return_bands.under_5m} · 5–30 minutes: ${report.return_bands.from_5m_to_30m} · 30–60 minutes: ${report.return_bands.from_30m_to_1h} · Over 1 hour: ${report.return_bands.over_1h}</p>` +
                '<table class="monitoring-result-table"><caption>Complete follow-up horizons</caption><thead><tr><th>Horizon</th><th>Eligible</th><th>Return observed</th><th>No return observed</th><th>Excluded</th></tr></thead><tbody>' + report.horizons.map(item=>`<tr><th>${item.seconds/60} minutes</th><td>${item.eligible}</td><td>${item.returned}${item.eligible ? ` (${(item.returned/item.eligible*100).toFixed(1)}%)` : ' (unavailable)'}</td><td>${item.no_return_observed}</td><td>${item.excluded}</td></tr>`).join('') + '</tbody></table><p class="monitoring-note">Only targets with the entire continuously retained horizon enter its denominator, including early returns. Unknown or interrupted follow-up is excluded.</p>';
            const attempts = element('policy-results-attempts');
            if (attempts) attempts.innerHTML = page.attempts.length ? page.attempts.map(attempt=>`<article class="monitoring-event"><h3>${escape(attempt.kind)} · ${escape(attempt.outcome)}</h3><code>${escape(attempt.address || attempt.host || 'No address')}</code><p>Requested ${escape(date(attempt.requested_at))} · ${escape(attempt.linkage.replaceAll('_',' '))}</p><button type="button" class="dialog-btn" data-result-action="${escape(attempt.id)}">Related activity</button> <button type="button" class="dialog-btn" data-result-chart="${attempt.requested_at}">Surrounding charts</button>${attempt.connection_id ? ` <button type="button" class="dialog-btn" data-inspect-connection="${escape(attempt.connection_id)}">Inspect recorded connection</button>` : ''}</article>`).join('') : '<p>No recorded policy requests in this interval.</p>';
            nextCursor = page.next_cursor;
            const prev = element('policy-results-previous'), next = element('policy-results-next'); if (prev instanceof HTMLButtonElement) prev.disabled = !previous.length; if (next instanceof HTMLButtonElement) next.disabled = !nextCursor;
            const label = element('policy-results-page'); if (label) label.textContent = `Page ${previous.length+1} · ${page.attempts.length} request(s)`;
            const message = element('policy-results-message'); if (message) message.textContent = '';
        } catch(error) { if (!active.aborted && current === generation) { const message = element('policy-results-message'); if (message) message.textContent = `Results unavailable; displayed values may be stale. ${errorMessage(error)} Use Refresh to retry.`; } }
        finally { if (current === generation) host.removeAttribute('aria-busy'); }
    }
    host.querySelector('form')?.addEventListener('submit', event => { event.preventDefault(); const form = /** @type {HTMLFormElement} */(event.currentTarget); range = fixedRange(Number(new FormData(form).get('period'))); cursor=''; previous.length=0; void load(); });
    host.addEventListener('click', event => {
        const button = event.target instanceof Element ? event.target.closest('button') : null; if (!(button instanceof HTMLButtonElement)) return;
        if (button.id === 'policy-results-previous' && previous.length) { cursor = previous.pop() || ''; void load(); }
        if (button.id === 'policy-results-next' && nextCursor) { previous.push(cursor); cursor = nextCursor; void load(); }
        if (button.id === 'policy-results-retry') void load();
        if (button.dataset.resultAction) host.ownerDocument.dispatchEvent(new CustomEvent('bpm:open-monitoring', { detail: { tab: 'history', action_id: button.dataset.resultAction, from: range.from, to: range.to } }));
        if (button.dataset.resultChart) { const time = Number(button.dataset.resultChart); host.ownerDocument.dispatchEvent(new CustomEvent('bpm:open-monitoring', { detail: { tab: 'trends', from: time-600, to: Math.min(Math.floor(Date.now()/1000), time+3600) } })); }
        if (button.dataset.inspectConnection) host.ownerDocument.dispatchEvent(new CustomEvent('bpm:inspect-connection', { detail: { connection_id: button.dataset.inspectConnection } }));
    });
    void load();
    return () => { generation++; reads.abort(); host.replaceChildren(); };
}
