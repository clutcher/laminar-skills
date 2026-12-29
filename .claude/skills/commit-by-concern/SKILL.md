---
name: commit-by-concern
description: "Commits the finished work of a session in this repository by concern: it finds for each changed file the unpushed commit that the change repairs, stages the files of 1 concern, folds a fix into its own commit as a fixup, and folds the fixups before a push. Use when work is ready to commit, when several subagents left changes in 1 working tree, when you need the target of a fixup, or when the fixups of a branch are folded before its pull request."
---

# Commit the work by concern

Contents: 1. Before the first commit · 2. Find the target of each change · 3. Commit 1 concern · 4. Fold the fixups

Only the main session runs this skill, because a subagent never writes to git. The rules stand in `AGENTS.md`, *Commits and pull requests*; this skill gives their order and the script that finds the targets.

## 1. Before the first commit

- Read `git status --short` and the reports of the subagents that worked. Leave out each file that another agent or another session still edits, because a commit of half a change must be repaired later.
- Run the checks of a commit by `AGENTS.md`, *The checklist*. The commit gate reads every file of the working tree, staged or not, so a defect in the unfinished work of another agent also stops the commit: wait for the end of that work.

## 2. Find the target of each change

Run from the root of the repository, or of the worktree with `--root <worktree>`:

```bash
node .claude/skills/commit-by-concern/scripts/find-fixup-targets.mjs --base origin/main
```

The script only reads git. It asks `git blame` which commit holds the lines that each file changed, and prints 4 groups:

| Group | What it means | What you do |
|---|---|---|
| `FIXUP` | every changed line belongs to 1 unpushed commit | make a fixup of the named commit, where the change repairs that concern |
| `NEW COMMIT` | no unpushed commit holds the changed lines | make a new commit, or a fixup where the change completes an unpushed concern |
| `BY HAND` | the lines belong to several commits | read the diff; commit the whole file with the concern of its main change |
| `NEW FILE` | git does not track the file | commit it with the concern that needs it |

The groups are advice from the lines and not from the meaning: a new feature that edits a line of an unpushed commit is still a new commit.

## 3. Commit 1 concern

1. Stage the files by their full paths, never with `git add -A` or a folder that another agent edits, and read `git diff --cached --stat`.
2. Commit in a call of its own, because the commit gate refuses a call that stages and commits: `git commit --fixup=<commit>` for a repair, or `git commit -m "<type>(<scope>): <what changed>"` with a title of at most 100 characters.
3. Read `git log --oneline -1` and `git status --short`, and go on with the next concern.

## 4. Fold the fixups

Fold once, before the push and before the pull request, never after each fixup, because every fold writes new hashes and the notes that name the old hashes then point to nothing.

1. Check that no other session works on the branch and that the working tree is clean.
2. Write down `git rev-parse HEAD` and `git rev-parse HEAD^{tree}`.
3. Run `GIT_SEQUENCE_EDITOR=true git rebase --interactive --autosquash origin/main`. Once the branch itself is pushed, write `origin/<branch>` in place of `origin/main`, here and as the `--base` of the script, because a pushed commit is never rewritten.
4. Run `git rev-parse HEAD^{tree}` again. The 2 trees must be equal, because a fold changes the history and never the files.
5. Run the full checklist before the push, by `AGENTS.md`, *The checklist*. A clean run on the same content before the fold stays valid.
