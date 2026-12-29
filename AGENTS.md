# Working in this repository

- This repository is public: everything git tracks publishes on the next push, and a push cannot be taken back, because the remote keeps history.
- It holds the plugin laminar, which builds on the book *Laminar Software Design*, and the maintainer setup of the team that works on it: the rules, the maintainer skills, the hooks, the maintainer settings and the records.

## Roles

- The maintainer owns this repository and its GitHub setup, and decides each question that a decider brings to a person.
- A reviewer is the teammate who approves a pull request. Every change reaches `main` by a pull request with the approving review of the code owner, who is the maintainer, by `docs/CODEOWNERS`. The pull request of the maintainer lands by the admin bypass of the ruleset, because GitHub lets no author approve their own pull request.
- A decider rules on the day-to-day questions of a track in the place of the maintainer, by `.claude/rules/decider.md`.
- The book's author decides the book and every rule that is narrower than the book, by `.claude/rules/authority.md`.
- The person who runs a session pays for its runs, gives the go for them by `.claude/rules/session-work.md`, section 3, and answers its permission prompts.

## Start

- A new clone or a new worktree needs the setup, which the person who runs the session starts with `/set-up-clone`; the skill `set-up-clone` lists every step of a clone.
- Start the work from its ticket and the backlog of BMad, and read the decisions record second; read both before you propose a design, because they hold what was ruled and set aside, with what reopens it.

## Commits and pull requests

- Commit each finished piece of work once its checks are clean, by *The checklist*, with 1 concern per commit in its final state, so each commit can be read and reverted alone. The title follows Conventional Commits, and a body says only why; the commit gate checks the rest of the form.
- Fold a fix of your own commit that is not pushed into that commit, whichever of your unpushed commits it is, with no approval. Split or rewrite an existing commit only after the person who runs the session approves, only where it is your own and not pushed, and never a commit of another person. Once a commit is pushed, add a new commit.
- Every commit of a pull request lands on `main` as it stands, with no merge commit and no squash. Where a pull request cannot land because `main` moved, create a new branch from `main`, cherry-pick the commits onto it, open a new pull request and close the old one with a link to the new one; a pushed branch is never rebased in place.
- A landed pull request holds new commits on `origin/main`, so local `main` then differs from it. After `git fetch origin`, bring local `main` back with `git switch -C main origin/main`, which the git guard allows only where every local commit of `main` has an equal change on `origin/main`, and start each new branch after that.
- Prepare a release with the skill `prepare-release` before its pull request: it runs every check of a release in order and ends with 1 page for the person who runs the session.
- Never discard uncommitted work and never rewrite pushed history. The git guard of the skill `hook-scripts` blocks each form and says why, and the rule holds also where the guard cannot see, such as git inside a script, an alias or a command built from a variable.
- Only the main session writes to git, and a push runs only on the yes of the person who runs the session, in the permission prompt of the session that pushes.
- Before it asks on a push, the git guard checks that the full checklist ran clean on the content that is pushed, by *The checklist*, and runs the publish check of the skill `check-before-push`. Run the same publish check before you open a pull request.
- Parallel tracks run in their own worktrees outside this folder, by the skill `run-parallel-track`.

## What publishes

- `git ls-files` lists the public set, and the skill `check-before-push` says what belongs in it.
- Under `plugins/`, `.claude/`, `.claude-plugin/`, `.github/`, `docs/`, `_bmad/` and `_bmad-output/` a new file is tracked at once and publishes on the next push. Write every report, brief, analysis and scratch file under `.workspace/`, never at the repository root and never under these folders. The agent files of an A/B arm, `.claude/agents/ab-arm-*`, which `.gitignore` ignores by name, are the 1 exception, because Claude Code finds a project agent type only under `.claude/agents/`.
- Nothing under git protects `.workspace/`, so keep your own backup of it outside both trees, and refresh it before a large delete.
- A tracked file never names a private project, by `.claude/rules/projects.md`.

## The book

- The book is the sole authority for every rule of the skill. Never edit the book from here, and never copy its manuscript files into this repository; where a book word should change, write a note for the book project, which the book's author decides.

## Subagents, plans and records

- Subagents make the changes, each on the model of its kind of work, by `.claude/rules/session-work.md`, section 1.
- An analysis of work to plan goes to the Analyst of BMad (`bmad-method:bmad-agent-analyst`), and an issue on GitHub is imported into the backlog of BMad, while a ticket of BMad is never pushed to GitHub.
- Plan and track the work with BMad, and keep its defaults: add no status, field, structure or step of your own. Adjust BMad only in `_bmad/custom/`, with the skill `bmad-core-tools:bmad-customize`, after a ruling in the decisions record. Never install `bmad-loop`, because it adds hooks and runs commits and merges with no person present.
- The rulings stand in `docs/records/decisions.md`; run `match` of its reader, by the skill `run-checklist`, before you raise a finding or a proposal again.
- The records and the planning files of BMad are never a source of rules: a rule in force stands in this file, in a rules file, in a skill or in a shipped file.

## Repeated work

- Work that you do by hand a second time, such as a brief, a check, a script run or an agent prompt, becomes part of a maintainer skill under `.claude/skills/` before the third time; where a BMad skill does the work, the change goes into its customization under `_bmad/custom/`. Work that a maintainer skill covers runs through its commands and scripts, so every result can be made again from the repository.
- Before the pull request of each track, and after a round of work that needed a script made by hand, run the retrospective of BMad (`bmad-method:bmad-retrospective`) on that work: it proposes what a maintainer skill must gain, change or lose, and a person sees a new skill before it is made.
- A rule that a review finds, such as a defect of 1 eval case, 1 agent body or 1 record, goes first into the skill or the check that guards its kind, and then every file of that kind is fixed by it, never only the 1 file by hand.
- A new word gets its row in `.claude/skills/run-checklist/data/vocabulary.md` before any shipped file uses it.

## The checklist

- While you make a change, run the tests of what it changes, and before a commit run the rules checks over all files, `node .claude/skills/run-checklist/scripts/check.mjs --all`, which take seconds. The commit gate runs the same rules checks and refuses the commit where they find a defect. No commit needs the full checklist, because a commit that is not pushed can still be folded, so a fault found before the push is repaired in the commit that made it.
- Before a push, commit everything, run the full checklist once, `node .claude/skills/run-checklist/scripts/checklist.mjs`, from the root of the checkout that pushes, in the background, because it takes about 3 to 4 minutes, and read its digest by the skill `run-checklist`, section 3, never only its exit status. The git guard denies a push where no clean run is recorded for exactly the content that is pushed. A fold that keeps the content keeps the record valid.
- A subagent runs the rules checks and the tests of what it changed as its last checks, and never the full checklist, unless its brief is the run of the checklist itself.

<!-- bmad:context -->
<!-- Verified 2026-12-09 against 6f54b405. Managed by bmad-project-context; edits inside this block are replaced on refresh. Keep anything you want preserved outside the markers. -->

## BMad context

The plugin laminar and its maintainer setup, in Node 22 or later, Python 3 and `uv`. The plans of BMad stand in `_bmad-output/`: 1 folder per initiative with its tickets, and the backlog in `_bmad-output/backlog/`. The customization of BMad for this repository stands in `_bmad/custom/rules.toml`.

## Running and verifying

- Run a script under `_bmad/scripts/` or `_bmad/method/scripts/` with `uv run`, such as `uv run _bmad/scripts/resolve_config.py`, because it needs Python 3.11 or later, and `uv` provides it.
- Use Claude Code 2.1.277 or later, because an older Claude Code does not read this file by default; the setup checks it.

<!-- /bmad:context -->
