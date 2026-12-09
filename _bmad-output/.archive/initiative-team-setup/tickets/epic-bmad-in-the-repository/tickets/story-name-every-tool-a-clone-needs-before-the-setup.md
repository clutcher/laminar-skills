---
id: 3
type: story
title: "Name every tool a clone needs before the setup"
parent: epic-bmad-in-the-repository
after: []
refined: true
hitl: false
risk: medium
---

# Name every tool a clone needs before the setup

## Description

A teammate learns every tool and step the setup needs before the setup needs it, so a fresh clone does not stop on a missing tool.

## Requirements

- **REQ-01 — uv named:** `.claude/skills/set-up-clone/SKILL.md`, section 2, shall name `uv` as a tool the BMad skill scripts need.
- **REQ-02 — BMad setup named:** `.claude/skills/set-up-clone/SKILL.md`, section 2, shall name the BMad project setup that installs the ignored part of `_bmad/`.
- **REQ-03 — Marketplace access named:** `.claude/skills/set-up-clone/SKILL.md`, section 2, shall name the access the BMad marketplace clone needs, checked over https first.
- **REQ-04 — uv checked:** WHEN `/set-up-clone` runs, the setup shall report a missing `uv`.
- **REQ-05 — Order:** `.claude/skills/set-up-clone/SKILL.md`, section 2, shall name each tool before the first step that uses it.

## Invariants & Boundaries

- Binding invariants: none; the epic declares none.
- Must not change: the steps that already stand for node, `python3` and `npm ci --prefix .claude`.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01 to REQ-03 | Read section 2 of `.claude/skills/set-up-clone/SKILL.md` | `uv`, the BMad project setup and the marketplace access stand there | Read |
| REQ-04 | `/set-up-clone` on a machine with no `uv` on the path | The setup reports that `uv` is missing | Test of the setup scripts |
| REQ-05 | The fresh-clone test of the epic | No step meets a tool that no earlier step named | Fresh-clone test |

Verify: The fresh-clone test finds every needed tool named before it is needed.

## References

- parent — _bmad-output/.archive/initiative-team-setup/tickets/epic-bmad-in-the-repository/epic-bmad-in-the-repository.md
- source — docs/records/decisions.md, D367, D372, D390

## Notes

- Triage hint (the Analyst's proposal, priority high; not a decision): keep, because team setup, blocks ticket 2.5.
- 2026-12-09 status: ready-for-dev. Left: AGENTS.md names Node 22, Python 3 and uv and the setup checks node, python3 and the Claude Code version, but the Verify line is the fresh-clone test, which is 2.5 and reruns on the final tree; the tool list of the README says Node 18, which differs from AGENTS.md.
- 2026-12-09 note: the fresh-clone rerun on the final tree passed; setup.mjs names and checks node, python, Claude Code, packages, bmad and hooks; the README asks plugin users for Node 18 and AGENTS.md asks maintainers for Node 22, which are 2 audiences.
- 2026-12-09 note (reopened gaps fixed; status stays done): REQ-01 `.claude/skills/set-up-clone/SKILL.md` section 2, step 1 names `uv` with the `uv run` use. REQ-02 same file, step 4 names `/bmad setup` and the ignored part of `_bmad/`. REQ-03 same file, step 1 names the access to `bmad-code-org/bmad-plugins` and the `git ls-remote https://github.com/bmad-code-org/bmad-plugins` check over https. REQ-04 `checkUv` in `.claude/skills/set-up-clone/scripts/setup.mjs` reports `MISSING  uv: ... install uv`, tested by "should report a missing uv with the install hint" in `.claude/skills/set-up-clone/tests/setup.test.mjs` (40 tests pass). REQ-05 steps 1 to 4 of section 2 name node, python3, uv, git, Claude Code and the marketplace access (step 1) before the plugin installs (steps 2 and 3) and `/bmad setup` (step 4); the fresh-clone rerun is ticket 2.5.
