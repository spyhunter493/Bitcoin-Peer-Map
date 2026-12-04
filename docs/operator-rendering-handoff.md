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

1. Finish serial full Chromium layout, focused Firefox/WebKit workspace/inspector/recovery/performance tests, and CI browser-security checks. Frozen-checkpoint static/modal/zoom Firefox and integrated large-peer/static rendering checks already passed.
2. Run updated same-harness baseline/final benchmark. It now dismisses the known disclaimer, rejects covered scenes, counts map frames/redraws and covers full/reduced/static/OS-reduced at14/125/500 peers.
3. Record final geometry/browser/performance evidence in central progress, then complete approved combined PR/CI/merge/release workflow.

No production changes, soak, push, PR or release performed.
