#!/usr/bin/env sh
set -eu
project_dir="$(CDPATH= cd -P "$(dirname "$0")/.." && pwd)"
cd "$project_dir"

# Only POSIX shell, ordinary file utilities and Docker are required on the host.
# All archive/schema/scope work runs in the configured BPM image as uid10001.
usage() { echo 'Usage: scripts/recovery.sh verify ARCHIVE | restore ARCHIVE NEW_VOLUME' >&2; exit 1; }
[ "$#" -ge 2 ] || usage
command_name=$1
archive_input=$2
case "$command_name" in
    verify) [ "$#" -eq 2 ] || usage; target_volume="bpm-recovery-verify-$(date +%s)-$$" ;;
    restore) [ "$#" -eq 3 ] || usage; target_volume=$3 ;;
    *) usage ;;
esac
case "$target_volume" in ''|[!a-zA-Z0-9]*|*[!a-zA-Z0-9_.-]*) echo 'Choose a new Docker volume name.' >&2; exit 1 ;; esac
[ "${#target_volume}" -le 128 ] || usage
[ -f "$archive_input" ] || { echo 'Archive must be a regular file.' >&2; exit 1; }
archive_bytes=$(wc -c < "$archive_input")
[ "$archive_bytes" -le 1073741824 ] || { echo 'Archive exceeds 1 GiB.' >&2; exit 1; }
[ -z "$(docker compose ps --status running --quiet bpm)" ] || { echo 'Stop BPM with docker compose stop bpm before recovery.' >&2; exit 1; }
if docker volume inspect "$target_volume" >/dev/null 2>&1; then echo 'Recovery requires a new, unused Docker volume name.' >&2; exit 1; fi

scratch_dir=$(mktemp -d "${TMPDIR:-/tmp}/bpm-recovery.XXXXXXXX")
chmod 700 "$scratch_dir"
ownership="recovery-$(date +%s)-$$"
volume_owned=false
installed=false
cleanup() {
    rm -rf "$scratch_dir"
    if [ "$volume_owned" = true ] && [ "$installed" = false ]; then
        current_owner=$(docker volume inspect --format '{{ index .Labels "io.bitcoin-peer-map.recovery" }}' "$target_volume" 2>/dev/null || true)
        if [ "$current_owner" = "$ownership" ]; then docker volume rm "$target_volume" >/dev/null || true; fi
    fi
}
trap cleanup EXIT
trap 'exit 1' HUP INT TERM
# The original stays private; only the copy is readable behind a0700 parent.
cp "$archive_input" "$scratch_dir/input.bpmbackup"
chmod 644 "$scratch_dir/input.bpmbackup"
docker volume create --label "io.bitcoin-peer-map.recovery=$ownership" "$target_volume" >/dev/null
current_owner=$(docker volume inspect --format '{{ index .Labels "io.bitcoin-peer-map.recovery" }}' "$target_volume")
[ "$current_owner" = "$ownership" ] || { echo 'The volume was created by another operation; choose another name.' >&2; exit 1; }
volume_owned=true
[ -z "$(docker compose ps --status running --quiet bpm)" ] && [ -z "$(docker ps --quiet --filter "volume=$target_volume")" ] || { echo 'A service started during recovery preparation. Stop it before trying again.' >&2; exit 1; }

if [ "$command_name" = restore ]; then
    BPM_DATA_VOLUME="$target_volume" docker compose run --pull never --rm --no-deps -T --entrypoint node \
        --volume "$target_volume:/var/lib/bitcoin-peer-map" --volume "$scratch_dir/input.bpmbackup:/recovery-input.bpmbackup:ro" \
        bpm src/server/backup/cli.ts restore-configured --archive /recovery-input.bpmbackup --target /var/lib/bitcoin-peer-map --service-stopped
    installed=true
    echo "Restored into $target_volume; policy is Off. The previous volume remains unchanged."
    echo "Start: BPM_DATA_VOLUME='$target_volume' docker compose up -d bpm"
    echo 'Rollback: stop BPM, then start with the previous BPM_DATA_VOLUME value.'
else
    BPM_DATA_VOLUME="$target_volume" docker compose run --pull never --rm --no-deps -T --entrypoint node \
        --volume "$target_volume:/var/lib/bitcoin-peer-map" --volume "$scratch_dir/input.bpmbackup:/recovery-input.bpmbackup:ro" \
        bpm src/server/backup/cli.ts verify --archive /recovery-input.bpmbackup --target /var/lib/bitcoin-peer-map
    echo 'Backup verified.'
fi
