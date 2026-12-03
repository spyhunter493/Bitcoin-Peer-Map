import { escapeHtml as escape } from '../core/modal.js';
import { fmtBytes } from '../core/format.js';
import { date } from './presentation.js';

/** @param {string} title @param {string} state @param {string} value @param {string} explanation @param {string} next */
function card(title,state,value,explanation,next) {
    return `<article class="monitoring-health-card" data-state="${escape(state)}"><h2>${escape(title)}</h2><strong>${escape(value)}</strong><p>${escape(explanation)}</p><p>Next check: ${escape(next)}</p></article>`;
}
/** Cached diagnostics keep Bitcoin, the BPM process and the data volume distinct.
 * @param {import('../../../server/monitoring/types').MonitoringDiagnostics} data */
export function render(data) {
    const operations=data.operations, storage=operations?.storage;
    const peerState=data.peers.connected===true && data.peers.age_seconds!==null && data.peers.age_seconds<=30 ? 'ok' : 'unavailable';
    const cards=[card('Bitcoin node peer data',peerState,peerState==='ok'?'Current':'Unavailable or stale',
        `Last successful snapshot: ${date(data.peers.last_success_at)}. ${data.peers.count} peers in the retained snapshot.`,peerState==='ok'?'Open Node tools for Bitcoin RPC metrics.':'Check the Bitcoin node and RPC connection. Retained counts do not establish current connectivity.'),
        card('Inbound policy',data.policy.failure?'degraded':'ok',`${data.policy.mode} · ${data.policy.state}`,
            data.policy.failure?'The policy reports an RPC or storage fault.':data.policy.mode==='off'?'Optional policy is Off.':'Current server policy state; closing the browser does not stop Automatic.',data.policy.failure?'Review Inbound policy status and Activity.':'Review candidates and Results before changing policy settings.'),
        card('History recorder',!data.recorder.enabled?'disabled':data.recorder.available?'ok':'degraded',!data.recorder.enabled?'Off':data.recorder.available?'Available':'Degraded',
            `Queued: ${data.recorder.queued}; dropped: ${data.recorder.dropped}. ${data.recorder.error || (!data.recorder.enabled?'Recording is an explicit administrator choice.':'Recording is independent of this browser.')}`,
            !data.recorder.enabled?'Enable recording in History when desired.':!data.recorder.available?'Check BPM data-volume capacity and permissions.':'Review History coverage for the interval being investigated.'),
        card('GeoIP',data.geoip.state==='disabled'?'disabled':data.geoip.state==='unavailable'?'degraded':'ok',data.geoip.state,
            'Optional geolocation is separate from Bitcoin P2P connectivity. Disabled services are not outages.','Open Node tools → GeoIP for configured lookup and update policy.')];
    if(operations?.process){ const process=operations.process; cards.push(card('BPM process',operations.stale?'degraded':'ok',`${fmtBytes(process.rss_bytes)} RSS`,
        `JavaScript heap: ${fmtBytes(process.heap_used_bytes)} / ${fmtBytes(process.heap_limit_bytes)} limit. Event-loop p95: ${process.event_loop_p95_ms.toFixed(1)} ms.`,operations.stale?'The cached sample is stale; check the BPM process.':'Compare later samples if memory or event-loop delay is increasing.')); }
    else cards.push(card('BPM process','unavailable','Sample unavailable',operations?.error || 'Waiting for cached operational diagnostics.','Retry after the next background sample; this page does not run probes.'));
    if(operations?.volume){ const volume=operations.volume; cards.push(card('BPM data volume',operations.stale?'degraded':'ok',`${fmtBytes(volume.available_bytes)} available`,
        `Filesystem capacity ${fmtBytes(volume.total_bytes)}. This describes the BPM data volume, not Bitcoin data or the whole host.`, 'Review storage use and backups before changing retention or removing data.')); }
    else cards.push(card('BPM data volume','unavailable','Capacity unavailable','The cached volume sample could not be collected.','Check the mounted BPM data volume and its permissions.'));
    if(storage){ cards.push(card('History storage',storage.checkpoint_blocked||storage.coverage_shortened?'degraded':'ok',`${fmtBytes(storage.database_bytes)} database · ${fmtBytes(storage.wal_bytes)} WAL`,
        `${storage.events}/${storage.event_limit} events; ${storage.buckets}/${storage.bucket_limit} buckets; ${storage.connections}/${storage.connection_limit} connections; ${storage.actions}/${storage.action_limit} actions; ${storage.intervals}/${storage.interval_limit} coverage intervals. Limits: ${fmtBytes(storage.database_limit_bytes)} database / ${fmtBytes(storage.wal_limit_bytes)} WAL. Oldest retained data: ${date(storage.oldest_at)}. Reusable pages: ${storage.reusable_pages} (${fmtBytes(storage.reusable_pages*storage.page_size)}).`,storage.checkpoint_blocked?'A reader is blocking checkpointing. Check other database readers.':storage.coverage_shortened?'Retention or row/size bounds shortened coverage. Use actual retained coverage rather than assuming 30 full days.':'Recording remains bounded; reusable pages are already available to SQLite.'));
    }
    return `<p class="monitoring-note">Diagnostics generated ${escape(date(data.generated_at))}. Operational sample ${escape(date(operations?.sampled_at))}${operations?.stale?' · Stale':''}. Background samples refresh every 60 seconds; this page does not scan disks or run integrity checks.</p><div class="monitoring-overview">${cards.join('')}</div>`;
}
