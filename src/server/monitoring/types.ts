export const HISTORY_RETENTION_SECONDS = 30 * 86400;
export const HISTORY_WINDOWS = { '1h': 3600, '24h': 86400, '7d': 7 * 86400, '30d': HISTORY_RETENTION_SECONDS } as const;
export type HistoryWindow = keyof typeof HISTORY_WINDOWS;
export interface HistorySettings {
    revision: number;
    enabled: boolean;
    retention_days: 30;
}
export interface HistoryEvent {
    id: string;
    time: number;
    source: 'peer' | 'manual' | 'policy';
    kind: string;
    address: string | null;
    peer_id: number | null;
    reason: string;
    connection_id?: string | null;
    action_id?: string | null;
    host?: string | null;
    linkage?: 'exact_connection' | 'snapshot_target' | 'same_address' | 'legacy_unlinked' | 'ambiguous';
}
export interface HistoryConnection {
    id: string; epoch_id: string; peer_id: number; address: string; host: string;
    reported_connected_at: number; first_observed_at: number; last_observed_at: number;
    network: string; direction: 'inbound' | 'outbound'; connection_type: string; transport: string; software: string;
    baseline: boolean; departure_observed_at: number | null; departure_lower_at: number | null;
    ended_at: number | null; end_reason: string | null;
    return_connection_id: string | null; return_observed_at: number | null; return_ambiguous: boolean;
    ambiguity_observed_at?: number | null;
}
export interface ObservationInterval { id: string; started_at: number; last_observed_at: number; ended_at: number | null; reason: string | null }
export interface HistoryAction {
    id: string; source: 'manual' | 'policy'; kind: string; requested_at: number; outcome_at: number | null;
    outcome: 'requested' | 'succeeded' | 'failed' | 'uncertain'; connection_id: string | null;
    host: string | null; address: string | null; peer_id: number | null; epoch_id: string | null;
    linkage: 'exact_connection' | 'snapshot_target' | 'same_address' | 'legacy_unlinked' | 'ambiguous';
}
export interface HistoryConnectionsPage { connections: HistoryConnection[]; next_cursor: string | null; coverage: HistoryCoverage }
export interface HistoryAttemptsPage { attempts: HistoryAction[]; next_cursor: string | null; coverage: HistoryCoverage }
export interface HistoryInspection { connection: HistoryConnection | null; recording: boolean; observed_at: number; linkage: 'exact_connection' | 'unavailable' }
export interface PolicyOutcomeReport {
    from: number; to: number; linkage_started_at: number | null; coverage: HistoryCoverage;
    requests: { requested: number; accepted: number; failed: number; uncertain: number; pending: number; legacy_unlinked: number };
    cohorts: { targets: number; departed: number; returned: number; none_yet: number; ambiguous: number; censored: number };
    return_bands: { under_5m: number; from_5m_to_30m: number; from_30m_to_1h: number; over_1h: number };
    horizons: { seconds: number; eligible: number; returned: number; no_return_observed: number; excluded: number }[];
}
export interface HistoryMarker { time: number; end_time: number; kind: 'policy' | 'alert' | 'gap'; count: number; label: string }
export interface HistoryMarkers { markers: HistoryMarker[]; coverage: HistoryCoverage }
export interface StorageStatistics {
    database_bytes: number; wal_bytes: number; shm_bytes: number; page_size: number; allocated_pages: number; reusable_pages: number;
    events: number; buckets: number; connections: number; actions: number; intervals: number;
    event_limit: number; bucket_limit: number; connection_limit: number; action_limit: number; interval_limit: number;
    database_limit_bytes: number; wal_limit_bytes: number; oldest_at: number | null; coverage_shortened: boolean; checkpoint_blocked: boolean;
}
export interface OperationalDiagnostics {
    sampled_at: number | null; stale: boolean; error: string | null;
    process: { rss_bytes: number; heap_used_bytes: number; heap_total_bytes: number; heap_limit_bytes: number; event_loop_p95_ms: number } | null;
    volume: { total_bytes: number; available_bytes: number; free_bytes: number } | null;
    storage: StorageStatistics | null;
}
export interface HistoryCoverage {
    recording: boolean;
    started_at: number | null;
    oldest_at: number | null;
    newest_at: number | null;
    gaps: number;
    dropped: number;
    incomplete: boolean;
}
export interface HistoryPage {
    events: HistoryEvent[];
    next_cursor: string | null;
    coverage: HistoryCoverage;
}
export interface HistoryBucket {
    time: number;
    inbound: number;
    outbound: number;
    networks: Record<string, number>;
    rx_bps: number | null;
    tx_bps: number | null;
    sample_count?: number;
    expected_samples?: number;
    partial?: boolean;
}
export interface HistoryTrends {
    buckets: HistoryBucket[];
    coverage: HistoryCoverage;
}
export interface HistorySummary {
    window: HistoryWindow | null;
    accepted_requests: number;
    observed_departures: number;
    same_host_returns: number;
    coverage: HistoryCoverage;
}
export const ALERT_RULES = ['peer_data', 'low_outbound', 'policy_failure', 'recording_failure'] as const;
export type AlertRule = (typeof ALERT_RULES)[number];
export interface AlertSettings {
    revision: number;
    rules: Record<AlertRule, boolean>;
}
export interface AlertIncident {
    id: string;
    rule: AlertRule;
    state: 'active' | 'resolved';
    raised_at: number;
    resolved_at: number | null;
    acknowledged_at: number | null;
    message: string;
}
export interface AlertInbox {
    incidents: AlertIncident[];
    persistence_degraded: boolean;
}
export interface RecorderHealth {
    enabled: boolean;
    available: boolean;
    queued: number;
    dropped: number;
    error: string | null;
    started_at: number | null;
}
export interface RpcDiagnostics {
    active: number;
    queued: number;
    capacity: number;
    queue_limit: number;
    calls: number;
    failures: number;
    methods: { method: string; samples: number; average_ms: number; p95_ms: number; failures: number }[];
}
export interface MonitoringDiagnostics {
    generated_at: number;
    build: { version: string; revision: string };
    peers: { connected: boolean | null; last_success_at: number | null; age_seconds: number | null; count: number };
    rpc: RpcDiagnostics;
    geoip: { state: string };
    policy: { mode: string; state: string; failure: boolean };
    recorder: RecorderHealth;
    operations?: OperationalDiagnostics;
}
export interface MonitoringApi {
    historySettings(): Promise<HistorySettings>;
    setHistorySettings(payload: unknown, signal?: AbortSignal): Promise<HistorySettings>;
    historyEvents(query: URLSearchParams): Promise<HistoryPage>;
    historyTrends(query: URLSearchParams): Promise<HistoryTrends>;
    historySummary(query: URLSearchParams): Promise<HistorySummary>;
    inspectConnection?(payload: unknown): HistoryInspection;
    historyConnections?(query: URLSearchParams): Promise<HistoryConnectionsPage>;
    historyConnection?(query: URLSearchParams): Promise<HistoryConnection>;
    policyOutcomes?(query: URLSearchParams): Promise<PolicyOutcomeReport>;
    policyAttempts?(query: URLSearchParams): Promise<HistoryAttemptsPage>;
    historyMarkers?(query: URLSearchParams): Promise<HistoryMarkers>;
    diagnostics(): MonitoringDiagnostics;
    alerts(): Promise<AlertInbox>;
    acknowledge(payload: unknown, signal?: AbortSignal): Promise<AlertInbox>;
    alertSettings(): Promise<AlertSettings>;
    setAlertSettings(payload: unknown, signal?: AbortSignal): Promise<AlertSettings>;
}
