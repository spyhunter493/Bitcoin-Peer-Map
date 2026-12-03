import { HttpError } from '../../src/server/http.ts';
import { object } from '../../src/server/types.ts';
import { ALERT_RULES, type MonitoringApi, type HistorySettings, type HistoryEvent, type HistoryCoverage, type AlertSettings, type AlertIncident, type MonitoringDiagnostics, type HistoryConnection, type PolicyOutcomeReport } from '../../src/server/monitoring/types.ts';

export const MONITORING_REQUESTS: Record<string, unknown> = {
    '/api/backups': {},
    '/api/backups/delete': { id: '11111111-1111-4111-8111-111111111111' },
    '/api/history/inspection': { id: 1, addr: '198.51.100.1:8333', conntime: 1000, network: 'ipv4', inbound: true, connection_type: 'inbound', transport_protocol_type: null, session_id: null },
    '/api/history/settings': { expected_revision: 0, enabled: true },
    '/api/alerts': { id: 'fixture-alert' },
    '/api/alerts/settings': { expected_revision: 0, rules: { peer_data: true, low_outbound: true, policy_failure: true, recording_failure: true } },
    '/api/peer-policy/annotations': { expected_revision: 0, address: '198.51.100.1', label: 'Remote wallet', note: 'Fixture operator metadata.' },
    '/api/saved-views': { expected_revision: 0, operation: 'create', name: 'All peers', kind: 'peers', state: { query: '', networks: ['ipv4', 'ipv6', 'onion', 'i2p', 'cjdns'], filter: null, private_mode: false, columns: ['id', 'ip'], sort: { key: null, direction: null } } },
};

/** In-memory browser fixture: production recorder/storage are tested separately. */
export class FixtureMonitoring implements MonitoringApi {
    private settings: HistorySettings = { revision: 0, enabled: false, retention_days: 30 };
    private rules: AlertSettings = { revision: 0, rules: { peer_data: true, low_outbound: true, policy_failure: true, recording_failure: true } };
    private began = Date.now() / 1000 - 86400;
    private incidents: AlertIncident[] = [{ id: 'fixture-alert', rule: 'peer_data', state: 'active', raised_at: this.began, resolved_at: null, acknowledged_at: null, message: 'Fixture outage <img src=x onerror="window.monitoringInjection=true">' }];
    private events: HistoryEvent[] = Array.from({ length: 151 }, (_, index) => ({ id: `fixture-${index}`, time: Date.now() / 1000 - (index + 1) * 60,
        source: index % 3 === 0 ? 'policy' : index % 3 === 1 ? 'manual' : 'peer', kind: index % 3 === 0 ? 'succeeded' : 'arrival',
        address: '198.51.100.' + (index % 200 + 1), peer_id: index, connection_id: `fixture-connection-${index%20+1}`, action_id: index%3===0 ? `fixture-action-${index}` : null, host: '198.51.100.' + (index % 200 + 1), linkage: 'exact_connection',
        reason: index ? 'Fixture observation; departure cause is unknown.' : '<img src=x onerror="window.monitoringInjection=true">' }));
    private coverage(): HistoryCoverage { return { recording: this.settings.enabled, started_at: this.began, oldest_at: this.events.at(-1)?.time ?? null,
        newest_at: this.events[0]?.time ?? null, gaps: 1, dropped: 2, incomplete: true }; }
    async historySettings() { return { ...this.settings }; }
    async setHistorySettings(payload: unknown) {
        if (!object(payload) || Object.keys(payload).length !== 2 || typeof payload.enabled !== 'boolean') throw new HttpError(422, 'Invalid recording settings.');
        if (payload.expected_revision !== this.settings.revision) throw new HttpError(409, 'History settings changed.');
        this.settings = { ...this.settings, revision: this.settings.revision + 1, enabled: payload.enabled };
        return this.historySettings();
    }
    async historyEvents(query: URLSearchParams) {
        const limitText = query.get('limit') || '50', cursorText = query.get('cursor') || '0';
        if (!/^\d+$/.test(limitText) || Number(limitText) < 1 || Number(limitText) > 100 || !/^\d+$/.test(cursorText)) throw new HttpError(422, 'Invalid history pagination.');
        const cursor = Number(cursorText), limit = Number(limitText);
        const source = query.get('source'), kind = query.get('kind'), search = (query.get('search') || '').toLowerCase();
        const matching = this.events.filter(event => (!source || event.source === source) && (!kind || event.kind === kind) &&
            (!search || `${event.address} ${event.reason}`.toLowerCase().includes(search)) && (!query.get('host') || event.host===query.get('host')) && (!query.get('connection_id') || event.connection_id===query.get('connection_id')) && (!query.get('action_id') || event.action_id===query.get('action_id')) && (!query.get('from') || event.time>=Number(query.get('from'))) && (!query.get('to') || event.time<Number(query.get('to'))));
        const events = matching.slice(cursor, cursor + limit);
        return { events, next_cursor: cursor + limit < matching.length ? String(cursor + limit) : null, coverage: this.coverage() };
    }
    async historyTrends(_query: URLSearchParams) {
        return { buckets: Array.from({ length: 30 }, (_, index) => ({ time: Math.floor(Date.now() / 60000) * 60 - (29 - index) * 60,
            inbound: 30 + index % 4, outbound: 12, networks: { ipv4: 30, onion: 12 }, rx_bps: index === 10 ? null : 1000 + index * 100,
            tx_bps: index === 10 ? null : 500 + index * 50 })), coverage: this.coverage() };
    }
    async historySummary(query: URLSearchParams) {
        return { window: (query.get('window') || '24h') as '1h' | '24h' | '7d' | '30d', accepted_requests: 12, observed_departures: 10, same_host_returns: 5, coverage: this.coverage() };
    }
    private connection(id = 'fixture-connection-1'): HistoryConnection {
        return { id, epoch_id:'fixture-epoch', peer_id:1, address:'198.51.100.1:8333', host:'198.51.100.1', reported_connected_at:this.began-3600, first_observed_at:this.began, last_observed_at:Date.now()/1000, network:'ipv4',direction:'inbound',connection_type:'inbound',transport:'v2',software:'Fixture',baseline:true,departure_observed_at:null,departure_lower_at:null,ended_at:null,end_reason:null,return_connection_id:null,return_observed_at:null,return_ambiguous:false };
    }
    inspectConnection(payload: unknown) {
        if(!object(payload)||typeof payload.id!=='number'||typeof payload.addr!=='string'||typeof payload.conntime!=='number')throw new HttpError(422,'Invalid selected connection.');
        const connection=this.settings.enabled ? {...this.connection(),peer_id:payload.id,address:payload.addr,reported_connected_at:payload.conntime,host:String(payload.addr).split(':')[0]} : null;
        return {connection,recording:this.settings.enabled,observed_at:Date.now()/1000,linkage:connection?'exact_connection' as const:'unavailable' as const};
    }
    async historyConnection(query:URLSearchParams){return this.connection(query.get('connection_id')||'fixture-connection-1');}
    async historyConnections(_query:URLSearchParams){return {connections:[this.connection()],next_cursor:null,coverage:this.coverage()};}
    async policyOutcomes(query:URLSearchParams):Promise<PolicyOutcomeReport>{return {from:Number(query.get('from')),to:Number(query.get('to')),linkage_started_at:this.began,coverage:this.coverage(),requests:{requested:12,accepted:10,failed:1,uncertain:1,pending:0,legacy_unlinked:0},cohorts:{targets:10,departed:8,returned:4,none_yet:2,ambiguous:1,censored:3},return_bands:{under_5m:1,from_5m_to_30m:2,from_30m_to_1h:1,over_1h:0},horizons:[{seconds:300,eligible:8,returned:1,no_return_observed:7,excluded:2},{seconds:1800,eligible:6,returned:3,no_return_observed:3,excluded:4},{seconds:3600,eligible:4,returned:3,no_return_observed:1,excluded:6}]};}
    async policyAttempts(_query:URLSearchParams){return {attempts:[{id:'fixture-action-0',source:'policy' as const,kind:'disconnect',requested_at:this.began+600,outcome_at:this.began+601,outcome:'succeeded' as const,connection_id:'fixture-connection-1',host:'198.51.100.1',address:'198.51.100.1:8333',peer_id:1,epoch_id:'fixture-epoch',linkage:'exact_connection' as const}],next_cursor:null,coverage:this.coverage()};}
    async historyMarkers(_query:URLSearchParams){return {markers:[{time:Math.floor(Date.now()/60000)*60-600,end_time:Math.floor(Date.now()/60000)*60-540,kind:'gap' as const,count:1,label:'Observation gap'}],coverage:this.coverage()};}
    diagnostics(): MonitoringDiagnostics {
        return { generated_at: Date.now() / 1000, build: { version: 'fixture', revision: 'abcdef0123456789' },
            peers: { connected: true, last_success_at: Date.now() / 1000, age_seconds: 0, count: 40 },
            rpc: { active: 0, queued: 0, capacity: 8, queue_limit: 32, calls: 123, failures: 1, methods: [{ method: 'getpeerinfo', samples: 20, average_ms: 5, p95_ms: 9, failures: 1 }] },
            geoip: { state: 'disabled' }, policy: { mode: 'off', state: 'disabled', failure: false },
            operations:{sampled_at:Date.now()/1000,stale:false,error:null,process:{rss_bytes:80000000,heap_used_bytes:20000000,heap_total_bytes:40000000,heap_limit_bytes:1000000000,event_loop_p95_ms:2.5},volume:{total_bytes:10000000000,available_bytes:8000000000,free_bytes:8000000000},storage:{database_bytes:1048576,wal_bytes:0,shm_bytes:0,page_size:4096,allocated_pages:256,reusable_pages:10,events:151,buckets:30,connections:20,actions:12,intervals:3,event_limit:250000,bucket_limit:45000,connection_limit:100000,action_limit:50000,interval_limit:50000,database_limit_bytes:268435456,wal_limit_bytes:8388608,oldest_at:this.began,coverage_shortened:true,checkpoint_blocked:false}},
            recorder: { enabled: this.settings.enabled, available: true, queued: 0, dropped: 2, error: null, started_at: this.began } };
    }
    async alerts() { return { incidents: structuredClone(this.incidents), persistence_degraded: false }; }
    async acknowledge(payload: unknown) {
        if (!object(payload) || typeof payload.id !== 'string') throw new HttpError(422, 'Invalid acknowledgment.');
        const item = this.incidents.find(incident => incident.id === payload.id);
        if (!item) throw new HttpError(404, 'Alert not found.');
        item.acknowledged_at = Date.now() / 1000;
        return this.alerts();
    }
    async alertSettings() { return structuredClone(this.rules); }
    async setAlertSettings(payload: unknown) {
        if (!object(payload) || !object(payload.rules) || Object.keys(payload.rules).length !== 4 || ALERT_RULES.some(rule => typeof (payload.rules as Record<string, unknown>)[rule] !== 'boolean')) throw new HttpError(422, 'Invalid rules.');
        if (payload.expected_revision !== this.rules.revision) throw new HttpError(409, 'Alert settings changed.');
        this.rules = { revision: this.rules.revision + 1, rules: payload.rules as AlertSettings['rules'] };
        return this.alertSettings();
    }
}
