---
id: 263
type: story
title: "Design skill: resume a half-done plan after a usage limit"
parent: backlog
after: []
refined: false
hitl: false
risk: low
---

# Design skill: resume a half-done plan after a usage limit

## Description

A usage limit stopped 3 compare runs in the middle of a plan, and a resume written by hand once changed the design inputs. The design skill gets a resume that continues a half-done plan from its stored files with byte-equal inputs and refuses a resume whose inputs differ.

## Requirements

Verify: Done when a test at $0 on a stored half-done plan resumes it to the same result as a run that was not interrupted, refuses a resume whose inputs differ by 1 byte, and the checklist is clean.

## References

- parent — _bmad-output/backlog/backlog.md
- source — .workspace/reports/2026-12-12-audit-merged.md, item T1-5

## Notes

- 2026-12-12: filed from the audit of the sources of the one-shot work (report .workspace/reports/2026-12-12-audit-merged.md, item T1-5; its sources: rep A6; size L).
- Until it lands, story 2.22 holds an operator rule: where a usage limit is hit, wait for the reset (ruling of 2026-12-12 in .workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 14), then resume by hand with byte-equal inputs. It adds no rule of the plugin: it is script behavior of the design skill. The size is L; where the build does not fit release 0.80.0, the maintainer decides to move it to release 0.81.
- 2026-12-12: moved here from release 0.80.0 (was story 2.27) and sized M, not L, by the ruling of 2026-12-12 (the ruling lines of 2026-12-12 in .workspace/rulings-pending/2026-12-11-release-0-80-0.md, line 37): it is a plugin change, and a SKILL.md change now needs the design gate again, so it does not ship with 0.80.0; the db-scheduler run of 0.80.0 uses the operator workaround of story 2.22 meanwhile.
- 2026-12-30: left open. Missing: the test at $0 that resumes a half-done plan and refuses changed inputs. No such test was found.
- 2026-12-30 — moved from release-0-81 6.5 by D526 (a), and its older waits are removed: no epic of D526 needs it; it comes back when a usage limit stops a fix cycle of story 9.2.
