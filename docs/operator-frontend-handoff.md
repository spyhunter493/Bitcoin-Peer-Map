# Frontend implementation checkpoint

Owner: frontend agent; branch codex/operator-workspace-recovery. Read approved plan/progress before resuming.

## Implemented checkpoint

- Workspace/controller + optional core/modal surface provider: five primary navigation sections; one peer table DOM/controller moved for Expand; safe browser-history names/opaque keys with in-memory private contexts; density; Node tools routing; Escape closes long surfaces while auth/action confirmations remain modal.
- Template/CSS full-page hosts/navigation/global policy toolbar and readability. Root distribution-direction CSS linked.
- App wiring to root map create({onInspectPeer}), getPeer/getPeers/setVisible/requestDisconnect and recovery mount/unmount.
- Unified inspector Overview/Timeline/Policy/Keep & notes, exact inspection POST, identity-based ended-action protection, bounded history, existing revision-checked Keep/notes writes. Peers-updated updates ended status without replacing notes drafts; own/admin signal combination; hidden/revocation cleanup.
- Monitoring Overview/status cards, absolute history scopes, alert/event/inspector links, bounded interactive SVG charts with pointer/keyboard selection/related-events navigation, partial sample breaks, retry/stale labels.
- Policy Results UI with request lifecycle/cohort/return bands/horizon denominators, attempts and activity/chart/inspection drilldowns.
- Browser fixtures extended all new monitoring routes/types and operation diagnostics; MONITORING_REQUESTS backup entries added per root. New operator workspace browser suite + recovery suite registered layout/security; monitoring unit coverage added.
- Old policy/monitoring/savedviews/persistent-auth browser tests partially adapted to primary nav/full-page semantics. Node tools tests are recovery-agent-owned; performance test root-owned.

## Validation actually completed

- Frontend tsc passed repeatedly with Node26.13 after all new modules were wired (latest command node node_modules/typescript/bin/tsc --noEmit).
- Unit tests operator-monitoring + monitoring-presentation: 6 passed.
- Manual Chromium flows passed shared-table Expand -> Policy -> Overview (7cards) -> 3charts; second flow passed inspector Overview -> policy Results -> Node info/Metrics.
- git diff --check passed before latest test edits.
- Registered operator full-page workspace/investigation test PASSED Chromium: 2 tests, 0 failures (~6.9s total). It verifies shared table DOM/filter state and Back, inspector explicit admin unlock, Overview, chart keyboard selection/exact interval, Results, Node tools, alert related activity, URL/history privacy and management lock cleanup. Fixed two real issues before pass: Expand bubbling collapsed the table, and generic navigation closest matched body[data-workspace] on arbitrary clicks; navigation now handles only buttons in capture phase.

## Immediate pending work

1. Run/fix focused old policy/monitoring/savedviews/persistentauth adaptations serially after recovery agent NodeTools browser window. Their edits are staged in this checkpoint but have not yet passed.
2. Add identity reuse, late-private-response, notes-draft and richer Back/Forward browser cases.
3. Run Firefox/WebKit focused workspace suite, then broader normal checks as coordinated by root.
4. No push/merge/release/production. Never git add -A.

## Ownership / interfaces

- Root map/distribution/types: map create({onInspectPeer}), getPeer/getPeers/setVisible/requestDisconnect; plain bpm:peers-updated after authoritative snapshots. Do not edit root map files.
- Backend agent owns monitoring/policy services/API/contracts; generated types are now stable. POST history/inspection fulltuple accepts null/empty normalized session fields.
- Recovery agent owns workspace/recovery.js + browser-backup utility + six NodeTool browser test adaptations; source module is present and his Chromium/Firefox recovery tests passed.
- Root owns server backup HTTP wiring/tests, performance_presets browser test and benchmark.
- Frontend owns static app/workspace/inspector/monitoring/policy/detail/table, relevant CSS/template, test_operator_workspace/test_monitoring/test_peer_policy/test_saved_views/test_persistent_auth, tests/fixtures/monitoring.ts and layout/security registration.
