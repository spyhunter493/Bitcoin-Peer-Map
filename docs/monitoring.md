# Monitoring, history, and shared views

[Dashboard](dashboard.md) · [Operations](operations.md) · [Access control](access-control.md)

**Monitoring** is a full-page workspace in the primary navigation while management
is unlocked. It contains **Overview**, **History**, **Trends**, **Health**, and
**Alerts**. Inbound policy has its own workspace and a **Results** tab. These features and
**Saved views** require administrator access in every viewing mode, including a
public dashboard. Locking management clears their private contents and pending
requests. Historical peer addresses, Keep notes, and saved queries are not saved
in browser storage.

## Peer inspector

The shared peer inspector offers **Overview**, **Timeline**, **Policy**, and
**Keep & notes**. Overview follows the dashboard's existing viewing access;
the other tabs require management. A current selection is checked against the
entire cached connection tuple, including connection time, direction, transport,
and session evidence. Inspection does not send an RPC probe. An ended or reused
peer ID never silently selects its replacement.

Recorded connections have opaque observation references. Their first observation
is separate from the connection time reported by the node. Requests and later
observations may share a connection reference, but that relationship does not
prove the request caused a departure. Manual request targets based on cached
evidence are labelled separately from the policy's revalidated targets. A new
connection at the same address is an address relationship, not a client identity.

History from before this linkage was recorded stays unlinked. Literal addresses
can still be matched in old history; no session or action association is guessed.
Keep exceptions remain address-wide. Names and notes have their own revisions
and do not change the policy's eligibility or action authority.

## Recording and history

History recording starts **off**. Enable it explicitly in Monitoring → History.
Once enabled, the server records while browsers are closed. Turning recording
off stops new connection and trend records; it does not erase existing history.
Existing records expire after thirty days. No records are invented for the time
before collection started.

The first successful peer observation establishes a baseline. Later successful
observations identify arrivals and departures. An RPC failure creates a monitoring
gap, rather than a list of disconnected peers. Recovery starts a new baseline:
peers may have connected or disconnected during the gap without being observed.
A dashboard restart or an ambiguous connection identity is not proof that a peer
disconnected. Reappearance of an address does not prove that it is the same
client, particularly behind a shared address.

Missing session metadata, clock anomalies, recording interruptions and lost
writes also end detailed observation continuity. Later successful observations
start a fresh baseline. Passive recording continues while inbound policy is Off;
it never enables that policy or grants permission to act on a historical peer.

Manual management requests and automatic policy decisions are recorded separately
from observations. RPC acceptance is not proof of a subsequent connection or
departure, and a departure after a request does not prove its cause. Shared
administrator credentials do not identify an individual operator.

History has source, event-kind, and address/reason filters and cursor-based pages.
Trends show peer counts, transport counts, and Bitcoin P2P traffic for one hour,
24 hours, seven days, or thirty days. Policy outcome reports use the same selected
period and show accepted requests, observed departures, and same-address returns.
Missing traffic samples break chart lines instead of displaying zero activity.

Chart values can be inspected with a pointer or Arrow/Home/End keys. Dragging or
Shift plus arrows selects an interval; **View related events** opens its fixed
time range in History. Touch interaction can pin the readout. Unknown values and
partially covered aggregate buckets are identified. Charts have at most 1,000
buckets and 200 aggregated policy, alert and gap activity markers. Nearby events
provide context rather than evidence of causation.

Absolute API ranges use epoch seconds and a half-open interval `[from,to)`, with
both endpoints required and a maximum span of thirty days. They cannot be mixed
with `window`. Their opaque cursors bind the filters, range and sequence watermark
so newer rows do not enter later pages. Existing relative-window callers retain
the numeric cursor format. Exact host, connection and action filters supplement
the address/reason search.

Every report includes actual collection coverage, gaps, and dropped records.
Thirty days is a retention limit, not a promise that thirty complete days have
been collected. The recorder also bounds event count, minute samples, database
size, and its pending write queue. High churn or storage faults can shorten the
available interval; reports make that loss visible. History queries and retention
work run in a worker rather than in the HTTP/RPC event loop.

## Detailed policy Results

The existing accepted-request, observed-departure and same-address-return totals
remain available. Detailed Results additionally select request lifecycles in a
fixed interval and group requests by distinct observed target connection.
Multiple requests against one connection do not inflate target counts. Definite
failures, uncertain outcomes and requests without a recorded outcome remain
separate. An outcome after the selected interval is not treated as known within it.

For continuously observed departures, Results shows return bands below five
minutes, five to thirty minutes, thirty to sixty minutes, and over an hour.
These are delays between observations, not the exact instant of disconnection
or reconnection. Shared-host ambiguity, absent linkage and interrupted follow-up
are displayed separately; an outbound dial is not counted as an inbound listener
returning.

The five-minute, thirty-minute and one-hour percentages include only targets
whose entire horizon was continuously recorded and retained, including targets
that returned early. A gap, restart, recording pause, lost data or pruning ends
follow-up at its first applicable boundary. Later recovery cannot extend that
earlier cohort. Insufficient follow-up is excluded from the denominator instead
of being treated as a successful removal. Legacy rows do not acquire inferred
timing. **Related activity**, surrounding charts and recorded-connection inspection
provide the evidence behind a request.

Neither these reports nor repeated address returns establish client identity,
why a connection ended, improved replacements, or connection capacity saved.

## Health and diagnostics

Health combines cached peer-data freshness, bounded RPC timing/queue statistics,
GeoIP state, inbound policy health, recorder health, and installed build identity.
Opening or refreshing this panel does not send new RPC probes or run database
integrity scans. Disabled optional services are displayed as disabled.

Overview separates Bitcoin node signals from the **BPM process** and **BPM data
volume**. Process memory and event-loop delay describe the dashboard server,
not the remote Bitcoin daemon or the whole host. Volume capacity describes the
filesystem containing BPM's saved data, not the Bitcoin blockchain filesystem.

Background operational samples refresh every sixty seconds and become stale
after 120 seconds. They include available volume bytes, database/WAL sizes,
reusable SQLite pages, retained row counts/caps and checkpoint state. A large
database file can still contain reusable pages. Storage pressure can shorten
coverage before the hard database cap is reached. Unavailable statistics remain
unavailable; opening Overview does not initiate a disk scan or cleanup.
Pruning preserves live connection references and open observation intervals.
If their protected data prevents safe pressure relief, optional recording reports
a failure rather than discarding live identity silently. Exhausted pending-return
tracking ends that history epoch with a visible gap; later observations start a
new baseline and cannot make the earlier unknown follow-up complete.

History retains at most 250,000 events, 45,000 minute buckets, 100,000 connection
records, 50,000 actions and 50,000 observation intervals within a shared 256 MiB
database ceiling. WAL maintenance pauses optional writes if a reader prevents
checkpointing beyond its 8 MiB threshold. See [Operations](operations.md) for
backup and recovery; a capture records an honest history pause and starts a new
baseline afterward.

**Copy diagnostics** creates a redacted report without credentials, RPC endpoint
URLs, filesystem paths, wallet data, or peer addresses. When clipboard access is
unavailable, the report is selected for manual copying. `/healthz` continues to
report HTTP liveness only; it does not assert Bitcoin RPC readiness.

## Alerts

Preset rules have individual on/off switches. Alerts are evaluated on the server
and appear in the inbox and the Monitoring badge after management is unlocked.
They do not use browser desktop notifications or external delivery services.

| Rule | Condition |
| --- | --- |
| Peer data | No successful observation for sixty seconds |
| Low outbound connectivity | Fewer than four outbound peers for two minutes, after a two-minute startup grace period; stale observations reset the low-peer timer |
| Policy failure | A definite RPC-failure guard or policy-storage fault while policy is enabled; ordinary Preview/startup/IBD pauses are excluded |
| Recording failure | Recording is enabled and storage fails or records are dropped |

There is one active incident per rule. Acknowledging it is shared across devices
and does not hide an ongoing condition. Thirty seconds of recovery resolves it.
Active incidents remain until resolved; resolved incident history is bounded to
thirty days and 1,000 records. If persistent storage fails, a bounded in-memory
inbox still displays active problems and identifies degraded persistence. Alerts
remain available when history recording is disabled and never change node policy
or take corrective actions.

## Shared saved views

Saved views belong to the configured node/network and are shared by administrators
across devices. They can be saved, applied, updated, renamed, and deleted. Applying
a view is explicit; opening the dashboard does not automatically apply one.

- **Peer list** views include search, enabled networks, semantic filters, columns
  and their order, and sorting.
- **Policy Connections** views include search, status/network filters, and page
  size. Applying one opens Connections without changing policy configuration.

Views match current peers, including new connections, rather than retaining old
peer-ID lists or snapshots. A filter that matches nothing stays empty. Removed
columns are reported and skipped; unsupported filters are not silently widened.
Views exclude wallet details, policy mode/allowance/Keep changes, pinned peers,
and camera or popup state. Concurrent edits require reloading the latest revision
before saving again. The collection is limited to fifty views and 256 KiB.

## Performance presets

Map Settings offers **Full visuals**, **Reduced effects**, and **Static map**.
Full preserves the current appearance. Reduced removes expensive effects and
limits canvas frame rates. Static removes decorative motion and camera easing,
while still updating for data, interaction, layout, and preference changes.

The choice is browser-local. It does not overwrite Advanced appearance values,
so returning to Full restores those customizations. Operating-system reduced
motion remains an upper limit. Presets do not stop polling, automatic policy
processing, or independently configured wallet rotation. Shared dialogs continue
to pause background rendering until the last dialog closes.
