# Recovery workstream checkpoint

Branch: `codex/operator-workspace-recovery`. Read the approved implementation plan and workspace progress first. This file records actual status; uncompleted work below is not validation.

## December4 resume checkpoint

- Recovery foundation, UI and initial tests committed as `3733acc` (16 explicitly owned files). No push, deployment or soak.
- Root now owns live runtime/HTTP integration and its tests. Reported two integration-test harness issues (429vs401 expectation; asserting admission during preflight before quiesce) are being fixed by root, not counted as source defects here.
- Additional assignment: adapt only Node tools cases in six existing browser files: `test_node_services.js`, `test_node_metrics.js`, `test_geoip_settings.js`, `test_outbound_settings.js`, `test_private_node_components.js`, `test_shared_dialogs.js`.
- First five files have uncommitted workspace navigation/surface changes. Shared-dialog Node metrics cases still need replacement; authentication/confirmation/nested-modal assertions must remain intact. No focused six-file browser run has occurred yet, so these adaptations are unvalidated.
- Browser ownership: coordinate serial runs with frontend agent; the earlier isolated RecoveryUI Chromium/Firefox runs passed and closed.
- Offline helper review found a create race: Docker volume create can return an already-existing volume after list preflight. Add a unique recovery ownership label and inspect it before treating a volume as owned or deleting it; add mocked success/race tests. No real volume deletion occurred.
- Next commit scope is the six explicitly named test files plus this handoff; helper fix/tests are a separate owned commit. Preserve unrelated agent changes and never stage with add-A.

Follow-up evidence:

- Node-tools adaptation checkpoint committed `442d127` (six test files plus this handoff, explicitly unvalidated at commit time).
- Focused Chromium now passed Node Metrics, GeoIP settings, outbound settings and isolated private/node components. Node Services initially caught a real source bug: restoring `#tools` opens Node info before the initial info poll, and `monitor.refreshNodeInfo()` updated node details but left services unavailable. Frontend delegated `node/monitor.js` fix to recovery agent: shared escaped service renderer now updates on info refresh. Node Services then passed; frontend typecheck passed.
- Shared dialogs still fails only its Node Metrics background CSS assertion: status-dot animation remains running in a hidden-dashboard workspace. Root owns the CSS fix; the assertion is retained. Its authentication/confirmation/nested-modal sections remain unchanged.
- Helper ownership race fix implemented with unique volume label, inspect-before-claim/cleanup, and a second stopped/running-volume check before launching recovery. New mocked success/race test passed; focused recovery tests now15/15 on Node26.13.
- Browser sessions closed after focused tests; frontend was notified it may use the browser window. No full browser run or container restore has been claimed.

Latest completion checkpoint:

- Root's workspace CSS pause fix landed; SharedDialogs then passed Chromium in9.9s, including its unchanged nested/confirmation modal checks. All six assigned Node tools cases have now passed focused Chromium. Node Services readiness also waits for actual node-detail rows; the source fix is in `08d8d0e`.
- Helper ownership race fix committed `3826a62`; Node tools adaptation `442d127`; Node info refresh `08d8d0e`.
- `scripts/recovery.sh` now needs no host Node: POSIX shell plus Docker/Compose runs image `cli.ts verify` or `restore-configured`. Configured restore derives node scope from existing validated Compose environment/secrets inside the image without RPC. The optional Node compose-helper remains available for advanced/test use.
- User commands remain `scripts/recovery.sh verify ARCHIVE` and `scripts/recovery.sh restore ARCHIVE NEW_VOLUME`. Standard Compose target is `/var/lib/bitcoin-peer-map`; custom data mounts should use the explicit-scope image CLI. Persist the selected `BPM_DATA_VOLUME` in deployment settings before later Compose updates.
- Added directional display preference `bpm.distribution.direction` (all/inbound/outbound), including preview labels and strict round-trip/rejection coverage.
- Focused recovery/CLI/browser-pref/Docker-only shell helper tests now17/17 pass on Node26.13; server and frontend typechecks pass. Shell tests use a mocked Docker executable and invalid host Node path, and exercise successful verify/restore plus volume-name race protection.
- `tests/test_container.js` extended with real API backup/download, packaged image verification/restore, wrong-scope/nonempty-target rejection, policyOff/budget state/0600/uid10001 checks, retained settings/history/notes/views/wallet/alert rules and complete source-volume fingerprint preservation. Only syntax checked so far: root is building the updated production image before its real container run. Do not claim that round trip passed yet.

Production-image validation completed:

- Root built `bitcoin-peer-map:test`, image `sha256:3ec36827792568060999639f99ec06f8e6fc81f30e5527fadab2c80ccbf36a55` from frozen application source `90ccd48`.
- Full Node26.13 `npm run test:container` passed against that image: production entrypoint/security/persistence/health/recreation plus real app backup streaming and offline image CLI round trip, mounted-secret permission smoke, and the new real Docker-only helper Compose smoke.
- `tests/deployment/recovery-helper-smoke.js` copies Compose/helper into a private isolated temporary project, uses a synthetic RPC server and unique source/restored volumes, refuses a running service, executes the actual shell helper for verify/restore, and then starts BPM through ordinary Compose with the restored volume. It proves Compose accepts helper-created volume labels, policy remainsOff, Keep/recording/notes persist, source file fingerprints remain unchanged and offline recovery makes no RPC calls.
- All test-owned containers/volumes were removed; subsequent read-only Docker checks for `bpm-runtime-test-*` and `bpm-recovery-*` returned none. No production state, base Compose files, credentials or user backups were changed.
- Map test migration checkpoint `0b5583c`: MapInput passed Chromium after using real pointer movement/visible row hover with the new event-driven renderer. MapGroups passed its strong live-group/ended-identity/Back/geometry/listener assertions; only a final opacity-based tooltip cleanup wait needed correction. The complete layout suite owns that final regression rerun.

## Ownership and current implementation

Recovery agent owns new `src/server/backup/*`, `src/server/persistence-gate.ts`, recovery CLI/helper, new backup tests, browser display export/import utility, `src/static/js/workspace/recovery.js`, and this handoff. Existing runtime/app/policy/monitoring integration belongs to backend/root; coordinate before editing existing stores.

Implemented modules:

- `backup/format.ts`: dependency-free gzip `.bpmbackup` v1; eight-byte magic, 32-bit manifest length capped at64KiB, strict allowlisted exact-length records, SHA256, streaming/backpressure,1GiB compressed/expanded caps, private exclusive extraction.
- `backup/capture-worker.ts`: dedicated SQLite online backup worker plus JSON snapshot copy, after the caller has established a coherent write fence.
- `backup/validate.ts`: read-only JSON store/schema/scope and SQLite integrity validation. No AppRuntime startup/migration against archive inputs.
- `backup/restore.ts`: whole-bundle verification and empty-directory installation; policy Off with attempts/budgets retained; owner-only permissions and rollback cleanup.
- `backup/service.ts`: one job/artifact, preflight room,30s capture signal, release before120s packaging/validation,10min TTL, cancellation/delete/streams/cleanup.
- `backup/package-worker.ts`: compression, re-read validation and SQLite integrity scans run off the HTTP event loop under a separate watchdog.
- `persistence-gate.ts`: AsyncLocalStorage admission barrier; nested admitted writes remain allowed; pause rejects new503 and drains active operations.
- `backup/cli.ts` and `backup/compose-helper.ts`, invoked by `scripts/recovery.sh`: stopped Compose-service check, new unused Docker volume, configured node-scope verification, private archive copy for uid10001 image access, no Docker socket/web deployment authority. Existing volume and original archive are preserved.
- `settings/browser-backup.js`:64KiB allowlisted versioned display export/import, full validation before changes and quota-failure rollback. Includes comfortable/compact density.
- `workspace/recovery.js`: stable controls across polls/state transitions, native streamed downloads, cancellation/delete, explicit browser import preview/Apply, lock/unmount/late-response cleanup.

## Integration contract

`new BackupService({dataDir,scope,network,build:{version,revision},quiesce(signal):Promise<resume>})`. `PersistenceGate.canWrite` allows already-admitted synchronous setter writes during drain while rejecting new writers.

`quiesce` must close admission first, allow transmitted RPC outcomes to finish, keep real pure policy observations alive while deferring bounded durable reconciliation, pause/drain Geo and all monitoring producers/prune/incidents, then return an idempotent resume function. If it rejects, it must resume its partially acquired hooks itself. It must honor the passed absolute deadline/abort. Resume flushes deferred policy reconciliation before dispatch resumes. Existing policy mode/action budgets must not be reset for capture. Monitoring reports the pause and resets its baseline rather than inventing connection changes.

Public service methods: `start(signal?) -> Promise<BackupJob>`, `status() -> BackupJob|null`, `remove(id) -> Promise<void>`, `download(id) -> {stream,bytes,filename,release}`, `close() -> Promise<void>`.

Job: `{id,state,created_at,expires_at,bytes,error}`, times UTC seconds. States preparing/capturing/packaging/ready/failed/cancelled.

Planned fixed routes: GET `/api/backups`; POST `/api/backups` with `{}`; GET `/api/backups/download?id=UUID`; POST `/api/backups/delete` with `{id}`. Apply admin authorization before route/query/work/HEAD and no-store. Stream with backpressure; abort/close stream on client disconnect or management revocation. Job IDs are not credentials. Do not buffer the archive in browser memory. If tying a job to session lifetime, pass an actual session lifetime signal rather than a request watcher removed when create responds.

UI integration: frontend owns Node tools host `#workspace-backup-host`; recovery module exports `create({management,document})->{mount(host),unmount(),dispose()}`. Browser utility exports `exportDisplayPreferences`, `inspectDisplayPreferences`, `importDisplayPreferences`, and `MAX_DISPLAY_BACKUP_BYTES`.

## Remaining work at this checkpoint

1. Backend/root integrate real writer hooks and routes; capture worker alone is NOT a coherent backup without them. Root owns real runtime/HTTP/inflight-policy tests.
2. Root register `assertRecovery` from `tests/test_recovery.js` in layout/browser-security suites; it is isolated from fixture backup backend and includes an actual streamed native download endpoint.
3. Run WebKit regression with the final serial browser checks; Chromium and Firefox passed standalone.
4. Validate the packaged image helper/restore round trip once image contains this source. No production changes or extended soak.
5. Commit owned files only in logical checkpoints, no push/deploy/soak.

## Validation completed

- Node26.13: `node --test tests/server/backup.test.ts tests/unit/browser-backup.test.js` passed14 tests. Covers admission drain/nested outcome writes/abort, exact hashes, private permissions, traversal/duplicate/schema/oversize/truncation/trailing/checksum rejection, well-hashed invalidJSON/corruptSQLite, empty-target/scope restore and policyOff budget preservation, live committed WAL snapshot, worker timeout/cancellation/startup cleanup, TTL/active-download closure, stopped-service/new-volume helper guards, browser allowlist and quota rollback.
- `node node_modules/typescript/bin/tsc -p tsconfig.server.json --pretty false` passed at this checkpoint; frontend `tsc --noEmit` also passed after UI changes. Concurrent workstream edits can change whole-tree status.
- Standalone fixture-app `assertRecovery` passed Chromium and Firefox sequentially. Covers locked screen/no private reads, create/capture/package states, same DOM/file selection/keyboard focus/nonzero scroll across polls, Preview before Apply, native streamed download, delete, narrow viewport, lock wipe/late response/poll cancellation and dispose. Both browsers closed; frontend has browser window next.
