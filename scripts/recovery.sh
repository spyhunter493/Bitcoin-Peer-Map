#!/usr/bin/env sh
set -eu
project_dir="$(CDPATH= cd -P "$(dirname "$0")/.." && pwd)"
cd "$project_dir"
exec "${BPM_NODE_BIN:-node}" src/server/backup/compose-helper.ts "$@"
