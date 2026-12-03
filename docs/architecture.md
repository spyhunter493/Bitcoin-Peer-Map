# Architecture

[README](../README.md) · [Dashboard](dashboard.md) · [Configuration](configuration.md) · [Operations](operations.md) · [Development](development.md)

This reference describes ownership and lifecycle rules for contributors.
See [Development](development.md) for setup and checks, and the
[dashboard guide](dashboard.md) for user-facing behavior.

## Find the code

| Location | Responsibility |
| --- | --- |
| [`src/server/`](../src/server/) | HTTP routes, configuration, RPC and service lifecycle |
| [`src/static/js/`](../src/static/js/) | Browser modules for map, peers, node, distribution and settings |
| [`src/templates/`](../src/templates/) | Dashboard HTML |
| [`src/shared/api.generated.d.ts`](../src/shared/api.generated.d.ts) | Generated HTTP contract types |
| [`src/server/monitoring/`](../src/server/monitoring/) | Passive session/action linkage, bounded history worker, reports and cached operations |
| [`src/server/backup/`](../src/server/backup/) | Allowlisted snapshot envelope, dedicated capture/package workers and offline restore |
| [`src/static/js/workspace/`](../src/static/js/workspace/) | Section lifecycle, authenticated navigation context and shared inspector |
| [`tests/server/`](../tests/server/) / [`tests/unit/`](../tests/unit/) | Backend / frontend unit tests |
| [`tests/layout_server.ts`](../tests/layout_server.ts) | API fixtures for browser tests |

## Server runtime

The backend uses Node's built-in HTTP, SQLite, fetch and worker-thread APIs, with
no production npm dependencies or compiled addons. The image starts
`src/server/main.ts` directly. The runtime owns peer polling, GeoIP enrichment,
connectivity checks, RPC metric sampling and daily release checks, subject to
outbound policy. SIGTERM/SIGINT stop those services. GeoIP validation and SQLite
merges run in a worker thread to keep HTTP requests responsive.

See [API behavior](api.md) for RPC queues, shared reads, validation and persistence
guarantees. [Access control](access-control.md) describes credentials and sessions;
[Operations](operations.md) covers saved data and optional outbound requests.

## Browser modules and state

The frontend uses native ES modules with one entrypoint,
[`app.js`](../src/static/js/app.js), and no bundler. Feature modules share state,
polling, HTTP, formatting and modal helpers from `core/`. Peer views read one
current snapshot and resolve pinned filters against it. Public and private peer
details share interactions and cleanup.

Primary workspaces are Dashboard, Peers, Inbound policy, Monitoring and Node
tools. Dashboard stays mounted while other sections are open. The Peers workspace
and dashboard share one table DOM/controller rather than independent copies.
The inspector has a viewing-access Overview and administrator-only Timeline,
Policy, and Keep/notes sections. Small forms, authentication and confirmations
continue to use dialogs.

Section/tab names and opaque entry keys may enter browser history. Selected peer
identities, filters, searches, scroll positions and private response caches stay
in authenticated memory and are cleared on revocation. Generation and abort
checks reject responses from an obsolete section or inspector selection.

| Area | Ownership |
| --- | --- |
| Map controller | Polling, peer snapshots, settings and navigation integration |
| `map/renderer.js` | Camera and canvas surface coordination |
| `map/basemap.js` / `peer-renderer.js` / `connection-renderer.js` | Geography, peer animation/hit testing and connection lines |
| `map/input.js` / `controls.js` | Pointer, touch, table and badge input / dashboard buttons |
| `map/camera.js` / `world-wrap.js` | Pure camera geometry / longitude-seam world copies |
| `distribution/model.js` | Provider/country aggregates, scores, lens selectors and summaries |
| `distribution/presentation.js` / `controls.js` | Rendering / persistent listeners and observers |
| Tooltip modules | DOM, pinning and refresh presentation |
| Private/node data modules | Derived values from explicit snapshots and observation times |
| Private/node view and control modules | Markup/painting / navigation, events, dialogs and popovers |

Data modules read neither the DOM nor singleton dashboard state. Pass factories
their dashboard state and, for embedding/tests, document, clock and observation
time. Private donuts count alive map nodes; private panels aggregate the peer
snapshot. Keep these populations separate. Node factories coordinate polling
and RPC response state; refresh values without rebuilding persistent controls.

## Preserve navigation while polling

Selection and filter transitions belong to distribution/map navigation modules.
Controllers supply current-data getters and connect presentation through callbacks.
Snapshot reconciliation preserves filters, tooltip geometry, focus and scroll;
it must not apply cleanup intended for user navigation.

`distribution/controller.js` exports `create({ dashboard, hooks?, document? })`.
The map creates one instance and shares it with preferences, private views and
the renderer. Derived data, snapshot deduplication, integration hooks, cached
DOM elements and child controllers belong to that instance. Hook replacement
updates that instance and removes omitted callbacks.

The distribution model takes its snapshot, palette, segment limit, connection
labels and optional clock explicitly. Presentation uses model getters and lazy
navigation callbacks. `distribution/navigation.js` composes `selection.js`,
`selection-filters.js`, `navigation-view.js`, and donut/panel/insight input modules.
JSDoc declares their transition options; getters resolve handlers after composition
so the modules do not import one another.

## Own and dispose asynchronous work

`core/lifecycle.js` owns component listeners, timers, animation frames and named
render scopes. Replace a render scope before rebinding rebuilt controls. Factories
initialize once; `init()` is idempotent and can start a fresh lifecycle after
disposal. Node reinitialization keeps its public handle but creates a fresh
poller; generation checks reject obsolete responses. Distribution controller
disposal is terminal and removes listeners, exploration, timers and animations.

`core/modal.js` owns accessible naming, focus containment, stacking, Escape and
backdrop dismissal, and focus restoration in the owning document. Pass a dialog's
abort signal to requests and check `isOpen()` before applying results. Persistent
controls stay mounted during refreshes. Its per-document stack also keeps map
rendering and decorative background animations paused until the final dialog
closes. Modal surfaces omit backdrop blur; polling continues while dialogs are
open. Peer details, settings, tooltips and pinned lists are nonmodal popovers.

`core/performance.js` supplies browser-local effective rendering preferences.
Map and distribution consumers share its OS reduced-motion ceiling; effective
presets do not rewrite stored Advanced appearance settings. Wallet content
rotation retains its independent behavior.

Monitoring subscribes to the canonical peer-observation stream and committed
policy/manual-action events. Its SQLite worker owns bounded history, aggregate
samples, settings, and incidents; optional data jobs cannot starve control work.
History collection is opt-in and independent of an open browser. Diagnostic
reads consume bounded cached signals rather than initiating RPC or filesystem
probes. The authoritative policy document remains separate from monitoring,
annotations, and saved-view preferences.

### Observation and report identity

The history tracker receives a canonical observation before the policy's passive
consumer. Its opaque connection IDs belong to one continuous observation epoch
and are assigned against the complete observed connection tuple. Raw session IDs are not
persisted as historical references. A peer ID or host alone cannot join a live
selection to an old connection. First observation and node-reported connection
time remain separate. Missing identity, gaps, restarts, clock changes, write loss
and recording pauses break continuity without inventing departures.

Manual operations generate one action ID per lifecycle. The policy emits a
separate enriched audit hook only after its existing durable state commit;
exceptions in an audit consumer cannot alter policy decisions. Audit context is
not added to the strict policy authority JSON. Cached manual targets and freshly
revalidated policy targets have different linkage labels. An outcome recorded
without its request does not manufacture a request time or target connection.

History SQLite schema 2 adds nullable event linkage and indexed bounded connection,
action and observation-interval rows in one transaction. Version 1 records remain
readable and unlinked. Exact legacy host search may normalize a literal address;
it must never infer session/action membership. A failed migration rolls back and
degrades optional monitoring without wiping saved history or policy state.

Detailed Results selects requests in `[from,to)` and deduplicates target
connections. Horizon denominators require their whole continuously retained
follow-up, including early returns. The first cohort-specific interruption ends
follow-up; later recovery does not extend it. Shared-host ambiguity and absent
linkage remain explicit. Return delays are observation times, not causal estimates
or a measure of slots saved. See [Monitoring](monitoring.md) for user semantics.

Cardinality and storage-pressure pruning selects historical rows rather than
insertion-age prefixes that could contain long-lived active connections. Open
intervals and live references are protected; closed epoch-end metadata is
materialized before interval retention deletes its row. Each affected scope
records its actual lost-data boundary before global deletion. Failure to relieve
protected-data pressure pauses optional recording visibly. The bounded pending
return index closes the passive history epoch on exhaustion instead of silently
forgetting targets; horizons completed before that boundary remain usable.

Absolute history cursors are versioned, filter/range-bound and carry a sequence
watermark. Relative-window clients retain numeric cursors. Trend aggregation is
bounded to 1,000 buckets; markers are bounded to 200 grouped activity observations.
Null traffic and incomplete samples retain their meaning instead of becoming
zeros. Query and retention work remain in the SQLite worker.

### Cached operations and coherent capture

Operational sampling runs every 60 seconds and is stale after 120 seconds. It
separates BPM process memory/event-loop delay, BPM data-volume free space and
SQLite pages/row caps from Bitcoin RPC/node health. HTTP reads consume cached
samples; they do not initiate probes, filesystem walks, integrity scans or cleanup.
Diagnostic copies omit private paths, endpoints, credentials, addresses and wallets.

Backup closes mutation admission, finishes admitted work and pauses dispatch
before sealing allowlisted JSON and standalone SQLite snapshots in a dedicated
worker. Monitoring stops new tick admission, drains existing sampling/incident
and write work, and records an honest gap. The policy continues real in-memory
observations while deferring bounded durable reconciliation; backup does not
itself reset the Preview trial. Reconciliation resumes before admitting new
changes. Capture cancellation stops waiting without cancelling a transmitted
node RPC. Packaging runs after writers resume. Recovery is offline into a new
empty volume, forces policy Off while retaining budgets, and requires fresh
Preview before Automatic. See [Operations](operations.md) for the supported flow.

Peer actions own requests, dialogs, notifications, listeners and delayed refreshes
through an abort signal and `dispose()`. Confirmed mutations use the action owner's
signal because the confirmation closes before dispatch; ban-list work also uses
the list dialog's signal. Use `postJson` for management calls: it handles token
challenges and rejects cancelled results before returning or prompting. Each UI
continuation must also check its owner remains active.

Protected viewing locks dispose the dashboard and wipe private content. Public
back/forward-cache suspension preserves its view and components. Page cleanup
preserves remembered sessions; explicit Lock revokes them. Cancelling browser
work cannot undo an RPC mutation already accepted by the node. A later authorized
read establishes its outcome; cancellation must not retry a mutation.

## Render peer data safely and efficiently

Keep peer-supplied strings raw in state. Use `textContent` or `BPMModal.escapeHtml`
at HTML text/attribute boundaries. Helpers named `HtmlRow` accept locally built
markup; ordinary row helpers escape text. [API field semantics](api.md#interpret-peer-and-node-fields)
cover null values, ping, coordinates and Addrman status.

`peers/table-window.js` mounts the viewport plus six buffer rows on each side
above 80 peers; smaller tables retain every row. Sorting, filtering and export
use the full snapshot. Spacer rows preserve scroll height, cross-highlighting
reveals unmounted peers, and logical row indices/counts describe the full table
to assistive technology. Table auto-fit coalesces width changes into one animation
frame, reuses natural-width measurements, and only changes final widths while
preserving manual sizing and row identity.

Camera helpers take dimensions and values explicitly, without reading the DOM
or mutating state. Horizontal position stays continuous; world-copy offsets
come from camera position, zoom, viewport width and drawing margin. Geography,
peers, hit testing, connections and private labels share those offsets.

Geography and static connections have separate cached canvas layers. Reduced
motion redraws on state changes and once per second while connection-age
brightness changes. Large settled peer sets reuse a bounded glow-sprite cache.

The render scheduler keeps one pending map frame, wakes on real invalidations,
and parks hidden/workspace/modal surfaces. Static visuals stay idle between
invalidations. Rendering visibility does not stop polling, wallet rotation,
server recording or policy processing.

## Types and asset caching

`types.d.ts` re-exports generated API declarations and defines browser view/controller
interfaces. `tsconfig.json` checks production JavaScript through JSDoc.
Modules use `/static/v/<asset_revision>/`, so a new revision invalidates relative
dependencies; legacy static URLs remain available. Assets and declarations are
checked into source. See [Browser security](browser-security.md) for vendor assets,
fonts and response policy.
