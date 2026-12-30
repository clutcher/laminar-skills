---
type: epic
title: "The review skill, its interface, name and trigger"
parent: initiative-review-any-abstraction
covers: [CAP-6]
okrs: []
invariants: [INV-1, INV-2, INV-5, INV-6, INV-10]
sources: [docs/records/decisions.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
refined: true
status: done
---

# The review skill, its interface, name and trigger

## Description

Phase 1 rewrites the plain interface and the skill files for the smaller engine and writes only (D495). The review takes 1 source and runs 7 commands, outline, save-extract, abstractions, plan, save-judge, results and workflow-args; the commands save-verify, merge and render go because the verify stage is gone (D501). The skill folder holds SKILL.md, reference.md and abstraction-model.md. The skill name and description (6.1) and the host-rule check of the name (6.2) stay as written; the plain interface (6.3) of the first pass is replaced by stories 6.4 and 6.5.

## Outcome

A process outside BMad can call the review through the 7 commands on a file or on text in the request, and read the findings file and the report, with a skill whose name and description follow the host rules.

## Requirements

- **E05-REQ-01 — Skill folder:** The skill `abstraction-review` shall stand under `plugins/laminar/skills/abstraction-review/` with a `SKILL.md`, a `reference.md` and an `abstraction-model.md`, and its name shall equal its folder.
- **E05-REQ-02 — Plain steps:** The `SKILL.md` shall name each step as a plain action first, with a construct of 1 host only in parentheses, and shall name no verify step.
- **E05-REQ-03 — Source forms:** The review shall take 1 source in 3 forms: a markdown document (`outline --source`), text from the request (`outline --text -` with `--title` where the caller gives a name) and an abstractions file (`abstractions --abstractions`).
- **E05-REQ-04 — Run folder, run folder place and result line:** The review shall write a run folder that holds `report.md`, `findings.json`, `results.json` and the coverage files; the first command shall take `--run`, make a new folder under the temporary folder of the system where it is left out, print `run folder: <absolute path>`, and refuse a run folder inside the git working tree of the source; each command shall end with 1 line `RESULT ` and a JSON object that lists the files it wrote, and exit with 2 on a usage error and 1 on a stop (AD-14).
- **E05-REQ-05 — Text in the request:** WHEN the caller gives text in the request itself, such as a name and its content or a pasted paragraph, the session shall pass it on standard input by a heredoc with a quoted delimiter.
- **E05-REQ-06 — Findings file contract:** The `reference.md` shall describe the findings file, keyed by check id and abstraction id with a version field, and its fields shall hold no direction or fix.
- **E05-REQ-07 — Compatibility:** The `compatibility` field of the `SKILL.md` shall name the Workflow tool that the workflows need. *Replaced on 2026-12-24 by story 13.9 (D519).*
- **E05-REQ-08 — Description:** The description of the skill shall say what the skill does and when to use it, in the words of the prompts of a writer of a technical document.
- **E05-REQ-09 — Name and frontmatter:** The name of the skill shall follow the host rules, and the frontmatter shall parse with a strict YAML parser.
- **E05-REQ-10 — Trigger cases:** The trigger eval shall hold written should-start prompts and should-not-start prompts, such as "review this architecture document".
- **E05-REQ-11 — Host-rule script:** A script at no model cost shall test a skill name against the host rules of the folder name, lowercase, hyphens and length, and shall report each broken rule.
- **E05-REQ-12 — Decided findings:** The `results` command shall take `--decided <file>`, the optional file of decided findings that the writer keeps in their own project, and `reference.md` shall describe its entries; a matched fail shall stand in its own section of `report.md` and in `decidedFindings` of `findings.json`, never dropped and never lowered (D465).
- **E05-REQ-13 — The 7 commands:** The runner shall hold exactly the commands `outline`, `save-extract`, `abstractions`, `plan`, `save-judge`, `results` and `workflow-args`, and shall refuse `save-verify`, `merge` and `render` as unknown. *Replaced on 2026-12-24 by story 13.9 (D519).*
- **E05-REQ-14 — Renamed options:** The options `--items` and `--items-under` shall be `--abstractions` and `--under`, and no command, text or help line shall use the word item for an abstraction.
- **E05-REQ-15 — Abstraction model file:** The file `abstraction-model.md` shall describe the form of AD-2 and the piece table, replacing `item-model.md`.
- **E05-REQ-16 — Reference text:** The `reference.md` shall hold the 7 commands, the findings file, the hook text of epic E06 and the guide entry as shipped, with no verify step. *Replaced on 2026-12-24 by story 13.9 (D519).*

## Story Coverage Matrix

| Story | Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **6.1** | The skill, its name and its description | E05-REQ-08, E05-REQ-09, E05-REQ-10 | INV-1 | none |
| **6.2** | The host-rule check of a skill name at no model cost | E05-REQ-11 | INV-1 | none |
| **6.4** | The 7 commands of the plain interface | E05-REQ-03, E05-REQ-04, E05-REQ-05, E05-REQ-12, E05-REQ-13, E05-REQ-14 | INV-5, INV-6, INV-10 | none |
| **6.5** | The skill files: SKILL.md, reference.md and abstraction-model.md | E05-REQ-01, E05-REQ-02, E05-REQ-06, E05-REQ-07, E05-REQ-15, E05-REQ-16 | INV-5, INV-6, INV-10 | none |

## Done when

- Each story of this epic stands written, and each requirement above is read against its files; no trigger eval, run or fake run is part of this epic (D495).
- No command, option or text names the verify stage, a refuter or a verifier, and `--items` and `--items-under` are `--abstractions` and `--under`.

## Boundaries

- Non-goal: the code review and its judges stay unchanged (D474, INV-10), and the rules that the book limits to code stay out.
- Non-goal: the BMad hook (epic E06) and the guide (epic E07).
- Touch point: the host rules in `.claude/maintainer-settings.json` and `.claude/rules/prose.md`, section 11; owner: the maintainer setup.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices, E05
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-12, AD-14
- source — docs/records/decisions.md, D426, D432, D474, D495

## Notes

- Decision: 2026-12-17 — the epic is written in phase 1; the trigger eval and the call of a process outside BMad are story 10.9, and OKR-11 is read in epic E09 (D495).
- Decision: 2026-12-17 — D493 rules the form of the interface that D467 left to the builder: the 4 source forms, the text on standard input written to `<run>/source/request.md`, the run folder outside the git working tree of the source, the `RESULT` line and the exit codes (AD-14). The builder decides none of them.
- Decision: 2026-12-17 — D465 rules how a writer records a reason against a finding of a document: an optional file of decided findings, matched by check id and item id and passed to the merge with `--decided`; story 6.3 and `reference.md` carry it (OQ-11).
- Decision: 2026-12-17 — D510 keeps the trigger eval in the first release; the names of the 2 skills are ruled by D432, and story 6.1 writes the cases.
- Decision: 2026-12-18 — the smaller engine (D498, D501, D503 and D508 to D511): the story 6.3 (plain interface) of the first pass is replaced by the stories 6.4 (the 7 commands) and 6.5 (the skill files); the stories 6.1 and 6.2 stay as written.
- Decision: 2026-12-18 — the guide entry of the hook ships because the guide ships in the first release (D501, AD-15); the hook text of epic E06 stays as written and story 6.5 keeps it in `reference.md`.
- Decision: 2026-12-24 — D519 and D520: the 7 commands become 5: `outline`, `abstractions`, `plan`, `next` and `results`. A requirement marked as replaced holds only as the record of what phase 1 wrote first.
- 2026-12-30 — closed by D526 (b): released with 0.80.3, which is its proof. The last 1 open ticket is done with a note on the record that falls away, and the goal of clean results on documents stands in epic most-findings-of-a-document-are-right.
