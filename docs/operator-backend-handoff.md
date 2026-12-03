# Backend workstream handoff

Branch: `codex/operator-workspace-recovery`. Read `/home/projects/AGENTS.md`, the approved `operator-workspace-plan.md`, and the shared progress file before continuing.

## Current checkpoint

The core backend foundation is implemented and integrated in `dcd0fc4`. Focused monitoring/v2/HTTP/policy validation reached **62 tests passing**, and server TypeScript/API-generation checks passed at that checkpoint. Follow-up boundary/load tests then passed **60 tests**; the final metadata-continuity change passed **26 targeted v2/service/recorder tests**. The wider repository/browser suites remain root's integration work.

Server contracts in `src/server/monitoring/types.ts`, passive identity tracker `connections.ts`, absolute-query/cursor helper `query.ts`, operational sampling helper `operations.ts`, and history v2 storage helper `storage-v2.ts` are wired into worker/service/runtime/API. Policy audit is emitted separately after durable commits; authority JSON/schema and action budgets are unchanged. Manual actions receive one lifecycle ID. No production changes.

## Agreed integration contracts

- POST `/api/history/inspection`: full selected tuple `{id,addr,conntime,network,inbound,connection_type,transport_protocol_type,session_id}`; cached comparison only, stale/mismatch409; response `HistoryInspection`.
- GET `/api/history/connections`, `/connection?connection_id=...`, `/policy-outcomes`, `/policy-attempts`, `/markers`; all admin-only beneath `/api/history/`.
- Existing events/trends/summary gain absolute epoch-second `[from,to)` (max30d, reject mixed window/range), exact host/connection_id/action_id filters for events, v2 query-bound opaque cursors. Keep legacy numeric relative-window cursor behavior.
- Types: `HistoryConnection`, `HistoryAction`, `HistoryConnectionsPage`, `HistoryAttemptsPage`, `PolicyOutcomeReport`, `HistoryMarkers`, `OperationalDiagnostics`. Generate matching OpenAPI declarations after wiring.
- Passive observations must run before enriched policy audit consumers for each canonical observation. New connection references grant no mutation authority. Legacy history remains unlinked.
- Recovery agent owns new backup modules/gate; root integrates admission/Geo/app backup routes after this backend checkpoint. Available hooks: `peerPolicy.suspendDispatch(signal?) -> Promise<release>`, `peerPolicy.beginCapture() -> release`, `monitoring.pauseCapture(signal?) -> Promise<release>`. Wait cancellation does not cancel admitted/transmitted RPCs. History capture stops tick admission, drains existing tick/sample/settings work and pending writes, records an honest gap, and resumes from a new baseline. Policy observations continue in memory; bounded reconciliation waits until release.

## Immediate next steps

1. Root may now integrate backup routes/admission/Geo/runtime wiring in `app.ts`, `runtime.ts`, OpenAPI and generated types. Backend agent retains monitoring/policy modules and backend tests; coordinate before touching those.
2. Frontend agent owns fixture methods in `tests/fixtures/monitoring.ts` for the new routes. Inspection compares normalized empty/missing transport/session fields but does not grant an exact reference for incomplete identities.
3. Boundary checks now cover non-aligned <=1000 chart buckets, unknown traffic, aggregated <=200 markers, cached operational stats/no request probes/no paths, maintenance/incident capture drain, direction-aware return evidence and metadata loss/restoration without invented departures. Existing v1 migration, reuse/gap/shared-host tests, absolute cursors, cohort censoring, audit isolation, capture preservation/deadline and retention-load tests pass.
4. Root owns broader API/security/browser/container checks after integration. The generic API contract check temporarily encountered the in-progress backup fixture; root has since completed that integration. Core legacy numeric cursors remain; exact host filters safely normalize literal legacy addresses without guessing session/action links.
5. Read-only real backup fence review found no new coherence hole. It identified an older slow-body revocation gap in node/config POST handlers; root fixed classification and post-body authority checks. New `management-revocation.test.ts` verifies seven partial-body routes and one admitted-action completion after revocation: all8 tests pass. The expanded security/admin/session/policy/RPC batch passed46/47; the only failure is root's old cache-header expectation (`no-store` now `private, no-store`). Root owns that adjustment and the remaining backup HTTP header type annotation.
6. Updated `docs/monitoring.md` and `docs/architecture.md` to describe the implemented workspace, identity/legacy rules, cohorts, absolute queries, bounds, cached operations and coherent capture. Root owns broader user/operations/release documentation.

## Runtime and validation

Use Node26.13 at `/tmp/bpm-perf-runtime/node-v26.13.0-linux-x64/bin` first in PATH. Logs: `/tmp/bpm-operator-backend-checkpoint.log` (62 tests), `/tmp/bpm-operator-backend-final-focused.log` (60), `/tmp/bpm-operator-backend-followup.log` (26). Type check/API passed at the first checkpoint; a later type run encountered root's then-in-progress backup HTTP test header typing, reported to root. No push, merge, release, deployment or production mutation is authorized for subagents.
