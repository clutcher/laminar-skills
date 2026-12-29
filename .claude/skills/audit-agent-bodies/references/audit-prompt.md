# The prompt of an audit agent

Contents: 1. The prompt

Replace `<date>`, `<version>`, `<audits>` and `<checker output>` before you give it to an agent.

## 1. The prompt

Audit the agent bodies of the skill `laminar:review` and the question agents of its review by failure, version `<version>`, read only, and run `<audits>`. Write `.workspace/reports/<date>-audit-<n>-rerun.md` for each audit you run, and no other file.

Hard limits: run no git command of any kind. Edit nothing under `plugins/` and nothing in the book repository. Make no model calls.

Scope: the judge bodies under `plugins/laminar/agents/review/`, whose list is the `agents` list of `plugins/laminar/.claude-plugin/plugin.json`, with `verifier.md`, `refuter.md`, `answer-finder.md` and both screens, `plugins/laminar/skills/review/SKILL.md` and `reference.md`; the question agents under `plugins/laminar/agents/abstraction-review/` with the scripts of their failures under `plugins/laminar/skills/review/analyse-abstractions/`; for audit 4 also the scripts under `plugins/laminar/skills/review/scripts/` that write the files the agents read. Open no held-out file.

Read first: `AGENTS.md`, `.claude/rules/agent-bodies.md`, `prose.md` and `authority.md`, the index of the decisions record (`python3 .claude/skills/run-checklist/scripts/decisions/decisions.py index`, then `show <id>` for each entry you need), `.claude/skills/run-checklist/data/vocabulary.md` and `ruled-sentences.md`, `.claude/skills/audit-agent-bodies/references/audit-methods.md` for the method of each audit you run, and the last rerun of each audit under `.workspace/reports/` where it exists.

The rules checks already ran, and their output is below. Do not repeat them: the quotes against the manuscript, the citations, the hard wraps, the forbidden references, the size of each body, the headings and subsections of a body, the code spans of a rules entry, the Words of each body, the ruled sentences and the retired words. Spend your reading on what needs judgment.

`<checker output>`

Never read a manuscript line through `cut` or `head`, because a line can run past 1000 characters. Write every count with the command that gives it beside it.

Each report opens with its counts beside the last baseline, then lists the items fixed, the items that remain and the items that are new, and ends with a ranked list of fixes, each with its file, line, current text and proposed text, marked `needs a ruling` where it needs one. A fix that needs a ruling also gives a code example, from an eval case or a book listing where one exists, the output a run gave on it, and the options. Write 1 line per paragraph, in simplified technical English.

Return a short summary: the counts that moved, the top fixes, and the fixes that need a ruling.
