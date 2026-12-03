# Backend workstream handoff

Branch: `codex/operator-workspace-recovery`. Read `/home/projects/AGENTS.md`, the approved `operator-workspace-plan.md`, and the shared progress file before continuing.

## Current checkpoint

The core backend foundation is implemented and integrated. Focused monitoring/v2/HTTP/policy validation reached **62 tests passing**, and the server TypeScript and API-generation checks passed before the checkpoint commit. The wider repository/browser suites remain root's integration work; additional backend boundary tests/review continue in this workstream.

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
3. Complete additional marker/partial-bucket/operational-statistics/capture-race tests and review bounded retention behavior. Existing v1 migration, connection reuse/gap/shared-host tests, absolute cursor, cohort denominator/censoring, audit linkage/observer isolation, capture preservation and deadline tests are present.
4. Run wider API contract/security/load tests and report integration issues. Core legacy numeric cursors remain; exact host filters safely normalize literal legacy addresses without guessing session/action links.

## Runtime and validation

Use Node26.13 at `/tmp/bpm-perf-runtime/node-v26.13.0-linux-x64/bin` first in PATH. Focused log: `/tmp/bpm-operator-backend-checkpoint.log` (62 tests). Type check: `tsc -p tsconfig.server.json`; API: `npm run check:api`. No push, merge, release, deployment or production mutation is authorized for subagents.
