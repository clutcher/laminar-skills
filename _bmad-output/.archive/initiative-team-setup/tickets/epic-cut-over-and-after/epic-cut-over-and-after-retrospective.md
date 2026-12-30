---
epic: epic-cut-over-and-after
date: 2026-12-09
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospective: the cut-over lands on main

## Epic summary

- Epic: [epic-cut-over-and-after](epic-cut-over-and-after.md), the 3rd and last epic of the initiative [initiative-team-setup](../../initiative-team-setup.md).
- Tickets, in build order, each with the status `done` and the state `done`: 3.1 [Land the team-setup branch on main](tickets/story-land-the-team-setup-branch-on-main.md), 3.2 [Push the cut-over and record it by command](tickets/story-push-the-cut-over-and-record-it-by-command.md), 3.3 [Remove the old maintainer tooling after the cut-over](tickets/story-remove-the-old-maintainer-tooling-after-the-cut-over.md).
- Tickets still at `built`: none. Unfinished tickets: none. The status `done` of all 3 tickets and their closing notes stand in the working tree and are not committed yet.
- Trace: `tickets.py trace` reports the epic clean. The epic declares no REQ, INV or OKR id.
- Plan ranges: the plans are stubs with no `baseline_revision`. Ticket 3.1 and 3.2 own the landing itself: pull request 6, 11 commits, `782b4452~1..558dde5b`, landed by a rebase merge with no merge commit. Ticket 3.3 has no commit yet: its tracked changes, in `.claude/maintainer-settings.json`, `.claude/skills/run-checklist/scripts/checks/bannedStrings.mjs` and 4 test files, stand uncommitted in the working tree.
- Evidence read: the epic file, the 3 story files and plans, `tickets.toml`, the uncommitted diff of the ticket tree against 558dde5b, `git log` of the range, the entries D371, D374, D377, D407 and D420 of [the decisions record](../../../../../docs/records/decisions.md), the entries D393 and D396 and the rulings of 2026-12-09 in the local decisions log `.workspace/decisions.md`, the heading of `.workspace/reports/2026-12-09-final-review.md`, and the [retrospective of the 2nd epic](../epic-a-tree-ready-to-publish/epic-a-tree-ready-to-publish-retrospective.md).
- Evidence missing: no session log; no run folder in the epic folder.

## Findings

### Spec-to-implementation reconciliation

- **F1, the cut-over record of ticket 3.2 names a person.** Record (d) quotes the whole output of `gh pr view 6`, with the login and the full name of the person who merged the pull request. A tracked ticket names no person, by `.claude/rules/decider.md`, section 4, and the privacy rule of `_bmad/custom/rules.toml`. The note is not committed yet. Disposition: fix now, before the commit: keep `reviewDecision` and `state`, and write "merged by the maintainer" in place of the `mergedBy` object.
- **F2, the 1-week wait of ticket 3.3 ended with no recorded ruling.** The ticket carried "blocked by ticket 3.2 and 1 week on main" from the triage hint, and the plan carried the blocked reason "Waits on the landing of the cut-over and 1 week of the new setup running cleanly on main". The local entries D393 and D396 set that week. The ruling "D371 changed" of 2026-12-09 removed only the wait on the end of the one-shot work. The tooling was then deleted on the day of the landing. The published D371 never held the week, so no published rule was broken, but the change of the ticket rests on no recorded ruling. Disposition: accept, because a backup that matches under `diff -r` exists. Prevention: `.claude/rules/decider.md`, section 4: the ruling that lifts a condition of a ticket is written first.
- **F3, ticket 3.3 is done before its tracked change is committed, and its check has no output.** The Verify line asks that "the checks of the new setup pass". The closing note lists what was removed and changed, but quotes no checklist run. The tracked part of the change is still uncommitted. Disposition: fix now: the main session runs the checklist and commits the change with the status change of the ticket.
- **F4, the first pull request was read after its merge, so "blocked before any review" is not shown.** The Verify line of 3.2, from D374, asks that the first pull request "reads review required and blocked before any review". Record (d) read `reviewDecision` `REVIEW_REQUIRED` and `state` `MERGED`, after the admin bypass. The ruleset of `main` requires the review of the code owner, by D420, so the blocked state follows from the setting, but no command read it. D374 still stands as OPEN / fix owed. Disposition: accept as a recorded gap; the next pull request of another person can show it. Prevention: a check that must happen before an act is run before the act, and the ticket says so in its next step.

### Pattern divergence

- **F5, the landed set is the reviewed set plus 2 commits.** The final review read `origin/main..main (9 commits)`, which ends at 0691e10b. Pull request 6 landed 11 commits: 8b470e68, a change of shipped prose by D425 with its wording-test record, and 558dde5b, the move to 0.79.1, came after the review. Both are covered by the $0 publish checks of record (a), which report `TOTAL 11 commits, 11 PASS` and no match of the excluded content. Disposition: accept; the Verify line of 3.1, "`git ls-files` equals the reviewed set", holds for the publish checks and not for the Opus read.
- **F6, the order of the epics did not hold in time.** Epic 2 and epic 3 each wait on the previous epic by `after`. Ticket 1.2 of the 1st epic closed after the landing: both of its scratch-clone runs cite HEAD 558dde5b. The epic files carry no status, so the gate of an epic never blocked a ticket. Disposition: accept. Prevention: the Product Owner closes each epic after its retrospective, so the gate has a state to read.

### Aggregate views

- Architecture delta, duplication map and size growth: this epic adds no code of its own. Its changes are the landing of the range that the 2 earlier retrospectives read, the deletion of an ignored folder, and 1 entry of the settings with its tests.
- Spec reconciliation of the initiative: the initiative's `Done when` asks that "the cut-over record holds the output of each check". Record (a) to (d) of ticket 3.2 hold the command and the output of each check of D374, with the gap of F4.

### Diff-scope review

- Narrowed. `bmad-review` did not run. The tracked change of 3.3 is small, and the main session reviews it before its commit; the landed range was reviewed by ticket 2.6.

## Behavior verification

- `git grep` on 558dde5b finds `.workspace/maintainer.json` in `scopes.bannedStringsDefinedIn`, in the transitional comment of `bannedStrings.mjs` and in test fixtures, and `.workspace/tools/` in test fixtures. A search of the working tree, with `.workspace/` left out, finds the 2 paths only in the notes of ticket 3.3. So "no check, hook or record names a removed path" holds in the working tree and not yet on `main`.
- `node .claude/skills/set-up-clone/scripts/check-hooks.mjs` printed that the 4 hook commands resolve and the git guard denies its fixed inputs, which includes a push to `main`.
- `tickets.py status` of the 0.80.0 release epic shows no blocked reason on tickets 2.10 to 2.21, so the block that 3.3 clears is gone.
- `.gitignore` holds `/.claude/agents/design-text-designer.md`, and `git ls-files` lists no file of that name, so the designer agent stays untracked, as 3.1 asks.

## Previous-retro follow-through

The [retrospective of the 2nd epic](../epic-a-tree-ready-to-publish/epic-a-tree-ready-to-publish-retrospective.md) was written on the same day, so no action item had time to land:

- Action 1, bring ticket 2.8 to D413; owner the Product Owner: not landed; the story still says 200 entries or 150 KB.
- Action 2, record the settings checklist and the `gh` setup in ticket 2.4; owner the Product Owner: not landed.
- Action 3, recheck the deferred findings of the final review; owner the Product Owner and the main session: no evidence found; no backlog ticket names it.
- Action 4, list each finding of a report with its disposition; owner a decider: not landed.
- Action 5, let the consistency read also read the done tickets that a ruling changed; owner a decider: not landed.
- Action 6, inspect `workflow-fake-run.mjs` and `decisions.py` for a split; owner the Product Owner: no evidence found.
- Action 7, drop the stale line on D424 from the local decisions log; owner the main session: not landed; the line still stands.

## Action items

1. **Remove the name and the login of the person from record (d) of ticket 3.2 before the commit.** Owner: the main session briefs a subagent. Where: the ticket of 3.2. Fix now, for F1.
2. **Run the checklist, quote its result in ticket 3.3, and commit the tracked change of 3.3.** Owner: the main session. Where: the ticket of 3.3 and the commit of `.claude/maintainer-settings.json`, `bannedStrings.mjs` and the 4 tests. Fix now, for F3.
3. **Record why ticket 3.3 did not wait 1 week on `main`.** Owner: a decider writes the line, and the Product Owner adds it to the ticket. Where: the decisions record, or the ticket of 3.3 where the reason is no rule in force. Proposed for F2.
4. **Rule whether D374 and D377 stay OPEN / fix owed.** Owner: a decider. Where: the decisions record, after the records work of the current branch lands. Proposed for F4 and the open question of the 2nd epic.
5. **Read the blocked state of the next pull request of a teammate before its review, and add it to the cut-over record.** Owner: the Product Owner files it. Where: a backlog ticket. Deferred, for F4.

## Decision records

- No decision passes the test of a decision record: the plans hold no frozen block, Design Notes or Implementation Notes, and the decisions of the cut-over, D371, D374, D377 and D420, already stand in the decisions record. Nothing was written.

## Acceptance verdict

- Verdict: **accepted-with-open-items**, on declared criteria, rendered with no human decision.
- The `Done when` of the epic: every ticket is done. The team-setup branch landed on `main` at 558dde5b by a rebase merge. The push is recorded, in record (a) to (d) of ticket 3.2. The old tooling is removed: `.workspace/tools/` and `.workspace/maintainer.json` are deleted after a backup, and the tracked references to them are gone in the working tree.
- Open items: F1 and F3 must be fixed before the commit of the ticket tree (actions 1 and 2); F2 and F4 wait on a decider (actions 3 and 4).

## Open questions

- Was the 1-week wait of ticket 3.3 dropped on purpose? A yes needs only the line of action 3; a no means the delete ran early, although the backup makes it reversible.
- Does the gap of F4 keep D374 open, or does the setting of the ruleset by D420 close it?

## Assumptions

- The run was headless. The epic reference `epic-cut-over-and-after` resolved to the folder `_bmad-output/.archive/initiative-team-setup/tickets/epic-cut-over-and-after/` by `tickets.py status` of the initiative.
- `pending_tickets` was empty; every ticket is `done` in the working tree.
- The verdict accepted-with-open-items is a machine verdict, with no human decision. F1 and F3 are weighed as open items, not as blocking findings, because the main session fixes both before the commit.
- The 9 commits of the final review are taken to end at 0691e10b, from the count in the heading of the report and the order of the commits.
- Each action item is proposed, not applied, and no backlog ticket was created. No decision record was proposed.

## Next step

This is the last open epic of the initiative, and the retrospective of each of its 3 epics is now done. The Product Owner closes this epic and the initiative, with the yes of the person who runs the session, and then gives the archive steps. This retrospective moves no folder.
