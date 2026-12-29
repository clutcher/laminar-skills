---
name: check-consistency
description: Checks that the book, the shipped skills and agent bodies of the plugin laminar, and the rules of each registered project do not pull 1 shape of code in opposite directions, inside 1 source or between 2, and lists the churn of the stored runs, where the same member was flagged or changed in opposite directions. It also checks that the maintainer rules, which are the instruction file, the rules files, the maintainer skills, the BMad customization, the decisions record and the open tickets, state 1 rule for each act. Use after every compare run or design case run (the churn script), before a version move that changes shipped prose, after a pass of wording changes, when a churn row has no conflict row to explain it (the text read), and before a push that changes AGENTS.md or a rules file (the maintainer rules).
---

# The consistency check

Contents: 1. What it checks · 2. When it runs · 3. Part 2, the churn in the stored runs · 4. Part 1, the text read · 5. The rule of resolution · 6. Part 3, the record · 7. Part 4, the maintainer rules · 8. What the check never does

The wording and the ideas of the laminar skills, the book and the rules of each registered project must not contradict each other or pull in different directions, between each other and inside each 1, such as 1 judge that says extract and another that says inline for the same code. In a real run such a pull moves code back and forth: a judge asks to give a part of a method a name of its own, the designer extracts it, and the review rules of the project then ask to inline it again; a name changes and changes back between rounds; or 1 rule tells the writer to name a side effect while a recorded ruling says a name need not list it.

## 1. What it checks

The check has 4 parts. Part 2 is a script at $0 and runs first, because its rows show where the texts pulled the code apart in a real run. Part 1 is a read by Opus agents of the texts themselves. Part 3 is the record of both, with a route and an owner for each conflict. Part 4 is a read by 2 Opus agents of the maintainer rules, which say how the team works in this repository, not how code is shaped.

## 2. When it runs

- Part 2 runs after every compare run and after every design case run, on the results folder of that run and on its closing review folders.
- Part 1 runs before a version move that changes shipped prose, after a pass of wording changes, and whenever a churn row of part 2 has no conflict row of part 1 to explain it.
- Part 3 is written after each run of part 1, and a churn row that part 1 explains is added to the conflict it shows.
- Part 4 runs before a push that changes `AGENTS.md` or a rules file under `.claude/rules/`, and after a pass of rule changes, such as a pass that rewrites several rules files or skills.

## 3. Part 2, the churn in the stored runs

Run the script from the repository root:

```bash
node .claude/skills/check-consistency/scripts/find-churn.mjs --design <design results folder> --review <closing review folder> [--review ...] --out .workspace/projects/<name>/churn/<compare>/
```

- `--design` takes the design results folder of a compare, which holds 1 subfolder per design with `shape-runs/` and `plans/`, or 1 such design folder. `--review` takes a folder of a closing review that holds a `review.sarif`, a `code-review-findings.json` or a `check-conventions-report.md`, at any depth up to 4; give each closing review folder of the compare.
- The rows name members of the reviewed code, so they may hold client words. Write them into the project folder of the reviewed project, `.workspace/projects/<name>/`, which git ignores. The script refuses every other output folder inside this repository, and nothing it writes is copied into another file of this repository. An output folder outside this repository is allowed for a run on code of no registered project.
- It writes `churn.md` and `churn.json`. Each row gives the member, the 2 sources, the 2 actions and the 2 rounds or files.

The rows it lists:

- Opposite actions on 1 member, or on overlapping lines of 1 file in 1 round: extract against inline or merge, split against inline or merge, make private against make public, a new type against a plain value, a named constant against an inlined constant, rename against keep the name. The kind of the row names the 2 kinds of source: plugin review, project review, writer or design model.
- A rename back, or a rename to a third name, read from the shape models in their order, from the base name that `oldName` gives.
- A member made private and then public again, or the reverse, read from the shape models.

Where the actions come from:

- A check of the review gives its action: D1 inline, S5 extract at method scale and split at class scale or wider, D4 split, D5 merge, S2 rename, CP1 a new type. Other checks give no action.
- A finding in free text, such as a code-review finding, a check-conventions finding or a writer stop, gives the action its words ask for; code names are taken out first. The patterns stand in `scripts/churn/ActionsOfText.mjs`.
- The model gives a rename, a visibility move, a new method that an existing method calls (extract) and a method gone whose caller stays (inline).
- A group check finding takes the member from the stop that cites it, else from the member its text names in the file it names.

A row is a place to look, not a defect. Read the 2 findings before a row goes into part 3. The tests are `tests/churn-in-stored-runs.test.mjs`, and the checklist runs them.

## 4. Part 1, the text read

The sources, each read in place and never copied:

- The book, the sole authority, read through `book.root` of your local settings and its `book.yaml`.
- The skill `code-style`, with its `references/` and `conventions/`.
- The skill `design`, with its `references/`.
- The skill `review`, its `SKILL.md`, `reference.md`, `by-failure.md` and `document-source.md`, with the agent bodies under `plugins/laminar/agents/review/` and the question agents under `plugins/laminar/agents/abstraction-review/`.
- The skill `check-conventions`, with its `references/`.
- The skill `abstraction-guide`, every file, read against `code-style`, `design` and `review`; the audit of the guide in the skill `improve-guide` reads it against the book.
- The writer and design agent bodies under `plugins/laminar/agents/design/`.
- The rules of each registered project that the run reads: its `CLAUDE.md`, its `.claude/rules/` and its conventions folder `.claude/rules/conventions/`, read in place in each repository of its project, which is the project repository itself or each repository below its client folder. Its path comes from its project folder, by `.claude/rules/projects.md`, and a file of this repository names it only by its project alias.

Each agent extracts each direction as 1 row: the shape of code, the action asked, the condition, and the source with its file and section. `references/row-format.md` gives the form of a row and of a conflict. A conflict is a pair of rows that ask opposite actions for an overlapping shape where no condition tells them apart, inside 1 source, such as judge against judge or code-style against design, or across 2 sources.

Split the reading so that each agent reads 1 source alone or 1 pair of sources, by `references/agent-split.md`, on Opus by `.claude/rules/session-work.md`, section 1 (`review` for a read of the texts, `book` for a read of the book that decides a rule). `references/agent-prompts.md` holds the prompts. Before a run:

1. Run part 2 on the last compare, so the read starts from the real churn rows.
2. Run `node .claude/skills/run-checklist/scripts/check.mjs --all`, and give its output to the agents, so they do not repeat what the script decides.
3. State the number of agents and the estimate to the person who runs the session, by `.claude/rules/session-work.md`, section 3. Build the estimate from the measured cost of the last part-1 run; before the first run, run 1 pair agent first, such as code-style against the review judges on method extraction, as the smallest run that could stop the work, and build the estimate from its cost.
4. Wait for the go of that person where the estimate is over `spending.abTestOrReplayDollarsWithoutAsking` of the maintainer settings, and read the measured cost after each stage.

The rows of the plugin and of the book are written under `.workspace/reports/consistency/<date>/`. The rows of a project, and every output of an agent that reads its project repository, may hold client words, so they are written into its project folder, `.workspace/projects/<name>/consistency/<date>/`.

## 5. The rule of resolution

Each conflict gets 1 route:

- The book decides. Where a sentence of the book settles the pair, the row that goes against it loses.
- A plugin text that goes against the book is a defect of the plugin. Its fix goes the usual path: an Opus subagent (`shippedProse`), the skill `test-agent-wording` where an agent body changes, and the checks of `AGENTS.md`, *The checklist*.
- A rule of a project narrower than the book stays a project convention, by `.claude/rules/authority.md`, section 13: it never moves into the plugin as a new rule.
- Where a recorded ruling of the decisions record settles the pair, cite the ruling by its id, such as D320 for a check of 1 status value beside a closed switch. Find it with `match` of the reader of the skill `run-checklist`.
- Where the topic is none of the 3 qualities of the book, the pair is a matter of project conventions, by `.claude/rules/authority.md`, section 7, and no note goes to the book project.
- Where the book is silent or says 2 things on 1 of its 3 qualities, write a note for the book project under `.workspace/briefs/book-notes/<date>-<slug>.md`, which the book's author decides. Never edit the book.
- Where none of these settles it, the conflict needs a person: a decider brings it to the maintainer, by `.claude/rules/decider.md`, section 2, and a question on the book or on a rule narrower than the book goes to the book's author.

## 6. Part 3, the record

The text read writes its report, which `references/row-format.md` gives the form of: into the project folder, `.workspace/projects/<name>/<date>-consistency.md`, where it read a project, and to `.workspace/reports/<date>-consistency.md` where it read none. It holds each conflict with its 2 rows, the churn rows it explains, its route and its owner: the plugin, the project, the book project or a person. A conflict with a rule of a project names the rule by its kind and the plugin side by its file and section, and its code example is in a shop domain, so the conflict can leave the project folder as a backlog item or a ruling with no client word. The baseline is the last such report of the same kind; where your clone holds none, the run is the first baseline. Compare the counts with the baseline, and list what is fixed, what remains and what is new.

Every conflict that needs a person goes to that person as a question in plain words, with code in a shop domain, by `.claude/rules/session-work.md`, section 5: give the 2 rows, the shape of code they both fit, what each asks, and the options. Before the question, count at $0 on the stored runs the places each option would change, and put the count beside the question.

## 7. Part 4, the maintainer rules

Part 4 reads the rules of the team as text, so 2 places never give an agent 2 rules for 1 act. The sources, each read in place:

- `AGENTS.md`, the instruction file.
- The rules files under `.claude/rules/`.
- The `SKILL.md` and the `references/` of each maintainer skill under `.claude/skills/`.
- The BMad customization `_bmad/custom/rules.toml`.
- The decisions record `docs/records/decisions.md` and its archive under `docs/records/history/`.
- The open tickets under `_bmad-output/`, which are the tickets that `uv run _bmad/method/scripts/tickets.py status <folder>` lists with a status other than done, for each initiative folder and for `backlog`.

An act is 1 thing that a person or an agent does or must not do: who approves it, what needs approval, what is allowed or refused, what publishes, and which name or path a file or a command has. Part 4 reports 3 kinds of conflict:

- `differ`: 2 sources say different things about the same act, such as 2 rules files that name 2 different persons who give the go for a push.
- `stale`: a ruling of the decisions record drops or changes a rule, but `AGENTS.md`, a rules file or a skill still states the old rule.
- `no-carrier`: a ruling states a rule that no rules file, skill, hook or instruction file carries. The records are never a source of rules, by `AGENTS.md`, so a rule that stands only in a ruling is in force nowhere.

2 Opus agents read, by `references/agent-split.md`, section 5, on the model kind `review`, with the prompts of `references/agent-prompts.md`, section 5. R1 reads the instruction file, the rules files, the maintainer skills and `rules.toml` against each other. R2 reads the decisions record and the open tickets against the sources of R1. Before a run:

1. Run `node .claude/skills/run-checklist/scripts/check.mjs --all`, and give its output to the 2 agents, so they do not repeat what the script decides.
2. State the number of agents and the estimate to the person who runs the session, by `.claude/rules/session-work.md`, section 3. The run starts 2 Opus agents and 1 agent that writes the report. Build the estimate from the measured cost of the last part-4 run, read from the transcripts of its agents by the skill `run-eval`, section 8. Before the first run, the estimate is about $10 to $15 for the 2 readers; it comes from the size of the sources, which `wc -c` of the files of each reader gives, at about 4 characters per token, read about 3 times over the turns of each agent, at the Opus price.
3. Wait for the go of that person where the estimate is over `spending.abTestOrReplayDollarsWithoutAsking` of the maintainer settings, and read the measured cost after the run.

Each finding is a conflict row by `references/row-format.md`, section 5, with both places by file and line and the ruling that settles it, where 1 does. The 2 agents write their rows under `.workspace/reports/consistency/<date>/`, and a Sonnet agent (`records`) joins them into the report `.workspace/reports/<date>-consistency-maintainer-rules.md`. The baseline is the last such report; compare the counts with it, and list what is fixed, what remains and what is new.

Each conflict gets 1 route:

- Where a ruling settles it, the place that goes against the ruling is fixed. A fix of `AGENTS.md`, a rules file or a skill is a change like any other, by `.claude/rules/decider.md`, section 6, and a fix of a ticket goes through the Product Owner of BMad, by `.claude/rules/session-work.md`, section 7.
- A `no-carrier` ruling gets its rule in the file that guards its kind, or a new ruling that drops it.
- Where no ruling settles it, a decider rules by `.claude/rules/decider.md`, section 2, and logs the ruling in the same turn, by section 4 of that file.
- Where the act is one that `.claude/rules/decider.md`, section 3, keeps with a person, the conflict goes to that person as a question, by `.claude/rules/session-work.md`, section 5.

## 8. What the check never does

- It changes no shipped file. A fix goes the path of section 5.
- Part 4 changes no rules file, skill, record or ticket. A fix goes the path of section 7.
- It never copies a file of a project repository or its client words into this repository outside its project folder, and it names a project only by its project alias.
- It never edits the book.
- A row of part 2 is never a rule by itself: 1 run on 1 repository is never the reason for a rule, by `.claude/rules/authority.md`, section 6.
