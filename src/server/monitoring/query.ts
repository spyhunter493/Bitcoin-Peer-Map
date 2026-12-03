import { createHash } from 'node:crypto';
import { HttpError } from '../http.ts';
import { normalizePolicyAddress } from '../peer-policy/observer.ts';
import { HISTORY_WINDOWS, type HistoryWindow } from './types.ts';

const invalid = () => new HttpError(422, 'Invalid monitoring settings or query.', 'monitoring_invalid');
export function queryFingerprint(data: Record<string, unknown>) {
    return createHash('sha256').update(JSON.stringify(['collection', 'from', 'to', 'source', 'kind', 'search', 'host', 'connection_id', 'action_id', 'limit'].map(key => data[key] ?? null))).digest('hex');
}
export function historyQuery(query: URLSearchParams, now: number, paginated = false, collection = 'events'): Record<string, unknown> {
    const allowed = ['window', 'from', 'to', ...(paginated ? ['limit', 'cursor', 'source', 'kind', 'search', 'host', 'connection_id', 'action_id'] : [])];
    if ([...query.keys()].some(key => !allowed.includes(key)) || [...new Set(query.keys())].some(key => query.getAll(key).length !== 1)) throw invalid();
    const absolute = query.has('from') || query.has('to');
    let from: number, to: number, window: HistoryWindow | null = null;
    if (absolute) {
        if (query.has('window') || !query.has('from') || !query.has('to') || !/^\d+(?:\.\d+)?$/.test(query.get('from')!) || !/^\d+(?:\.\d+)?$/.test(query.get('to')!)) throw invalid();
        from = Number(query.get('from')); to = Number(query.get('to'));
        if (!Number.isFinite(from) || !Number.isFinite(to) || from < 0 || to <= from || to - from > HISTORY_WINDOWS['30d'] || to > now + 300) throw invalid();
    } else {
        const selected = query.get('window') ?? '24h';
        if (!Object.hasOwn(HISTORY_WINDOWS, selected)) throw invalid();
        window = selected as HistoryWindow; to = now + 0.000001; from = now - HISTORY_WINDOWS[window];
    }
    const limit = query.get('limit') ?? '50', cursor = query.get('cursor') ?? '', source = query.get('source') ?? '', kind = query.get('kind') ?? '', search = query.get('search') ?? '';
    const hostText = query.get('host') ?? '', host = hostText ? normalizePolicyAddress(hostText) : '';
    const connectionId = query.get('connection_id') ?? '', actionId = query.get('action_id') ?? '';
    if (!/^\d+$/.test(limit) || Number(limit) < 1 || Number(limit) > 100 || (source && !['peer', 'manual', 'policy'].includes(source)) || kind.length > 64 || search.length > 512 || (hostText && !host)
        || [connectionId, actionId].some(value => value && !/^[a-zA-Z0-9:_-]{1,128}$/.test(value)) || cursor.length > 1024) throw invalid();
    const data: Record<string, unknown> = { collection, absolute, window, from, to, seconds: to - from, limit: Number(limit), source, kind, search, host, connection_id: connectionId, action_id: actionId, cursor: '' };
    if (cursor) {
        if (absolute) {
            try {
                if (!cursor.startsWith('v2.')) throw invalid();
                const decoded = JSON.parse(Buffer.from(cursor.slice(3), 'base64url').toString('utf8'));
                if (decoded.v !== 2 || decoded.fp !== queryFingerprint(data) || !Number.isSafeInteger(decoded.hwm) || decoded.hwm < 0 || !Number.isSafeInteger(decoded.before) || decoded.before < 1 || decoded.before > decoded.hwm + 1) throw invalid();
                data.cursor = decoded;
            } catch { throw invalid(); }
        } else {
            if (!/^[1-9]\d{0,15}$/.test(cursor) || !Number.isSafeInteger(Number(cursor))) throw invalid();
            data.cursor = cursor;
        }
    }
    return data;
}
export function nextCursor(data: Record<string, unknown>, before: number, hwm: number): string {
    return data.absolute ? 'v2.' + Buffer.from(JSON.stringify({ v: 2, fp: queryFingerprint(data), hwm, before })).toString('base64url') : String(before);
}
