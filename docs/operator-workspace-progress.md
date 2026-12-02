# Operator workspace implementation progress

## Resume here

- Repository: `/home/projects/bpm`; branch: `codex/operator-workspace-recovery`.
- Starting commit: `0f0d2ec1f2aedf2a66bb7f96f62f1074b46e17f1` (v2.2.0).
- Approved scope and decisions: [implementation plan](operator-workspace-plan.md).
- Current phase: implementing the shared history, workspace, backup, and rendering foundations.
- Before continuing, read `/home/projects/AGENTS.md`, this file, the plan, `git status --short`, and recent commits. Preserve unfinished changes and inspect live agent ownership before editing their files.
- Runtime: Node `>=26 <27`; available tested binary `/tmp/bpm-perf-runtime/node-v26.13.0-linux-x64/bin/node`. Put that directory first in PATH for npm/tests.
- Production is not to be deployed or reconfigured as part of implementation validation. No extended soak or extra release gate.

## Workstreams and ownership

| Workstream | Owner | Status |
| --- | --- | --- |
| Connection/action identity, history v2, policy outcomes, operational diagnostics, server API/contracts | backend agent | Starting |
| Full-page workspace, shared table, inspector, charts, health UI, readability | frontend agent | Starting |
| Backup format, capture coordination, offline recovery, browser preferences | recovery agent | Starting |
| Event-driven rendering, directional diversity, integration and final validation | root | Starting |

Agents must report exact files, validation, interfaces, and remaining integration here or in their handoff. Root owns this progress file and final integration.

## Completion checklist

- [ ] 1. Unified peer inspector and related-activity navigation.
- [ ] 2. Accurate detailed policy outcomes and bounded historical linkage.
- [ ] 3. Full-page navigation, shared peer table, readability and safe context preservation.
- [ ] 4. Accessible interactive charts, absolute ranges, bounded markers and coverage.
- [ ] 5. Cached operational overview and recorder capacity/headroom.
- [ ] 6. All/inbound/outbound diversity, semantic filters and exports.
- [ ] 7. Coherent app backup, validated offline restore and browser display export/import.
- [ ] 8. Event-driven idle/hidden/static rendering without duplicate loops.
- [ ] Integrate API/OpenAPI/generated contracts and cross-feature lifecycle.
- [ ] Focused backend/frontend/browser checks.
- [ ] Full normal CI-equivalent suites, production container and recovery round trip.
- [ ] Short before/after performance measurements (no soak).
- [ ] Documentation and final review.
- [ ] Combined PR/release workflow; production deployment remains separate.

## Validation log

No implementation checks run yet. Record exact commands, Node version, outcomes and log paths here as work completes; never count partial or interrupted checks as passing.

## Open integration notes

- History v1 has no persisted connection/action linkage: legacy rows must remain unlinked.
- Existing policy JSON is strict and authoritative. Audit additions must not change eligibility or budgets.
- Backup requires a two-phase writer barrier; admitted RPC outcomes must finish before sealing snapshots. Continue real in-memory policy observations during capture.
- History backup must not use its ordinary five-second job watchdog; standalone snapshots need their own bounded worker.
- New private routes require early admin authorization, including HEAD and direct download streams.
- Keep private navigation/filter/response state in memory only and clear on access revocation.

## Last completed checkpoint

- Created the feature branch and durable plan/progress records before implementation.
