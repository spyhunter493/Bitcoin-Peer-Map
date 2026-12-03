import { HttpError } from './http.ts';
import type { PersistenceGate } from './persistence-gate.ts';

interface CaptureParticipants {
    gate: PersistenceGate;
    geo: { readonly updateInProgress: boolean };
    policy: {
        suspendDispatch(signal: AbortSignal): Promise<() => void>;
        beginCapture(): () => void;
    };
    monitoring: { pauseCapture(signal: AbortSignal): Promise<() => void> };
}

/** Admission closes before waiting for any store to freeze. In-flight requests
 * can finish their nested outcome writes, avoiding an RPC/store-lock deadlock. */
export async function quiesceApplication(parts: CaptureParticipants, signal: AbortSignal): Promise<() => Promise<void>> {
    signal.throwIfAborted();
    if (parts.geo.updateInProgress) throw new HttpError(409, 'Geo database update in progress; try again shortly.', 'geoip_update_busy');
    const admitted = await Promise.allSettled([parts.gate.pause(signal), parts.policy.suspendDispatch(signal)]);
    const gateRelease = admitted[0].status === 'fulfilled' ? admitted[0].value : null;
    const dispatchRelease = admitted[1].status === 'fulfilled' ? admitted[1].value : null;
    let policyRelease: (() => void) | null = null, monitoringRelease: (() => void) | null = null;
    let released = false;
    const resume = async () => {
        if (released) return;
        released = true;
        // Reconciliation is committed before admitting another configuration
        // change or permitting the next automatic action.
        try { policyRelease?.(); }
        finally {
            try { monitoringRelease?.(); }
            finally { gateRelease?.(); dispatchRelease?.(); }
        }
    };
    try {
        for (const result of admitted) if (result.status === 'rejected') throw result.reason;
        signal.throwIfAborted();
        policyRelease = parts.policy.beginCapture();
        monitoringRelease = await parts.monitoring.pauseCapture(signal);
        signal.throwIfAborted();
        return resume;
    } catch (error) { await resume(); throw error; }
}
