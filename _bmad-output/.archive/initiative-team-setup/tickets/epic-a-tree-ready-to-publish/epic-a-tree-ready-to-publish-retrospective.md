---
epic: epic-a-tree-ready-to-publish
date: 2026-12-09
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospective: the tree of the cut-over is ready to publish

## Epic summary

- Epic: [epic-a-tree-ready-to-publish](epic-a-tree-ready-to-publish.md), the 2nd epic of the initiative [initiative-team-setup](../../initiative-team-setup.md).
- Tickets, in build order, each with the status `done` and the state `done`: 2.1 [Check the links of the published records](tickets/story-check-the-links-of-the-published-records.md), 2.2 [Rule the scope of the words check](tickets/story-rule-the-scope-of-the-words-check-over-the-newly-published-t.md), 2.3 [Read the rewritten rules and records for consistency](tickets/story-read-the-rewritten-rules-and-records-for-consistency.md), 2.4 [Prepare the GitHub settings checklist and the pull-request template](tickets/story-prepare-the-github-settings-checklist-and-the-pull-request-t.md), 2.5 [Test a fresh clone as a teammate](tickets/story-test-a-fresh-clone-as-a-teammate.md), 2.6 [Review the whole tree to be published](tickets/story-review-the-whole-tree-to-be-published.md), 2.7 [Shrink the glossary slice](tickets/story-shrink-the-glossary-slice-to-the-term-its-definition-and-its.md), 2.8 [Clean the decisions record and its archive, and add the caps](tickets/story-clean-the-decisions-record-and-its-archive-and-add-the-caps.md), 2.9 [Slim CLAUDE.md and the 2 always-loaded rules files](tickets/story-slim-claude-md-and-the-2-always-loaded-rules-files-fix-their.md), 2.10 [Rename the maintainer skills](tickets/story-rename-the-maintainer-skills-by-their-name-field.md), 2.11 [Turn the 3 reviews into skill procedures](tickets/story-turn-the-publish-readiness-glossary-and-records-reviews-into.md), 2.12 [Fix the public-fitness findings](tickets/story-fix-the-public-fitness-findings-of-the-2-publish-reviews-bef.md), 2.13 [Move the instructions into AGENTS.md alone](tickets/story-move-the-instructions-into-agents-md-alone.md).
- Tickets still at `built`: none. Unfinished tickets: none.
- Trace: `tickets.py trace` reports the epic clean. The epic declares no REQ, INV or OKR id. 1 plan link is flagged `legacy_done`: the plan of 2.4 holds its closing note in the plan file, below the frontmatter, and not in the story file.
- Plan ranges: every plan is a stub with no `baseline_revision`, so the range is the same as for the 1st epic: the 11 commits of pull request 6, `782b4452~1..558dde5b`. Tickets 2.7, 2.8, 2.9, 2.10, 2.12 and 2.13 have no closing note at all; their Verify lines are checked here against `main` at 558dde5b where a $0 read can check them.
- Evidence read: the epic file, the 13 story files and plans, `tickets.toml`, the reports `.workspace/reports/2026-12-09-final-review.md`, `2026-12-09-claude-md-review.md`, `2026-12-09-publish-review-claude.md`, `2026-12-09-publish-review-bmad.md`, `2026-12-09-glossary-slice-review.md`, `2026-12-09-decisions-review-*.md` and `2026-12-09-records-review-*.md` (local reports, by their headings and verdicts), the 2 consistency reports under `.workspace/reports/consistency/2026-12-09/`, [the decisions record](../../../../../docs/records/decisions.md), the local decisions log `.workspace/decisions.md`, and the [retrospective of the 1st epic](../epic-bmad-in-the-repository/epic-bmad-in-the-repository-retrospective.md).
- Evidence missing: no session log; no run folder in the epic folder; the glossary of the book is not read, so the Verify line of 2.7 that the builder writes the same slice again is not rerun.

## Findings

### Spec-to-implementation reconciliation

- **F1, the description of ticket 2.8 states caps that the record no longer holds.** The story says "at most 200 entries or 150 KB". D413 now says "capped at 100 entries" and "no size cap in KB". The final review read the old cap: "196 of 150 advisory, cap 200". The branch of this retrospective, `records-cap-100`, brings the record to the new cap now, in uncommitted work. Disposition: spec reconciliation, fix now. Prevention: `.claude/rules/decider.md`, section 4, already asks that a ruling which changes the work of a ticket updates that ticket in the same turn; this ruling did not.
- **F2, ticket 2.4 has no settings checklist as a file, and REQ-08 has no evidence.** REQ-01 to REQ-05 ask for a checklist that lists 5 settings. No tracked file holds that list; the settings stand in the **Why** of D420 and in the closing note of the plan. The closing note says the live settings were read with `gh` and the maintainer confirmed them, which meets the Verify line. REQ-08 says the session runs no admin command against GitHub; the local decisions log, entry D420, says the GitHub setup was done with `gh` on the maintainer's word. The ticket does not record this deviation. Disposition: accept D420 as the checklist; record the REQ-08 deviation in the ticket. Prevention: a requirement that a ruling overtakes is marked in its ticket in the same turn, by `.claude/rules/decider.md`, section 4.
- **F3, ticket 2.2 closed with REQ-01 not run, by a ruling.** The closing note says D378 keeps the scope of the check `words` and "REQ-01 is not run, because the ruling keeps the scope and needs no count". REQ-02 asked for a ruling "with the defect count as its ground", so the ground changed. Disposition: accept as a recorded deviation, so later retrospectives do not raise it again.
- **F4, the ticket of the whole-tree review says every finding is fixed, and the report deferred several.** The verdict of the final review says "Fix in the next pull request: H3 (decisions.py merged ids), H4 (`--tags`), M1 to M8, and the low items". The closing note of 2.6 says every finding was fixed or rejected. A $0 read of `main` confirms 4 of them: H4, where `PushRules.mjs` treats `--tags` and `--follow-tags` as an unnamed push; M1, where the publish checks share 1 deadline; M2, where `@` is an alias of the current branch; M3, where `check-range.mjs` matches a login as a whole word. H3 and M4 to M8 and the low items were not rechecked. Disposition: defer; the ticket lists no disposition per finding, so a reader cannot tell a fixed finding from a lost one. Prevention: a ticket that fixes the findings of a report lists each finding id with fixed, rejected and its reason, or deferred and its ticket.

### Pattern divergence

- **F5, 6 of the 13 tickets close with no note of their Verify line.** 2.7, 2.8, 2.9, 2.10, 2.12 and 2.13 carry no done note. Checked at $0 on `main`: for 2.10, `git grep` of the old names `laminar-(checklist|publish-check|release|setup|eval-run|wording-test|audit|consistency|guards)` finds nothing, and the timeout of `bashCommandGuard` in `.claude/settings.json` is 120; for 2.13, no `CLAUDE.md` exists, the setup checks Claude Code 2.1.277, and the remaining mentions of `CLAUDE.md` name the instruction file of a project; for 2.9, the dead key `subagents.delegateEveryEdit` is gone. 2.7, 2.8 and 2.12 were not rechecked. Disposition: accept the checked ones; the same lesson as action 4 of the 1st epic.
- **F6, the rulings that the consistency read relied on were fixed in a rules file after the read.** Row M8 of R1 and row M14 of R2 found that `.claude/rules/session-work.md`, section 2, set `TMPDIR` under `.workspace/tmp/`. The local log still holds "Open for the maintainer: D424 conflicts with `.claude/rules/session-work.md`, section 2". On `main`, section 2 now sets `TMPDIR` outside every git working tree, so the conflict is closed and the local line is stale. Disposition: accept; the local log line can go.

### Aggregate views

- Architecture delta: narrowed. No dependency tool ran. The epic builds the maintainer setup as skills under `.claude/skills/`, as D403 asks: 1 settings loader in `run-checklist`, which the hooks, the setup and the publish check import.
- Size growth: by `git_evidence.py`, the largest own scripts of the range are `.claude/skills/run-checklist/scripts/fake-run/workflow-fake-run.mjs`, now 3357 lines, and `.claude/skills/run-checklist/scripts/decisions/decisions.py`, now 1124 lines. The 1st came whole from the old tooling. The 2nd grew in this epic with the commands of ticket 2.8 and grows again on the current branch. Both are candidates to inspect for a split, not a verdict.
- Duplication map: the same rule of the commit stands in `AGENTS.md`, in `_bmad/custom/rules.toml` and in the skill `hook-scripts`; each stands where its reader reads, as D403 says. No duplicated logic was found in the scripts that this retrospective read.

### Diff-scope review

- Narrowed. `bmad-review` did not run, because the epic already ran 7 reviews and the final review before the push with Opus, and a rerun over about 175,000 added lines would spend far more than this check needs. This retrospective spot-checked 4 findings of the final review on `main` (F4).

## Behavior verification

- `python3 .claude/skills/run-checklist/scripts/decisions/decisions.py check` on the working tree printed `TOTAL     0 defects, 10 informational, 0 advisory`.
- `node .claude/skills/set-up-clone/scripts/check-hooks.mjs` printed that 4 hook commands resolve and the git guard denies its fixed inputs.
- The fresh-clone test of 2.5 ran on `b069cf4b`, which is not the landed commit. `git diff --stat b069cf4b 558dde5b` shows 37 files, none of them a hook, the setup or the checklist, so the result holds for the landed tree.
- The checklist was not run by this retrospective, because other sessions edit the tree now.

## Previous-retro follow-through

The [retrospective of the 1st epic](../epic-bmad-in-the-repository/epic-bmad-in-the-repository-retrospective.md) was written on the same day, so no action item had time to land:

- Action 1, name `uv` and the marketplace access in the setup and let it report a missing `uv`; owner the Product Owner and the main session: not landed; `setup.mjs` still has no check of `uv`.
- Action 2, find why the BMad skills do not load in a headless clone; owner the Product Owner: no evidence found; no backlog ticket names it.
- Action 3, land the clear message of the commit gate; owner the main session: not landed; the change stands uncommitted in `commitGate.mjs` and `HookIo.mjs`.
- Action 4, close a ticket only with 1 line of evidence per requirement; owner a decider: not landed; F5 of this epic shows the same gap.
- Action 5, record the baseline and the commits of a ticket; owner a decider: not landed.

## Action items

1. **Bring the description and the Verify line of ticket 2.8 to D413.** Owner: the Product Owner, after the records work of the current branch lands. Where: the ticket of 2.8. Proposed spec reconciliation for F1.
2. **Record in ticket 2.4 that the settings checklist is D420 and that the GitHub setup ran with `gh` on the maintainer's word.** Owner: the Product Owner. Where: the ticket of 2.4. Proposed spec reconciliation for F2.
3. **Recheck the deferred findings of the final review, H3, M4 to M8 and L1 to L8, and file each one that still holds.** Owner: the Product Owner files 1 backlog ticket; the main session briefs a subagent for the $0 read. Where: a backlog ticket. Proposed for F4.
4. **A ticket that fixes the findings of a report lists each finding with its disposition.** Owner: a decider rules it. Where: `.claude/rules/session-work.md`, section 7, or the procedure of the skill `check-before-push` that runs the publish-readiness review. Process lesson from F4.
5. **Let the consistency read of the maintainer rules also read the tickets that a ruling changed, also where they are done.** Owner: a decider rules it. Where: part 4 of the skill `check-consistency`. Process lesson from F1 and F2.
6. **Inspect `workflow-fake-run.mjs` and `decisions.py` for a split.** Owner: the Product Owner files it. Where: a backlog ticket. Deferred from the size view.
7. **Drop the stale line on D424 from the local decisions log.** Owner: the main session. Where: `.workspace/decisions.md`, which is local. From F6.

## Decision records

- No decision passes the test of a decision record: the plans hold no frozen block, Design Notes or Implementation Notes, and the decisions of this epic that are hard to reverse, such as D411 (the names of the maintainer skills), D413 (the caps of the record), D418 (`AGENTS.md` alone) and D420 (the push rule and the ruleset), already stand in the decisions record. Nothing was written.

## Acceptance verdict

- Verdict: **accepted-with-open-items**, on declared criteria, rendered with no human decision.
- The `Done when` of the epic: every ticket is done. The records are complete and reviewed: `decisions.py check` reports 0 defects, the link check of 2.1 found 0 dangling paths, and the records review applied its verdicts. The rules are complete and reviewed: the consistency read wrote 38 rows, and the ticket says each is fixed or ruled. The GitHub setup is complete: the ruleset of `main`, `docs/CODEOWNERS` and `.github/pull_request_template.md` stand, and the maintainer confirmed the settings. A fresh clone works for a teammate: 2.5 passed in a fresh configuration with no book.
- Open items: F1 (action 1), F2 (action 2) and the deferred findings of F4 (action 3).

## Open questions

- Which of H3, M4 to M8 and L1 to L8 of the final review are fixed on `main`? The answer decides whether action 3 is 1 ticket or several.
- Should D374 and D377 stay OPEN / fix owed? The cut-over record of the next epic now holds the output of each check of D374, and the GitHub setup of D377 is active by D420.

## Assumptions

- The run was headless. The epic reference `epic-a-tree-ready-to-publish` resolved to the folder `_bmad-output/.archive/initiative-team-setup/tickets/epic-a-tree-ready-to-publish/` by `tickets.py status` of the initiative.
- `pending_tickets` was empty; every ticket is `done`.
- The verdict accepted-with-open-items is a machine verdict, with no human decision.
- The diff range is inferred, the same 11 commits as for the 1st epic, because no plan records a baseline.
- The reports under `.workspace/reports/` were read by their headings, their verdicts and the findings that a ticket cites, not line by line.
- Each action item is proposed, not applied, and no backlog ticket was created. No decision record was proposed.
