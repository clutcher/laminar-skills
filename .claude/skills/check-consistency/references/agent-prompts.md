# The prompts of the text read

Contents: 1. What every prompt holds · 2. Stage 1, 1 source · 3. Stage 2, 1 pair · 4. Stage 3, the resolution · 5. Part 4, the maintainer rules

Replace `<date>`, `<source>`, `<files>`, `<pair>`, `<area>`, `<rows folder>`, `<project rows folder>`, `<project repository>` and `<checker output>` before you give a prompt to an agent. `<project repository>` is the path of the project repository from its project folder, or the paths of its repositories where the project is a client folder that holds several (named `<name>/<repo>`, with the rows of 1 repository written into `<project rows folder>/<repo>/` where they differ), and `<project rows folder>` is `.workspace/projects/<name>/consistency/<date>/`; a file of this repository outside the project folder never names either.

## 1. What every prompt holds

Hard limits: you may read git with `git status`, `git diff`, `git log` and `git show`, and you never stage, commit, push, stash, reset or clean. Edit nothing under `plugins/`, nothing in the book repository and nothing in the project repository. Make no model calls and start no agent. Write only the files this prompt names.

Read first: `AGENTS.md`, `.claude/rules/authority.md` and `prose.md`, `.claude/skills/check-consistency/references/row-format.md`, and `.claude/skills/run-checklist/data/book-glossary-slice.md`.

The rules checks already ran, and their output is below. Do not repeat them: the quotes against the manuscript, the citations, the hard wraps, the forbidden references, the words against the vocabulary and the ruled sentences. Spend your reading on directions that pull apart.

`<checker output>`

Never read a manuscript line through `cut` or `head`, because a line can run past 1000 characters. Quote verbatim, and only a span on 1 line. Write 1 line per paragraph and per table row, in simplified technical English. Never write a client word into a file of this repository outside the project folder: before you finish, run `node .claude/skills/run-checklist/scripts/check.mjs --file <file> --only client-words` on each file you wrote outside `<project rows folder>`, which must print `TOTAL     0 defects`.

## 2. Stage 1, 1 source

Read `<files>` whole, the source `<source>`, limited to `<area>` where an area is given. Write `<rows folder>/rows-<source>.md` with 1 table of rows by `row-format.md` section 1, 1 row per direction. Then list every conflict inside the source by `row-format.md` section 3, with route and owner left open. A conflict inside 1 source is often 2 judges or 2 sections that report the 2 ends of 1 trade-off, such as over-extraction and an unnamed part: name the condition that is meant to tell them apart, and report the pair only where that condition does not.

For the source of a project, read `<project repository>` in place, and write to `<project rows folder>`, never to another folder of this repository.

Return a short summary: the number of rows, the number of conflicts, and the 3 conflicts most likely to move code in a real run.

## 3. Stage 2, 1 pair

Read the 2 row tables of `<pair>` in `<rows folder>`, and for a pair with a project in `<project rows folder>`, and the sections their rows cite. List every conflict across the pair by `row-format.md` section 3, with route and owner left open. For a pair with the book, also list each row of the other source that goes against a book sentence, with the sentence, and each row that the book does not state and that the decisions record does not rule: these are rules with no root. Find a ruling with `match` of `.claude/skills/run-checklist/scripts/decisions/decisions.py`. Write `<rows folder>/conflicts-<pair>.md`, or for a pair with a project `<project rows folder>/conflicts-<pair>.md`.

Return a short summary: the number of conflicts, and the 3 most likely to move code in a real run.

## 4. Stage 3, the resolution

Read every conflicts file of `<rows folder>` and `<project rows folder>`, the churn rows of part 2 that the session gives, the decisions record through its index and `match`, the backlog of BMad, and the book sections the conflicts cite. Give each conflict its route, basis and owner by the skill `check-consistency`, section 5. Link each churn row to the conflict that explains it, and list the churn rows that none explains.

Write the report by `row-format.md` section 4, into `.workspace/projects/<name>/<date>-consistency.md` where the run read a project and to `.workspace/reports/<date>-consistency.md` where it read none, a note under `.workspace/briefs/book-notes/<date>-<slug>.md` for each conflict where the book is silent or says 2 things, and nothing else. Translate each conflict with a rule of a project into its kind and a shop domain before it enters the report.

Return a short summary: the counts per route, the plugin defects with their files, and the questions for a person.

## 5. Part 4, the maintainer rules

Section 1 holds for both readers, with 1 change: a reader of part 4 edits no file under `.claude/`, `docs/`, `_bmad/` or `_bmad-output/`, and no `AGENTS.md`. Replace `<date>`, `<reader>` and `<checker output>` before you give the prompt to an agent.

Read first: `AGENTS.md`, `.claude/rules/decider.md`, `.claude/skills/check-consistency/SKILL.md`, section 7, and `references/row-format.md`, section 5.

For R1: read `AGENTS.md`, every file of `.claude/rules/`, the `SKILL.md` and the files under `references/` of each folder under `.claude/skills/`, and `_bmad/custom/rules.toml`, each whole. For each act, which is who approves, what needs approval, what is allowed or refused, what publishes, and which name or path a file or a command has, compare what each source says. Report each pair of places that say different things about 1 act as a `differ` row.

For R2: read `docs/records/decisions.md` and `docs/records/history/decisions-archive.md` whole, and the open tickets, which are the leaf files whose status is not done in `uv run _bmad/method/scripts/tickets.py status <folder>` for each initiative folder under `_bmad-output/` and for `backlog`. For each ruling with the status DECIDED, search the sources of R1 for the act it names, with `rg -n`, and read each place you find. Report a `stale` row where the ruling drops or changes a rule and a source still states the old rule, a `no-carrier` row where no source of R1, no hook rule under `.claude/skills/hook-scripts/scripts/` and no key of `.claude/maintainer-settings.json` carries the rule of the ruling, and a `differ` row where a ruling or an open ticket says something different from a source of R1. Read an entry with `python3 .claude/skills/run-checklist/scripts/decisions/decisions.py show <id>`, and find the rulings on 1 act with its `match`.

A place is a file and a line number, with the words quoted from that line. 2 places that say the same thing in 2 forms are no conflict. A rule of 1 skill that is narrower than a rule of `AGENTS.md`, and that goes inside it, is no conflict.

`<checker output>`

Write `.workspace/reports/consistency/<date>/maintainer-rules-<reader>.md` with 1 table of rows by `row-format.md`, section 5, and nothing else. Return a short summary: the number of rows per kind, and the 3 rows most likely to make an agent act against a rule.

For the writer of the report: read the 2 files of the readers, and write `.workspace/reports/<date>-consistency-maintainer-rules.md` by `row-format.md`, section 5, with the counts beside the last report of the same name under `.workspace/reports/`, where 1 exists. Change no row, and give the 2 rows that name the same 2 places 1 row.
