---
id: 3
type: story
title: "The plain interface of the review for any process"
parent: epic-skill-and-trigger
covers: [E05-REQ-01, E05-REQ-02, E05-REQ-03, E05-REQ-04, E05-REQ-05, E05-REQ-06, E05-REQ-07, E05-REQ-12]
okrs: []
invariants: [INV-5, INV-6, INV-10]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: []
refined: true
hitl: false
risk: medium
---

# The plain interface of the review for any process

## Description

The review takes 1 source and writes a run folder with a report for a reader and a findings file for a process. The input may be a file or text in the request itself, such as a name and its content or a pasted paragraph. The steps are listed as plain actions with a construct of 1 host only in parentheses, so a caller runs the steps and reads the findings file.

## Requirements

- **E05-REQ-01 — Skill folder:** The skill `abstraction-review` shall stand under `plugins/laminar/skills/abstraction-review/` with a `SKILL.md` and a `reference.md`, and its name shall equal its folder.
- **E05-REQ-02 — Plain steps:** The `SKILL.md` shall name each step as a plain action first, with a construct of 1 host only in parentheses.
- **E05-REQ-03 — Source forms:** The review shall take 1 source in 4 forms: a markdown document (`outline --source`), text from the request (`outline --text -`), an items file (`items --items`), or a prepared run folder of the code review (`items --from-code-run`, the migration test only) (D493, AD-14).
- **E05-REQ-04 — Run folder:** The review shall write a run folder that holds `report.md` for a reader, `findings.json` for a process, and `coverage.md` and `coverage.json`.
- **E05-REQ-04 — Run folder place:** The first command shall take `--run` as an option, make a new folder under the temporary folder of the system where it is left out, print `run folder: <absolute path>`, and refuse a run folder inside the git working tree of the source; every later command needs `--run` (D493, AD-14).
- **E05-REQ-04 — Result line:** The `SKILL.md` shall state that each command ends with 1 line, `RESULT ` and a JSON object that lists the files it wrote, and exits with 2 on a usage error and 1 on a stop (D493, AD-14).
- **E05-REQ-05 — Text in the request:** WHEN the caller gives text in the request itself, such as a name and its content or a pasted paragraph, the session shall pass it on standard input by a heredoc with a quoted delimiter, and the review shall take that text as its source.
- **E05-REQ-05 — Source file of the text:** WHEN the source is text in the request, the script shall write it to `<run>/source/request.md`, and each place of a finding shall name that file relative to the run folder as `sourceRoot` (D493, AD-2, AD-14).
- **E05-REQ-05 — Name of the text:** WHEN the caller gives a name with the text through `--title`, the script shall write `# <title>` as line 1 of the source file; the script, and not the prose of the skill, shall decide the path and the title (D493, AD-14).
- **E05-REQ-05 — No source:** IF the request holds no source, THEN the review shall stop and list the 4 source forms it takes.
- **E05-REQ-12 — Decided-findings file:** The `reference.md` shall describe the optional file of decided findings and the merge option `--decided <file>`: each entry holds the check id, the item id, a scope of `item` (1 item), `name` (every item whose name, after the id normalization, equals the name of that item) or `section` (1 section itself, never its contents), the reason in the words of the writer, who decided and a reason class (D465, AD-11, AD-14).
- **E05-REQ-12 — Decided findings kept:** The `SKILL.md` shall say that a matched decided finding skips the refuter and the verifier, prints in its own section with its decision, is never dropped or lowered, and returns after a rename because a rename gives a new item id; a project narrowing stays apart from it (D465, AD-13).
- **E05-REQ-06 — Findings file contract:** The `reference.md` shall describe the findings file, keyed by check id and item id with a version field, and its fields shall hold no direction or fix.
- **E05-REQ-07 — Compatibility:** The `compatibility` field of the `SKILL.md` shall name the Workflow tool that the workflows need.

## Invariants & Boundaries

- Binding invariants: `INV-5` (failure only), `INV-6` (no fix in a finding), `INV-10` (code review unchanged)
- Must not change: the code review skill and its files; `.claude/rules/prose.md`, section 11, for the plain action and the construct in parentheses.
- Fixed by a ruling: the Workflow tool as a thin layer that starts calls, checks schemas and resumes (D474); the skill names (D432); the plugin ships no BMad file (D432).
- Fixed by a ruling (D493, D465): AD-14 holds the 4 source forms, the names of the options, the layout of the run folder, the `RESULT` line, the exit codes and the form in which the request text becomes a source file, and AD-11 holds the decided-findings file. The builder builds on the architecture and decides none of them.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E05-REQ-01, E05-REQ-02 | The `SKILL.md` | Each step as a plain action, with a host construct only in parentheses | Read against `.claude/rules/prose.md`, section 11 |
| E05-REQ-03, E05-REQ-04 | The steps of the `SKILL.md` | The 4 source forms, the files of the run folder, the run folder rule and the `RESULT` line listed | Read |
| E05-REQ-05 | The steps for a name with its content | The text is passed on standard input, written to `<run>/source/request.md` and carries the name as title | Read |
| E05-REQ-12 | The `reference.md` and the steps for a decided-findings file | The entry fields, the 3 scopes and the `--decided` option described; a matched finding kept apart | Read |
| E05-REQ-05 | The steps for a pasted paragraph | The text is written to a source file and each place names it | Read |
| E05-REQ-05 | A request with no source | The review stops and lists the source forms | Read |
| E05-REQ-06 | The `reference.md` | The keys of the findings file and no key for a fix | Read against the render of story 7.14 |
| E05-REQ-07 | The frontmatter | The Workflow tool in `compatibility` | Read |

Verify: Read the `SKILL.md` and the `reference.md` against the requirements above, and read that each source form, the file form and the text form, reaches the same run folder. The builder runs no command and no check (D495); the call of a process outside BMad is story 10.9.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-skill-and-trigger/epic-skill-and-trigger.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR22, NFR5
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-11, AD-12, AD-14
- source — docs/records/decisions.md, D432, D467, D474

## Notes

- Paid runs: none; the call of a process outside BMad on a fictional document, with a file and with text in the request, is story 10.9 (D495).
- Decided by D474 and D493 (AD-14): files in, files out, the same steps for any caller, with the Workflow tool as a thin layer.
- Decided by D465 (OQ-11): a writer records a reason against a finding of a document in an optional file of decided findings in their own project, as D273 rules for code; the call of a process outside BMad with such a file is read in story 10.9.
- written in phase 1, nothing run, awaits the maintainer's review and phase 2
- Dropped: 2026-12-18 — replaced by stories 6.4 (the 7 commands) and 6.5 (the skill files), which rewrite the plain interface for an engine with no verify stage (D501).
