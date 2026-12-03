import { randomUUID } from 'node:crypto';
import { HttpError } from '../http.ts';
import { awaitCompletion } from '../await-completion.ts';
import { object } from '../types.ts';
import type { PeerInfo } from '../rpc-types.ts';
import type { NodeMetricsSnapshot } from '../services/node-metrics.ts';
import type { PolicyEvent, PolicyAuditEvent } from '../peer-policy/types.ts';
import { normalizePolicyAddress } from '../peer-policy/observer.ts';
import { MonitoringStore } from './store.ts';
import { HistoryRecorder } from './recorder.ts';
import { AlertEngine } from './alerts.ts';
import { ConnectionHistoryTracker, connectionIdentity } from './connections.ts';
import { historyQuery } from './query.ts';
import { OperationalSampler } from './operations.ts';
import {
    ALERT_RULES,
    type MonitoringApi,
    type HistorySettings,
    type HistoryEvent,
    type HistoryPage,
    type HistoryTrends,
    type HistorySummary,
    type AlertSettings,
    type AlertInbox,
    type MonitoringDiagnostics,
    type RpcDiagnostics, type HistoryAction, type HistoryConnection, type HistoryConnectionsPage,
    type HistoryAttemptsPage, type PolicyOutcomeReport, type HistoryMarkers, type HistoryInspection
} from './types.ts';

interface Dependencies {
    build: { version: string; revision: string };
    managementEnabled: boolean;
    peers: () => {
        peers: unknown[];
        status: { connected: boolean | null; last_success_at: number | null; age_seconds: number | null };
    };
    rpc: () => RpcDiagnostics;
    geoip: () => { state: string };
    policy: () => { mode: string; state: string; failure: boolean };
    metrics: () => Promise<NodeMetricsSnapshot>;
    wall?: () => number;
    clock?: () => number;
}
const invalid = () => new HttpError(422, 'Invalid monitoring settings or query.', 'monitoring_invalid');
function fields(payload: unknown, names: string[]): payload is Record<string, unknown> {
    return (
        object(payload) && Object.keys(payload).length === names.length && names.every((n) => Object.hasOwn(payload, n))
    );
}

/** Monitoring is observational: it cannot change peers or the policy's authority. */
export class MonitoringService implements MonitoringApi {
    readonly store: MonitoringStore;
    private deps: Dependencies;
    private recorder = new HistoryRecorder();
    private engine = new AlertEngine();
    private settings: HistorySettings = { revision: 0, enabled: false, retention_days: 30 };
    private began: number;
    private lastSuccess: number | null = null;
    private lowSince: number | null = null;
    private lowOutbound = false;
    private timer: ReturnType<typeof setInterval> | null = null;
    private lastMinute: number | null = null;
    private previousTraffic: { time: number; sent: number; received: number; uptime: number | null } | null = null;
    private sampling = false;
    private sampleWork: Promise<void> | null = null;
    private closed = false;
    private started = false;
    private maintenanceAt: number;
    private persistenceDegraded = false;
    private startedAt: number | null = null;
    private lost = 0;
    private chain: Promise<void> = Promise.resolve();
    private wall: () => number;
    private clock: () => number;
    private connections = new ConnectionHistoryTracker();
    private actionIndex = new Map<string, HistoryAction>();
    private currentPeers: PeerInfo[] | null = null;
    private currentObservedAt: number | null = null;
    private connectionEpoch: string | null = null;
    private operations: OperationalSampler;
    private operationsAt = -Infinity;
    private capturePaused = false;
    private captureRequested = false;
    private tickWork: Promise<void> | null = null;
    constructor(dataDir: string, scope: string, deps: Dependencies, store?: MonitoringStore) {
        this.store = store ?? new MonitoringStore(dataDir, scope);
        this.deps = deps;
        this.wall = deps.wall ?? (() => Date.now() / 1000);
        this.clock = deps.clock ?? (() => performance.now() / 1000);
        this.began = this.clock();
        this.maintenanceAt = this.began;
        this.operations = new OperationalSampler(dataDir, this.store, this.wall);
    }
    async start() {
        if (!this.deps.managementEnabled || this.started || this.closed) return;
        this.started = true;
        try {
            await this.store.start();
            await this.store.request('prune', { now: this.wall() });
            this.settings = await this.store.request('settings');
            const coverage = await this.store.request<import('./types.ts').HistoryCoverage>('coverage');
            this.startedAt = coverage.started_at;
            const rules = await this.store.request<AlertSettings>('alertSettings');
            const incidents = await this.store.request<import('./types.ts').AlertIncident[]>('incidents');
            this.engine.restore(incidents, rules);
            this.recorder.setEnabled(this.settings.enabled, this.wall());
            this.connections.setEnabled(this.settings.enabled);
            if (this.settings.enabled) {
                await this.store.request('break_continuity', { reason: 'restart' });
                this.recorder.restart(this.wall());
                this.append(this.recorder.drain());
            }
        } catch {
            this.persistenceDegraded = true;
        }
        this.timer = setInterval(() => {
            void this.tick();
        }, 5000);
        this.timer.unref();
        this.operationsAt = this.clock();
        void this.operations.sample();
    }
    async stop() {
        this.closed = true;
        if (this.timer) clearInterval(this.timer);
        this.timer = null;
        await Promise.allSettled([this.chain, this.sampleWork, this.tickWork]);
        await this.operations.close();
        try { await this.store.flush(); await this.store.request('break_continuity', { reason: 'stopped' }); } catch { /* Optional recording preserves its prior data. */ }
        await this.store.close();
    }
    private append(events: HistoryEvent[], bucket?: import('./types.ts').HistoryBucket, actions: HistoryAction[] = []) {
        if (!this.settings.enabled || this.closed || this.capturePaused) return;
        const changes = this.connections.drain();
        const interrupted = changes.intervals.find(interval => interval.reason && !['recording_disabled', 'backup_capture'].includes(interval.reason));
        if (interrupted && !events.some(event => ['monitoring_gap', 'clock_gap'].includes(event.kind))) events.push({
            id: randomUUID(), time: this.wall(), source: 'peer', kind: interrupted.reason === 'clock_gap' ? 'clock_gap' : 'monitoring_gap',
            address: null, peer_id: null, reason: 'Detailed connection observation continuity ended: ' + interrupted.reason + '. Later observations use a fresh baseline.'
        });
        const dropped = this.lost + this.store.dropped;
        this.lost = 0;
        this.store.dropped = 0;
        void this.store
            .request('append', { events, bucket, ...changes, actions, now: this.wall(), dropped, recorded: true }, true)
            .then(() => {
                this.persistenceDegraded = false;
            })
            .catch((error) => {
                this.lost +=
                    dropped +
                    (error instanceof HttpError && error.code === 'history_overflow' ? 0 : events.length || 1);
                this.persistenceDegraded = true;
                this.connections.break('write_loss');
                this.recorder.setEnabled(false, this.wall());
                this.recorder.setEnabled(this.settings.enabled && !this.capturePaused, this.wall());
                this.previousTraffic = null;
            });
    }
    observe(peers: PeerInfo[] | null, observedAt: number) {
        const mono = observedAt / 1000,
            now = this.clock();
        this.currentPeers = peers && peers.length <= 2000 ? peers : null;
        if (this.currentPeers) this.currentObservedAt = this.wall();
        if (peers === null) {
            this.lowSince = null;
            this.lowOutbound = false;
            this.previousTraffic = null;
        } else {
            if (this.lastSuccess !== null && now - this.lastSuccess > 30) {
                this.lowSince = null;
                this.previousTraffic = null;
            }
            this.lastSuccess = now;
            const low =
                peers.every((p) => typeof p.inbound === 'boolean') &&
                peers.filter((p) => p.inbound === false).length < 4;
            if (low) {
                this.lowSince ??= mono;
                this.lowOutbound = mono - this.lowSince >= 120 && now - this.began >= 120;
            } else {
                this.lowSince = null;
                this.lowOutbound = false;
            }
        }
        this.connections.observe(peers, observedAt, this.wall());
        const epoch = this.connections.epochId();
        if (epoch !== this.connectionEpoch && this.recorder.baselineValid()) this.recorder.interrupt(this.wall());
        this.connectionEpoch = epoch;
        this.recorder.observe(peers, observedAt, this.wall());
        const events = this.recorder.drain();
        for (const event of events) {
            const connection = this.connections.eventConnection(event.peer_id, event.address, event.kind);
            event.connection_id = connection?.id ?? null;
            event.host = event.address ? normalizePolicyAddress(event.address) : null;
            event.linkage = connection ? 'exact_connection' : 'legacy_unlinked';
        }
        if (events.some((event) => event.kind === 'monitoring_gap' || event.kind === 'clock_gap'))
            this.previousTraffic = null;
        this.append(events);
    }
    policyEvent(event: PolicyEvent) {
        this.append([{ ...event, id: 'policy:' + event.id, source: 'policy' }]);
    }
    policyAudit(audit: PolicyAuditEvent) {
        if (!this.settings.enabled || this.capturePaused) return;
        const { event, action_id: actionId, target } = audit;
        const observedTarget = target ? this.connections.current(target) : null;
        let action = actionId ? this.actionIndex.get(actionId) : undefined;
        if (actionId && event.kind === 'requested') {
            const connection = observedTarget;
            action = { id: actionId, source: 'policy', kind: 'disconnect', requested_at: event.time, outcome_at: null, outcome: 'requested',
                connection_id: connection?.id ?? null, epoch_id: connection?.epoch_id ?? null, host: event.address, address: target?.addr ?? event.address,
                peer_id: event.peer_id, linkage: connection ? 'exact_connection' : 'legacy_unlinked' };
            this.actionIndex.set(actionId, action);
        }
        if (action && ['succeeded', 'failed', 'uncertain'].includes(event.kind)) {
            action = { ...action, outcome: event.kind as HistoryAction['outcome'], outcome_at: event.time };
            this.actionIndex.set(action.id, action);
        }
        this.trimActions();
        this.append([{ ...event, id: 'policy:' + event.id, source: 'policy', action_id: actionId,
            connection_id: action?.connection_id ?? observedTarget?.id ?? null, host: event.address, linkage: action?.linkage ?? (observedTarget ? 'exact_connection' : 'legacy_unlinked') }], undefined, action ? [action] : []);
    }
    private trimActions() {
        while (this.actionIndex.size > 5000) this.actionIndex.delete(this.actionIndex.keys().next().value!);
    }
    action(
        kind: string,
        address: string | null,
        peerId: number | null,
        outcome: 'requested' | 'succeeded' | 'failed' | 'uncertain', actionId: string = randomUUID()
    ) {
        if (!this.settings.enabled || this.capturePaused) return;
        let action = this.actionIndex.get(actionId);
        if (!action && outcome !== 'requested') {
            this.append([{ id: randomUUID(), time: this.wall(), source: 'manual', kind: kind + '_' + outcome, address, peer_id: peerId,
                action_id: actionId, connection_id: null, host: address ? normalizePolicyAddress(address) : null, linkage: 'legacy_unlinked',
                reason: 'An RPC outcome was recorded without its request; no connection linkage or request time is inferred.' }]);
            return;
        }
        if (!action) {
            const peer = this.currentPeers?.find(item => item.id === peerId);
            const connection = peer && this.lastSuccess !== null && this.clock() - this.lastSuccess <= 30 ? this.connections.current(peer) : null;
            action = { id: actionId, source: 'manual', kind, requested_at: this.wall(), outcome_at: null, outcome: 'requested',
                connection_id: connection?.id ?? null, epoch_id: connection?.epoch_id ?? null,
                host: address ? normalizePolicyAddress(address) : connection?.host ?? null, address: address ?? connection?.address ?? null, peer_id: peerId,
                linkage: connection ? 'snapshot_target' : address ? 'same_address' : 'legacy_unlinked' };
        }
        if (outcome !== 'requested') action = { ...action, outcome, outcome_at: this.wall(), address: address ?? action.address, host: address ? normalizePolicyAddress(address) : action.host };
        this.actionIndex.set(actionId, action); this.trimActions();
        this.append([
            {
                id: randomUUID(),
                time: this.wall(),
                source: 'manual',
                kind: kind + '_' + outcome,
                address,
                peer_id: peerId,
                action_id: actionId, connection_id: action.connection_id, host: action.host, linkage: action.linkage,
                reason:
                    outcome === 'succeeded'
                        ? 'RPC accepted the administrator request; later observations do not establish its cause.'
                        : outcome === 'requested'
                          ? 'Dashboard administrator requested this action.'
                          : outcome === 'uncertain'
                            ? 'The request outcome is uncertain; no automatic retry was sent.'
                            : 'The administrator request failed.'
            }
        ], undefined, [action]);
    }
    private async sampleMinute() {
        if (this.sampling || !this.settings.enabled || !this.recorder.baselineValid()) return;
        if (this.lastSuccess === null || this.clock() - this.lastSuccess > 30) {
            this.previousTraffic = null;
            return;
        }
        const minute = Math.floor(this.wall() / 60) * 60;
        if (minute === this.lastMinute) return;
        this.sampling = true;
        this.lastMinute = minute;
        try {
            const sample = await this.deps.metrics();
            if (this.closed || !this.settings.enabled) return;
            if (!this.recorder.baselineValid() || this.lastSuccess === null || this.clock() - this.lastSuccess > 30) {
                this.previousTraffic = null;
                return;
            }
            const now = this.clock(),
                p = this.previousTraffic;
            let rx: number | null = null,
                tx: number | null = null;
            if (sample.download_bytes !== null && sample.upload_bytes !== null) {
                if (
                    p &&
                    now > p.time &&
                    now - p.time <= 90 &&
                    (sample.uptime_sec === null || p.uptime === null || sample.uptime_sec >= p.uptime) &&
                    sample.download_bytes >= p.received &&
                    sample.upload_bytes >= p.sent
                ) {
                    rx = (sample.download_bytes - p.received) / (now - p.time);
                    tx = (sample.upload_bytes - p.sent) / (now - p.time);
                }
                this.previousTraffic = {
                    time: now,
                    sent: sample.upload_bytes,
                    received: sample.download_bytes,
                    uptime: sample.uptime_sec
                };
            } else this.previousTraffic = null;
            this.append([], { time: minute, ...this.recorder.counts(), rx_bps: rx, tx_bps: tx });
        } catch {
            this.previousTraffic = null;
        } finally {
            this.sampling = false;
        }
    }
    tick(): Promise<void> {
        if (this.tickWork) return this.tickWork;
        if (this.captureRequested || this.closed) return Promise.resolve();
        const work = this.tickOnce().finally(() => { if (this.tickWork === work) this.tickWork = null; });
        this.tickWork = work; return work;
    }
    private async tickOnce() {
        if (this.closed || !this.deps.managementEnabled || this.capturePaused) return;
        const now = this.clock(),
            policy = this.deps.policy();
        if (now - this.operationsAt >= 60) { this.operationsAt = now; void this.operations.sample(); }
        if (now - this.maintenanceAt >= 3600) {
            this.maintenanceAt = now;
            try {
                await this.store.request('prune', { now: this.wall() });
            } catch {
                this.persistenceDegraded = true;
            }
            if (this.closed) return;
        }
        const changes = this.engine.tick(this.wall(), {
            peer_data: now - (this.lastSuccess ?? this.began) >= 60,
            low_outbound: this.lastSuccess !== null && now - this.lastSuccess <= 30 && this.lowOutbound,
            policy_failure: policy.mode !== 'off' && policy.failure,
            recording_failure: this.settings.enabled && Boolean(this.store.error || this.lost || this.store.dropped)
        });
        for (const incident of changes) await this.persistIncident(incident);
        if (!this.sampleWork) {
            const work = this.sampleMinute();
            this.sampleWork = work;
            void work.finally(() => {
                if (this.sampleWork === work) this.sampleWork = null;
            });
        }
        await this.sampleWork;
    }
    private async persistIncident(incident: import('./types.ts').AlertIncident) {
        try {
            await this.store.request('incident', { incident, now: this.wall() });
        } catch {
            this.persistenceDegraded = true;
        }
    }
    async historySettings() {
        return { ...this.settings };
    }
    setHistorySettings(payload: unknown, signal?: AbortSignal): Promise<HistorySettings> {
        const operation = this.chain.then(async () => {
            signal?.throwIfAborted();
            if (
                !fields(payload, ['expected_revision', 'enabled']) ||
                !Number.isSafeInteger(payload.expected_revision) ||
                Number(payload.expected_revision) < 0 ||
                typeof payload.enabled !== 'boolean'
            )
                throw invalid();
            const changed = payload.enabled !== this.settings.enabled;
            const settings = await this.store.request<HistorySettings>(
                'configure',
                { ...payload, now: this.wall() },
                false,
                signal
            );
            this.settings = settings;
            if (changed) {
                this.recorder.setEnabled(settings.enabled, this.wall());
                this.connections.setEnabled(settings.enabled);
                if (!settings.enabled) {
                    const changes = this.connections.drain();
                    await this.store.request('append', { events: [], ...changes, now: this.wall(), recorded: true }, true);
                    this.actionIndex.clear();
                }
                if (settings.enabled) this.startedAt = this.wall();
                this.previousTraffic = null;
                this.lastMinute = null;
                this.append(this.recorder.drain());
            }
            return { ...settings };
        });
        this.chain = operation.then(
            () => {},
            () => {}
        );
        return operation;
    }
    private query(query: URLSearchParams, events = false, collection = 'events') {
        return historyQuery(query, this.wall(), events, collection);
    }
    inspectConnection(payload: unknown): HistoryInspection {
        const names = ['id', 'addr', 'conntime', 'network', 'inbound', 'connection_type', 'transport_protocol_type', 'session_id'];
        if (!fields(payload, names) || !Number.isSafeInteger(payload.id) || Number(payload.id) < 0 || typeof payload.addr !== 'string'
            || !Number.isSafeInteger(payload.conntime) || typeof payload.inbound !== 'boolean') throw invalid();
        if (this.lastSuccess === null || this.clock() - this.lastSuccess > 30 || !this.currentPeers)
            throw new HttpError(409, 'Current peer evidence is stale. Refresh before inspecting this connection.', 'connection_changed');
        const peer = this.currentPeers.find(item => item.id === payload.id);
        const selected = payload as unknown as PeerInfo;
        const normalized = (item: PeerInfo) => ({ ...item, transport_protocol_type: item.transport_protocol_type || '', session_id: item.session_id || '' });
        if (!peer || connectionIdentity(normalized(peer)) !== connectionIdentity(normalized(selected)))
            throw new HttpError(409, 'This connection ended or changed. Select its replacement explicitly.', 'connection_changed');
        const connection = this.connections.current(peer);
        return { connection: connection ? structuredClone(connection) : null, recording: this.settings.enabled, observed_at: this.currentObservedAt!, linkage: connection ? 'exact_connection' : 'unavailable' };
    }
    async historyConnections(query: URLSearchParams): Promise<HistoryConnectionsPage> { return this.store.request('connections', this.query(query, true, 'connections')); }
    async historyConnection(query: URLSearchParams): Promise<HistoryConnection> {
        if ([...query.keys()].length !== 1 || !/^[a-zA-Z0-9:_-]{1,128}$/.test(query.get('connection_id') ?? '')) throw invalid();
        const result = await this.store.request<HistoryConnection | null>('connection', { connection_id: query.get('connection_id') });
        if (!result) throw new HttpError(404, 'Recorded connection is unavailable or expired.', 'connection_not_found');
        return result;
    }
    async policyOutcomes(query: URLSearchParams): Promise<PolicyOutcomeReport> { return this.store.request('outcomes', this.query(query)); }
    async policyAttempts(query: URLSearchParams): Promise<HistoryAttemptsPage> {
        if (query.has('source') && (query.getAll('source').length !== 1 || query.get('source') !== 'policy')) throw invalid();
        const selected = new URLSearchParams(query); selected.set('source', 'policy');
        return this.store.request('attempts', this.query(selected, true, 'actions'));
    }
    async historyMarkers(query: URLSearchParams): Promise<HistoryMarkers> { return this.store.request('markers', this.query(query)); }
    async pauseCapture(signal?: AbortSignal): Promise<() => void> {
        signal?.throwIfAborted();
        if (this.captureRequested) throw new HttpError(409, 'Recording capture is already paused.', 'backup_busy');
        this.captureRequested = true;
        try {
            await awaitCompletion(Promise.all([this.tickWork, this.sampleWork, this.chain]), signal);
            signal?.throwIfAborted();
            this.connections.break('backup_capture'); this.connections.setEnabled(false); this.recorder.setEnabled(false, this.wall());
            this.append([{ id: randomUUID(), time: this.wall(), source: 'peer', kind: 'monitoring_gap', address: null, peer_id: null, reason: 'Recording paused briefly for an application backup; a fresh baseline follows.' }]);
            this.capturePaused = true;
            await awaitCompletion(this.store.flush(signal), signal); signal?.throwIfAborted();
        } catch (error) { this.captureRequested = false; this.capturePaused = false; this.connections.setEnabled(this.settings.enabled); this.recorder.setEnabled(this.settings.enabled, this.wall()); throw error; }
        let resumed = false;
        return () => { if (resumed) return; resumed = true; this.captureRequested = false; this.capturePaused = false; this.connections.setEnabled(this.settings.enabled); this.recorder.setEnabled(this.settings.enabled, this.wall()); this.previousTraffic = null; this.lastMinute = null; };
    }
    async historyEvents(query: URLSearchParams): Promise<HistoryPage> {
        return this.store.request('events', this.query(query, true));
    }
    async historyTrends(query: URLSearchParams): Promise<HistoryTrends> {
        return this.store.request('trends', this.query(query));
    }
    async historySummary(query: URLSearchParams): Promise<HistorySummary> {
        return this.store.request('summary', this.query(query));
    }
    diagnostics(): MonitoringDiagnostics {
        const peers = this.deps.peers();
        return {
            generated_at: this.wall(),
            build: { ...this.deps.build },
            peers: {
                connected: peers.status.connected,
                last_success_at: peers.status.last_success_at,
                age_seconds: peers.status.age_seconds,
                count: peers.peers.length
            },
            rpc: this.deps.rpc(),
            geoip: this.deps.geoip(),
            policy: this.deps.policy(),
            operations: this.operations.snapshot(),
            recorder: {
                enabled: this.settings.enabled,
                available: !this.store.error && !this.persistenceDegraded,
                queued: this.store.queued,
                dropped: this.lost + this.store.dropped,
                error: this.store.error ?? (this.persistenceDegraded ? 'Monitoring persistence is degraded.' : null),
                started_at: this.startedAt
            }
        };
    }
    async alerts(): Promise<AlertInbox> {
        return {
            incidents: this.engine.snapshot(),
            persistence_degraded: this.persistenceDegraded || Boolean(this.store.error)
        };
    }
    async acknowledge(payload: unknown, signal?: AbortSignal): Promise<AlertInbox> {
        signal?.throwIfAborted();
        if (!fields(payload, ['id']) || typeof payload.id !== 'string' || payload.id.length > 128) throw invalid();
        const incident = this.engine.acknowledge(payload.id, this.wall());
        if (!incident) throw new HttpError(404, 'Alert not found.');
        await this.persistIncident(incident);
        return this.alerts();
    }
    async alertSettings() {
        return structuredClone(this.engine.settings);
    }
    async setAlertSettings(payload: unknown, signal?: AbortSignal): Promise<AlertSettings> {
        signal?.throwIfAborted();
        if (
            !fields(payload, ['expected_revision', 'rules']) ||
            !Number.isSafeInteger(payload.expected_revision) ||
            Number(payload.expected_revision) < 0 ||
            !object(payload.rules) ||
            Object.keys(payload.rules).length !== 4 ||
            ALERT_RULES.some((rule) => typeof (payload.rules as Record<string, unknown>)[rule] !== 'boolean')
        )
            throw invalid();
        const value = await this.store.request<AlertSettings>('configureAlerts', payload, false, signal);
        this.engine.settings = value;
        return structuredClone(value);
    }
}
