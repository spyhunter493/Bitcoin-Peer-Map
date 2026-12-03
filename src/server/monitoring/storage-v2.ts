import type { DatabaseSync } from 'node:sqlite';
import { existsSync, statSync } from 'node:fs';
import { nextCursor } from './query.ts';
import type { HistoryAction, HistoryConnection, HistoryCoverage, ObservationInterval, PolicyOutcomeReport, StorageStatistics, HistoryMarker } from './types.ts';

const CONNECTION_LIMIT = 100000, ACTION_LIMIT = 50000, INTERVAL_LIMIT = 50000;
type Data = Record<string, unknown>;
export class HistoryV2 {
    private db: DatabaseSync; private scope: string;
    private limits: { connections: number; actions: number; intervals: number; softBytes: number };
    constructor(db: DatabaseSync, scope: string, limits: Partial<{ connections: number; actions: number; intervals: number; softBytes: number }> = {}) {
        this.db = db; this.scope = scope;
        this.limits = { connections: CONNECTION_LIMIT, actions: ACTION_LIMIT, intervals: INTERVAL_LIMIT, softBytes: 224 * 1024 * 1024, ...limits };
    }
    migrate(version: number) {
        if (version === 2) return;
        this.db.exec('BEGIN IMMEDIATE');
        try {
            this.db.exec(`ALTER TABLE events ADD COLUMN connection_id TEXT; ALTER TABLE events ADD COLUMN action_id TEXT;
                ALTER TABLE events ADD COLUMN host TEXT; ALTER TABLE events ADD COLUMN linkage TEXT;
                ALTER TABLE metadata ADD COLUMN linkage_started_at REAL; ALTER TABLE metadata ADD COLUMN coverage_lost_before REAL;
                CREATE TABLE connections(seq INTEGER PRIMARY KEY AUTOINCREMENT,scope TEXT NOT NULL,id TEXT NOT NULL,epoch_id TEXT NOT NULL,host TEXT NOT NULL,first_observed_at REAL NOT NULL,last_observed_at REAL NOT NULL,payload TEXT NOT NULL,UNIQUE(scope,id));
                CREATE INDEX connections_scope_host ON connections(scope,host,seq DESC);
                CREATE TABLE actions(seq INTEGER PRIMARY KEY AUTOINCREMENT,scope TEXT NOT NULL,id TEXT NOT NULL,source TEXT NOT NULL,requested_at REAL NOT NULL,connection_id TEXT,host TEXT,payload TEXT NOT NULL,UNIQUE(scope,id));
                CREATE INDEX actions_scope_time ON actions(scope,requested_at,seq DESC);
                CREATE TABLE observation_intervals(seq INTEGER PRIMARY KEY AUTOINCREMENT,scope TEXT NOT NULL,id TEXT NOT NULL,started_at REAL NOT NULL,last_observed_at REAL NOT NULL,ended_at REAL,reason TEXT,UNIQUE(scope,id));
                CREATE INDEX events_connection ON events(scope,connection_id,seq DESC);
                CREATE INDEX events_action ON events(scope,action_id,seq DESC);
                CREATE INDEX events_host ON events(scope,host,seq DESC);
                PRAGMA user_version=2; COMMIT;`);
        } catch (error) { this.db.exec('ROLLBACK'); throw error; }
    }
    append(data: Data) {
        const now = Number(data.now);
        if (Number(data.dropped ?? 0) > 0) this.db.prepare("UPDATE observation_intervals SET ended_at=last_observed_at,reason='write_loss' WHERE scope=? AND ended_at IS NULL").run(this.scope);
        const connection = this.db.prepare(`INSERT INTO connections(scope,id,epoch_id,host,first_observed_at,last_observed_at,payload) VALUES(?,?,?,?,?,?,?)
            ON CONFLICT(scope,id) DO UPDATE SET last_observed_at=excluded.last_observed_at,payload=excluded.payload`);
        for (const row of (data.connections ?? []) as HistoryConnection[]) connection.run(this.scope, row.id, row.epoch_id, row.host, row.first_observed_at, row.last_observed_at, JSON.stringify(row));
        const interval = this.db.prepare(`INSERT INTO observation_intervals(scope,id,started_at,last_observed_at,ended_at,reason) VALUES(?,?,?,?,?,?)
            ON CONFLICT(scope,id) DO UPDATE SET last_observed_at=excluded.last_observed_at,ended_at=CASE WHEN observation_intervals.ended_at IS NOT NULL THEN observation_intervals.ended_at ELSE excluded.ended_at END,reason=COALESCE(observation_intervals.reason,excluded.reason)`);
        for (const row of (data.intervals ?? []) as ObservationInterval[]) interval.run(this.scope, row.id, row.started_at, row.last_observed_at, row.ended_at, row.reason);
        const action = this.db.prepare(`INSERT INTO actions(scope,id,source,requested_at,connection_id,host,payload) VALUES(?,?,?,?,?,?,?)
            ON CONFLICT(scope,id) DO UPDATE SET connection_id=excluded.connection_id,host=excluded.host,payload=excluded.payload`);
        for (const row of (data.actions ?? []) as HistoryAction[]) action.run(this.scope, row.id, row.source, row.requested_at, row.connection_id, row.host, JSON.stringify(row));
        if ((data.connections as unknown[] | undefined)?.length || (data.intervals as unknown[] | undefined)?.length)
            this.db.prepare('UPDATE metadata SET linkage_started_at=COALESCE(linkage_started_at,?) WHERE scope=?').run(now, this.scope);
    }
    /** Record losses for their actual owners before deleting rows globally.
     * A retained-time floor is different from the wall time of maintenance. */
    noteDeletion(table: 'events' | 'buckets' | 'connections' | 'actions' | 'observation_intervals', where: string, args: (string | number)[] = []) {
        const timeColumn = table === 'events' || table === 'buckets' ? 'time' : table === 'actions' ? 'requested_at' : 'last_observed_at';
        const affected = this.db.prepare(`SELECT scope,MAX(${timeColumn}) boundary FROM ${table} WHERE ${where} GROUP BY scope`).all(...args);
        for (const row of affected) if (typeof row.boundary === 'number') this.noteScopeLoss(String(row.scope), row.boundary);
    }
    private noteScopeLoss(scope: string, time: number) {
        this.db.prepare('UPDATE metadata SET incomplete=1,coverage_lost_before=MAX(COALESCE(coverage_lost_before,0),?) WHERE scope=?').run(time, scope);
    }
    private connectionIsHistorical = `(json_extract(payload,'$.ended_at') IS NOT NULL OR NOT EXISTS
        (SELECT 1 FROM observation_intervals i WHERE i.scope=connections.scope AND i.id=connections.epoch_id AND i.ended_at IS NULL))`;
    /** Materialize epoch end metadata before an interval itself can expire. */
    private closeEndedConnections() {
        this.db.exec(`UPDATE connections SET
            last_observed_at=(SELECT i.last_observed_at FROM observation_intervals i WHERE i.scope=connections.scope AND i.id=connections.epoch_id),
            payload=json_set(payload,'$.last_observed_at',(SELECT i.last_observed_at FROM observation_intervals i WHERE i.scope=connections.scope AND i.id=connections.epoch_id),
                '$.ended_at',(SELECT i.ended_at FROM observation_intervals i WHERE i.scope=connections.scope AND i.id=connections.epoch_id),
                '$.end_reason',(SELECT i.reason FROM observation_intervals i WHERE i.scope=connections.scope AND i.id=connections.epoch_id))
            WHERE json_extract(payload,'$.ended_at') IS NULL AND EXISTS
                (SELECT 1 FROM observation_intervals i WHERE i.scope=connections.scope AND i.id=connections.epoch_id AND i.ended_at IS NOT NULL)`);
    }
    private removeOldest(table: 'events' | 'connections' | 'actions' | 'observation_intervals', count: number) {
        if (count < 1) return;
        const eligible = table === 'connections' ? this.connectionIsHistorical : table === 'observation_intervals' ? 'ended_at IS NOT NULL' : '1';
        const where = `seq IN (SELECT seq FROM ${table} WHERE ${eligible} ORDER BY seq LIMIT ?)`;
        this.noteDeletion(table, where, [count]);
        this.db.prepare(`DELETE FROM ${table} WHERE ${where}`).run(count);
    }
    private usedBytes() {
        const db = this.db;
        return (Number(db.prepare('PRAGMA page_count').get()!.page_count) - Number(db.prepare('PRAGMA freelist_count').get()!.freelist_count))
            * Number(db.prepare('PRAGMA page_size').get()!.page_size);
    }
    prune(now: number) {
        const db = this.db;
        this.closeEndedConnections();
        for (const [table, timeColumn, eligible] of [
            ['connections', 'last_observed_at', this.connectionIsHistorical], ['actions', 'requested_at', '1'],
            ['observation_intervals', 'last_observed_at', 'ended_at IS NOT NULL']
        ] as const) {
            const where = `${timeColumn}<? AND ${eligible}`;
            this.noteDeletion(table, where, [now - 30 * 86400]);
            db.prepare(`DELETE FROM ${table} WHERE ${where}`).run(now - 30 * 86400);
        }
        for (const [table, limit] of [['connections', this.limits.connections], ['actions', this.limits.actions], ['observation_intervals', this.limits.intervals]] as const) {
            const count = Number(db.prepare(`SELECT COUNT(*) n FROM ${table}`).get()!.n);
            if (count > limit) this.removeOldest(table, count - limit);
            if (Number(db.prepare(`SELECT COUNT(*) n FROM ${table}`).get()!.n) > limit)
                throw new Error('Protected history exceeds its row budget; optional recording is paused.');
        }
        // Relieve soft pressure using historical rows only. If protected live
        // data/base schema prevents relief, fail optional writes visibly rather
        // than evicting their identity or pretending coverage remains complete.
        for (let round = 0; round < 8 && this.usedBytes() > this.limits.softBytes; round++) {
            for (const table of ['events', 'actions', 'connections', 'observation_intervals'] as const) {
                const count = Number(db.prepare(`SELECT COUNT(*) n FROM ${table}`).get()!.n);
                this.removeOldest(table, Math.max(1, Math.ceil(count / 10)));
            }
        }
        if (this.usedBytes() > this.limits.softBytes) throw new Error('Protected history exceeds its storage budget; optional recording is paused.');
    }
    noteLoss(time: number) { this.noteScopeLoss(this.scope, time); }
    breakContinuity(reason: string) { this.db.prepare('UPDATE observation_intervals SET ended_at=last_observed_at,reason=? WHERE scope=? AND ended_at IS NULL').run(reason, this.scope); }
    page(data: Data, table: 'connections' | 'actions', coverage: HistoryCoverage) {
        const cursor = data.cursor && typeof data.cursor === 'object' ? data.cursor as { hwm: number; before: number } : null;
        const hwm = cursor?.hwm ?? Number(this.db.prepare(`SELECT COALESCE(MAX(seq),0) n FROM ${table} WHERE scope=?`).get(this.scope)!.n);
        const conditions = ['scope=?', 'seq<=?'], args: (number | string)[] = [this.scope, hwm];
        const before = cursor?.before ?? (data.cursor ? Number(data.cursor) : null);
        if (before !== null) { conditions.push('seq<?'); args.push(before); }
        if (table === 'actions') { conditions.push('requested_at>=? AND requested_at<?'); args.push(Number(data.from), Number(data.to)); }
        else { conditions.push("first_observed_at<? AND COALESCE(json_extract(payload,'$.ended_at'),(SELECT i.last_observed_at FROM observation_intervals i WHERE i.scope=connections.scope AND i.id=connections.epoch_id),last_observed_at)>=?"); args.push(Number(data.to), Number(data.from)); }
        for (const field of ['host', ...(table === 'actions' ? ['connection_id'] : [])]) if (data[field]) { conditions.push(`${field}=?`); args.push(String(data[field])); }
        if (table === 'actions' && data.source) { conditions.push('source=?'); args.push(String(data.source)); }
        if (table === 'actions' && data.kind) { conditions.push("json_extract(payload,'$.kind')=?"); args.push(String(data.kind)); }
        if (data.search) {
            conditions.push("(instr(lower(COALESCE(host,'')),?)>0 OR instr(lower(COALESCE(json_extract(payload,'$.address'),'')),?)>0 OR instr(lower(COALESCE(json_extract(payload,?),'')),?)>0)");
            const search = String(data.search).toLowerCase(); args.push(search, search, table === 'actions' ? '$.kind' : '$.software', search);
        }
        if (table === 'connections' && data.connection_id) { conditions.push('id=?'); args.push(String(data.connection_id)); }
        if (table === 'actions' && data.action_id) { conditions.push('id=?'); args.push(String(data.action_id)); }
        const rows = this.db.prepare(`SELECT seq,payload FROM ${table} WHERE ${conditions.join(' AND ')} ORDER BY seq DESC LIMIT ?`).all(...args, Number(data.limit) + 1);
        const more = rows.length > Number(data.limit); if (more) rows.pop();
        return { [table === 'actions' ? 'attempts' : 'connections']: rows.map(row => {
            if (table === 'connections') return this.connection(JSON.parse(String(row.payload)).id);
            const action = JSON.parse(String(row.payload)) as HistoryAction;
            return action.outcome_at !== null && action.outcome_at >= Number(data.to) ? { ...action, outcome: 'requested', outcome_at: null } : action;
        }),
            next_cursor: more && rows.length ? nextCursor(data, Number(rows.at(-1)!.seq), hwm) : null, coverage };
    }
    connection(id: string): HistoryConnection | null {
        const row = this.db.prepare('SELECT c.payload,i.last_observed_at,i.ended_at,i.reason FROM connections c LEFT JOIN observation_intervals i ON i.scope=c.scope AND i.id=c.epoch_id WHERE c.scope=? AND c.id=?').get(this.scope, id);
        if (!row) return null;
        const connection = JSON.parse(String(row.payload)) as HistoryConnection;
        if (connection.ended_at === null && typeof row.last_observed_at === 'number') {
            connection.last_observed_at = Number(row.last_observed_at);
            if (row.ended_at !== null) { connection.ended_at = Number(row.ended_at); connection.end_reason = String(row.reason); }
        }
        return connection;
    }
    outcomes(data: Data, coverage: HistoryCoverage): PolicyOutcomeReport {
        const from = Number(data.from), to = Number(data.to);
        const rows = this.db.prepare(`SELECT a.payload action,c.payload connection,i.last_observed_at,i.ended_at,i.reason FROM actions a
            LEFT JOIN connections c ON c.scope=a.scope AND c.id=a.connection_id LEFT JOIN observation_intervals i ON i.scope=c.scope AND i.id=c.epoch_id
            WHERE a.scope=? AND a.source='policy' AND a.requested_at>=? AND a.requested_at<? ORDER BY a.requested_at,a.seq`).all(this.scope, from, to);
        const legacy = Number(this.db.prepare("SELECT COUNT(*) n FROM events WHERE scope=? AND source='policy' AND kind='requested' AND action_id IS NULL AND time>=? AND time<?").get(this.scope, from, to)!.n);
        const report: PolicyOutcomeReport = { from, to, linkage_started_at: this.db.prepare('SELECT linkage_started_at FROM metadata WHERE scope=?').get(this.scope)!.linkage_started_at as number | null,
            coverage, requests: { requested: rows.length + legacy, accepted: 0, failed: 0, uncertain: 0, pending: 0, legacy_unlinked: legacy },
            cohorts: { targets: 0, departed: 0, returned: 0, none_yet: 0, ambiguous: 0, censored: 0 },
            return_bands: { under_5m: 0, from_5m_to_30m: 0, from_30m_to_1h: 0, over_1h: 0 },
            horizons: [300, 1800, 3600].map(seconds => ({ seconds, eligible: 0, returned: 0, no_return_observed: 0, excluded: 0 })) };
        const seen = new Set<string>();
        const lostBefore = Number(this.db.prepare('SELECT COALESCE(coverage_lost_before,0) n FROM metadata WHERE scope=?').get(this.scope)!.n);
        for (const row of rows) {
            const action = JSON.parse(String(row.action)) as HistoryAction;
            const outcome = action.outcome_at !== null && action.outcome_at < to ? action.outcome : 'requested';
            report.requests[outcome === 'succeeded' ? 'accepted' : outcome === 'requested' ? 'pending' : outcome]++;
            if (!action.connection_id) { report.requests.legacy_unlinked++; continue; }
            if (row.connection === null) {
                if (!seen.has(action.connection_id)) { seen.add(action.connection_id); report.cohorts.targets++; report.cohorts.censored++; for (const h of report.horizons) h.excluded++; }
                continue;
            }
            if (seen.has(action.connection_id)) continue;
            seen.add(action.connection_id); report.cohorts.targets++;
            const connection = JSON.parse(String(row.connection)) as HistoryConnection;
            const departure = connection.departure_observed_at;
            if (departure === null || departure >= to || departure < action.requested_at) { report.cohorts.none_yet++; for (const h of report.horizons) h.excluded++; continue; }
            report.cohorts.departed++;
            if (departure < lostBefore) { report.cohorts.censored++; for (const h of report.horizons) h.excluded++; continue; }
            const last = typeof row.last_observed_at === 'number' ? row.last_observed_at : departure;
            const asof = Math.min(to, last, typeof row.ended_at === 'number' ? row.ended_at : Infinity);
            const ambiguous = connection.return_ambiguous && (connection.ambiguity_observed_at ?? departure) < to;
            const returnedAt = connection.return_observed_at !== null && connection.return_observed_at < to && connection.return_observed_at <= asof ? connection.return_observed_at : null;
            if (ambiguous) report.cohorts.ambiguous++;
            else if (returnedAt !== null) {
                report.cohorts.returned++;
                const delay = Math.max(0, returnedAt - departure);
                report.return_bands[delay < 300 ? 'under_5m' : delay < 1800 ? 'from_5m_to_30m' : delay < 3600 ? 'from_30m_to_1h' : 'over_1h']++;
            } else if (row.last_observed_at === null || (row.reason !== null && asof < to)) report.cohorts.censored++;
            else report.cohorts.none_yet++;
            for (const horizon of report.horizons) {
                if (ambiguous || departure + horizon.seconds > asof) { horizon.excluded++; continue; }
                horizon.eligible++;
                if (returnedAt !== null && returnedAt - departure <= horizon.seconds) horizon.returned++;
                else horizon.no_return_observed++;
            }
        }
        return report;
    }
    markers(data: Data, coverage: HistoryCoverage) {
        const from = Number(data.from), to = Number(data.to), step = Math.max(1, (to - from) / 60);
        const markers: HistoryMarker[] = [];
        const rows = this.db.prepare(`SELECT CAST((time-?)/? AS INTEGER) bucket, CASE WHEN source='policy' THEN 'policy' ELSE 'gap' END category, MIN(time) first, MAX(time) last, COUNT(*) n
            FROM events WHERE scope=? AND time>=? AND time<? AND (source='policy' OR kind IN ('monitoring_gap','clock_gap')) GROUP BY bucket,category`).all(from, step, this.scope, from, to);
        for (const row of rows) markers.push({ time: Number(row.first), end_time: Number(row.last), kind: row.category as 'policy' | 'gap', count: Number(row.n), label: row.category === 'policy' ? 'Recorded policy activity' : 'Observation gap' });
        const alerts = this.db.prepare('SELECT CAST((raised_at-?)/? AS INTEGER) bucket,MIN(raised_at) first,MAX(raised_at) last,COUNT(*) n FROM incidents WHERE scope=? AND raised_at>=? AND raised_at<? GROUP BY bucket').all(from, step, this.scope, from, to);
        for (const row of alerts) markers.push({ time: Number(row.first), end_time: Number(row.last), kind: 'alert', count: Number(row.n), label: 'Alert incident raised' });
        return { markers: markers.sort((a, b) => a.time - b.time).slice(0, 200), coverage };
    }
    statistics(path: string, eventLimit: number, bucketLimit: number, blocked: boolean): StorageStatistics {
        const size = (suffix: string) => existsSync(path + suffix) ? statSync(path + suffix).size : 0;
        const count = (table: string) => Number(this.db.prepare(`SELECT COUNT(*) n FROM ${table}`).get()!.n);
        return { database_bytes: size(''), wal_bytes: size('-wal'), shm_bytes: size('-shm'), page_size: Number(this.db.prepare('PRAGMA page_size').get()!.page_size),
            allocated_pages: Number(this.db.prepare('PRAGMA page_count').get()!.page_count), reusable_pages: Number(this.db.prepare('PRAGMA freelist_count').get()!.freelist_count),
            events: count('events'), buckets: count('buckets'), connections: count('connections'), actions: count('actions'), intervals: count('observation_intervals'),
            event_limit: eventLimit, bucket_limit: bucketLimit, connection_limit: this.limits.connections, action_limit: this.limits.actions, interval_limit: this.limits.intervals,
            database_limit_bytes: 256 * 1024 * 1024, wal_limit_bytes: 8 * 1024 * 1024,
            oldest_at: this.db.prepare('SELECT MIN(time) oldest FROM events WHERE scope=?').get(this.scope)!.oldest as number | null,
            coverage_shortened: Boolean(this.db.prepare('SELECT incomplete FROM metadata WHERE scope=?').get(this.scope)!.incomplete), checkpoint_blocked: blocked };
    }
}
