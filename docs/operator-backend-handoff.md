# Backend workstream handoff

Branch: `codex/operator-workspace-recovery`. Read `/home/projects/AGENTS.md`, the approved `operator-workspace-plan.md`, and the shared progress file before continuing.

## Current checkpoint

**Critical independent review follow-up fixed and validated:** review reproduced three
defects in the initial bounded-retention implementation: global oldest-row
pruning could remove still-live connection/interval rows; cross-scope deletions
marked only the active scope incomplete; and the 4,000-entry departed tracking
cap silently lost unresolved follow-up. Historical-only deletions now protect
live rows/open intervals, materialize closed-epoch metadata before an interval
can expire, and record actual retained-time losses for each affected scope before
deletion. Unrelievable protected-data pressure fails optional recording visibly.
The departed buffer closes its passive epoch explicitly at capacity loss;
completed earlier horizons remain valid, later unknown follow-up is censored.
Missing pruned connection details are censored rather than labelled as legacy.
All seven new regressions and the affected v2/store/load suites pass: **25 tests**,
log `/tmp/bpm-monitoring-retention-review.log`. Server TypeScript also passes.
Fix commit: `b972c41`. Final full backend validation passed **637 tests**, zero
failures, on Node26.13 with `--test-concurrency=2` in61.6s; log
`/tmp/bpm-operator-final-server.log`. JS unit suite passed **178 tests**
(`/tmp/bpm-operator-final-js.log`); full browser/server TypeScript checks passed
(`/tmp/bpm-operator-final-types.log`). Backend source is frozen and ready for
root's independent targeted re-review of the retention fix and final release
workflow. No additional broad checks are needed unless that review changes code.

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

1. Root completed backup routes/admission/Geo/runtime wiring. Backend source/tests are frozen; root owns any final integration changes after targeted review.
2. Frontend agent completed fixture methods in `tests/fixtures/monitoring.ts` for the new routes and owns any remaining workspace/browser adjustments. Inspection compares normalized empty/missing transport/session fields but does not grant an exact reference for incomplete identities.
3. Boundary checks now cover non-aligned <=1000 chart buckets, unknown traffic, aggregated <=200 markers, cached operational stats/no request probes/no paths, maintenance/incident capture drain, direction-aware return evidence and metadata loss/restoration without invented departures. Existing v1 migration, reuse/gap/shared-host tests, absolute cursors, cohort censoring, audit isolation, capture preservation/deadline and retention-load tests pass.
4. Root owns broader API/security/browser/container checks after integration. The generic API contract check temporarily encountered the in-progress backup fixture; root has since completed that integration. Core legacy numeric cursors remain; exact host filters safely normalize literal legacy addresses without guessing session/action links.
5. Read-only real backup fence review found no new coherence hole. It identified an older slow-body revocation gap in node/config POST handlers; root fixed classification and post-body authority checks. New `management-revocation.test.ts` verifies seven partial-body routes and one admitted-action completion after revocation: all8 tests pass. Root fixed the old cache-header expectation and backup HTTP header type annotation; the latest server TypeScript check passes.
6. Updated `docs/monitoring.md` and `docs/architecture.md` to describe the implemented workspace, identity/legacy rules, cohorts, absolute queries, bounds, cached operations and coherent capture. Root owns broader user/operations/release documentation.

## Runtime and validation

Use Node26.13 at `/tmp/bpm-perf-runtime/node-v26.13.0-linux-x64/bin` first in PATH. Final authoritative local logs: `/tmp/bpm-operator-final-server.log` (637 passed), `/tmp/bpm-operator-final-js.log` (178 passed), `/tmp/bpm-operator-final-types.log` (passed). Focused review regressions: `/tmp/bpm-monitoring-retention-review.log` (25 passed). No push, merge, release, deployment or production mutation was performed by this workstream.
