# The publish-readiness review of a range

Contents: 1. When it runs · 2. The script steps at $0 · 3. The agents and their split · 4. What every brief holds · 5. Agent A, the plugin and the maintainer setup · 6. Agent B, the planning files and the records · 7. Agent C, the instruction files · 8. Agent D, the glossary slice · 9. Agent E, the cross-read of the range · 10. The criteria of a ready line · 11. The verdict and what follows

## 1. When it runs

Run this review before the first push of a branch to a public remote, and before a push of a range that adds many files, such as a new maintainer skill, a new initiative of BMad or a rewrite of `AGENTS.md`. The 2 scripts of `SKILL.md`, section 2, read each added line for a known word or a known form; this review reads what no script decides, such as a project named by a client word in place of its project alias, a stale sentence or a file that should not publish at all. A push cannot be taken back, so a defect that the review finds is folded into its unpushed commit by `SKILL.md`, section 3.

The review is model work: its cost is the reads of 5 Opus agents, and it starts only on the go of the person who runs the session, by `.claude/rules/session-work.md`, section 3. State the estimate before it starts.

## 2. The script steps at $0

1 subagent of kind `operation`, by `.claude/rules/session-work.md`, section 1, runs these steps from the repository root with `TMPDIR` set to a folder `publish-scripts` outside every git working tree, by `.claude/rules/session-work.md`, section 2, and writes the whole output of each, with its exit status, to `.workspace/reports/<date>-publish-scripts.md`. Read each exit status directly, never through `| tail`, because a pipe hides it. Replace `origin/main` and `main` with the range to push.

1. The 2 publish checks, with the place of each match:

```bash
node .claude/skills/check-before-push/scripts/check-range.mjs --from origin/main --to main
node .claude/skills/check-before-push/scripts/excluded-content-check.mjs . origin/main..main --locate
```

2. The scope and the sweep: `node .claude/skills/check-before-push/scripts/list-review-scope.mjs --from origin/main --to main --sweep`. It lists the added and changed files by area (`plugin`, `maintainer`, `records`, `bmad`, `root`) and kind (`prose`, `script`, `test`, `fixture`, `data`, `other`), and with `--sweep` it prints 1 line `SWEEP <class> <path>:<line>` for each line of the scope that a reviewer must read, never the matched text. The classes are `secret`, `money`, `date`, `commit-id`, `issue-number`, `local-path`, `leftover`, `project-hint`, `gendered-word`, `harsh-word` and `quoted-count`; the sweep leaves out the kind `fixture`, which agent A reads. A sweep line is no defect: the agent of its area judges it.
3. The rules checks over the tree: `node .claude/skills/run-checklist/scripts/check.mjs --all`, which holds `client-words`, `home-paths`, `banned-strings` and `forbidden-references`.
4. The ignore rules: `git ls-files -ci --exclude-standard` must print nothing, and `git status --porcelain --ignored` must show each personal file of `SKILL.md`, section 5, as ignored (`!!`).
5. The top-level entries: `git ls-files | cut -d/ -f1 | sort -u` must equal the entries that `.gitignore` re-includes with a `!` line (`grep '^!' .gitignore`), and each entry must stand in `SKILL.md`, section 5.
6. The licences of the packages: `node -e 'const lock = require("./.claude/package-lock.json"); for (const [name, item] of Object.entries(lock.packages)) if (name) console.log(item.license, name)' | sort`; every licence must allow the use, and a file that came from elsewhere, such as a JSON schema or ported code, must keep its licence notice.
7. The ticket tree: `uv run _bmad/method/scripts/tickets.py status <folder>` for `_bmad-output/backlog` and each `_bmad-output/initiative-*`. Report each `order_conflict`, `unpinned_after`, `undeclared_after`, `unrefined_epics` and `drift`, an empty `status`, which means a ticket with no plan file, a done or in-review ticket whose `after` is not done, and a started ticket with `refined: false`.
8. The stock files of BMad: compare each file of `git ls-files _bmad` with `cmp` against the same file in the plugin cache of BMad, `$CLAUDE_CONFIG_DIR/plugins/cache/bmad/<plugin>/<version>/`; only `_bmad/custom/rules.toml` may differ. `git check-ignore -v _bmad/custom/config.user.toml` must name an ignore rule.
9. The decisions record: `python3 .claude/skills/run-checklist/scripts/decisions/decisions.py check`.
10. The sizes of the instruction files: `wc -lc AGENTS.md .claude/rules/*.md`, and `rg -L '^paths:' .claude/rules/*.md`, which lists the rules files that load into every session beside `AGENTS.md`.

A defect of steps 1, 3, 4, 5 or 9 is fixed before the agents start, because each agent would report it again.

## 3. The agents and their split

Start 5 agents side by side, each on Opus, kind `review`, by `.claude/rules/session-work.md`, section 1. Each reads 1 area whole, so no 2 agents read the same file for the same question:

| Agent | Reads | Report |
|---|---|---|
| A | the scope of areas `plugin`, `maintainer` and `root` | `.workspace/reports/<date>-publish-review-setup.md` |
| B | the scope of areas `bmad` and `records` | `.workspace/reports/<date>-publish-review-planning.md` |
| C | `AGENTS.md` and the rules files that load into every session | `.workspace/reports/<date>-instruction-files-review.md` |
| D | `.claude/skills/run-checklist/data/book-glossary-slice.md`, where the range changes it | `.workspace/reports/<date>-glossary-slice-review.md` |
| E | the code changes of the range, the rules that the range moves or drops, and the references that it leaves | `.workspace/reports/<date>-cross-read-review.md` |

Leave out agent D where the range does not change the slice, and agent C where it changes no instruction file. Where the records under `docs/records/` hold more than about 2000 lines in the range, agent B gives them to 1 more Opus agent per 2000 lines, with the same brief. The size and the merit of the records are no part of this review: the records review of the skill `run-checklist`, `references/records-review.md`, judges them.

## 4. What every brief holds

Give each agent this text, with its own section below and the output of section 2:

```text
You are a read-only reviewer of the range <from>..<to> of this public repository. Read AGENTS.md and the rules files under .claude/rules/ first, then .claude/rules/prose.md and .claude/skills/run-checklist/data/vocabulary.md.
You may read git (status, diff, log, show, ls-files, grep) and never stage, commit, push, stash, reset, restore or clean. Edit no tracked file.
Write your whole report to <report path>, and nothing else. Use a folder <agent name> outside every git working tree, such as in the scratchpad of the session, for temporary files. Search with rg -uu or /usr/bin/grep, because a wrapped grep skips ignored files.
Never write a client word, a home path or the name of a person into the report beyond the minimum quote of a defect, with its file:line.
The script steps already ran; their output is below. Do not run them again; read each SWEEP line of your area and judge it.
Each finding: file:line, what is wrong, why it matters, and the action (keep, rewrite to <text>, move to <place>, drop, or enforce by <check>). Rank by importance. Group the findings as must fix before the push, should fix before the push, and can wait. End with a list of what you checked and found clean.
Your final message: a summary of 10 to 20 lines with the counts and the top findings, and the report path.
<the section of the agent>
<the output of the script steps>
```

## 5. Agent A, the plugin and the maintainer setup

- Read every `SKILL.md`, reference, rules file, `README.md` and agent body of the scope in full, and each large data file whole, for: 1 person or 1 machine, a project named by a client word in place of its project alias, a private path or label that a reader cannot follow, stale version text, scratch text and harsh tone.
- Read the fixtures and the test strings of the publish checks: they hold neutral markers, and no word that describes what the excluded files hold.
- Read each file that came from elsewhere, such as a JSON schema, ported code or a vendored list, for its licence notice.
- Read `README.md` against the tracked tree: every top-level entry of step 5 is described, every part has a licence sentence, and every command it gives runs.
- Read the data files for their form: every row of 7 columns in `vocabulary.md` stands under `## Words`, and no planned item of `consumer-contract.md` is at or below the version of the manifests.

## 6. Agent B, the planning files and the records

- Read the tickets in batches by folder, and the frontmatter of each plan. Ask of each ticket: is the work on the plugin, or inside a project, which belongs in the project folder? Does it state a rule that contradicts `AGENTS.md` as if it were in force? Is there scratch text or a typo? Does the description of its entry in `tickets.toml` say what the `## Description` of its file says?
- Read the output of steps 7 and 8, and report each finding of the ticket tree and each stock file of BMad that differs.
- Read the records under `docs/records/` for public fitness only, by `.claude/rules/projects.md`: no code of a project, no client word, no person named, and no commit id or pull request number that the public history does not hold.

## 7. Agent C, the instruction files

The instruction files load into every session, so each line costs its tokens in every session. Judge each item, which is a paragraph or a list item, of `AGENTS.md` and of each rules file of step 10 with no `paths`:

1. Build the map of what is enforced: the hook commands in `.claude/settings.json`; for each hook script under `.claude/skills/hook-scripts/scripts/`, its deny and ask branches (`rg -n 'Decision\.(DENY|ASK)|deniedBecause' .claude/skills/hook-scripts/scripts`); `hooks` and `checklist` of `.claude/maintainer-settings.json`; and the checks with their modes (`rg -n 'name:|modes:' .claude/skills/run-checklist/scripts/checks`).
2. For each line that says a hook, a gate or a check blocks, asks or reports (`rg -n 'hook|gate|block|asks|check ' AGENTS.md .claude/rules/session-work.md .claude/rules/decider.md`), find the branch of step 1 that does it. A claim with no branch is false, and a claim that differs from its branch is a drift.
3. Read the `description` and `disable-model-invocation` of each `.claude/skills/*/SKILL.md`. A line *load X before Y* whose Y the description of X already names is a duplicate, and a line that tells the model to run a skill that only a person may start cannot be followed.
4. For each item, grep 3 or 4 of its distinctive words across `.claude/rules/` and `.claude/skills/*/SKILL.md`; 2 places that state 1 rule are a duplicate.
5. Compare every list in the prose, such as the git reading forms of a subagent, the gated paths or the denied subcommands, with its key in the maintainer settings; a difference is a drift.
6. For each key of `.claude/maintainer-settings.json`, `rg -uu -l <key> .claude/skills --glob '*.mjs' --glob '*.py'`; a key that no script reads is dead.

Rule each item:

- Keep: a session needs it every time, and no hook or check covers it.
- Enforce: a branch of step 1 does it; the prose shrinks to at most 1 line that names what the hook cannot see, or goes.
- Move: it serves 1 kind of work with a file path, which goes to a rules file with `paths`, or 1 procedure, which goes to the skill that runs it.
- Drop: it is a duplicate (name where it stands), it describes itself, it is reason or history alone, or the model does it anyway.

Report the sizes of step 10 before and after the proposed changes, and the table of the items with their rulings.

## 8. Agent D, the glossary slice

Read `AGENTS.md`, `.claude/rules/prose.md`, the slice, `.claude/skills/set-up-clone/scripts/build-book-slice.mjs`, the glossary code under `.claude/skills/run-checklist/scripts/glossary/`, the checks `words`, `book-slice` and `vocabulary-consistency`, and the rulings on the slice (`decisions.py match "glossary slice"`). Then:

1. Readers: `rg -uu -l 'book-glossary-slice|bookSlice|entriesAlwaysInTheSlice' .claude plugins docs AGENTS.md README.md`; no reader may stand under `plugins/`, because the slice is maintainer data.
2. Size: the bytes per entry with `glossaryEntriesOf`, the bytes of the definition, invariant and other lines, and `awk 'length > 1500'` for long lines.
3. What the checks read: the retired wordings of the book glossary that `glossaryRulingsOf` finds and the slice lacks, which must be 0.
4. Leftovers: grep the slice for `TO CURATE`, `FOR THE AUTHOR`, `reader notes?`, `finding H[0-9]`, `Rule [0-9]+\.[0-9]+`, `Route A`, `guardrail`, `\.yaml`, a date, a manuscript line anchor such as `[cC]h[0-9]+:[0-9]+`, `\[\[`, `/home`, `projects/` and `.workspace`; each hit outside a quote of the book is a defect.
5. People and works: list the cite keys (`grep -o '\[[A-Z][A-Za-z+]*[0-9][0-9]\]'`) and every name of an author, a product or a company with its line, and read each sentence. A sentence that attributes what the printed book says is fair; a remark on a person, a paper or a brand that the printed book does not make is a defect.
6. Harsh words: `grep -inE 'lazy|stupid|cargo|sloppy|naive|dumb|junk|garbage|idiot|incompeten|amateur|messy|tangled|outright wrong|wildly|dogma|cult|ugly|terrible|nonsense|silly'`, and runs of 4 or more words in upper case; each word aimed at a person, a team or a practice outside a quote of the book is a defect.
7. Editorial text: a sentence that tells the history of an entry, such as *became*, *was fixed to*, *judged*, *ruling*, *manuscript* or *this entry*, is no part of the printed book, so it does not belong in the slice; name the place in the builder that lets it through.
8. Quotes of a third party: each with its word count; only short quotes, under about 40 words each.

Rule the slice: shrink first where step 3 or step 7 finds a defect, publish after fixes where only steps 4 to 6 find one, and publish as it is where every step is clean. A wording of the book that should change goes into a note for the book project, never into the slice.

## 9. Agent E, the cross-read of the range

- Read the diff of each script and hook of the range for a defect of its behavior, such as a lost id, a branch that a push form gets past, a timeout that lets a check fail open, or a crash that reads as a finding; reproduce each in a scratch copy in a folder `<agent name>` outside every git working tree, never in the tree.
- Where the range rewrites `AGENTS.md` or a rules file, compare each rule of the old text (`git show <from>:<path>`) with the new tree: a rule that stands nowhere now is lost, and 2 places that now say opposite things are a contradiction.
- Check each reference that the range leaves: every `` `file`, section N `` resolves to a numbered section, every named path exists, and no old name of a maintainer skill stands in a tracked file.

## 10. The criteria of a ready line

A line is ready to publish only where it names no person beyond a licence and the code owner, holds no machine path, names no private file or label that a reader cannot follow, names no project by a client word in place of its project alias, holds no text of the book beyond a short quote of a printed line, and does not describe what the excluded files hold.

## 11. The verdict and what follows

The main session reads the 5 reports and gives 1 verdict: ready, ready after the listed fixes, or not ready. Each must-fix finding becomes a fix in the unpushed commit that added the line, by a subagent, before the push; each finding that can wait becomes a ticket in the backlog of BMad, by `.claude/rules/session-work.md`, section 7. A review closes only when each finding has a disposition: fixed, with where; rejected, with a reason; or moved to a named ticket. Run the script steps of section 2 again after the fixes, and the full checklist before the push.
