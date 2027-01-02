---
title: Plan - Feature: v11.3 Unified Ledger Emission And Postmortem
ticket: local://CGK:CGK-Plan-v11-3-Unified-Ledger-Emission-And-Postmortem-2027-01
status: planned
priority: high
state: 
due: 
appetite: 
version: 11.3.0
impact: minor
dependsOn: 
devTicketKey: CGK:CGK-Plan-v11-3-Unified-Ledger-Emission-And-Postmortem-2027-01
agent: Codex
---
# v11.3 Unified Ledger Emission And Postmortem

## Summary

Verify and wire redacted `context-plane` event emission into `.adw/events.jsonl` so ADW's unified ledger records real cross-tool provenance, and complete the escaped-defect post-mortem for `CGK-Plan-Fix-V1-1-To-V1-5-Review-Findings-2026-12` (`typescript-bindings.ts` / `symbols.ts`).

## Context

`docs/ROADMAP.md` lists one upcoming milestone (`v11.3`, System Radar `2027-01-02`):
- Verify/emit redacted `context-plane` events into `.adw/events.jsonl` consumable by `adw stats --ledger`.
- Complete the post-mortem for the escaped defect in `CGK-Plan-Fix-V1-1-To-V1-5-Review-Findings-2026-12` (`typescript-bindings.ts`, `symbols.ts`), recording either a regression test or documented non-defect classification.

## Open questions

None

## Acceptance criteria

- [ ] AC1: Redacted `context-plane` ledger emission to `.adw/events.jsonl` is verified with a test proving at least one session event is emitted without leaking raw paths/secrets and matches the `.adw/events.jsonl` schema.
- [ ] AC2: The escaped-defect post-mortem for `CGK-Plan-Fix-V1-1-To-V1-5-Review-Findings-2026-12` (`typescript-bindings.ts` / `symbols.ts`) is documented in `docs/postmortems/` or plan notes with either a regression test or explicit classification.
- [ ] AC3: `package.json` / `package-lock.json` are bumped to `11.3.0`, `docs/ROADMAP.md` moves `v11.3` to `Recently Shipped` (`Active Milestone: - None currently active.`), `adw.cmd roadmap lint --strict` passes with 0 warnings, and `npm run typecheck` + targeted Vitest tests pass.

## Steps

- [ ] Inspect existing `.adw/events.jsonl` ledger writer and verify/wire redacted `context-plane` event emission with tests (AC1)
- [ ] Investigate `CGK-Plan-Fix-V1-1-To-V1-5-Review-Findings-2026-12` (`typescript-bindings.ts` / `symbols.ts`) and record post-mortem + regression test or classification (AC2)
- [ ] Bump version to `11.3.0`, close out `v11.3` in `docs/ROADMAP.md`, and run verification (AC3)

## Risks

Emitting unredacted file contents or secrets into `.adw/events.jsonl` would leak sensitive workspace data. Ensure all emitted payloads are strictly redacted metadata only (event type, tool name, token counts, timestamp, repo-relative/redacted IDs) and verified by unit test.

## Out of scope

Modifying external `AI-Dev-Workflow` CLI code, npm publishing historical `v6`/`v7`/`v8` releases, and archiving historical plan docs.

## Notes

Aaron requested `/adw-loop` through all remaining milestones using `codex exec`.

## Progress log

<!-- One line per session/review, added with `ticket.mjs log` or `ticket.mjs review` -->
