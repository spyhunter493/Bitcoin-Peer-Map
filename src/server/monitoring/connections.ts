import { randomUUID } from 'node:crypto';
import type { PeerInfo } from '../rpc-types.ts';
import { normalizePolicyAddress } from '../peer-policy/observer.ts';
import type { HistoryConnection, ObservationInterval } from './types.ts';

/** These identities only correlate observations. They grant no action authority. */
export const connectionIdentity = (peer: PeerInfo) => JSON.stringify([
    peer.id, peer.addr, peer.conntime, peer.network, peer.inbound, peer.connection_type,
    peer.transport_protocol_type, peer.session_id
]);
export function completeConnection(peer: PeerInfo): boolean {
    return Number.isSafeInteger(peer.id) && peer.id >= 0 && typeof peer.addr === 'string'
        && normalizePolicyAddress(peer.addr) !== null && Number.isSafeInteger(peer.conntime) && peer.conntime! > 0
        && typeof peer.network === 'string' && typeof peer.inbound === 'boolean' && typeof peer.connection_type === 'string'
        && (peer.transport_protocol_type === 'v1' ? peer.session_id === ''
            : peer.transport_protocol_type === 'v2' && /^[0-9a-f]{64}$/i.test(peer.session_id ?? ''));
}
export class ConnectionHistoryTracker {
    private enabled = false;
    private previous: Map<string, HistoryConnection> | null = null;
    private interval: ObservationInterval | null = null;
    private last: { wall: number; mono: number } | null = null;
    private changed = new Map<string, HistoryConnection>();
    private intervals = new Map<string, ObservationInterval>();
    private departed: HistoryConnection[] = [];
    setEnabled(enabled: boolean) { if (!enabled) this.break('recording_disabled'); this.enabled = enabled; }
    break(reason: string) {
        if (this.interval) {
            this.interval.ended_at = this.interval.last_observed_at;
            this.interval.reason = reason;
            this.intervals.set(this.interval.id, { ...this.interval });
        }
        for (const row of this.previous?.values() ?? []) {
            row.ended_at = row.last_observed_at;
            row.end_reason = reason;
            this.changed.set(row.id, { ...row });
        }
        this.previous = null; this.interval = null; this.last = null; this.departed = [];
    }
    observe(peers: PeerInfo[] | null, mono: number, wall: number) {
        if (!this.enabled) return;
        const last = this.last;
        if (last && (mono < last.mono || wall < last.wall || Math.abs((mono - last.mono) / 1000 - (wall - last.wall)) > 5)) this.break('clock_gap');
        else if (last && mono - last.mono > 30000) this.break('monitoring_gap');
        if (!peers || peers.length > 2000 || peers.some(peer => !completeConnection(peer))) { this.break(peers ? 'identity_incomplete' : 'monitoring_gap'); return; }
        if (new Set(peers.map(connectionIdentity)).size !== peers.length) { this.break('identity_ambiguous'); return; }
        const baseline = this.previous === null;
        this.interval ??= { id: randomUUID(), started_at: wall, last_observed_at: wall, ended_at: null, reason: null };
        this.interval.last_observed_at = wall;
        this.intervals.set(this.interval.id, { ...this.interval });
        const current = new Map<string, HistoryConnection>();
        for (const peer of peers) {
            const identity = connectionIdentity(peer);
            const existing = this.previous?.get(identity);
            const row: HistoryConnection = existing ?? {
                id: randomUUID(), epoch_id: this.interval.id, peer_id: peer.id, address: peer.addr,
                host: normalizePolicyAddress(peer.addr)!, reported_connected_at: peer.conntime!, first_observed_at: wall,
                last_observed_at: wall, network: peer.network!, direction: peer.inbound ? 'inbound' : 'outbound',
                connection_type: peer.connection_type!, transport: peer.transport_protocol_type!, software: peer.subver ?? '',
                baseline, departure_observed_at: null, departure_lower_at: null, ended_at: null, end_reason: null,
                return_connection_id: null, return_observed_at: null, return_ambiguous: false
            };
            row.last_observed_at = wall;
            current.set(identity, row);
            if (!existing) this.changed.set(row.id, { ...row });
        }
        const newlyDeparted: HistoryConnection[] = [];
        for (const [identity, row] of this.previous ?? []) if (!current.has(identity)) {
            row.departure_lower_at = row.last_observed_at;
            row.departure_observed_at = wall; row.ended_at = wall; row.end_reason = 'departure_observed';
            newlyDeparted.push(row); this.departed.push(row); this.changed.set(row.id, { ...row });
        }
        const arrivals = [...current].filter(([identity]) => this.previous !== null && !this.previous.has(identity)).map(([, row]) => row);
        for (const host of new Set(arrivals.map(row => row.host))) {
            const returns = arrivals.filter(row => row.host === host);
            const candidates = this.departed.filter(row => row.host === host && row.return_observed_at === null && !row.return_ambiguous);
            if (!candidates.length) continue;
            // A new outbound dial is not an inbound listener returning (or vice versa).
            if (candidates.every(candidate => returns.every(row => row.direction !== candidate.direction))) continue;
            const survivor = [...current].some(([identity, row]) => row.host === host && this.previous?.has(identity));
            if (candidates.length !== 1 || returns.length !== 1 || survivor) {
                for (const row of candidates) { row.return_ambiguous = true; row.ambiguity_observed_at ??= wall; this.changed.set(row.id, { ...row }); }
            } else {
                const row = candidates[0]; row.return_connection_id = returns[0].id; row.return_observed_at = wall;
                this.changed.set(row.id, { ...row });
            }
        }
        for (const row of newlyDeparted) {
            const existingSameHost = [...current].some(([identity, other]) => other.host === row.host && this.previous?.has(identity));
            if (existingSameHost) { row.return_ambiguous = true; row.ambiguity_observed_at ??= wall; this.changed.set(row.id, { ...row }); }
        }
        // Completed/ambiguous follow-up no longer needs a pending host lookup.
        this.departed = this.departed.filter(row => row.return_observed_at === null && !row.return_ambiguous
            && wall - (row.departure_observed_at ?? wall) <= 30 * 86400);
        this.previous = current; this.last = { wall, mono };
        if (this.departed.length > 4000) {
            // Silently evicting a target would turn a later missed return into
            // false complete follow-up. Close this observation epoch instead.
            // Its retained end time still permits horizons completed earlier.
            this.break('followup_capacity');
        }
    }
    current(peer: PeerInfo): HistoryConnection | null { return this.previous?.get(connectionIdentity(peer)) ?? null; }
    lookup(peer: PeerInfo): HistoryConnection | null {
        const current = this.current(peer);
        if (current) return current;
        return null;
    }
    epochId(): string | null { return this.interval?.id ?? null; }
    eventConnection(peerId: number | null, address: string | null, kind: string): HistoryConnection | null {
        const pool = kind === 'departed' ? [...new Map([...this.departed, ...this.changed.values()]
            .filter(row => row.departure_observed_at !== null).map(row => [row.id, row])).values()] : [...(this.previous?.values() ?? [])];
        const matches = pool.filter(row => row.peer_id === peerId && row.address === address);
        return matches.length === 1 ? matches[0] : null;
    }
    drain() {
        const result = { connections: [...this.changed.values()], intervals: [...this.intervals.values()] };
        this.changed.clear(); this.intervals.clear(); return result;
    }
}
