import { AsyncLocalStorage } from 'node:async_hooks';
import { HttpError } from './http.ts';

/** Admission barrier, not a store lock. Already-admitted operations (including
 * their nested writes and transmitted RPC outcomes) finish before capture. */
export class PersistenceGate {
    private context = new AsyncLocalStorage<boolean>();
    private active = 0;
    private paused = false;
    private waiters = new Set<() => void>();
    get isPaused() { return this.paused; }
    get canWrite() { return !this.paused || Boolean(this.context.getStore()); }
    get pending() { return this.active; }

    async run<T>(task: () => T | Promise<T>): Promise<T> {
        if (this.context.getStore()) return await task();
        if (this.paused) throw new HttpError(503, 'Backup capture is briefly pausing changes; try again shortly.', 'backup_busy');
        this.active++;
        try { return await this.context.run(true, task); }
        finally {
            this.active--;
            if (!this.active) for (const notify of this.waiters) notify();
        }
    }

    async pause(signal: AbortSignal): Promise<() => void> {
        signal.throwIfAborted();
        if (this.paused || this.context.getStore()) throw new HttpError(409, 'A persistence pause is already in progress.', 'backup_busy');
        this.paused = true;
        let released = false;
        const release = () => { if (!released) { released = true; this.paused = false; } };
        try {
            if (this.active) await new Promise<void>((resolve, reject) => {
                const clean = () => { this.waiters.delete(done); signal.removeEventListener('abort', abort); };
                const done = () => { if (!this.active) { clean(); resolve(); } };
                const abort = () => { clean(); reject(signal.reason); };
                this.waiters.add(done);
                signal.addEventListener('abort', abort, { once: true });
                if (signal.aborted) abort(); else done();
            });
            signal.throwIfAborted();
            return release;
        } catch (error) { release(); throw error; }
    }
}
