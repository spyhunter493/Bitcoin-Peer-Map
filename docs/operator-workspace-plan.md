# Approved operator workspace implementation plan

## Goal and fixed decisions

Implement all eight improvements from the December 2026 assessment. Use existing vanilla browser modules and Node 26 architecture. User chose full-page workspaces, retaining the map's collapsible peer table with an Expand option, and in-app backup downloads using a brief write pause with offline restores into a new empty volume.

Preserve admin-only detailed data, explicit history opt-in, thirty-day retention, current in-app alerts and policy safety/action budgets. No external notifications, new readiness gate, automatic bans, extended soak, or production deployment. Deliver one combined branch/PR/release with reviewable commits and normal required checks.

## 1. Unified peer inspector

One inspector from table, map, private peers, distributions, policy and history: Overview, Timeline, Policy, Keep & notes. Overview keeps current viewing access; other tabs require management. Validate the entire selected cached connection identity before joining current evidence. Ended/reused connections never silently switch to replacements. Preserve existing action confirmations and independent Keep annotation revisions. Add related-activity links from alerts/events; interval context is not causal linkage.

Persist opaque observation-epoch `connection_id` based on complete canonical identity (ID, endpoint, conntime, network, direction, connection type, transport/session evidence), with reported connection time separate from first observation. Gaps/restarts/clock changes/recording interruptions/write loss break continuity. Legacy history stays unlinked.

## 2. Detailed policy Results

Retain the old three totals, add distinct-target cohorts and request lifecycle counts, observed return bands <5m / 5–30m / 30–60m / >60m, none-yet/ambiguous/censored/legacy categories and 5m/30m/1h follow-up rates. Select requests in fixed [from,to); horizons begin at first observed departure. Denominators require the entire continuously retained horizon, including cohorts with early returns. Censor at the first cohort-specific gap/boundary, never extend with later recovery. Shared-host ambiguity never yields identity or causality claims. Drill into attempts and surrounding count/traffic charts.

Generate one action ID per manual operation; add exception-isolated enriched policy audit after durable commits without changing policy authority. Passive monitoring must continue with recording enabled even while policy is Off.

## 3. Workspace and readability

Primary navigation: Dashboard, Peers, Inbound policy, Monitoring, Node tools. Dashboard retains its map/table; Peers reuses the same table DOM/controller full-page. Policy and Monitoring become workspaces. Monitoring adds Overview before existing History/Trends/Health/Alerts; policy adds Results. Node tools groups node info/metrics/blocks/tips/GeoIP/recovery. Preserve global policy status/Off shortcut and alert badge. Keep dialogs for authentication, short forms and confirmations.

Keep dashboard mounted, camera/state intact, and hidden rendering parked. Browser Back/Forward uses section/tab names and opaque entry keys only; private identity/search/filter/cache/scroll context stays in authenticated memory and clears on revocation. Retry in place retaining labelled stale content. Restore focus or a safe list heading.

UI font for explanations/controls; data font for addresses/numbers. Comfortable/Compact density. Essential columns: ID, network, direction, address, software, duration, country, ISP, ping, send/receive rate. Preserve existing customized columns/widths.

## 4. Interactive charts

Keep bounded SVG. Pointer/keyboard exact values/times; Arrow/Home/End, accessible readout, touch pinning, interval selection and View related events. Add absolute ranges and coverage-aware policy/alert/gap markers, <=1000 buckets and <=200 aggregated markers. Freeze range through pagination. Distinguish partial buckets/unknown values and preserve gap breaks. Reject obsolete responses and retain charts with Retry on failure.

## 5. Operational overview

Readable status/age/explanation/next-check cards; separate Bitcoin node, BPM process and BPM data volume. Cache process/volume/worker statistics every60s, stale after120s. Include memory/event-loop, available volume bytes, database/WAL/reusable pages, row caps, oldest retained data and reasons coverage shortened. No request-triggered probes/scans/integrity checks/cleanup; diagnostics copy stays redacted. Existing /healthz remains liveness.

## 6. Directional diversity

All/Inbound/Outbound controls scope grouping/denominator/coverage/concentration/score before aggregation, independent of arbitrary table search. Show sample/unknown counts; use descriptive concentration labels. Keep overlay transports separate. Directional drilldowns use existing semantic filters/chips/saved views/full-result exports. Pure presentation; no policy changes.

## 7. Backup and recovery

Admin on-demand backup includes preferences, policy/budgets, wallet selections, history/alerts, annotations/views and Geo cache; excludes credentials/env/secrets/sessions/cookies/temp/derived update cache. One job. Two-phase gate: stop admitting new mutations/actions, allow admitted work/outcomes to finish, pause durable writers and drain, seal JSON+standalone SQLite snapshots. Keep real in-memory policy observations alive and defer bounded reconciliation until capture completes; backup must not itself trigger a fresh30m trial. Record history pause/baseline honestly. Thirty seconds total quiesce/capture, release before packaging; packaging deadline120s. Never cancel a transmitted node RPC for backup.

Dependency-free `.bpmbackup` v1: gzip fixed envelope (8-byte magic/version, uint32BE manifest length <=64KiB, strict manifest and allowlisted exact-length file records), SHA256, build/schema/capture/scope metadata; no paths/modes/links. Expanded/archive cap1GiB; reject duplicates/unknown IDs/truncation/trailing payload/checksum/schema failures. Owner-only data-volume `backup-staging/`, preflight room for snapshot+archive+reserve, one ready archive expires10m, cancel/delete and partial/startup cleanup. Stream with backpressure, no whole-file browser buffering. Dedicated capture worker/watchdog, not normal history request timeout. All endpoints/downloads admin/no-store; a job ID grants no authority.

Offline CLI packaged in image plus Compose helper: require service stopped and new empty target; validate whole bundle and SQLite integrity before installation; reject scope mismatch, restore owner-only permissions, force policy Off retaining attempts/budgets and requiring fresh Preview. Preserve old volume and print startup/rollback commands. Separate small allowlisted versioned browser display export/import excludes credentials/private queries/cached data.

## 8. Rendering

One pending map frame, explicitly wake on real changes (data/camera/pointer/layout/fonts/geometry/theme/preferences), continue only necessary animation, park map/donut for workspaces/modals/hidden documents. Static stays idle between invalidations; OS reduced-motion timing remains respected. Clean timers/listeners/frames and avoid duplicate loops. Polling, wallet rotation, recording and policy stay independent.

## API, migration and bounds

Add admin read-only POST /api/history/inspection validating full selected tuple; GET connections/connection, policy-outcomes/policy-attempts, markers under /api/history/. Extend history events/trends/summary with exact filters and absolute [from,to), max30d. Reject mixed relative/absolute ranges. New absolute cursors are versioned/query-bound with watermark; keep old numeric cursor path for legacy relative-window callers. Extend cached diagnostics. Add backup create/status/download/delete lifecycle. Update OpenAPI/generated types, auth before parsing/work/HEAD/streams, origin protection for writes.

Transactional history v1->v2: nullable event linkage, indexed connection/action/coverage rows, linkage-start timestamp. No inferred legacy links or policy JSON migration. Existing30d/250k events/45k buckets/256MiB DB/WAL limits stay. Add max100k historical connections,50k actions,50k coverage intervals within shared size budget; current index max2000. Pruning marks coverage loss. Migration failure rolls back/degrades optional history without wiping data. Older app rollback needs pre-upgrade backup.

## Delivery order and acceptance

1. Shared backend identity/query/migration and diagnostic foundations.
2. Workspace lifecycle/shared table and visibility-aware rendering.
3. Inspector, charts, policy Results, Overview and diversity.
4. Recovery integration and round trip.
5. Normal complete checks, short performance comparison, docs/review/combined PR/release. Production deployment separate.

Test identity reuse/shared hosts/session changes/gaps/clock/restart/opt-in/pruning; honest cohorts and lifecycle correlation; v1 migration/failures/caps; auth before work and late-response privacy; Back/Forward/focus/filters/table reuse; chart bounds/partial samples/direction/saved views/export; coherent snapshots/inflight outcomes/timeout/revocation/malicious bundles/scope/empty-volume restore; no idle frames or duplicate loops. Run syntax/types/API/assets/backend/unit/layout/browser-security/Compose/container with Node26. Verify Firefox plus Chromium/WebKit, desktop1280/1440/1920, narrow/200% zoom/long text. Short same-machine14/125/500-peer performance runs; no soak.
