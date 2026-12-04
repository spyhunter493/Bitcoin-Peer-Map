# Rendering and diversity checkpoint

## Implemented

- `core/render-scheduler.js`: one pending frame, coalesced invalidation, timer budgets, visibility parking and cleanup; four new scheduler tests pass.
- Map renderer uses the scheduler and sleeps for static/covered/hidden states. Geometry completion, fonts, user input, preference/data changes wake it. Map controller exposes `create({onInspectPeer})`, `setVisible`, `getPeer`, `getPeers`, and `requestDisconnect` for workspace integration.
- Distribution state/model/controller now support All/Inbound/Outbound scope before grouping/HHI/coverage. Direction control and visible coverage use `distribution-direction.css` (frontend agent includes its link).
- Majority concentration wording replaces the Critical threat-like label. Directional Others saved filters compute top groups within their direction. New direction tests cover snapshot-independent recalc and semantic saved filters.
- Distribution animation parks on workspace visibility, covering modals, and hidden documents; callbacks route map/private/distribution peer inspection into the new shared inspector when supplied.
- Full-page inspection preserves existing dashboard filters/camera rather than applying the old floating popup's single-peer filter. Group Back restores the original geometry/camera and resolves current live members, including new arrivals after original peers leave. Navigation10/10 passes; root source7c567c9.
- Runtime recovery coordinates the writer gate, admitted RPC outcomes, policy dispatch/capture and monitoring capture. Admin backup endpoints stream archives with session revocation, HEAD/no-store handling and a real download/restore regression.

## Validation and artifacts

- Node26.13 focused scheduler/direction/model/controls/distribution suites: **19 passed**, zero failures.
- Frozen root-checkpoint Firefox browser verification passed: static idle has zero scheduler callbacks/redraws; zoom wakes rendering; covering Node Metrics dialog parks and Escape resumes; no page errors.
- Geo capture integration helper added: optional `GeoDatabase.setPersistenceGate`, `updateInProgress`, admission-aware background saves/imports. Focused new capture tests plus existing GeoIP suite: **27 passed**, log `/tmp/bpm-operator-geo-capture.log`. Runtime/API writer admission wiring is complete and validated with admitted in-flight outcomes.
- Whole frontend/server types pass, as do final backend637 and frontend units178. Production backup/restore plus Docker-only helper/Compose startup pass. Central progress file records final browser/performance checks still pending.
- Frozen v2.2.0 baseline checkout: `/tmp/bpm-operator-baseline`. Script `/tmp/bpm-operator-baseline-benchmark.mjs`, valid result `/tmp/bpm-operator-baseline-benchmark-valid.log`.
- Baseline fixture originally opened the Antarctica dialog and produced invalid covered-map results. The valid script now marks that disclaimer seen and rejects covering dialogs before measurement. The first log without `-valid` is NOT a valid comparison.
- Valid baseline normal-motion14/125/500 task durations per3s:0.520/0.893/1.457s, map redraws90/90/50. OS-reduced14/125/500:0.048/0.053/0.065s, redraws3/3/3. Same-machine short samples only.

## Remaining

1. Required GitHub CI browser-security and combined PR/merge/release workflow. All local checks are complete: Chromium layout41/41, focused Firefox4/4 and WebKit4/4, backend637, units179, types/contracts/assets/Compose and latest production image/recovery smoke pass.
2. Benchmark evidence is complete in [performance comparison](operator-workspace-performance.md), using the same harness for12 baseline/current pairs. Static records0 idle map callbacks; OS reduced motion schedules only3 callbacks for its3 redraws. Central progress and local `.git/operator-workspace-delivery.json` track publication.

No production changes, soak, push, PR or release performed.
