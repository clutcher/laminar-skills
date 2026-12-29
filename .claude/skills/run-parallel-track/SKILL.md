---
name: run-parallel-track
description: "Runs a track of work of this repository in its own git worktree beside other tracks, from the start of the worktree to the landing of its pull request and the removal of the worktree and its branch. Use when you start a parallel track in its own worktree, brief a subagent that works in one, land its branch, or remove it."
---

# A parallel track in its own worktree

Contents: 1. Start a track · 2. Work in the worktree · 3. Land and remove

The main session may run several tracks of work at once, each in its own git worktree, so tracks never edit the same working tree.

## 1. Start a track

- The main session creates each worktree outside this repository, such as in a folder beside it, `<repository folder>-wt/<branch>`, with 1 branch per track, branched from `main`.
- `AGENTS.md` and `.claude/` come with the checkout of the branch. The person who runs the session runs `/set-up-clone` in the new worktree for its own node packages.
- The local settings and the project folders are read from the main worktree, so every worktree sees the same book and the same projects.
- Never link `.workspace/` of another worktree into a worktree, because the checklist stamp describes 1 working tree.

## 2. Work in the worktree

- A subagent of a track edits only inside the worktree of its track.
- Before a rename or another change of the same words across the whole repository, the main session brings the branch up to date with `main`, because such a change on an old base conflicts with every change that `main` made to the same lines. It runs `git fetch origin` first. It then rebases a branch that is not pushed onto `origin/main`, once the person who runs the session approves, because a rebase rewrites the commits of the branch. It never rebases a pushed branch in place, but creates a new branch from `origin/main` and cherry-picks the commits onto it, by `AGENTS.md`, *Commits and pull requests*.
- It writes the text of a ruling and each new row of the vocabulary into its report, and the main session adds them.
- Workflows and subagents that run side by side stay within the spending limits of `.claude/rules/session-work.md`, section 3.

## 3. Land and remove

- The main session commits on the branch of the worktree, pushes the branch and opens its pull request, by `AGENTS.md`, *Commits and pull requests*.
- Once the pull request of a branch lands and `git status --porcelain` in the worktree prints nothing, the main session removes the worktree with `git worktree remove`, also with `--force`, and then deletes its branch with `git branch -D`, because git does not see a branch as merged after its commits land on `main` as new commits. Write each branch name out. The git guard refuses the remove of a worktree with uncommitted work and the delete of `main`.
- A landed pull request holds new commits on `origin/main`, so local `main` then differs from it. After `git fetch origin`, the main session brings local `main` back with `git switch -C main origin/main`, which the git guard allows only where every local commit of `main` has an equal change on `origin/main`, and branches each new track from `main` after that.
