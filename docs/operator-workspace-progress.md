# Operator workspace implementation progress

## Resume here

- Repository: `/home/projects/bpm`; branch: `codex/operator-workspace-recovery`.
- Starting commit: `0f0d2ec1f2aedf2a66bb7f96f62f1074b46e17f1` (v2.2.0).
- Approved scope and decisions: [implementation plan](operator-workspace-plan.md).
- Current phase: integrating the implemented workstreams and migrating browser regressions to the full-page UI. Not ready to merge yet.
- Before continuing, read `/home/projects/AGENTS.md`, this file, the plan, `git status --short`, and recent commits. Preserve unfinished changes and inspect live agent ownership before editing their files.
- Runtime: Node `>=26 <27`; available tested binary `/tmp/bpm-perf-runtime/node-v26.13.0-linux-x64/bin/node`. Put that directory first in PATH for npm/tests.
- Production is not to be deployed or reconfigured as part of implementation validation. No extended soak or extra release gate.

## Workstreams and ownership

| Workstream | Owner | Status |
| --- | --- | --- |
| Connection/action identity, history v2, policy outcomes, operational diagnostics, server API/contracts | backend agent | Core committed dcd0fc4;62 focused tests pass; boundary follow-up pending |
| Full-page workspace, shared table, inspector, charts, health UI, readability | frontend agent | Source wired and manual browser flows pass; automated old/new browser regressions in progress |
| Backup format, capture coordination, offline recovery, browser preferences | recovery agent | Core committed3733acc;14 focused tests and Chromium/Firefox UI pass; Node tools test migration pending |
| Event-driven rendering, directional diversity, backup HTTP/runtime integration and final validation | root | Core commits5fb4245/f8234ec/5688869; real app backup+restore tests pass; complete browser/container verification pending |

Agents must report exact files, validation, interfaces, and remaining integration here or in their handoff. Root owns this progress file and final integration.

## Completion checklist

- [ ] 1. Unified peer inspector and related-activity navigation.
- [ ] 2. Accurate detailed policy outcomes and bounded historical linkage.
- [ ] 3. Full-page navigation, shared peer table, readability and safe context preservation.
- [ ] 4. Accessible interactive charts, absolute ranges, bounded markers and coverage.
- [ ] 5. Cached operational overview and recorder capacity/headroom.
- [ ] 6. All/inbound/outbound diversity, semantic filters and exports.
- [ ] 7. Coherent app backup, validated offline restore and browser display export/import.
- [ ] 8. Event-driven idle/hidden/static rendering without duplicate loops.
- [ ] Integrate API/OpenAPI/generated contracts and cross-feature lifecycle.
- [ ] Focused backend/frontend/browser checks.
- [ ] Full normal CI-equivalent suites, production container and recovery round trip.
- [ ] Short before/after performance measurements (no soak).
- [ ] Documentation and final review.
- [ ] Combined PR/release workflow; production deployment remains separate.

## Validation log

- Node26.13 scheduler/direction/model/controls/distribution focused suites:19 passed,0 failed. See [rendering handoff](operator-rendering-handoff.md) for files and remaining browser validation.
- Frozen root rendering checkpoint Firefox browser checks passed (static idle, zoom, dialog parking/resume, no JS errors).
- Geo admission/capture tests and existing Geo suite:27 passed,0 failed, `/tmp/bpm-operator-geo-capture.log`.
- Backend agent initial existing monitoring/policy tests:50 passed, `/tmp/bpm-operator-backend-focused.log`; new edge-case/contract coverage still in progress.
- Recovery agent focused archive/gate/restore/browser preference tests:14 passed; real application writer fence and HTTP integration subsequently passed the root integration tests below.
- Real app backup HTTP integration:3 passed, `/tmp/bpm-operator-backup-http.log`. Covers admin-before-work in all view modes, streamed download revocation/HEAD/Origin, admitted manual RPC outcome capture and actual archive download/restore with policy forced Off. Earlier failures were corrected test rate-limit/preflight timing expectations; final run is passing.
- Capture participant tests:4 passed (admitted nested outcomes, flush/reopen order, partial failure, import busy, cancellation).
- Whole-tree frontend/server type checks passed at the integration checkpoint, `/tmp/bpm-operator-integration-types.log` (later edits still require final checks).
- Wider app/API-contract/runtime/backup integration tests:62 passed,0 failed, `/tmp/bpm-operator-integration-focused.log`.
- Full backend run:630 tests,629 passed,1 failed on an old GeoIP500 expectation after broader private management handling. Full frontend units:177 tests,176 passed,1 failed on a legacy fixture with no distribution direction. Both corrected (sanitized503 management failure and defaultAll for absent direction); focused follow-up53/53 passed, `/tmp/bpm-operator-followup.log`. Final full reruns remain required after source freeze.
- Performance preset + parked rendering browser checks passed Chromium and Firefox sequentially; explicit direction-control assertions added afterward and will be included in final browser runs.
- Compose/deployment suite:40 passed, `/tmp/bpm-operator-compose.log`.
- Root widened management-session watching to all admin POST handlers and checks revocation after streaming bodies. Backend added8 passing deterministic revocation regressions, including a transmitted action allowed to finish while its revoked response is suppressed.
- Frozen baseline performance report: `/tmp/bpm-operator-baseline-benchmark-valid.log`; normal/reduced14/125/500 peers. The non-valid log was covered by a disclaimer and must not be used.
- Older `/tmp/bpm-operator-types.log` captured partial-source failures and is superseded by the integration type-check log above.

## Open integration notes

- History v1 has no persisted connection/action linkage: legacy rows must remain unlinked.
- Existing policy JSON is strict and authoritative. Audit additions must not change eligibility or budgets.
- Backup requires a two-phase writer barrier; admitted RPC outcomes must finish before sealing snapshots. Continue real in-memory policy observations during capture.
- History backup must not use its ordinary five-second job watchdog; standalone snapshots need their own bounded worker.
- New private routes require early admin authorization, including HEAD and direct download streams.
- Keep private navigation/filter/response state in memory only and clear on access revocation.

## Last completed checkpoint

- Created branch and committed plan/progress as8152ebc.
- Agents hit usage limits twice; user `res` resumed work each time. Per-workstream handoffs and commits preserve progress. Never infer completion from files merely existing.
- Backend core dcd0fc4, recovery core3733acc and root rendering/gate checkpoints are committed. Root backup API/runtime integration and62 wider focused app/contract/runtime checks pass; integration checkpoint commit follows this update.
- Current ownership: root app/runtime/OpenAPI/generated types/layout-server backup fixture/backup HTTP tests; frontend app.js/workspace/monitoring/policy UI and their browser tests; recovery agent six NodeTools browser tests and recovery helper race fix; backend remaining monitoring boundary tests.
- Next root steps: finish broader contract/runtime focused tests (`/tmp/bpm-operator-integration-focused.log`), commit backup integration; finish own performance-presets test adaptation; full regression suites/image/recovery test/performance comparison/docs/PR+release.
- Subsequent checkpoint: backup integration committed3330aaa; frontend core6d26861; backend boundary/docs363f94c/3a08aad; recovery NodeTools adaptations442d127, helper ownership3826a62 and NodeInfo refresh08d8d0e. Remaining frontend inspection/drafts/Essential presets and Docker-only recovery helper/container checks are active workstreams. Independent integration reviewer is read-only.
