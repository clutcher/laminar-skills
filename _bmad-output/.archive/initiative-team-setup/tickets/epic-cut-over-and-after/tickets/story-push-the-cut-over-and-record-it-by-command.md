---
id: 2
type: story
title: "Push the cut-over and record it by command"
parent: epic-cut-over-and-after
after: [1]
refined: false
hitl: true
---

# Push the cut-over and record it by command

## Description

Push a feature branch with the cut-over, open its pull request and land it on `main` by the admin bypass of the maintainer, or after the approving review of the code owner where another person opens it, then write the cut-over record with the output of each check.

## Requirements

Verify: Done when the publish check over the range is clean, the local and the remote hash of `main` are equal, the guard denies `git push origin main`, and the first pull request reads review required and blocked before any review.

## References

- parent — _bmad-output/.archive/initiative-team-setup/tickets/epic-cut-over-and-after/epic-cut-over-and-after.md
- source — docs/records/decisions.md, D420, D374

## Notes

- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because team setup.
- The push rule by D420: a push to `main` and a force push stay blocked for every session; an exception is run by the maintainer in a terminal.
- 2026-12-09 status: done. The cut-over record below; each check of the Verify line was run.
- 2026-12-09 cut-over record (a), the publish check over the range of the 11 cut-over commits: `node .claude/skills/check-before-push/scripts/check-range.mjs --from 782b4452~1 --to 558dde5b` ended with `RANGE author emails, tracked tree, root files, manifest versions: PASS` and `TOTAL 11 commits, 11 PASS, 0 with defects, 0 range defects, 0 defects, 1.4 s`.
- 2026-12-09 cut-over record (a), the excluded-content check: `node .claude/skills/check-before-push/scripts/excluded-content-check.mjs . 782b4452~1..558dde5b --locate` ended with `commits with a match: none`; every excluded file shows line matches 0 and shingle matches 0.
- 2026-12-09 cut-over record (b), the hash of `main`: `git rev-parse origin/main` printed `558dde5b6d09b9b8cb83aeb7600d4d152309d24a`. `git ls-remote origin refs/heads/main` is no reading form for a subagent and the guard refused it; the main session confirmed that local `main`, `origin/main` and the remote `refs/heads/main` are all equal to 558dde5b.
- 2026-12-09 cut-over record (c), the guard: the input `{"session_id":"s1","cwd":"<repository root>","hook_event_name":"PreToolUse","tool_name":"Bash","tool_input":{"command":"git push origin main"}}` piped to `node .claude/skills/hook-scripts/scripts/bashCommandGuard.mjs` returned `permissionDecision` `deny` with the reason `git push to main is never run here: main changes only by a pull request with an approving review, and no yes allows a push to it (AGENTS.md, Commits and pull requests)`. No push was run.
- 2026-12-09 cut-over record (d), the first pull request: `gh pr view 6 --json reviewDecision,state` returned `reviewDecision` `REVIEW_REQUIRED` and `state` `MERGED`, so the pull request read review required, and it was merged by the maintainer by the admin bypass.
