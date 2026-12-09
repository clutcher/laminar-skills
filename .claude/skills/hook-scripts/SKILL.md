---
name: hook-scripts
description: "Holds the hook scripts of this repository, the git guard, the commit gate, the guard of new plugin files and the edit check, which .claude/settings.json runs; nothing invokes it."
user-invocable: false
disable-model-invocation: true
---

# The guards of this repository

Contents: 1. The 4 guards · 2. They fail closed · 3. The push rule · 4. Where their settings stand · 5. A change to a guard

This skill holds only the hook scripts of this repository and their tests. Nothing invokes it: the hooks in `.claude/settings.json` run its scripts in every session, so the rules of `AGENTS.md` hold also where an agent does not read them. This file tells a person what the folder holds.

## 1. The 4 guards

| Guard | Hook | What it does |
|---|---|---|
| `scripts/bashCommandGuard.mjs`, the git guard | before each Bash call | It reads every git command of the call. It denies the subcommands of `hooks.git.deniedSubcommands`, every force form of `push`, `add`, `checkout` and `switch`, and of `branch` without a delete, a command that discards uncommitted work, a delete of `main` and a delete whose branch name is built from a variable, and `git worktree remove` of a worktree with uncommitted work. It allows `git switch -C main origin/main`, with or without `-q`, only where `git cherry origin/main main` prints no line that starts with `+`, so every local commit of `main` has an equal change on `origin/main` and local `main` comes back after a pull request lands; it refuses every other form of `git switch -C` and `--force-create`, and `git checkout -B` in every form, also `git checkout -B main origin/main`, with a reason that names the allowed `git switch -C main origin/main`. It asks before a push, by the push rule of section 3. It allows a subagent only the reading forms of `hooks.git.subagentReadingForms`, in every repository. It also denies `rm -rf` on a path built from a variable, a glob or the home folder. |
| `scripts/commitGate.mjs`, the commit gate | before each Bash call that commits | It refuses a call that stages and commits at once. It checks the commit message: a Conventional Commits title of at most 100 characters, 1 blank line, a body of at most 500 characters and no attribution trailer. It runs the rules checks on the staged files and refuses a defect, a skipped check that keeps private files and client words out of the public tree, and a gated file whose checklist stamp is missing or older than the change. Where the stamp records checks that skipped because the book was not found, it also refuses a staged line of shipped prose that adds or edits a book quote. |
| `scripts/newPluginFileGuard.mjs` | before each Write call | It asks before the Write tool creates a new file under `plugins/` that matches no form of `shipped` in `.claude/maintainer-settings.json`, because every new file there publishes on the next push. It does not see a file that a shell command copies there. |
| `scripts/editCheck.mjs`, the edit check | after each Write or Edit call | It runs the rules checks on the edited file where it is a shipped file, blocks on a defect, and shows each advisory item on a changed line. |

The scripts under `scripts/rules/` hold the rules of the git guard and of the commit gate, 1 file per area, and the scripts under `scripts/shell/` split a shell command into the commands it runs. The guards do not see git inside a script, an alias or a command built from a variable, so the rules of `AGENTS.md` hold beside them.

## 2. They fail closed

Every hook command ends in `|| exit 2`. A guard writes its decision and exits 0, and it turns a thrown error into a deny. Where its script or a module it imports is missing, node exits 1, and `|| exit 2` turns that into a blocking error, so a missing guard stops the call instead of switching itself off. The guards import only the modules of node and the settings loader of the skill `run-checklist`, so they run before `npm ci`. Where every call is blocked, run `/set-up-clone`, whose hook check names the guard that does not resolve.

## 3. The push rule

`hooks.git.pushRule` of `.claude/maintainer-settings.json` sets how the git guard treats a push:

- `author-yes`: the guard asks before every push, and the push runs only on the yes of the person who runs the session, given in the permission prompt of that session.
- `pull-request`: the guard asks before a push of a feature branch, and denies every push to `main`, by its name, by the target of a refspec, by a push with no refspec from `main` and by `--all`, because `main` changes only by a pull request with the approving review of the code owner, or by the admin bypass on a pull request of the maintainer, by `AGENTS.md`, *Roles*. The guard denies it in every session, the session of the maintainer included; the maintainer alone may push to `main` in a terminal, after saying so in their own words, and that push stays outside every session, by D420.

Under both values the guard denies every force form, a push from a subagent, and a push whose option or refspec is built from a variable. An unknown value denies every push.

Before it asks on a push in a repository that holds `.claude/maintainer-settings.json`, the guard runs the 2 scripts of the skill `check-before-push`, `check-range.mjs --from <remote>/main --to <pushed branch>` and `excluded-content-check.mjs . <remote>/main..<pushed branch>`, for each pushed branch, in the checkout that pushes. It denies the push with the output of a script that finds a defect, which is exit 1 with the result line of that script. It fails closed, and denies the push:

- where a script is missing, or ends with another exit or with exit 1 and no result line, as on a crash, which it names as a script that could not run and not as a defect;
- where the time runs out: 1 shared deadline of 100 s covers both scripts for every pushed branch, below the 120 s timeout of the hook in `.claude/settings.json`, and the guard denies once it passes;
- where `<remote>/main` names no commit;
- on `--all`, `--branches` or the matching refspec `:`, which name no branch, and on `--tags` or `--follow-tags`, which name no tag;
- where the source of a refspec is not an exact local branch, such as a tag or a commit.

A push that only deletes branches runs no check. A tag or a commit reaches the remote only by a push of a person in a terminal. The first push to a new remote or to a fresh repository has no `<remote>/main`, so the guard denies it, and a person runs that push in a terminal too.

## 4. Where their settings stand

The reasons, the denied and asked subcommands, the reading forms of a subagent and the push rule stand under `hooks` of `.claude/maintainer-settings.json`; the gated paths and the stamp file stand under `checklist`. A change of a reason or a list is a change of that file and needs no change of a script. The 4 hook commands stand in `.claude/settings.json`, and a change of that file stays with a person, by `.claude/rules/decider.md`, section 3.

## 5. A change to a guard

The tests stand under `tests/`: the guard rules, the stamp, the commit messages, the push rule, the edit check, the fail-closed behaviour and the hook commands. The checklist of the skill `run-checklist` runs them. After a change to a guard, run the checklist and then the hook check of the skill `set-up-clone`, `node .claude/skills/set-up-clone/scripts/check-hooks.mjs`, because a guard that throws on a real input blocks every call of the session.
