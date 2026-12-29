---
name: check-before-push
description: "Checks the added lines of a range of commits for project words, banned strings, home paths and text of the excluded files; use before every push and before you open a pull request."
---

# The publish check of a range of commits

Contents: 1. Why it runs · 2. The 2 scripts · 3. How to read the result · 4. The read that no script does · 5. What publishes

## 1. Why it runs

A push publishes every commit of the range, and the remote keeps each one, also a line that a later commit removes. The commit gate checks the staged files of 1 commit; this check reads every added line of every commit of the range once more, before it leaves the machine. This check is not the full checklist, which a push needs too, by `AGENTS.md`, *The checklist*. The git guard of the skill `hook-scripts` first compares the pushed branch with the last clean run of the full checklist, then runs both scripts before it asks on a push of a branch, from `<remote>/main` to the pushed branch, and denies the push on a defect or where a script cannot run. Run it yourself before you open a pull request, and before a push to read the result in full. It costs $0: it runs only the reading git subcommands, reads local files, and makes no model call and no network call.

## 2. The 2 scripts

Run both from the root of the repository, with `--from` the last pushed commit, such as `origin/main`, or the parent of the first commit of a new branch:

```bash
node .claude/skills/check-before-push/scripts/check-range.mjs --from <commit> --to <commit>
node .claude/skills/check-before-push/scripts/excluded-content-check.mjs . <from>..<to>
```

- `check-range.mjs` reads the message, every path and every added line of each commit. It fails the run on a client word of a registered project, a banned string, the name of a file of the excluded list, a path outside the published set, a home path or another machine path, the login name of the machine, an email address outside the example domains and a session id. It also checks that every author and committer email of the range stands in the history of `--from` or in `git config user.email` of the session, or is in an example domain or a no-reply address of GitHub, that the tree at `--to` tracks no private path, and that the 3 manifests name 1 version. `scripts/README.md` gives each class and its exact rule.
- `excluded-content-check.mjs` compares the added lines with the text of the files of the excluded list, which it reads from the folder that `excluded` of the local settings names, and fails on a long equal line or on a run of equal words, after it leaves out import lines and the text that already stands in the tree at `<from>` and in the book manuscript. Where your local settings have no `excluded` block, it prints `SKIPPED` and exits 0, because only a person who holds the excluded files can compare against them; it stops with exit 2 only where `excluded.folder` is set and the folder is missing. A match is fixed at its source, never by an exemption for text that the plugin already ships.

Both read the settings through the loader of the skill `run-checklist`, so the client words come from the project folders of the main worktree, and the excluded list from your local settings.

## 3. How to read the result

- `check-range.mjs` prints 1 line per commit, `PASS` or `DEFECT` with the counts per class, then 1 line per place with its class and its place, then a `RANGE` line and a `TOTAL` line. It never prints the matched text. It exits 1 on any defect, and 2 where a word file or the excluded folder it needs is missing.
- `excluded-content-check.mjs` prints counts and commit ids only, and exits 1 on a match. Run it again with `--locate` to print the place of each match, as `path:line` or the commit message, never the matched text.
- Fix a defect in the commit that added it before the push, because a pushed commit cannot be rewritten: the guards block every force push. Fold the fix into your own commit that is not pushed, whichever of your unpushed commits it is, with no approval, by `AGENTS.md`, *Commits and pull requests*; a split or a rewrite of an existing commit needs the approval of the person who runs the session, and a pushed commit gets a new commit.

## 4. The read that no script does

Before you propose a push, read the unpushed commits for a fix that belongs in an earlier commit of the same range, and fold a fix of your own into its commit by section 3 before the push, because a pushed commit cannot be rewritten.

A tracked file names a project only by its project alias, and keeps no code of a project, by `.claude/rules/projects.md`, sections 2 and 3.

Before the first push of a branch to the public remote, and before a push of a range that adds many files, run the publish-readiness review of `references/publish-readiness-review.md`: its script steps at $0 first, then its Opus readers of the plugin and the maintainer setup, the planning files and the records, the instruction files, the glossary slice and the code changes of the range. It needs the go of the person who runs the session, because the readers are paid.

## 5. What publishes

The tracked set publishes, and `git ls-files` lists it:

- The plugin: the 3 manifests and the Copilot hooks file `plugins/laminar/com.github.copilot/hooks/hooks.json`, the skills under `plugins/laminar/skills/` with the review scripts, the workflows under `plugins/laminar/workflows/`, the hooks under `plugins/laminar/hooks/`, and the agent files that the `agents` list of `plugins/laminar/.claude-plugin/plugin.json` names.
- The eval suite under `plugins/laminar/evals/`, with its cases and its graders. It is tracked whole except `results/`, which `.gitignore` ignores by name, because an eval run writes absolute paths there.
- The maintainer setup: `AGENTS.md`, and `.claude/` with the rules, the maintainer skills, `settings.json`, the maintainer settings with their schema and their example, and `package.json` with its lock file.
- The records under `docs/records/` and the code owner file `docs/CODEOWNERS`, and the planning files of BMad under `_bmad/` and `_bmad-output/`.
- The pull-request template under `.github/`.
- At the root: `LICENSE` (MIT, for code), `LICENSE-CC-BY-4.0` (for prose), `README.md`, `CITATION.cff`, `.gitignore` and `.gitattributes`.

Everything else stays local: `.workspace/`, and under `.claude/` the personal files `settings.local.json`, `maintainer-settings.local.json`, `worktrees/` and `node_modules/`, the agent files of an A/B arm `agents/ab-arm-*` and the local agent `agents/design-text-designer.md`, which `.gitignore` names.

The split is by purpose, not by file type. What publishes is what a person installs, what the skill uses at review time, the eval suite that shows how the skill is measured, and the setup and records that the team works with. What stays local describes 1 machine or 1 person, or names a private project. The printed book is published, so a quote of the book is never a reason to keep a file private.

No binary, such as the jar of a build wrapper, enters the tracked tree; the eval harness puts a cached build tool on the PATH.

The `.gitignore` denies by default at the root: `/*` ignores every entry at the repository root, and 1 `!` line per entry re-includes the published set by name. So a new published file at the root needs its `!` line, and a private file at the root needs nothing. Under `/plugins/`, `/.claude/`, `/.claude-plugin/`, `/.github/`, `/docs/`, `/_bmad/` and `/_bmad-output/` the rule runs the other way, because a `!` line re-includes each of them whole: a new file there is tracked at once and published by the next push. The guard of new plugin files asks before the Write tool creates a new file under `plugins/` that matches no shipped form of `shipped` in `.claude/maintainer-settings.json`; it does not see a file that a shell command copies there.
