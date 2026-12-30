---
id: 208
type: story
title: "The released review and design skills load their workflows from a folder the session may read"
after: []
refined: false
hitl: false
risk: medium
---

# The released review and design skills load their workflows from a folder the session may read

## Description

The released skills `review` and `design` may stop at their first workflow when the run folder or the results folder lies where the session may not read. Claude Code 2.1.358 loads `workflow({ scriptPath })` only from the working directory or a folder added to the session. This was measured on 2026-12-24 with a stage file of `abstraction-review` in the system temporary folder, in a normal and a headless session (D519). It was not measured on the released skills.

Read in the code, paths under `plugins/laminar/`:

- `skills/review/SKILL.md:20` has the session choose a new empty folder outside the reviewed tree and says nothing on readable folders; `skills/design/SKILL.md:37` has it create a new temporary folder outside the repository.
- `skills/review/scripts/runReview.mjs:292` gives `extract` no default folder; only `prepare --shape` defaults to `os.tmpdir()` (line 293).
- `workflows/review-judge.js:549-551`, `workflows/review-verify.js:165-167` and `workflows/design-writers.js:329-331`, `590` and `596` load by `scriptPath`.
- The stop messages (`review-judge.js:562`, `review-verify.js:178`, `design-writers.js:341`) name a missing file or a nested call, never read access.
- `skills/review/SKILL.md:90` and `133` call a failed workflow once more and stop.

## Requirements

- **REQ-01 — Reproduce first:** Before any change, the stop shall be reproduced on the released skill at $0.
- **REQ-02 — Readable folder:** The skill text shall name a readable folder for the run, as the section `The run folder` of `plugins/laminar/skills/abstraction-review/SKILL.md` does.
- **REQ-03 — Stop message:** IF a workflow cannot load its file, THEN its stop message shall name read access with the command that adds the folder.

## Invariants & Boundaries

- Must not change: the judges.

Verify: Done when the released skill is shown at $0 to stop on a folder the session may not read and, after the change, the skill text names a readable folder and the stop message names read access with the command; or, where the stop does not reproduce, the evidence shows that no change is needed.

## References

- source — docs/records/decisions.md, D519
- related — plugins/laminar/skills/abstraction-review/SKILL.md, section The run folder
- related — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/tickets/story-the-free-trial-of-the-file-passing.md

## Notes

- 2026-12-24: filed; not scheduled.
