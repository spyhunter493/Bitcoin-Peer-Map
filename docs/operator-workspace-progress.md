# Operator workspace implementation progress

## Resume here

- Repository: `/home/projects/bpm`; branch: `codex/operator-workspace-recovery`.
- Starting commit: `0f0d2ec1f2aedf2a66bb7f96f62f1074b46e17f1` (v2.2.0).
- Approved scope and decisions: [implementation plan](operator-workspace-plan.md).
- Current phase: all eight workstreams merged in [PR68](https://github.com/spyhunter493/Bitcoin-Peer-Map/pull/68), with all nine required CI jobs passing. Release image validation found an offline-helper image-pull defect; a scoped hotfix and v2.3.1 patch publication are in progress. Production stays untouched.
- Before continuing, read `/home/projects/AGENTS.md`, this file, the plan, `git status --short`, and recent commits. Preserve unfinished changes and inspect live agent ownership before editing their files.
- Runtime: Node `>=26 <27`; available tested binary `/tmp/bpm-perf-runtime/node-v26.13.0-linux-x64/bin/node`. Put that directory first in PATH for npm/tests.
- Production is not to be deployed or reconfigured as part of implementation validation. No extended soak or extra release gate.

## Workstreams and ownership

| Workstream | Owner | Status |
| --- | --- | --- |
| Connection/action identity, history v2, policy outcomes, operational diagnostics, server API/contracts | backend agent | Complete; critical fixes b972c41 independently reviewed;637 backend tests pass |
| Full-page workspace, shared table, inspector, charts, health UI, readability | frontend agent | Complete through5f4b553;41 Chromium layout checks and focused Firefox/WebKit cases pass |
| Backup format, capture coordination, offline recovery, browser preferences | recovery agent | Complete; real Docker-only helper and subsequent Compose startup pass;8 cross-engine focused cases pass |
| Event-driven rendering, directional diversity, backup HTTP/runtime integration and final validation | root | Complete; latest image/restore smoke,179 units and contracts pass; final performance artifact and GitHub delivery pending |

Agents must report exact files, validation, interfaces, and remaining integration here or in their handoff. Root owns this progress file and final integration.

## Completion checklist

- [x] 1. Unified peer inspector and related-activity navigation.
- [x] 2. Accurate detailed policy outcomes and bounded historical linkage.
- [x] 3. Full-page navigation, shared peer table, readability and safe context preservation.
- [x] 4. Accessible interactive charts, absolute ranges, bounded markers and coverage.
- [x] 5. Cached operational overview and recorder capacity/headroom.
- [x] 6. All/inbound/outbound diversity, semantic filters and exports.
- [x] 7. Coherent app backup, validated offline restore and browser display export/import.
- [x] 8. Event-driven idle/hidden/static rendering without duplicate loops.
- [x] Integrate API/OpenAPI/generated contracts and cross-feature lifecycle.
- [x] Focused backend/frontend/browser checks.
- [x] Local backend/unit/layout/types/contracts/Compose suites, production container and recovery round trip.
- [x] Required GitHub CI, including all three engines' full browser-security cases.
- [x] Short before/after performance measurements (no soak).
- [x] Documentation and final review.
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
- Frozen source backend637/637 and JS units178/178 pass; browser/server types, assets, JavaScript syntax and API generation checks pass. Logs `/tmp/bpm-operator-final-{server,js,types,assets,syntax,api}.log`.
- Independent targeted review of history fixes b972c41 found no remaining actionable defects; independent retention/v2 rerun19/19 passed. Live rows/open intervals, every affected scope, overflow censoring/completed horizons and pruned-link classification were verified.
- Latest root browser cases: large500-peer table/rendering passes (~21s), standalone distribution disposal passes (~2s); `/tmp/bpm-operator-large-final.log`, `/tmp/bpm-operator-disposal-final.log`.
- Production image build succeeded; full `test:container` passed, including real backup/download/offline restore, source-volume fingerprints, mounted secrets and actual Docker-only helper verify/restore followed by normal Compose startup. Helper tests committed2c308d9; all temporary test volumes/containers were removed. Compose40/40 also passed.
- Final frozen client source5f4b553: full serial Chromium layout41/41 passed in319.96s (`/tmp/bpm-layout-operator-final.log`), including1280/1920/390/640CSSpx geometry, inspector sticky ended identity, Back/filter/draft behavior and parked rendering. Whole units179/179, types/syntax/API/assets and rebuilt production image smoke pass. Final local image digest `sha256:c9ec662b04c16dc2ff0c0295cb23405531202cb66fe44f77e0ea1d74f115d6bc`.
- Focused Firefox4/4 and WebKit4/4 pass: operator workspace, inspector, recovery, performance presets. Logs `/tmp/bpm-operator-final-firefox.log` and `/tmp/bpm-operator-final-webkit.log`. WebKit used cached Noble libraries with current browser/Node26 mounts. Both browsers and the container exited cleanly before benchmark.
- Same-harness before/after comparison complete:12 paired scenarios,3-second samples after6-second settling,14/125/500 peers across Full/Reduced/Static/OS reduced motion. Static map callbacks fell from180–181 to0; full-visual redraw cadence was retained; OS reduced-motion callbacks181→3 with its3 redraws retained. All unchanged polls had0 table mutations. See [performance evidence and reproduction](operator-workspace-performance.md).
- Later peer-accuracy browser regression found the legacy popup selection side effect leaking into the new inspector: Back retained a one-peer map filter. Fixed7c567c9 by preserving dashboard selection/camera when opening a full-page inspector; legacy floating fallback is unchanged. Navigation10/10 and whole types pass. Final layout includes the updated500-peer prior-network-filter assertion.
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

- Plan/progress8152ebc; backend dcd0fc4/363f94c/3a08aad; recovery3733acc/3826a62/80b306b/f6d2e5e/9a10e94; root rendering5fb4245, Geo/benchmark f8234ec, capture5688869, HTTP/runtime3330aaa, revocation/docs47ce569; frontend6d26861/da78073.
- New UI cases pass Chromium; four old focused policy/monitoring/saved-view/persistent-auth cases pass. Six NodeTools cases pass. Source types, assets and diff checks pass at the latest integration checkpoint; final reruns still required after remaining changes.
- WebKit launches successfully using the cached Noble Playwright container libraries plus the current browser cache and Node26 mounts. Use this fallback for final WebKit checks, since host libraries are absent.
- Map inspection origin now preserves the original clicked region and camera before selection clears it. Back resolves current live membership, including arrivals after every original peer left;9 navigation units pass. Recovery agent owns focused MapGroups/Input checks; root owns dashboard-performance and standalone distribution-lifecycle checks. Frontend owns remaining peer helpers and full layout registration.
- Final ordering: finish/review backend pruning fixes; complete browser helper migrations; full backend/unit/types/API/assets/Compose/layout/security suites; production image and real backup/restore smoke; actual Docker-only helper/Compose fresh-volume startup; short same-harness performance comparison; docs/review/combined PR/required CI/merge/release. Production stays untouched.
- Agents have been interrupted by usage limits; `res` continues this checklist. Never infer completion from files merely existing or a focused suite passing.
- Latest resume: every implementation workstream, independent review and local check is complete. Donut/table fitting uses top122 instead of an unaccounted margin; full layout confirms the fix. Backend637, units179, Compose40, Chromium41 and Firefox/WebKit8 focused cases pass. The24-scenario baseline/current benchmark completed successfully and its report is committed with this checkpoint. Next: push this branch, open the combined PR, wait for all required CI (including full cross-engine browser-security), merge its exact head, publish the next minor release (latest verifiedv2.2.0), verify GHCR version/SHA/latest indexes. Production deployment is separate.
- Publication progress is updated locally in `.git/operator-workspace-delivery.json` and in GitHub, avoiding documentation-only commits restarting CI. Read that file and refresh live PR/release status before resuming publication. No production deployment is authorized by this plan.

## Release validation follow-up

- PR68 merged at242b7dc after all nine jobs passed in [CI47242842407](https://github.com/spyhunter493/Bitcoin-Peer-Map/actions/runs/47242842407). Local full Chromium security also passed6/6; focused Firefox/WebKit8/8 and Chromium layout41/41 remain green.
- v2.3.0 was tagged at that exact merge. Its image workflow failed before publication: the Docker-only recovery helper's `docker compose run` implicitly tried to pull the local release candidate from Docker Hub on the ARM/containerd runner. App/backup validation had passed; the failure occurred before the helper's archive CLI ran.
- A local real-Docker reproduction using an existing image and `pull_policy: always` reproduced the same failure in5seconds. Both offline commands must explicitly use `--pull never`; a regression retains that policy to prove they use the installed image. No app, image-content or policy logic changes are needed.
- Follow-up branch: `codex/recovery-local-image`. The published v2.3.0 tag remains unchanged. Complete focused deployment and container validation, hotfix PR/CI/merge, then publish v2.3.1 and verify version/full-SHA/latest multi-architecture indexes. Exact current publication state is in the local delivery JSON.
- Hotfix ad78015 adds `--pull never` to both recovery commands. The original script reproduced the registry-pull failure; the focused shell regression and complete production-container suite now pass, including real verify/restore with `pull_policy: always` and subsequent Compose startup. Application source is unchanged from PR68.

## Resolved independent review findings

Independent reviewer `operator_integration_review` reproduced three real backend boundary defects. All three are fixed in b972c41, with25 affected regressions passing, followed by637 full backend checks. Independent reviewer `history_final_review` confirmed the fixes with19 focused passing checks:

1. v2 global row/pressure pruning can delete old-sequence but still-active connection metadata; normal ticks update intervals only, so details may disappear until a transition.
2. Cross-scope row deletion currently marks coverage loss only for the active scope, leaving other affected node scopes falsely complete. Mark every affected scope and review active interval preservation.
3. Departed tracker eviction after4000 silently loses return detection while leaving its observation interval complete, allowing false no-return follow-up. Eviction must censor affected observation coverage honestly.

Review/repro details are in the agents' messages and `tests/server/monitoring-retention-v2.test.ts`. Backend source is frozen; root did not modify its monitoring files.
