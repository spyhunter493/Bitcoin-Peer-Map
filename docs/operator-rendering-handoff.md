# Rendering and diversity checkpoint

## Implemented (focused unit validation only)

- `core/render-scheduler.js`: one pending frame, coalesced invalidation, timer budgets, visibility parking and cleanup; four new scheduler tests pass.
- Map renderer uses the scheduler and sleeps for static/covered/hidden states. Geometry completion, fonts, user input, preference/data changes wake it. Map controller exposes `create({onInspectPeer})`, `setVisible`, `getPeer`, `getPeers`, and `requestDisconnect` for workspace integration.
- Distribution state/model/controller now support All/Inbound/Outbound scope before grouping/HHI/coverage. Direction control and visible coverage use `distribution-direction.css` (frontend agent includes its link).
- Majority concentration wording replaces the Critical threat-like label. Directional Others saved filters compute top groups within their direction. New direction tests cover snapshot-independent recalc and semantic saved filters.
- Distribution animation parks on workspace visibility, covering modals, and hidden documents; callbacks route map/private/distribution peer inspection into the new shared inspector when supplied.

## Validation and artifacts

- Node26.13 focused scheduler/direction/model/controls/distribution suites: **19 passed**, zero failures.
- Frozen root-checkpoint Firefox browser verification passed: static idle has zero scheduler callbacks/redraws; zoom wakes rendering; covering Node Metrics dialog parks and Escape resumes; no page errors.
- Geo capture integration helper added: optional `GeoDatabase.setPersistenceGate`, `updateInProgress`, admission-aware background saves/imports. Focused new capture tests plus existing GeoIP suite: **27 passed**, log `/tmp/bpm-operator-geo-capture.log`. Runtime/API writer admission wiring still pending backend checkpoint.
- Wider type check currently fails in unfinished frontend workspace files; root-owned errors observed earlier were corrected. Do not claim overall types pass until integration finishes.
- Frozen v2.2.0 baseline checkout: `/tmp/bpm-operator-baseline`. Script `/tmp/bpm-operator-baseline-benchmark.mjs`, valid result `/tmp/bpm-operator-baseline-benchmark-valid.log`.
- Baseline fixture originally opened the Antarctica dialog and produced invalid covered-map results. The valid script now marks that disclaimer seen and rejects covering dialogs before measurement. The first log without `-valid` is NOT a valid comparison.
- Valid baseline normal-motion14/125/500 task durations per3s:0.520/0.893/1.457s, map redraws90/90/50. OS-reduced14/125/500:0.048/0.053/0.065s, redraws3/3/3. Same-machine short samples only.

## Remaining

1. Verify the integrated workspace parking, immediate hover/pan/geometry/preferences wakeups and no listener/frame leaks on repeated navigation. Frozen-checkpoint Static/modal/zoom Firefox checks passed; full new UI still needs its own validation.
2. Browser-check direction controls/coverage, group drilldowns, direction changes and saved view clearing/export. Existing table saved-filter capture now adds direction for active distribution selections.
3. Improve benchmark script in repo to dismiss known fixture disclaimer, count RAF as well as redraws, and compare normal/reduced/static with new full app after integration.
4. Check all type/lifecycle/layout suites after frontend/backend contracts land, inspect changed CSS geometry at1280/1440/1920 and narrow/zoom.
5. Root integrates actual backup gate/routes/runtime once agent foundation checkpoints land; do not advertise backup coherence until writer hooks and round-trip tests pass.

No production changes, soak, push, PR or release performed.
