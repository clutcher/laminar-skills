---
name: run-checklist
description: "Runs the checklist of this repository, the rules checks, the fake run of the workflows, the tests of the review scripts and of the maintainer skills and the check of the decisions record, and writes the stamp that the git guard reads on a push; use it once before a push or a pull request, and use its rules checks alone before a commit. Also holds the reader of the decisions record, for its index, 1 entry, or a match of a proposal."
---

# The checklist

Contents: 1. When it runs · 2. The command and its 4 parts · 3. How to read the output · 4. The stamp and the push · 5. The rules checks alone · 6. The data of the checks · 7. The reader of the decisions record · 8. What else the skill holds

## 1. When it runs

`AGENTS.md`, *The checklist*, says what runs while a change is made, before a commit and before a push. The full checklist of section 2 belongs to the push, and the rules checks alone of section 5 belong to the commit.

## 2. The command and its 4 parts

Run 1 command from the root of the repository or the worktree:

```bash
node .claude/skills/run-checklist/scripts/checklist.mjs
```

It runs 4 commands in order and prints the output of each, then 1 summary line per command:

1. The rules checks over every file in their scopes: `node .claude/skills/run-checklist/scripts/check.mjs --all`.
2. The fake run of the workflows, which runs the review and design workflows on fixtures with no model call: `node .claude/skills/run-checklist/scripts/fake-run/workflow-fake-run.mjs`. `scripts/fake-run/README.md` says what it covers.
3. The tests of every maintainer skill, `.claude/skills/*/tests/**/*.test.mjs`, with the tests of the review scripts under `tests/review-scripts/`.
4. The check of the decisions record: `python3 .claude/skills/run-checklist/scripts/decisions/decisions.py check`, by section 7.

It takes a few minutes on every core, because the tests run in parallel.

## 3. How to read the output

Write the output to a file and read its digest, never only the exit status and never a filter made by hand:

```bash
node .claude/skills/run-checklist/scripts/checklist.mjs > <file> 2>&1; node .claude/skills/run-checklist/scripts/digest-output.mjs <file>
```

The whole output holds 1 line for each passing test, which is more than an agent can read. The digest leaves out these lines and counts them, and it leaves out the items that are no defect in a file you did not change. It keeps every defect, every failing test with its lines, every `SKIPPED` and the summary. Where a command found a defect or printed no total, the digest keeps all its items. A branch is ready for its push only when all 4 commands are clean: no defect, no check `SKIPPED` except a check that skips because the book was not found, every property `PASS` and every test passing.

- An advisory item of the rules checks does not block, and you read each one on the lines you changed.
- A check that cannot run prints `SKIPPED` with its reason, such as a check of the book where the local settings give no book root; run `/set-up-clone` for the missing value. A check that skips because the book was not found does not block the stamp, by section 4; every other skipped check does.
- A test that needs local data, such as a stored run of the one-shot work, skips with a named reason where the data is absent. The checklist prints these skips per test folder apart from the failures, and such a named skip does not block the stamp; any other skip does.

## 4. The stamp and the push

Only a clean run writes the stamp, `checklist.stampFile` of `.claude/maintainer-settings.json`, which is `.workspace/state/last-clean-check.json` of the current worktree, because the stamp holds the mode and the hash of each file of that working tree that git tracks or would track. The git guard of the skill `hook-scripts` compares the stamp with the commit that is pushed, and denies the push where 1 file differs or no stamp stands there, by section 3 of that skill. So commit everything first, leave no untracked file, and then run the checklist in the checkout that pushes. A fold after the run keeps the stamp valid where it keeps the content, and an edit after the run that no commit holds changes nothing for the push. No commit reads the stamp.

A run where every skipped check skipped because the book was not found still writes the stamp, and the stamp records those checks, so a clone without the book can push a rule, a skill or `AGENTS.md`. The commit gate guards the quotes in such a clone, by section 5. A run with any other skipped check, or with any command that is not clean, writes no stamp.

## 5. The rules checks alone

`check.mjs` runs 1 mode at a time:

- `--all`: every file in the scope of each check, as the checklist and the commit gate run it.
- `--staged`: the staged files. The commit gate runs this mode first and `--all` after it.
- `--file <path>`: 1 file, as the edit check runs it after each edit.
- `--only <check,...>`: only the named checks, such as `--only client-words` on a report you wrote outside a project folder, which must print `TOTAL     0 defects`.
- `--format json`, `--root <repository>`, `--settings <file>` and `--local-settings <file>`: for a script or a test.

The checks and their severity stand under `checks` of `.claude/maintainer-settings.json`, and their scopes under `scopes`. The check `maintainer-text` finds what went stale in `AGENTS.md`, a rules file or a maintainer skill, such as a path, a script or an option that no longer exists. The code of each check stands under `scripts/checks/`, and the rules files name the check that enforces each rule, such as `.claude/rules/prose.md`.

The commit gate needs a clean `--all`: no defect in any file of the working tree, staged or not, and no check `SKIPPED` except a check that skips because the book was not found. Where a check skipped for the book, the commit gate refuses a staged change that adds or edits a line of shipped prose that the check `quotes` reads, which is a line after the frontmatter that holds a quoted span, and its message says that a person with the book must run the rules checks and commit the change.

## 6. The data of the checks

- `data/vocabulary.md` holds the words of the review's own, 1 row each, for the scripts and the prose. A new word gets its row there before any file uses it, by `.claude/rules/prose.md`, section 4. A subagent writes a new row into its report, and the main session adds it.
- `data/question-agent.md` is the frame that every question agent of the review of any abstraction starts with, and the check `question-agents` holds it equal in all of them.
- `data/ruled-sentences.md` holds the sentences that stand byte for byte in the agent bodies, and the check `ruled-sentences` compares them.
- The glossary slice, which the skill `set-up-clone` builds into `data/book-glossary-slice.md`, tracked, is the root of the words, and the check `book-slice` compares it with the book.

## 7. The reader of the decisions record

`decisions.py` reads the decisions record `docs/records/decisions.md`, which `records.decisions` of `.claude/maintainer-settings.json` names. The record uses the decisions format of the book plugin, which `scripts/decisions/decisions-format.md` describes, and the reader is a copy of the reader of that plugin, with its source named at its head. It needs only `python3`. Its commands are `index`, `show`, `match`, `add`, `set-status`, `archive`, `drop`, `merge`, `check` and `policy`:

```bash
python3 .claude/skills/run-checklist/scripts/decisions/decisions.py index
python3 .claude/skills/run-checklist/scripts/decisions/decisions.py show <id>
python3 .claude/skills/run-checklist/scripts/decisions/decisions.py match "<finding or proposal>"
python3 .claude/skills/run-checklist/scripts/decisions/decisions.py check
```

- Read the index first, with `index`, and then 1 entry at a time, with `show <id>`, because the whole record does not fit in 1 read.
- Run `match` on a finding or a proposal before you raise it again, by `AGENTS.md`, *Subagents, plans and records*, because the record may already hold a ruling on it.
- Write each ruling with its reason as a general fact in the present tense, by `.claude/rules/decider.md`, section 4. A ruling that is no longer in force moves to `docs/records/history/decisions-archive.md`, in the same format.
- `show` and `match` read the record and its archive, `records.decisionsArchive` (default `docs/records/history/decisions-archive.md`); `match` marks an archived hit `(archived)`, and `--main-only` leaves the archive out. `show` of a dropped id prints the `git log -S` command that recovers it, and `show` of a merged id prints its target. `index --archive` and `list --archive` read the archive.
- `archive <id> --why <text>` moves an entry from the record to the archive with status `DECIDED / no change` and the new Why, `drop <id>` deletes an entry and lists its id under `## Dropped ids` so it is never reused, and `merge <source>... --into <target>` removes the sources and lists their ids in the `Merged` field of the target. Each is a dry run, writes both files and their indexes only with `--fix`, and names the entries that cite a dropped id.
- A new id is `D<n>`, 1 above the highest number across both files, every `Merged` field and the dropped ids, and `add` refuses a dotted, `DL-` or `DLW-` id.
- `check` also checks the archive and the caps of decision D413, from `records.caps` (defaults: main file 75 entries near, 100 entries over, 1 entry 2 500 bytes, archive 60 entries over). An over-cap, a duplicate id across the files and an unknown reference are defects, so the checklist writes no stamp until the records are trimmed.
- Where `check` reports `near-cap` or an over-cap, run the records review of `references/records-review.md`: its script steps at $0, among them `scripts/decisions/list_id_references.py`, which lists the entries and the tracked files that cite each id, then 3 Opus readers, 1 per half of the record and 1 for the archive, and last the archive, drop and merge commands above.
- `add` prints a new entry and writes it only with `--fix`. `set-status` changes the status of 1 entry, and `policy` prints what a run may do for each status.
- `check` reports a defect of the format and an index that is missing or stale, and `check --fix` writes the index again after an edit. Where the record file is absent, `check` prints `SKIPPED` and exits 0, and the checklist then writes no stamp, as for every skipped check that does not skip because the book was not found.

## 8. What else the skill holds

- `scripts/settings/MaintainerSettings.mjs` is the only reader of the maintainer settings, the local settings and the project folders. Every other skill imports it, and this skill imports from no other skill, so the imports run in 1 direction.
- The shared code of the checks stands under `scripts/files/`, `text/`, `report/`, `records/`, `vocabulary/`, `words/` and `glossary/`.
- The tests stand under `tests/rules/` for the checks and under `tests/review-scripts/` for the review scripts of the plugin. `tests/rules/support/` holds the fixture repository that the tests of every skill use.
