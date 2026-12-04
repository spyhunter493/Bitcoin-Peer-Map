import type { PeerInfo } from '../rpc-types.ts';

export type PolicyMode = 'off' | 'preview' | 'automatic';
export interface PolicyConfig { mode: PolicyMode; listener_allowance: number; keep_addresses: string[] }
export interface PolicyPeer {
    peer_id: number; address: string; host: string; network: string; subver: string | null;
    connection_age_seconds: number | null; observed_seconds: number; remaining_seconds: number;
    status: 'candidate' | 'protected' | 'observing' | 'unknown'; reason: string;
}
export type PolicyEventKind = 'would_disconnect' | 'requested' | 'succeeded' | 'failed' | 'uncertain' | 'departure_observed' | 'same_host_return' | 'paused' | 'skipped';
export interface PolicyEvent { id: string; time: number; peer_id: number | null; address: string | null; kind: PolicyEventKind; reason: string }
/** Post-commit observational context; never persisted in the authority document. */
export interface PolicyAuditEvent { event: PolicyEvent; action_id: string | null; target: PeerInfo | null }
export interface PolicyAttempt {
    id: string; time: number; peer_id: number; address: string; identity: string;
    outcome: 'requested' | 'succeeded' | 'failed' | 'uncertain';
    departure_observed?: boolean;
    return_observed?: boolean;
}
export interface PolicyFailureGuard { consecutive_failures: number; paused: boolean; reason: string | null }
export interface PolicyState { attempts: PolicyAttempt[]; events: PolicyEvent[]; last_wall_time: number; failure_guard?: PolicyFailureGuard }
export interface PolicyDocument { version: 1; scope: string; revision: number; config: PolicyConfig; state: PolicyState }
export interface PolicyCandidate { identity: string; host: string; peer: PeerInfo; view: PolicyPeer }
export interface PolicyEvaluation {
    peers: PolicyPeer[]; eligible: PolicyCandidate[];
    counts: { inbound: number; candidates: number; exempt: number };
    as_diversity_available: boolean;
}
export interface PolicyProposalEntry {
    peer_id: number; address: string; action: 'planned' | 'retained' | 'blocked';
    order: number | null; proposed_at: number | null; reason: string;
}
export interface PolicyProposal {
    conditional: true; planned: number; retained: number; blocked: number; entries: PolicyProposalEntry[];
}
export interface PolicyResults {
    window_seconds: 604800; accepted_requests: number; observed_departures: number; same_host_returns: number;
}
export interface PolicyStatus {
    available: boolean; revision: number; mode: PolicyMode;
    effective_state: 'disabled' | 'observing' | 'preview' | 'running' | 'paused'; reason: string;
}
export const POLICY_LIMITS = Object.freeze({
    grace_seconds: 3600, observation_seconds: 1800, attempt_interval_seconds: 300,
    max_attempts_per_hour: 6, address_cooldown_seconds: 1800,
    min_total_peers: 12, min_outbound_peers: 4,
});
export interface PolicySnapshot {
    available: boolean; config: PolicyConfig; revision: number;
    effective_state: 'disabled' | 'observing' | 'preview' | 'running' | 'paused'; reason: string;
    preview_remaining_seconds: number; next_action_at: number | null;
    counts: PolicyEvaluation['counts']; limits: typeof POLICY_LIMITS;
    peers: PolicyPeer[]; events: PolicyEvent[]; as_diversity_available: boolean;
    proposal: PolicyProposal; results: PolicyResults;
}
export const DEFAULT_POLICY_CONFIG: Readonly<PolicyConfig> = Object.freeze({ mode: 'off', listener_allowance: 0, keep_addresses: [] });
