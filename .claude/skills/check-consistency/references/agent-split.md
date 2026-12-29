# The split of the text read among agents

Contents: 1. Stage 1, each source alone · 2. Stage 2, each pair · 3. Stage 3, the resolution · 4. The count · 5. Part 4, the maintainer rules

Sections 1 to 4 split the text read of part 1. Each agent reads 1 source alone or 1 pair of sources, so no agent holds more than it can read whole. Every agent runs on Opus. A source that is too large for 1 agent is read in 2 halves, and the 2 halves form a pair of stage 2.

## 1. Stage 1, each source alone

Each agent writes the rows of its source and every conflict inside it, such as 1 judge against another judge, or code-style against itself. Model kind `review`, and `book` for the 2 book agents.

| Agent | Source | Reads |
|---|---|---|
| B1 | the book, first half | the manuscript files in the order of `book.yaml`, the first half by size |
| B2 | the book, second half | the rest of the manuscript files |
| CS | code-style | `plugins/laminar/skills/code-style/` whole |
| DS | design | `plugins/laminar/skills/design/SKILL.md` and `references/` |
| RV-A | review, part A | `plugins/laminar/skills/review/SKILL.md`, `reference.md`, `by-failure.md`, `document-source.md` and the bodies under `plugins/laminar/agents/review/simplicity/` |
| RV-B | review, part B | the bodies under `plugins/laminar/agents/review/design/`, `correctness/` and `performance/`, with `refuter.md`, `verifier.md`, `answer-finder.md` and the 2 screens, and the question agents under `plugins/laminar/agents/abstraction-review/` |
| CC | check-conventions | `plugins/laminar/skills/check-conventions/` whole |
| WD | writer and design bodies | `plugins/laminar/agents/design/` |
| PR | a registered project, 1 agent per project, which reads each repository of the project | its `CLAUDE.md`, `.claude/rules/` and `.claude/rules/conventions/`, in place; its rows are written into its project folder |

## 2. Stage 2, each pair

Each agent reads the 2 row tables of its pair and the sections their rows cite, and writes the conflicts across the pair. Model kind `book` for a pair with the book, `review` for the others.

- With the book (7): B×CS, B×DS, B×RV (the rows of RV-A and RV-B), B×CC, B×WD, B×PR, and B1×B2, where the book may say 2 things.
- Inside the plugin (8): CS×RV, CS×DS, DS×RV, WD×CS, WD×RV, CC×CS, CC×RV, and RV-A×RV-B, which covers judge against judge across the 2 parts.
- With the guide (1): AG×CS, DS and RV, 1 agent that reads `plugins/laminar/skills/abstraction-guide/` whole, in place of a row table, against the rows of CS, DS, RV-A and RV-B.
- With a project (3 per project): PR×CS, PR×RV, PR×DS. Their output is written into its project folder.

The book rows of a pair B×X are the rows of B1 and B2 together.

## 3. Stage 3, the resolution

1 agent, model kind `book`, reads every conflict of stage 1 and stage 2, the churn rows of part 2, the decisions record and the book sections the conflicts cite. It gives each conflict its route, basis and owner by the skill, section 5, writes the report and the book notes, and writes each question for a person.

## 4. The count

With 1 project, stage 1 has 9 agents, stage 2 has 19 and stage 3 has 1, so a whole run starts 29 agents; each further project adds 1 agent to stage 1 and 4 to stage 2. With no project, a run starts 24 agents. Stage 2 starts only after every agent of stage 1 has returned, and stage 3 only after stage 2. A run limited to 1 area, such as the directions on method extraction only, keeps the same split and gives each agent the area in its prompt.

## 5. Part 4, the maintainer rules

Part 4 has 1 stage of 2 readers, which run side by side, and 1 agent that writes the report after both return. The readers run on Opus, model kind `review`, and the writer of the report on Sonnet, model kind `records`.

| Agent | Reads | Against |
|---|---|---|
| R1 | `AGENTS.md`, `.claude/rules/*.md`, the `SKILL.md` and `references/` of each maintainer skill under `.claude/skills/`, and `_bmad/custom/rules.toml`, each whole | each other |
| R2 | `docs/records/decisions.md` and `docs/records/history/decisions-archive.md` whole, and the open tickets under `_bmad-output/` | the sources of R1, which it searches for each act a ruling or a ticket names, and reads at the places it finds; for a `no-carrier` row it also searches the hook rules under `.claude/skills/hook-scripts/scripts/` and `.claude/maintainer-settings.json` |

R1 reports `differ` rows. R2 reports `stale` and `no-carrier` rows, and `differ` rows where a ruling or an open ticket says something different from a source of R1. The open tickets are the leaf files whose status is not done in the output of `uv run _bmad/method/scripts/tickets.py status <folder>`, for each initiative folder under `_bmad-output/` and for `backlog`.
