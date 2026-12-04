import { join } from 'node:path';
import { mkdirSync } from 'node:fs';
import type { Settings } from './settings.ts';
import { PreferenceStore, type Preferences, type OutboundPreference } from './preferences.ts';
import { BitcoinRpcClient } from './rpc.ts';
import { GeoDatabase } from './services/geoip.ts';
import { ConnectivityService } from './services/connectivity.ts';
import { PeerService } from './services/peers.ts';
import { NodeService } from './services/node.ts';
import type { NodeMetrics } from './services/node-metrics.ts';
import { UpdateService } from './services/updates.ts';
import { WalletService } from './services/wallets.ts';
import { createFailureReporter, createLogger } from './logging.ts';
import { errorMessage } from './types.ts';
import { OutboundPolicy } from './outbound-policy.ts';
import { createGeoipLookup } from './services/geoip-provider.ts';
import { createHash } from 'node:crypto';
import { PeerPolicyStore } from './peer-policy/store.ts';
import { PeerPolicyCoordinator } from './peer-policy/coordinator.ts';
import { MonitoringService } from './monitoring/service.ts';
import { OperatorMetadataService } from './operator-metadata.ts';
import { PersistenceGate } from './persistence-gate.ts';
import { BackupService } from './backup/service.ts';
import { quiesceApplication } from './backup-integration.ts';
import { HttpError } from './http.ts';

export const GEOIP_UPDATE_INTERVAL_MS = 60 * 60 * 1000;
export class AppRuntime {
    readonly settings: Settings;
    readonly controller = new AbortController();
    readonly preferencesStore: PreferenceStore;
    preferences: Preferences;
    readonly rpc: BitcoinRpcClient;
    readonly geoDatabase: GeoDatabase;
    readonly connectivity: ConnectivityService;
    readonly peers: PeerService;
    readonly node: NodeService;
    readonly metrics: NodeMetrics;
    readonly updates: UpdateService;
    readonly wallets: WalletService;
    readonly peerPolicy: PeerPolicyCoordinator;
    readonly monitoring:MonitoringService;
    readonly operatorMetadata:OperatorMetadataService;
    readonly persistenceGate = new PersistenceGate();
    readonly backups: BackupService;
    private stopMonitoringObservations:()=>void;
    private stopMonitoringEvents:()=>void;
    private stopMonitoringActions:()=>void;
    private stopPolicyObservations: () => void;
    readonly outboundPolicy: OutboundPolicy;
    readonly outbound = { snapshot: () => this.outboundSnapshot() };
    private updateTimer: ReturnType<typeof setTimeout> | null = null;
    private updateTask: Promise<void> | null = null;
    private started = false;
    private updateFailures = createFailureReporter(createLogger('geoip'));
    constructor(settings: Settings) {
        this.settings = settings;
        this.preferencesStore = new PreferenceStore(join(settings.data_dir, 'settings.json'), settings.outbound_enabled_override === true);
        this.preferences = this.preferencesStore.load();
        if (settings.geoip_auto_update_override !== null) this.preferences.geoip_auto_update = settings.geoip_auto_update_override;
        this.outboundPolicy = new OutboundPolicy(this.outboundPermissions());
        this.rpc = new BitcoinRpcClient(settings, this.controller.signal);
        this.wallets = new WalletService(settings, this.rpc, this.controller.signal);
        this.geoDatabase = new GeoDatabase(settings.data_dir, settings.geoip_enabled, this.controller.signal, this.outboundPolicy);
        this.geoDatabase.setPersistenceGate(this.persistenceGate);
        this.connectivity = new ConnectivityService(this.preferences.geoip_db_only, this.controller.signal, fetch, this.outboundPolicy);
        this.peers = new PeerService(this.rpc, this.geoDatabase, this.connectivity, this.controller.signal, fetch, createGeoipLookup(this.connectivity, this.outboundPolicy));
        this.node = new NodeService(this.rpc, this.connectivity, this.geoDatabase, () => this.preferences.geoip_auto_update, settings.bitcoin_network);
        const policyScope = createHash('sha256').update(JSON.stringify([settings.rpc_url, settings.bitcoin_network])).digest('hex');
        this.peerPolicy = new PeerPolicyCoordinator(new PeerPolicyStore(settings.data_dir, policyScope), {
            rpc: this.rpc, refreshPeers: () => this.peers.refreshOnce(), signal: this.controller.signal,
            managementEnabled: Boolean(settings.admin_token), chain: settings.bitcoin_network,
        });
        this.metrics = this.node.metrics;
        this.updates = new UpdateService(settings, this.controller.signal, fetch, this.outboundPolicy);
        this.operatorMetadata=new OperatorMetadataService(settings.data_dir,policyScope);
        this.monitoring=new MonitoringService(settings.data_dir,policyScope,{
            managementEnabled:Boolean(settings.admin_token),build:{version:settings.build_version,revision:settings.build_revision},
            peers:()=>this.peers.snapshot(),rpc:()=>this.rpc.diagnostics(),
            geoip:()=>({state:this.geoDatabase.enabled?(this.connectivity.snapshot().providers.geoip?.state??'unknown'):'disabled'}),
            policy:()=>this.peerPolicy.monitoringHealth(),metrics:()=>this.metrics.summary(),
        });
        this.stopMonitoringObservations=this.peers.onObservation((peers,time)=>this.monitoring.observe(peers,time));
        this.stopPolicyObservations = this.peers.onObservation((peers, observedAt) => {
            if (peers === null) this.peerPolicy.failed();
            else this.peerPolicy.observe(peers, observedAt);
        });
        this.stopMonitoringEvents=this.peerPolicy.onAudit(event=>this.monitoring.policyAudit(event));
        this.stopMonitoringActions=this.node.onAction((kind,address,id,outcome,actionId)=>this.monitoring.action(kind,address,id,outcome,actionId));
        this.backups = new BackupService({ dataDir: settings.data_dir, scope: policyScope, network: settings.bitcoin_network,
            build: { version: settings.build_version, revision: settings.build_revision },
            quiesce: signal => quiesceApplication({ gate: this.persistenceGate, geo: this.geoDatabase, policy: this.peerPolicy, monitoring: this.monitoring }, signal),
        });
    }
    async start() {
        this.controller.signal.throwIfAborted();
        if (this.started) return;
        mkdirSync(this.settings.data_dir, { recursive: true });
        this.preferencesStore.save(this.preferences);
        this.geoDatabase.initialize();
        this.started = true;
        await this.monitoring.start();
        this.peerPolicy.start();
        this.connectivity.ensureChecker();
        await this.peers.start();
        this.controller.signal.throwIfAborted();
        this.scheduleUpdate(0);
        this.updates.start();
    }
    async stop() {
        this.started = false;
        this.controller.abort();
        this.stopPolicyObservations();
        this.stopMonitoringObservations();this.stopMonitoringEvents();this.stopMonitoringActions();
        this.wallets.stop();
        this.outboundPolicy.close();
        if (this.updateTimer) clearTimeout(this.updateTimer);
        this.updateTimer = null;
        await this.backups.close();
        await Promise.allSettled([this.peerPolicy.stop(), this.peers.stop(), this.connectivity.stop(), this.updates.stop(), this.updateTask,this.monitoring.stop()]);
        this.geoDatabase.close();
    }
    setGeoipAutoUpdate(enabled: boolean) {
        this.assertWritable();
        if (this.preferences.geoip_auto_update === enabled) return enabled;
        // Synchronous atomic writes make each read-modify-write indivisible on this event loop.
        const preferences = { ...this.preferences, geoip_auto_update: enabled };
        this.preferencesStore.save(preferences);
        this.preferences = preferences;
        this.scheduleUpdate(0);
        return preferences.geoip_auto_update;
    }
    setGeoipDbOnly(enabled: boolean) {
        this.assertWritable();
        if (this.preferences.geoip_db_only === enabled) return enabled;
        const preferences = { ...this.preferences, geoip_db_only: enabled };
        this.preferencesStore.save(preferences);
        this.preferences = preferences;
        this.connectivity.setGeoipApiDisabled(preferences.geoip_db_only);
        this.applyOutboundPolicy();
        return preferences.geoip_db_only;
    }
    private outboundPermissions() {
        const enabled = this.settings.outbound_enabled_override !== false && this.preferences.optional_outbound;
        return { geoip: enabled && !this.preferences.geoip_db_only,
            dataset: enabled && this.preferences.geoip_dataset_downloads && this.settings.geoip_enabled,
            updates: enabled && this.preferences.release_checks, probe: enabled && this.preferences.reachability_checks };
    }
    private applyOutboundPolicy() {
        const geoipAllowed = this.outboundPolicy.allowed('geoip');
        const datasetAllowed = this.outboundPolicy.allowed('dataset');
        this.outboundPolicy.update(this.outboundPermissions());
        if (geoipAllowed && !this.outboundPolicy.allowed('geoip')) this.peers.cancelProviderWork();
        if (datasetAllowed !== this.outboundPolicy.allowed('dataset')) this.scheduleUpdate(0);
    }
    private outboundSnapshot() {
        const permissions = this.outboundPermissions();
        const { optional_outbound, geoip_dataset_downloads, release_checks, reachability_checks } = this.preferences;
        return { preferences: { optional_outbound, geoip_dataset_downloads, release_checks, reachability_checks },
            effective: { geoip_lookups: permissions.geoip, dataset_downloads: permissions.dataset, release_checks: permissions.updates, reachability_probes: permissions.probe },
            forced_disabled: this.settings.outbound_enabled_override === false,
            provider: { name: 'ip-api' as const, transport: 'http' as const } };
    }
    setOutboundPreference(preference: OutboundPreference, enabled: boolean) {
        this.assertWritable();
        if (!['optional_outbound', 'geoip_dataset_downloads', 'release_checks', 'reachability_checks'].includes(preference) || typeof enabled !== 'boolean') throw new TypeError('Invalid outbound preference');
        if (this.preferences[preference] === enabled) return this.outbound.snapshot();
        const preferences = { ...this.preferences, [preference]: enabled };
        this.preferencesStore.save(preferences);
        this.preferences = preferences;
        this.applyOutboundPolicy();
        return this.outbound.snapshot();
    }
    private assertWritable() {
        // These synchronous setters also have non-HTTP callers. Admitted HTTP
        // work is already serialized before capture; no later direct write can
        // slip through the sealed snapshot interval.
        if (!this.persistenceGate.canWrite) throw new HttpError(503, 'Backup capture is briefly pausing changes; try again shortly.', 'backup_busy');
    }
    private scheduleUpdate(delay: number) {
        if (this.updateTimer) clearTimeout(this.updateTimer);
        this.updateTimer = null;
        if (!this.started || this.controller.signal.aborted || !this.geoDatabase.enabled || !this.preferences.geoip_auto_update || this.updateTask || !this.outboundPolicy.allowed('dataset')) return;
        this.updateTimer = setTimeout(() => {
            this.updateTimer = null;
            if (this.persistenceGate.isPaused) { this.scheduleUpdate(1000); return; }
            const policySignal = this.outboundPolicy.signal('dataset');
            this.updateTask = this.geoDatabase.update().then(result => {
                if (this.controller.signal.aborted || policySignal.aborted) return;
                if (result.success) this.updateFailures.recovered('Automatic GeoIP update recovered');
                else this.updateFailures.failure(`Automatic GeoIP update failed: ${result.message}`);
            }).catch(error => { if (!this.controller.signal.aborted && !policySignal.aborted) this.updateFailures.failure(`Automatic GeoIP update failed: ${errorMessage(error)}`, 'error'); }).finally(() => {
                this.updateTask = null;
                this.scheduleUpdate(policySignal.aborted ? 0 : GEOIP_UPDATE_INTERVAL_MS);
            });
        }, delay);
    }
}
