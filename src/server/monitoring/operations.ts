import { statfs } from 'node:fs/promises';
import { getHeapStatistics } from 'node:v8';
import { monitorEventLoopDelay } from 'node:perf_hooks';
import type { MonitoringStore } from './store.ts';
import type { OperationalDiagnostics, StorageStatistics } from './types.ts';

/** Sampling is scheduled by the server, never performed by an HTTP read. */
export class OperationalSampler {
    private delay = monitorEventLoopDelay({ resolution: 20 });
    private running: Promise<void> | null = null;
    private value: OperationalDiagnostics = { sampled_at: null, stale: true, error: null, process: null, volume: null, storage: null };
    private directory: string; private store: MonitoringStore; private wall: () => number;
    constructor(directory: string, store: MonitoringStore, wall: () => number) { this.directory = directory; this.store = store; this.wall = wall; this.delay.enable(); }
    sample(): Promise<void> {
        if (this.running) return this.running;
        const work = this.collect().finally(() => { if (this.running === work) this.running = null; });
        this.running = work; return work;
    }
    private async collect() {
        const memory = process.memoryUsage();
        const processStats = { rss_bytes: memory.rss, heap_used_bytes: memory.heapUsed, heap_total_bytes: memory.heapTotal,
            heap_limit_bytes: getHeapStatistics().heap_size_limit, event_loop_p95_ms: Number.isFinite(this.delay.percentile(95)) ? this.delay.percentile(95) / 1e6 : 0 };
        this.delay.reset();
        const [volume, storage] = await Promise.allSettled([statfs(this.directory, { bigint: true }), this.store.request<StorageStatistics>('statistics')]);
        this.value = { sampled_at: this.wall(), stale: false, error: volume.status === 'rejected' || storage.status === 'rejected' ? 'Some BPM operational statistics are unavailable.' : null,
            process: processStats,
            volume: volume.status === 'fulfilled' ? { total_bytes: Number(volume.value.blocks * volume.value.bsize), available_bytes: Number(volume.value.bavail * volume.value.bsize), free_bytes: Number(volume.value.bfree * volume.value.bsize) } : null,
            storage: storage.status === 'fulfilled' ? storage.value : null };
    }
    snapshot(): OperationalDiagnostics { return structuredClone({ ...this.value, stale: this.value.sampled_at === null || this.wall() - this.value.sampled_at > 120 }); }
    async close() { this.delay.disable(); await this.running; }
}
