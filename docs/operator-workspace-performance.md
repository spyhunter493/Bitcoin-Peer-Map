# Operator workspace short performance comparison

Measured 4 December 2026 (Pacific/Auckland), with Node 26.13, Playwright 1.63 Chromium, 1440×900 at device scale 1, on the same machine with other browser/test work stopped. Baseline is v2.2.0 (`0f0d2ec`); new app source is `5f4b553`. Both use the exact updated benchmark harness from this branch.

Each scenario settles for six seconds, then measures three seconds. The fixture supplies synthetic peers; the known private-location disclaimer is dismissed and covered scenes fail the run. Defaults include the new Essential columns and Comfortable density. These are single short samples; task time and heap vary with garbage collection and machine load.

| Preset / OS motion | Peers | Task time /3s, baseline → new | Map frame callbacks, baseline → new | Map redraws, baseline → new |
| --- | ---: | ---: | ---: | ---: |
| full / no-preference | 14 | 0.561 s → 0.446 s | 181 → 90 | 91 → 90 |
| full / no-preference | 125 | 0.885 s → 0.816 s | 181 → 90 | 90 → 90 |
| full / no-preference | 500 | 1.064 s → 1.022 s | 181 → 60 | 60 → 60 |
| reduced / no-preference | 14 | 0.137 s → 0.115 s | 181 → 75 | 45 → 45 |
| reduced / no-preference | 125 | 0.184 s → 0.184 s | 181 → 90 | 45 → 45 |
| reduced / no-preference | 500 | 0.312 s → 0.305 s | 181 → 87 | 45 → 45 |
| static / no-preference | 14 | 0.050 s → 0.007 s | 181 → 0 | 0 → 0 |
| static / no-preference | 125 | 0.051 s → 0.015 s | 180 → 0 | 0 → 0 |
| static / no-preference | 500 | 0.050 s → 0.011 s | 181 → 0 | 0 → 0 |
| full / reduce | 14 | 0.056 s → 0.020 s | 181 → 3 | 3 → 3 |
| full / reduce | 125 | 0.062 s → 0.025 s | 181 → 3 | 3 → 3 |
| full / reduce | 500 | 0.064 s → 0.027 s | 181 → 3 | 3 → 3 |

Static mode recorded zero map callbacks and redraws at all three peer counts, removing about 180 unnecessary callbacks per three seconds. Full visuals retained the same redraw cadence while using fewer callbacks. OS reduced motion retained its three age-brightness redraws while scheduling only those three callbacks. Unchanged peer polls caused zero table mutations in every scenario.

The default 14-peer scene had 702 → 614 DOM nodes, with 14 mounted rows in both versions. At 125/500 peers it had 774 → 605 nodes and 17 → 13 mounted rows; the changed columns/density account for the default layout difference. The table remains virtualized. Full-visual task time at 500 peers was 1.064 → 1.022 seconds in these samples; most drawing work remains when full animation is active.

Reproduce with Node 26 and installed Playwright dependencies, keeping browser runs sequential:

```bash
git worktree add --detach /tmp/bpm-operator-baseline 0f0d2ec
BPM_BENCHMARK_ROOT=/tmp/bpm-operator-baseline npm run benchmark:dashboard
npm run benchmark:dashboard
git worktree remove /tmp/bpm-operator-baseline
```

Raw local logs: `/tmp/bpm-operator-final-benchmark-baseline.log` and `/tmp/bpm-operator-final-benchmark-current.log`. Browser layout/interaction and Firefox/WebKit evidence are recorded separately in [implementation progress](operator-workspace-progress.md).
