---
id: 19
type: story
title: "A paid run with no conversation behind it, and the script that checks its transcripts"
parent: epic-settled-engine
covers: [E15-REQ-22, E09-REQ-49]
okrs: []
invariants: [INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-flows-of-the-engine.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
after: [1, 16]
refined: true
hitl: false
risk: medium
---

# A paid run with no conversation behind it, and the script that checks its transcripts

## Description

The eval README and the skill run-eval rule how a paid eval run starts, and `check-run-transcripts.mjs --run <run folder> --transcripts <folder>` proves from each `agent-*.jsonl` and its meta file that no conversation stood behind a call. A user's review stays in the session of the user.

**Files.**

- plugins/laminar/evals/grade-document.mjs, which prints a void run in place of a score; it follows story 15.16
- plugins/laminar/evals/README.md
- .claude/skills/run-eval/SKILL.md and references/
- .claude/skills/run-eval/scripts/check-run-transcripts.mjs (new)

**Depends on:** 15.1. **May run beside:** 15.2 to 10.51, 15.20.

## Requirements

- **E15-REQ-22 — Start of a paid run ruled:** The eval README and the skill run-eval shall rule that each paid eval run starts as E09-REQ-48 says, with no conversation behind it (D518 d).
- **E09-REQ-49 — Transcripts checked by script:** A script at no model cost shall read the transcript of every agent of a paid run and fail where it was not headless, its session context is not empty, it holds more than 1 user entry or another message than its call, it holds an attachment of an unknown type or lacks an entry the script needs, or its system prompt does not start with the agent body; 1 failed agent voids the run, and the grade prints that in place of a score.

## Invariants & Boundaries

- Binding invariants: `INV-12`

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E15-REQ-22 | The eval README and run-eval | The start of a paid run is ruled | Read |
| E09-REQ-49 | 1 headless transcript, 1 with a copied conversation, 1 with a missing entry | The first passes, the others fail | Run by hand now; tests in story 15.32; the print of the grade itself is phase 2 (E09-REQ-96) |
| E09-REQ-49 | An invented `attachment` entry with `attachment.type` "queued_command", `isMeta` true and `forwardedIntent.source` "typed" | It fails | Test in story 15.23 |

Verify: Done when the rule stands in the README and in run-eval, and the script fails a stored copied conversation and passes a clean transcript.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-settled-engine/epic-settled-engine.md, section Requirements
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, section The step engine; .workspace/reports/2026-12-24-winston-step-engine.md, sections 2, 5 and 6 (local, not published)
- source — docs/records/decisions.md, D524

## Notes

- Decision: 2026-12-24 — a subagent of an interactive session got the last typed messages of the maintainer before its own prompt, as entries of type `attachment` with `attachment.type` "queued_command", `isMeta` true and a `forwardedIntent` whose `source` is "typed". The check fails on such an entry, and its test uses an invented one.
- The entries of a transcript are internal to Claude Code, so a change of their form fails the check until it is read again.
- Script tests are written in story 15.23 and run in story 15.24; this story writes and runs no test (E15-REQ-19).
- 2026-12-26: `check-run-transcripts.mjs` is written. That the grade prints a void run itself (E09-REQ-49) is open and moved to phase 2, story 10.31, the first real run.
- 2026-12-30 — Done: the rule stands in *How a paid run starts* of `plugins/laminar/evals/abstraction-review/README.md` and in the skill run-eval; `.claude/skills/run-eval/tests/check-run-transcripts.test.mjs` passes, with a copied conversation that fails and a clean run that passes.
