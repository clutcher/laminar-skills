---
id: 4
type: story
title: "The 7 commands of the plain interface"
parent: epic-skill-and-trigger
covers: [E05-REQ-03, E05-REQ-04, E05-REQ-05, E05-REQ-12, E05-REQ-13, E05-REQ-14]
okrs: []
invariants: [INV-5, INV-6, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: ["7.22", "7.26", "3.5"]
refined: true
hitl: false
risk: medium
---

# The 7 commands of the plain interface

## Description

Step 10 of the order of work, the commands: the runner holds the 7 commands over the scripts of the engine, with the run folder rule, the result line and the usage errors of AD-14, and the results command that takes the decided findings.

## Requirements

- **E05-REQ-03 — Source forms:** The review shall take 1 source in 3 forms: a markdown document (`outline --source`), text from the request (`outline --text -` with `--title` where the caller gives a name) and an abstractions file (`abstractions --abstractions`).
- **E05-REQ-04 — Run folder, run folder place and result line:** The review shall write a run folder that holds `report.md`, `findings.json`, `results.json` and the coverage files; the first command shall take `--run`, make a new folder under the temporary folder of the system where it is left out, print `run folder: <absolute path>`, and refuse a run folder inside the git working tree of the source; each command shall end with 1 line `RESULT ` and a JSON object that lists the files it wrote, and exit with 2 on a usage error and 1 on a stop (AD-14).
- **E05-REQ-05 — Text in the request:** WHEN the caller gives text in the request itself, such as a name and its content or a pasted paragraph, the session shall pass it on standard input by a heredoc with a quoted delimiter.
- **E05-REQ-12 — Decided findings:** The `results` command shall take `--decided <file>`, the optional file of decided findings that the writer keeps in their own project, and `reference.md` shall describe its entries; a matched fail shall stand in its own section of `report.md` and in `decidedFindings` of `findings.json`, never dropped and never lowered (D465).
- **E05-REQ-13 — The 7 commands:** The runner shall hold exactly the commands `outline`, `save-extract`, `abstractions`, `plan`, `save-judge`, `results` and `workflow-args`, and shall refuse `save-verify`, `merge` and `render` as unknown.
- **E05-REQ-14 — Renamed options:** The options `--items` and `--items-under` shall be `--abstractions` and `--under`, and no command, text or help line shall use the word item for an abstraction.

## Invariants & Boundaries

- Binding invariants: `INV-5`, `INV-6`, `INV-10`
- Must not change: the runner of the code review.
- Fixed by a ruling: files in, files out, the same commands for any caller (D474, AD-14); the results step writes the 3 output files, so `save-verify`, `merge` and `render` go (D501).
- Fixed by the architecture, to slim: `cli/SaveCommands`, `LaterCommands` and `WorkflowArgs`; kept with the renamed options: `CommandArguments`, `CommandRunner`, `FirstCommands`, `ResultLine`, `RunFolders`, `RunStop`, `StopClasses`, `UsageStop`; `scripts/runAbstractionReview.mjs` has the 7 commands.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-13 | The runner | It lists exactly the 7 commands and refuses the 3 removed | Read of the files and tests |
| E05-REQ-14 | The options | `--abstractions` and `--under` stand and `--items` does not | Read of the files |
| E05-REQ-12 | The results command | It takes `--decided` and writes the decided section | Read of the tests |

Verify: Read the runner and its tests against AD-14 and the section The commands a session runs; the builder runs no test or fake run (D495).

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-skill-and-trigger/epic-skill-and-trigger.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-14
- source — docs/records/decisions.md, D465, D474, D501

## Notes

- Paid runs: none. Phase 1 writes only and runs nothing: no test, build, checklist, fake run, eval or laminar review (D495); the builder writes the tests, and story 10.1 runs them.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): it rewrites what the first pass of phase 1 wrote, and its rulings are named above.
- 2026-12-18 — written in phase 1 for the smaller engine (D495, D498, D501, D503 and D508 to D511), nothing run: the state is in-review, which here means written and unverified; no test, checklist, eval or laminar review has run on it.
- Commit: e8179847.
- Run owed in phase 2: story 10.1 (plain-interface.test, fake run) and story 10.9 (trigger eval), by the test-evaluate-fix epic. The acceptance of this story is not met until that run is clean.
- Owed:
  - --from-code-run dropped here; 7.29 adds it back as the 4th source form
  - the builder used sed and python edits against the brief (harmless)
  - vocabulary rows runAbstractionsCommand, runResultsCommand, readExtractorModelAndEffort, EXTRACTOR_FILE, option under, command names abstractions and results, stopOnAFileOfTheRunThatIsMissing
  - hand 6.5 the list: commands, options, 3 source forms, results writes 3 files, workflow args model, effort and messageByCallId, drop of code-run and save-verify text
- Decision: 2026-12-24 — D519 and D520 replace the result of this story in part or in full: story 13.9 of epic step-engine replaces the 7 commands, which are now 5. The text above stays as the record of what was written.
- 2026-12-30 — Open: the tests of the commands pass, but the acceptance also needs a clean trigger eval (story 10.9), and the trigger eval of release 0.80.3 passed 29 of 38 cases (local, not published).
- 2026-12-30 — done by D526 (b): released with 0.80.3. The missing record that falls away: none of its own. The clean trigger eval that its acceptance names is the run of story 10.9, which stays open; D519 and D520 make the 7 commands 5.
