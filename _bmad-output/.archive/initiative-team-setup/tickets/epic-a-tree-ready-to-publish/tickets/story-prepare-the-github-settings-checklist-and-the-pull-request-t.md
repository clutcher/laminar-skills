---
id: 4
type: story
title: "Prepare the GitHub settings checklist and the pull-request template"
parent: epic-a-tree-ready-to-publish
after: []
refined: true
hitl: true
risk: high
---

# Prepare the GitHub settings checklist and the pull-request template

## Description

The maintainer sets the GitHub settings of `main` from 1 checklist, and every pull request opens with a template that names the checks. The maintainer sets each setting by hand.

## Requirements

- **REQ-01 — Checklist:** the checklist shall list a ruleset on `main` that requires the approving review of the code owner.
- **REQ-02 — No force:** the checklist shall list that `main` takes no force push.
- **REQ-03 — No delete:** the checklist shall list that `main` cannot be deleted.
- **REQ-04 — Merge:** the checklist shall list rebase merge as the only merge method.
- **REQ-05 — History:** the checklist shall list linear history as required.
- **REQ-06 — Template:** a pull-request template under `.github/` shall name the checklist and the publish check.
- **REQ-07 — Tracked:** `.gitignore` shall hold a `!/.github/` line, so the template is tracked.
- **REQ-08 — No admin command:** the session shall run no admin command against GitHub.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.
- Must not change: `pushRule` and the guards of `.claude/`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 to REQ-05 | The checklist | Each of the 5 settings stands as 1 item | Read |
| REQ-06, REQ-07 | `git ls-files .github` | The template is listed | Command |
| REQ-01 to REQ-05 | The settings page of the repository | The maintainer confirms each setting | The maintainer |

Verify: The maintainer confirms each setting.

## References

- parent — _bmad-output/.archive/initiative-team-setup/tickets/epic-a-tree-ready-to-publish/epic-a-tree-ready-to-publish.md
- source — docs/records/decisions.md, D420, D377, D380

## Notes

- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because team setup.
- Check beyond the criteria: after the maintainer sets the protection, a test push to `main` is refused.
- 2026-12-09 status: in-progress. Left: the ruleset on main and docs/CODEOWNERS are applied, but no pull-request template exists and the maintainer has not confirmed each setting, which the Verify line needs.
- 2026-12-09 note: the pull-request template is being added at `.github/pull_request_template.md`, and the GitHub settings are applied (ruleset of `main`: no deletion, no force push, linear history, pull request with the code owner's review, rebase merge only; `docs/CODEOWNERS`; D420).
- 2026-12-09 status: in-progress. Left: the template `.github/pull_request_template.md` exists and names the checklist and the publish check, but `git ls-files .github` lists it only after its commit; the ruleset of `main` is recorded as active in D420, but the Verify line needs the maintainer to confirm each setting.
- 2026-12-09: D420 holds the GitHub settings of `main` as the settings checklist (no deletion, no force push, linear history, a pull request with the approving review of the code owner, rebase merge only), so REQ-01 to REQ-05 are met by D420.
- 2026-12-09: the settings were applied with `gh` on the maintainer's word, which supersedes REQ-08 (no admin command); the settings were read back with `gh` and confirmed by the maintainer.
