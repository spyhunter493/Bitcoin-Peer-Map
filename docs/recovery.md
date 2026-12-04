# Backups and recovery

[Dashboard](dashboard.md) · [Monitoring](monitoring.md) · [Operations](operations.md)

## Download saved app data

Unlock management, open **Node tools → Backup & recovery**, and choose **Create
backup**. This is an on-demand administrator operation. It does not send data to
another service or create scheduled backup archives.

Capture briefly pauses new saved changes and automatic policy dispatch for up
to thirty seconds. Already-transmitted requests finish and their outcomes are
included before the snapshot is sealed. Viewing and peer RPC observations
continue. Policy observation remains live in memory; the backup itself does not
require another thirty-minute trial. Actual RPC gaps or clock anomalies retain
their usual safety handling. History identifies the capture interruption and
resumes from a new baseline.

Normal changes resume before packaging and validation. A ready archive expires
after ten minutes; download it to storage separate from the deployment. Cancel
or Delete removes the temporary server copy. Insufficient space, an active GeoIP
import, or the capture deadline can prevent a backup; an incomplete bundle is
never offered as a successful download.

The `.bpmbackup` bundle includes saved app preferences, policy settings and
reserved budgets, wallet ticker selections, history and alerts, Keep notes,
shared views, and the GeoIP cache. It excludes RPC credentials, `.env`, mounted
secret files, browser sessions/cookies, wallet balances, and temporary files.
Retain deployment configuration and credentials separately.

The versioned format uses fixed file identifiers, byte lengths, schema/build and
node-scope metadata, and SHA-256 checksums. It must be opened with the BPM helper;
it is not a tar archive. Each SQLite file is a standalone snapshot containing
committed WAL data. The bundle and expanded content are bounded to one GiB.
Temporary capture data uses the BPM data volume, not the container's small
`/tmp` filesystem. Downloads require management access; the download ID does not
grant access by itself.

## Verify and restore offline

Use the helper from a checkout of the matching release, with Docker Compose
configured for that BPM instance and its matching image already installed
locally. The helper uses that image without pulling or changing it automatically,
and runs recovery without contacting the node or external services. Keep the
downloaded file outside the application volume.

```bash
docker compose stop bpm
scripts/recovery.sh verify /absolute/path/bpm.bpmbackup
scripts/recovery.sh restore /absolute/path/bpm.bpmbackup bitcoin-peer-map-restored
```

The helper refuses a running service or an existing target volume. It validates
the complete archive, checksums, JSON schemas, SQLite integrity, size limits, and
the configured node/network scope before installation. Changing the configured
RPC endpoint also changes its scope; restore with the original configuration.
Unknown, repeated, malformed, or unsupported records are rejected.

A successful restore prints the exact startup command. For the example above:

```bash
BPM_DATA_VOLUME=bitcoin-peer-map-restored docker compose up -d bpm
```

The original volume remains unchanged. Persist the selected `BPM_DATA_VOLUME` in
the deployment configuration after checking the restored instance. Rollback is
stopping BPM and starting it with the previous volume name.

Restored policy is **Off**. Attempt budgets and other saved choices are retained;
explicitly choose Preview and complete fresh observations before Automatic.
Restoration does not restore credentials or remembered browser access.

The image also contains a standalone recovery CLI for custom non-Compose
deployments. It requires a stopped service and a fresh empty target directory;
run `node src/server/backup/cli.ts` in the image for its supported arguments.

## Browser display preferences

The same screen offers **Export display preferences** and **Import display
preferences**. This is a separate small JSON file for that browser's theme,
density, table layout, Advanced appearance, system display, performance preset,
and distribution direction.

Import validates the whole file and shows a preview before **Apply**. Reload to
apply imported appearance settings. It does not transfer access tokens, cookies,
wallet selections, peer searches, historical queries, or cached responses.

## Upgrades and older backups

Before the upgrade that introduces linked history, retain a backup made with the
existing [stopped-volume procedure](operations.md#back-up-the-volume). History is
transactionally migrated from schema version one to two. Existing records remain
available without invented connection links. Older app versions reject the new
history schema; rollback uses the retained pre-upgrade data volume or backup.

The stopped-volume procedure remains available for complete deployment-level
recovery. It requires SQLite files and their sidecars to be preserved together;
copying a live database file alone is insufficient.
