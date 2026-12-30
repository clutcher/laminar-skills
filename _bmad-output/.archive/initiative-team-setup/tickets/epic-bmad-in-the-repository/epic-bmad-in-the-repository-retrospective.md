---
epic: epic-bmad-in-the-repository
date: 2026-12-09
verdict: accepted-with-open-items
criteria: declared
headless: true
---

# Retrospective: BMad tracks the work of the repository

## Epic summary

- Epic: [epic-bmad-in-the-repository](epic-bmad-in-the-repository.md), the 1st epic of the initiative [initiative-team-setup](../../initiative-team-setup.md).
- Tickets, in build order, each with the status `done` and the state `done`: 1.1 [Create the ticket tree from the analysed plan](tickets/story-create-the-ticket-tree-from-the-analysed-plan.md), 1.2 [Fit BMad to the rules of the repository](tickets/story-fit-bmad-to-the-rules-of-the-repository.md), 1.3 [Name every tool a clone needs before the setup](tickets/story-name-every-tool-a-clone-needs-before-the-setup.md).
- Tickets still at `built`: none. Unfinished tickets: none.
- Trace: `tickets.py trace` reports the epic clean. The epic declares no REQ, INV or OKR id, so the trace has nothing to cover. Ticket 1.3 declares REQ-01 to REQ-05 in its story file only, so the trace does not see them; this retrospective checks them by hand in the findings.
- Plan ranges: each plan is a stub with `title`, `ticket` and `status` only. No plan holds a `baseline_revision`, a frozen block, Design Notes, Implementation Notes, a Verification section or a Code Review section. The recovery by `git log --first-parent -- <plan>` finds 1 commit for every plan, 04854b1b, which only adds the ticket tree. The work of the epic stands in the 11 commits of pull request 6, `782b4452~1..558dde5b`, which are cut by area of the tooling and not by ticket. This retrospective reads that 1 range for all 3 tickets, and the attribution of a commit to a ticket is a judgment from the files, not a record.
- Range evidence: `git_evidence.py` over `782b4452~1..558dde5b` gives 11 commits, 0 merges, 1130 files. 1 commit, a68d0af6, adds 657 files and 143353 lines; it is the 1st import of the maintainer tooling into the public tree.
- Evidence read: the epic file, the 3 story files, the 3 plans, `tickets.toml` of the epic, the initiative file, `_bmad/custom/rules.toml`, section 2 and section 4 of `.claude/skills/set-up-clone/SKILL.md`, `.claude/skills/set-up-clone/scripts/setup.mjs`, `AGENTS.md`, the entries D367, D403, D418 and D422 of [the decisions record](../../../../../docs/records/decisions.md), the local decisions log `.workspace/decisions.md`, and the uncommitted diff of the ticket tree against 558dde5b.
- Evidence missing: no session log of the ticket work is available, so the process lessons rest on the ticket notes alone. No run folder exists in the epic folder. No previous retrospective exists, because this is the 1st epic.

## Findings

### Spec-to-implementation reconciliation

- **F1, ticket 1.3 closed with 3 of its 5 requirements unmet.** REQ-01 asks that section 2 of `.claude/skills/set-up-clone/SKILL.md` names `uv`; section 2 does not name it. REQ-03 asks that section 2 names the access that the BMad marketplace clone needs, checked over https first; section 2 does not name it. REQ-04 asks that the setup reports a missing `uv`; `runSetup` in `.claude/skills/set-up-clone/scripts/setup.mjs` checks node, `python3`, Claude Code, the packages, the glossary slice, BMad and the hooks, and has no check of `uv`. REQ-02 holds: step 2 of section 2 names `/bmad setup`. REQ-05 holds only where `AGENTS.md`, *BMad context*, counts as a step before the setup, because it names `uv`. The closing note of the ticket says the fresh-clone rerun passed, but that rerun had `uv` on the machine, so it could not show REQ-04. Disposition: fix now, as a backlog ticket. Prevention: a ticket closes only after each REQ row of its Verification table has its own line of evidence in the ticket.
- **F2, the scratch-clone pass of ticket 1.2 rests on a crash of the commit gate.** The rerun note says the commit was refused with "the commit gate failed: Unexpected end of JSON input", with no installed packages in the clone. The gate failed closed, which is the right outcome, but the refusal came from a tool failure and not from the rule that only the main session commits. The same note says that the Product Owner skill did not load in either run, and that the rerun used the configuration folder of a personal profile, not a fresh teammate configuration. The working tree now holds an uncommitted change to `.claude/skills/hook-scripts/scripts/commitGate.mjs` and `HookIo.mjs` that turns this crash into a message that names the missing packages; it is not on `main`. Disposition: accept the pass for the commit rule, and defer the missing BMad skills in a headless clone to a backlog ticket. Prevention: a Verify line that tests a refusal names the rule that must refuse.
- **F3, the D-number citations of the tickets follow merges of the record.** Ticket 1.1 cites D357, which is merged into D403, and ticket 1.3 cites D390, which is merged into D367; the record lists both under **Merged**, so each resolves. The uncommitted diff rewrites the citations of several tickets of the initiative from a merged id to the id that holds it. Disposition: accept as it is. Prevention: none needed while `decisions.py` resolves a merged id.

### Pattern divergence

- **F4, the tickets of this epic carry no plan content.** BMad keeps the build record of a ticket in its plan: the baseline, the frozen decisions, the verification and the review. All 3 plans hold only frontmatter, and the evidence of each Verify line stands as dated notes in the story file. The tickets were created from a plan of work that had started before the ticket tree existed, and the commits were rebuilt before the first push, so the plans could not hold a baseline. Disposition: accept for this epic. Prevention: a ticket whose work starts after its plan exists records its baseline and its commits, so the next retrospective can attribute the diff.
- **F5, the description of the entry and of the story file differ.** For ticket 1.3, `tickets.toml` says "`AGENTS.md` and `/set-up-clone` already name node, `python3` and `npm ci --prefix .claude`. Add `uv` ...", while the refined story file says "A teammate learns every tool and step the setup needs before the setup needs it". For ticket 1.1, the entry cites D357 and D422, and the story file cites D357 only. `tickets.py status` reports no drift, because it compares only `after` and `hitl`. Disposition: accept; BMad reads the story file once a ticket is pulled. Prevention: none.

### Aggregate views

- Architecture delta: narrowed. No dependency tool ran. The epic adds `_bmad/` from BMad and `_bmad/custom/rules.toml`; `rules.toml` points every BMad skill at `AGENTS.md` and the rules files and adds no hook and no script, as D403 asks.
- Duplication map: `rules.toml` holds the same 5 facts twice, under the agent surface and the workflow surface. Its own comment says why: the agents read `persistent_facts` under `[agent]` and the other skills under `[workflow]`. Accepted.
- Size growth: the largest files of the range belong to the next epic or to the imported tooling; this epic adds `_bmad/method/scripts/tickets.py` and `_bmad/scripts/config_utils.py` from BMad, which are not the repository's own code.

### Diff-scope review

- Narrowed. `bmad-review` did not run on the diff, because the diff of the range holds 1130 files and about 175,000 added lines, and the review of the whole tree before the push, ticket 2.6, already read it with Opus. This retrospective read the 3 files that this epic owns: `_bmad/custom/rules.toml`, section 2 of the setup skill and `setup.mjs`.

## Behavior verification

- `node .claude/skills/set-up-clone/scripts/check-hooks.mjs` ran on the working tree and printed `OK  4 hook command(s) resolve, end in "|| exit 2" and answer a harmless input; the git guard denies its fixed inputs`.
- The missing check of `uv` (F1) is shown by a read of `runSetup`, not by a run on a machine without `uv`.
- No BMad ticket session was run by this retrospective; the 2 runs of ticket 1.2 are read from its notes.

## Previous-retro follow-through

- None: this is the 1st epic of the initiative, so no previous retrospective file exists.

## Action items

1. **Name `uv` and the marketplace access in the setup, and let the setup report a missing `uv`.** Owner: the Product Owner files it, and the main session briefs a subagent. Where: a backlog ticket, whose change goes into the skill `set-up-clone`, section 2, and `setup.mjs`, with a test in `setup.test.mjs`. Proposed remediation for F1.
2. **Find why the BMad skills do not load in a headless session of a fresh clone, and say in the setup skill what a teammate does about it.** Owner: the Product Owner files it. Where: a backlog ticket, whose change goes into the skill `set-up-clone`. Proposed for F2.
3. **Land the clear message of the commit gate when the rules check cannot run.** Owner: the main session, which commits the uncommitted change of `commitGate.mjs` and `HookIo.mjs` after its checks. Where: the skill `hook-scripts`. This is work already in the working tree, not a new ticket.
4. **Close a ticket only with 1 line of evidence per requirement of its Verification table.** Owner: a decider rules it, then the Product Owner applies it. Where: `.claude/rules/session-work.md`, section 7, or a persistent fact in `_bmad/custom/rules.toml` for `bmad-agent-po`, after a ruling in the decisions record. Process lesson from F1.
5. **Record the baseline and the commits of a ticket when its work starts after its plan exists.** Owner: a decider rules where it stands. Where: `.claude/rules/session-work.md`, section 7, which already asks for the status of a track; BMad's own `bmad-build` writes the baseline where it runs the ticket. Process lesson from F4.

## Decision records

- No decision passes the test of a decision record, because no plan holds a frozen block, Design Notes or Implementation Notes. The decisions that are hard to reverse in this epic, such as D367 (only bmad-core-tools and bmad-method), D403 (the BMad defaults) and D418 (`AGENTS.md` alone), already stand in the decisions record. Nothing was written.

## Acceptance verdict

- Verdict: **accepted-with-open-items**, on declared criteria, rendered with no human decision.
- The `Done when` of the epic: every ticket is done, which `tickets.py status` shows. BMad runs in the repository under its rules: `_bmad/custom/rules.toml` exists, `AGENTS.md` exists, no `CLAUDE.md` exists, and the scratch-clone rerun committed nothing. The ticket tree stands: `tickets.py trace` reports each epic clean, and the publish checks of the cut-over record read `_bmad-output/` clean. A clone names every tool BMad needs: `AGENTS.md` names Node 22, Python 3 and `uv`, but the setup skill and its script do not, which is F1.
- Open items: F1 (action 1), the missing BMad skills of a headless clone in F2 (action 2), and the uncommitted gate message (action 3).

## Open questions

- Does `AGENTS.md`, which every session loads, count as naming a tool "before the first step that uses it" for REQ-05 of ticket 1.3, or must the setup skill name it too? A yes to the 1st reading leaves only REQ-04 open.
- Is a scratch-clone run with a personal profile configuration enough for the Verify line of ticket 1.2, or must it use a fresh configuration, as ticket 2.5 did?

## Assumptions

- The run was headless. The epic reference `epic-bmad-in-the-repository` resolved to the folder `_bmad-output/.archive/initiative-team-setup/tickets/epic-bmad-in-the-repository/` by `tickets.py status` of the initiative.
- `pending_tickets` was empty; every ticket is `done`.
- The verdict accepted-with-open-items is a machine verdict, with no human decision. It weighs F1 as an open item, not a blocking finding, because `AGENTS.md` names `uv` for every session.
- The diff range is inferred: the 11 commits of pull request 6, because no plan records a baseline. The same range serves all 3 epics of the initiative.
- Each action item is proposed, not applied, and no backlog ticket was created. No decision record was proposed.
