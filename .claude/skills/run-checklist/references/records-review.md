# The records review

Contents: 1. When it runs · 2. The script steps at $0 · 3. The agents and their split · 4. The brief of a reader · 5. The classes and their order · 6. The apply step · 7. What follows

The records review reads every entry of the decisions record and its archive, and classes each as keep, shrink, merge, archive or drop by decision D413: the record keeps per entry the rule, its reason and the idea it rejects, the main file holds the open entries and the rulings in force, and the archive holds only retired rulings that a session could propose again.

## 1. When it runs

Run it when `decisions.py check` reports `near-cap` for a file, or an over-cap, which is a defect, and before a push that publishes the records for the first time. It is model work, so it starts on the go of the person who runs the session, by `.claude/rules/session-work.md`, section 3.

## 2. The script steps at $0

1 subagent of kind `operation`, by `.claude/rules/session-work.md`, section 1, runs these from the repository root and writes their output to `.workspace/reports/<date>-records-scripts.md`. `<decisions>` stands for `python3 .claude/skills/run-checklist/scripts/decisions/decisions.py`.

1. The state and the caps: `<decisions> check`, `<decisions> list | wc -l` and `<decisions> list --archive | wc -l`. `check` names each entry over the size of 1 entry, each unknown reference and each duplicate id across the 2 files.
2. The references of each id: `python3 .claude/skills/run-checklist/scripts/decisions/list_id_references.py`, which prints for each entry its file (`main` or `archive`), the other entries that cite it and the tracked files outside the 2 record files that cite it, such as code, tests, the vocabulary and the tickets, and a `TOTAL` line with the count of ids that nothing cites. `--ids D1,D2` limits it to the named ids. An id with a short number, such as `D1`, also matches labels in fixtures, so read its file list before you rely on it.
3. The entries that record an event, not a ruling: `rg -n '^- \*\*Why:\*\* (Done|Applied|A landing record|Git holds|A go|A measurement|An order of work|history:)' docs/records/decisions.md docs/records/history/decisions-archive.md`.
4. The archived entries with only generic keywords: `rg -c '^- \*\*Keywords:\*\* archive, history$' docs/records/history/decisions-archive.md`.
5. The rulings on 1 eval case: `rg -n '^- \*\*Refs:\*\* plugins/laminar/evals/[^,]*$' docs/records/decisions.md`; with status `DECIDED / no change`, such an entry is a candidate to drop, because the expected and forbidden lines of the case hold the ruling.
6. The owed changes: `<decisions> list --status "OPEN / fix owed"`, and for each owed change that quotes a literal, `rg -n -F '<literal>'` on the file it names; where the fix stands, the status is stale.
7. The public state: `git log --oneline origin/main -- docs/records/`, because a drop of a pushed entry leaves its text in the public history.
8. The privacy checks: `node .claude/skills/run-checklist/scripts/check.mjs --only client-words,home-paths --file docs/records/decisions.md`, and the same for the archive.
9. The split points: `grep -n '^## D' docs/records/decisions.md`; the entry nearest the middle of the file by lines ends the first half.

## 3. The agents and their split

Start 3 readers side by side, each on Opus, kind `review`, by `.claude/rules/session-work.md`, section 1:

| Reader | Reads | Report |
|---|---|---|
| R1 | the main file, from its first entry to the split point of step 9 | `.workspace/reports/<date>-records-review-1.md` |
| R2 | the main file, from the split point to its end | `.workspace/reports/<date>-records-review-2.md` |
| R3 | the archive whole | `.workspace/reports/<date>-records-review-archive.md` |

Each reader reads the other files only through `show` and `match`, so a merge across the halves is found from either side.

## 4. The brief of a reader

```text
You are a read-only reader of the decisions record of this public repository. Read AGENTS.md, .claude/rules/decider.md, .claude/rules/prose.md and .claude/skills/run-checklist/scripts/decisions/decisions-format.md first, and decision D413 (decisions.py show D413).
You may read git (status, diff, log, show, ls-files, grep) and never stage, commit, push, stash, reset, restore or clean. Edit no tracked file, and run no archive, drop or merge with --fix.
Your range: <file>, from line <start> to line <end>. Read every entry of it, in pages of about 400 lines or with decisions.py show <id>.
Write your whole report to <report path>, and nothing else. Never write a client word, a home path or the name of a person into it. Search with rg -uu or /usr/bin/grep.
The script steps already ran; their output is below. Before you class an entry drop or merge, read its line of the id references: an id that code, a test, the vocabulary or a ticket cites is never dropped.
For each entry give 1 row: id, class (keep, shrink, merge into <id>, archive, drop), the reason in 1 sentence, and for shrink the parts to cut. Rank the findings by the bytes they save, and give the counts per class and the size before and after: keep at full size, shrink at half, merge, archive and drop at 0, plus about 200 bytes for each id a survivor absorbs.
End with the decisions.py commands that apply your rows, as dry runs.
Your final message: a summary of 10 to 20 lines with the counts, the size and the top findings, and the report path.
<the output of the script steps>
```

## 5. The classes and their order

Ask these questions of each entry in this order, and take the first class that answers:

1. Does code, a test, the vocabulary or a ticket cite its id? Then never drop it: keep it, or merge it, because a merge keeps the id in the `Merged` field of the target.
2. Is it open with a ticket? Then keep it, and shrink the owed list to the ticket.
3. Does a later entry replace it? Then archive it where a session could propose its idea again, and merge it where the later entry tells the same story.
4. Do a rules file, `AGENTS.md` or a shipped file hold both the rule and its reason? Then drop it, and name the place. Where only the rule stands there, and the rejected idea or the reason does not, shrink it to the idea, the core of the decision and the reason.
5. Is it a record of an event, such as a landing, a go for a run, an order of work or a status note, or a ruling on 1 eval case? Then drop it.
6. Is it a list of the details of a script or a shipped reference, such as caps, exit codes or labels, or the history of the debate? Then shrink it.
7. Could a session or a review raise its idea again, and does no other entry stop it? Then keep it; where 2 entries would both be quoted to stop 1 proposal, merge them.

For an archived entry, also test whether a live entry stops its idea: `<decisions> match "<the idea as a proposal>" --limit 3`, and `show` of the top hit. An archived entry whose Why states a rule in force, with no live hit, merges into the nearest live entry, because a rule in force belongs in the main file. Before a drop of a shelved idea, search the backlog for it (`rg -uu -i '<idea words>' _bmad-output`), and keep the idea there as a ticket.

## 6. The apply step

The main session reads the 3 reports, rules each class that a reader was not sure of, and writes those rulings by `.claude/rules/decider.md`, section 4. Then 1 subagent of kind `records` applies the rows with the commands of `SKILL.md`, section 7, each first as a dry run and then with `--fix`:

```bash
python3 .claude/skills/run-checklist/scripts/decisions/decisions.py archive <id> --why "<why the idea fails now>" --fix
python3 .claude/skills/run-checklist/scripts/decisions/decisions.py drop <id> --fix
python3 .claude/skills/run-checklist/scripts/decisions/decisions.py merge <source>... --into <target> --fix
```

A shrink is an edit of the entry text, by the same subagent. Each dry run names the entries that cite a dropped id; fix those citations in the same step. Last, the subagent runs `decisions.py check --fix` to write the indexes again, `decisions.py check`, which must print 0 defects and no over-cap, and the full checklist.

## 7. What follows

Commit the records change alone, by `AGENTS.md`, *Commits and pull requests*. A defect of `decisions.py` that a reader finds, such as an id that a merge loses, becomes a fix of the script with a test, not a hand edit of the record.
