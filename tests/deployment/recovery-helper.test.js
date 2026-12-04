import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const repository = fileURLToPath(new URL('../../', import.meta.url));
test('Docker-only helper runs the image CLI without host Node and retains only an owned successful restore volume', t => {
    const directory = mkdtempSync(join(tmpdir(), 'bpm-recovery-shell-')); t.after(() => rmSync(directory, { recursive: true, force: true }));
    const binaries = join(directory, 'bin'); mkdirSync(binaries);
    const marker = join(directory, 'owner'), log = join(directory, 'commands'), archive = join(directory, 'private archive.bpmbackup');
    writeFileSync(archive, 'backup fixture', { mode: 0o600 });
    writeFileSync(join(binaries, 'docker'), `#!/bin/sh
set -eu
printf '%s\\n' "$*" >> "$BPM_RECOVERY_TEST_LOG"
case "$1 $2" in
  'compose ps') exit 0 ;;
  'volume inspect') if [ ! -f "$BPM_RECOVERY_TEST_MARKER" ]; then exit 1; fi; cat "$BPM_RECOVERY_TEST_MARKER" ;;
  'volume create') if [ "\${BPM_RECOVERY_TEST_RACE:-}" = 1 ]; then echo different-owner > "$BPM_RECOVERY_TEST_MARKER"; else printf '%s\\n' "\${4#*=}" > "$BPM_RECOVERY_TEST_MARKER"; fi ;;
  'volume rm') rm "$BPM_RECOVERY_TEST_MARKER" ;;
  'compose run')
    local_only=false
    while [ "$#" -gt 0 ]; do
      if [ "$1" = --pull ] && [ "\${2:-}" = never ]; then local_only=true; fi
      shift
    done
    [ "$local_only" = true ] || { echo 'Recovery must use the installed image without pulling' >&2; exit 1; }
    echo '{"verified":true,"restored":true}' ;;
  'ps --quiet') exit 0 ;;
  *) echo 'Unexpected mock Docker invocation' >&2; exit 1 ;;
esac
`, { mode: 0o755 });
    const env = { ...process.env, PATH: `${binaries}:${process.env.PATH}`, BPM_NODE_BIN: '/no/host/node/installed', BPM_RECOVERY_TEST_MARKER: marker, BPM_RECOVERY_TEST_LOG: log };
    const execute = args => spawnSync('sh', ['scripts/recovery.sh', ...args], { cwd: repository, env, encoding: 'utf8' });
    const verified = execute(['verify', archive]); assert.equal(verified.status, 0, verified.stderr); assert.match(verified.stdout, /Backup verified/);
    let commands = readFileSync(log, 'utf8'); assert.match(commands, /compose run --pull never /); assert.match(commands, /bpm src\/server\/backup\/cli.ts verify/); assert.match(commands, /volume rm bpm-recovery-verify-/);
    writeFileSync(log, '');
    const restored = execute(['restore', archive, 'new-recovery-volume']); assert.equal(restored.status, 0, restored.stderr); assert.match(restored.stdout, /policy is Off/);
    commands = readFileSync(log, 'utf8'); assert.match(commands, /compose run --pull never /); assert.match(commands, /restore-configured/); assert.doesNotMatch(commands, /volume rm/);
    assert.equal(readFileSync(archive, 'utf8'), 'backup fixture');
    rmSync(marker); writeFileSync(log, '');
    const raced = spawnSync('sh', ['scripts/recovery.sh', 'restore', archive, 'raced-volume'], { cwd: repository, env: { ...env, BPM_RECOVERY_TEST_RACE: '1' }, encoding: 'utf8' });
    assert.notEqual(raced.status, 0); assert.match(raced.stderr, /another operation/); assert.doesNotMatch(readFileSync(log, 'utf8'), /volume rm|compose run/);
});
