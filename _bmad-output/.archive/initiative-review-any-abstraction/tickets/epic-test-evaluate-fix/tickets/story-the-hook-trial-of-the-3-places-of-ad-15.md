---
id: 10
type: story
title: "The hook trial of the 3 places of AD-15"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-30, E09-REQ-31]
okrs: [OKR-11]
invariants: [INV-11, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: ["8.1"]
refined: true
hitl: true
risk: high
---

# The hook trial of the 3 places of AD-15

## Description

The BMad architect calls the review on 1 fictional brief through entries in the customization folder of this repository, and the 3 places of AD-15 are tried in order. The places 2 and 3 are written only where the place before them fails.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-30 — Hook trial and trial limits (OKR-11):** WHEN the hook is tried on 1 fictional brief, the 3 places of AD-15 shall be tried in order and the first that works shall be recorded with the cost of 1 hooked run; the trial entries under `_bmad/custom/` shall be added with the skill that customizes BMad, limit themselves to the fictional trial brief, name no project, stand only on the branch of the write phase and be removed by the commit that records the result, and each hooked run shall wait for the go of the maintainer (D432, D510).
- **E09-REQ-31 — No BMad file:** IF a hook trial changes a file of BMad outside `_bmad/custom/`, THEN the trial shall be reported as failed (INV-11).

## Invariants & Boundaries

- Binding invariants: `INV-11`, `INV-12`
- Must not change: the code review and its judges (INV-10); the eval cases of today's method judge are never used to tune a body (D335).
- Each paid run waits for the go of the person who runs the session, by `.claude/rules/session-work.md`, section 3 (INV-12), and a go that a decider relays never stands for it.
- A failure that a run shows is fixed at its cause in the files of the phase-1 epic that owns them, and a changed agent body asks for a new wording-test record (E09-REQ-10).

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-30 | 1 fictional brief and the 3 places of AD-15 | The first place that works recorded with the cost of 1 hooked run | Hook trial |
| E09-REQ-31 | The changed files | No file of BMad outside _bmad/custom/ | List of changed files |
| E09-REQ-11, E09-REQ-12 | A proposed paid run | Estimate stated, run waits for the go | Session record |

Verify: Done when the architect calls the review on 1 fictional brief and reopens the document on the findings, the first place that works and the cost of 1 hooked run are recorded, and no file of BMad outside its customization folder changed.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, FR23, OKR-11
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-15
- source — docs/records/decisions.md, D432, D495

## Notes

- Paid runs, each under the spending limits of the person who runs the session (INV-12): 1 hooked run for each place tried.
- Limits of D432: the entries under this repository's own _bmad/custom/ are added with the skill that customizes BMad, only for this trial, limited to the fictional trial brief, naming no project, standing only on the branch of the write phase and removed by the commit that records the result; the guide entry goes in only where the guide ships; keeping a hook needs its own ruling; each hooked run waits for the go of the maintainer. The bands are D510: tried once, 2 templates, every template.
- The spike questions of AD-15: whether on_complete runs on every depth and every architecture template, whether the architect reopens the document on the findings, and whether the review finds the findings file on the path the hook names.
- The guide entry is tried only where the guide ships (the guide ships, D501).
- Replanned: 2026-12-18 — the story stays for the smaller engine (D498, D501, D503 and D508 to D511); its text changes only where the requirements of its epic changed.
- Decision: 2026-12-24 — D519: this story runs on the step engine of epic step-engine, with its 5 commands, and a judge here means a check.
- 2026-12-30 — Dropped: moved to epic-a-design-passes-in-1-round/story 9.1, by D526 (a).
