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

1. Run/fix focused old policy/monitoring/savedviews/persistentauth adaptations serially after recovery agent NodeTools browser window. All four now PASSED in one serial Chromium harness with fresh app per suite: policy30.5s, monitoring4.9s, saved views7.9s, persistent auth32.2s.
2. New inspector identity/draft/private-lifecycle suite PASSED Chromium (2 tests,0failures;4.35s) before latest same-address scope extension. Updated exact/address legacy scope, another historical connection and Back cases now PASS in full operator pair: Chromium3tests0failures12.9s. Essential preset/custom-width preservation is covered too.
3. Uncommitted source complete: explicit Essential/All column presets preserving widths; per-section scroll; node tab keyboard; original-focus restore on Escape; exact-vs-same-address Timeline with <=20 retained connections; revision-bound unsaved notes in in-memory route context; services labels in Overview; retained-event totals in Results; operational row/size/oldest headroom details. Frontend tsc passed before latest small scope test edits. Run new workspace+inspector cases, checkpoint, then full layout/security migration (some top-level inline helpers still assume old dialogs/popups).
4. No push/merge/release/production. Never git add -A.

## Ownership / interfaces

- Root map/distribution/types: map create({onInspectPeer}), getPeer/getPeers/setVisible/requestDisconnect; plain bpm:peers-updated after authoritative snapshots. Do not edit root map files.
- Backend agent owns monitoring/policy services/API/contracts; generated types are now stable. POST history/inspection fulltuple accepts null/empty normalized session fields.
- Recovery agent owns workspace/recovery.js + browser-backup utility + six NodeTool browser test adaptations; source module is present and his Chromium/Firefox recovery tests passed.
- Root owns server backup HTTP wiring/tests, performance_presets browser test and benchmark.
- Frontend owns static app/workspace/inspector/monitoring/policy/detail/table, relevant CSS/template, test_operator_workspace/test_monitoring/test_peer_policy/test_saved_views/test_persistent_auth, tests/fixtures/monitoring.ts and layout/security registration.

## Follow-up checkpoint validation

- Four legacy feature suites passed serial Chromium: Policy, Monitoring, Saved views, Persistent authentication.
- Both operator suites passed Chromium after final context/scope/preset fixes (3 tests, 0 failures; /tmp/bpm-operator-cases.log).
- Remaining broad migration: old floating-peer-popup expectations in six peer helpers (frontend) and four map/performance helpers (root/delegate requested); inline Chain Tips/Dashboard interactions remain frontend. Recovery agent completed shared security GeoIP and fetched-request isolation helper edits.

## Origin and broad regression checkpoint

- app preserves the original map inspection origin object; inspector dispatches document `bpm:restore-inspection-origin` with `{origin}` on return to Dashboard, including browser Back. Root supplies map group restoration.
- Live Overview values refresh only while the selected full identity still matches; private networks retain privacy presentation and shared service definitions. Notes controls/drafts are untouched by peer updates.
- Six peer leaf helpers migrated to the full-page inspector. Initial focused harness: DOM/search/lifecycle passed; Views had an obsolete auto-focused-distribution close (fixed), Bandwidth initializer overwrote its later customization (fixed), Accuracy needs a visibility diagnostic after Back. Inline Chain Tips/peer inspector expectations migrated. New broad layout pass pending.
- Source freeze for container build: app.js + inspector.js follow-up is ready; further work is test migration unless a real behavior defect is established.

## Broad layout run interrupted for root source fix

`/tmp/bpm-layout-operator-full.log`: serial full layout stopped with SIGINT after six suites passed (responsive controls, Table Settings, peer refresh, peer views, search/export, bandwidth). It is NOT a full pass. Initial Dashboard interactions failed actual donut clearance: workspace.css used margin-top70 while existing fit calculation reads computed top. Changed the same visual offset to top122/margin0 so it participates in viewport fitting; focused rerun pending. Accuracy diagnostic established a real stale selected-ID map filter on return from Inspector; root fixed navigation preservation flag (10 unit tests passed) and committed7c567c9. Remaining full layout/keyboard adaptations pending.

## Final layout migration checkpoint

- Dashboard interactions focused PASS: 2 tests,0failures16.1s (/tmp/bpm-dashboard-workspace.log), validating donut clearance and migrated full-page NodeTools/peer confirmation interactions. Donut CSS now uses computed top122 rather than an ignored margin offset.
- Six peer helpers now seed legacy customized columns where their purpose needs old advanced cells, and use full-page inspector/Back. Repeated inspector lifecycle (25 opens per public/private context), live overview/scroll and ended actions passed the initial focused harness. Keyboard private details adapted too.
- Sticky ended state added to prevent a previously ended/reused selection from reactivating after a later matching tuple; dedicated inspector case now exercises this. Full serial layout is next and will validate this final follow-up.
- Width geometry assertions added for1280/1920/390 and640CSSpx (200% equivalent of1280) in the operator suite.
