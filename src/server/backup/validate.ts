import { readFileSync, lstatSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { PreferenceStore, DEFAULT_PREFERENCES } from '../preferences.ts';
import { PeerPolicyStore } from '../peer-policy/store.ts';
import { WalletPreferenceStore } from '../wallet-preferences.ts';
import { OperatorMetadataService } from '../operator-metadata.ts';
import { GEO_COLUMNS } from '../services/geoip-schema.ts';
import { invalid, FILE_LIMITS, type BackupManifest, type BackupFileId } from './format.ts';

/** Read-only validation. In particular, never start AppRuntime against an
 * uploaded backup: startup can migrate/prune/rewrite authority documents. */
export function validateSnapshot(directory: string, manifest: BackupManifest) {
    for (const file of manifest.files) {
        const path = join(directory, file.id), stat = lstatSync(path);
        if (!stat.isFile() || stat.isSymbolicLink() || stat.size !== file.bytes || stat.size > FILE_LIMITS[file.id]) throw invalid();
        if (file.id.endsWith('.db')) { validateDatabase(path, file.id, file.schema, manifest.scope); continue; }
        const data = JSON.parse(readFileSync(path, 'utf8'));
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw invalid();
        if (file.id === 'settings.json') {
            const keys = Object.keys(DEFAULT_PREFERENCES);
            if (Object.keys(data).length !== keys.length || keys.some(k => typeof data[k] !== 'boolean')) throw invalid('Unsupported saved-settings schema.');
            new PreferenceStore(path).load();
            continue;
        }
        if (data.scope !== manifest.scope || data.version !== 1) throw invalid('Backup contains a different node scope or schema.');
        if (file.id === 'peer-policy.json') new PeerPolicyStore(directory, manifest.scope).snapshot();
        else if (file.id === 'wallet-ticker.json') new WalletPreferenceStore(path, manifest.scope).response();
        else if (file.id === 'keep-annotations.json') new OperatorMetadataService(directory, manifest.scope).annotations();
        else if (file.id === 'saved-views.json') new OperatorMetadataService(directory, manifest.scope).savedViews();
    }
}

export function validateDatabase(path: string, id: BackupFileId, schema: number, scope?: string) {
    const db = new DatabaseSync(path, { readOnly: true });
    try {
        db.exec('PRAGMA trusted_schema=OFF; PRAGMA query_only=ON;');
        const integrity = db.prepare('PRAGMA integrity_check(1)').get();
        if (!integrity || Object.values(integrity)[0] !== 'ok') throw invalid(`Database integrity failed: ${id}.`);
        const names = db.prepare("SELECT name FROM sqlite_schema WHERE type='table'").all().map(row => row.name);
        if (db.prepare("SELECT 1 FROM sqlite_schema WHERE type IN ('view','trigger') LIMIT 1").get()) throw invalid('Backup databases cannot contain views or triggers.');
        const columns = (table: string, expected: readonly string[]) => {
            const actual = db.prepare(`PRAGMA table_info(${table})`).all().map(row => row.name);
            if (actual.length !== expected.length || expected.some(name => !actual.includes(name))) throw invalid(`Unsupported database table: ${table}.`);
        };
        if (id === 'geo.db') {
            if (schema !== 1 || !names.includes('geo_cache') || names.some(name => !['geo_cache', 'geo_provenance'].includes(String(name)))) throw invalid('Unsupported Geo database schema.');
            columns('geo_cache', GEO_COLUMNS);
            if (names.includes('geo_provenance')) columns('geo_provenance', ['ip', 'source', 'observed_at']);
        } else {
            const version = Number(db.prepare('PRAGMA user_version').get()!.user_version);
            if (version !== schema || ![1, 2].includes(version) || !['metadata', 'events', 'buckets', 'incidents'].every(name => names.includes(name))) throw invalid('Unsupported history database schema.');
            const extra = version === 2 ? ['connections', 'actions', 'observation_intervals'] : [];
            if (names.some(name => !['sqlite_sequence', 'metadata', 'events', 'buckets', 'incidents', ...extra].includes(String(name))) || extra.some(name => !names.includes(name))) throw invalid('Unsupported history database schema.');
            columns('metadata', ['scope', 'history_revision', 'enabled', 'started_at', 'dropped', 'incomplete', 'alert_revision', 'rules', ...(version === 2 ? ['linkage_started_at', 'coverage_lost_before'] : [])]);
            columns('events', ['seq', 'scope', 'id', 'time', 'source', 'kind', 'address', 'peer_id', 'reason', ...(version === 2 ? ['connection_id', 'action_id', 'host', 'linkage'] : [])]);
            columns('buckets', ['scope', 'time', 'inbound', 'outbound', 'networks', 'rx_bps', 'tx_bps']);
            columns('incidents', ['scope', 'id', 'rule', 'state', 'raised_at', 'resolved_at', 'acknowledged_at', 'message']);
            if (version === 2) {
                columns('connections', ['seq', 'scope', 'id', 'epoch_id', 'host', 'first_observed_at', 'last_observed_at', 'payload']);
                columns('actions', ['seq', 'scope', 'id', 'source', 'requested_at', 'connection_id', 'host', 'payload']);
                columns('observation_intervals', ['seq', 'scope', 'id', 'started_at', 'last_observed_at', 'ended_at', 'reason']);
            }
            if (scope && !db.prepare('SELECT 1 FROM metadata WHERE scope=?').get(scope)) throw invalid('History node scope does not match the backup.');
        }
    } finally { db.close(); }
}
