---
id: 6
type: story
title: "The class eval cases, methods and fields"
parent: epic-belonging-with-siblings
covers: [REQ-01, REQ-10, REQ-12]
after: [1, 10]
refined: true
hitl: true
risk: medium
---

# The class eval cases, methods and fields

## Description

The review suite shows the same question at the scale of the class, for a member about another thing and for a member about the same thing that is no direct part. The cases exist before the class judge text changes.

## Requirements

- **REQ-10 — Cases:** The suite shall hold 13 method cases and 3 field cases before the class judge body changes.
- **REQ-10 — Same thing, no direct part:** The suite shall hold 2 method cases and 2 field cases of a member that is about the same thing and no direct part.
- **REQ-10 — Twins:** Each case of a member that is no direct part shall have a clean twin.
- **REQ-01 — Confirmed answers:** The maintainer shall confirm the expected answer of each such case from its code before any run.
- **REQ-01 — Members:** Each positive case note shall name every member that does not belong.
- **REQ-12 — Book classes:** `B2BUnitService` and `Customer` shall each have a clean line.
- **REQ-10 — Held back:** The story shall name 4 held-back cases, at least 1 of them of a member that is no direct part.
- **REQ-10 — Integrity:** `eval-integrity/check.mjs` shall report nothing on the cases.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-10 Cases | The files that the Notes of story 6 name | The suite shall hold 13 method cases and 3 field cases before the class judge body changes. | Read of the files and the output of their checks |
| REQ-10 Same thing, no direct part | The files that the Notes of story 6 name | The suite shall hold 2 method cases and 2 field cases of a member that is about the same thing and no direct part. | Read of the files and the output of their checks |
| REQ-10 Twins | The files that the Notes of story 6 name | Each case of a member that is no direct part shall have a clean twin. | Read of the files and the output of their checks |
| REQ-01 Confirmed answers | The code of the 4 cases and their twins | The maintainer shall confirm the expected answer of each such case from its code before any run. | Read of the decision and its date |
| REQ-01 Members | The files that the Notes of story 6 name | Each positive case note shall name every member that does not belong. | Read of the files and the output of their checks |
| REQ-12 Book classes | The files that the Notes of story 6 name | `B2BUnitService` and `Customer` shall each have a clean line. | Read of the files and the output of their checks |
| REQ-10 Held back | The files that the Notes of story 6 name | The story shall name 4 held-back cases, at least 1 of them of a member that is no direct part. | Read of the files and the output of their checks |
| REQ-10 Integrity | The files that the Notes of story 6 name | `eval-integrity/check.mjs` shall report nothing on the cases. | Read of the files and the output of their checks |

Verify: Done when 13 method cases and 3 field cases exist, and beside them 2 method cases and 2 field cases of a member that is about the same thing and no direct part, each with a clean twin and with an answer that the maintainer confirmed from the code, every positive case names in its note every member that does not belong, B2BUnitService and Customer each have a clean line, 4 cases are named as held back, at least 1 of them of the new kind, and eval-integrity/check.mjs is clean.

## References

- parent — _bmad-output/.archive/epic-belonging-with-siblings/epic-belonging-with-siblings.md, section Requirements
- source — docs/records/decisions.md, D504
- source — story 10 of this epic, how the book tells a direct part from a detail
- local, not published — .workspace/reports/2026-12-22-belonging-with-siblings-analysis.md, sections 5.4 and 5.5

## Notes

- Files: case folders under plugins/laminar/evals/review/.
- Waits for story 10, because the expected answer of a member about the same thing rests on how the book tells a direct part from a detail. The 16 cases about another thing can be drafted before.
- Assumption: 2 method cases and 2 field cases of the new kind are enough to see the gap. The count is a proposal.
- Clean control that stands already: `shipment-holds-the-latest-scan-of-its-carrier`. The shape is ruled fine, so no new case expects a finding on it.
- The draft case one-text-beside-the-act is left out, because it is the formatter beside the only service at the scale of the class, which is neither expected nor forbidden.
- Cost: $0, no judge call.
- New on 2026-12-24, 22 cases in 11 pairs. 5 findings on fields: `address-kept-in-a-member-with-no-shared-word`, `bank-account-loose-on-an-invoice`, `shelf-place-loose-on-a-library-copy`, `last-firing-loose-on-a-kiln` and `one-field-of-the-customer-on-a-rental`. 4 findings on public methods: `rules-of-a-voucher-on-a-basket`, `address-texts-in-a-file-that-books-slots`, `join-beside-the-lookups-of-its-class` and `weather-inside-a-watering-plan`. Each has a clean twin, the next row of the evals README.
- Borderline: `times-of-a-recipe-loose` and `layout-steps-that-callers-of-a-printer-reach`. The coordinating session reads both as findings, and the author has not answered. Their 2 clean twins count among the 11 clean cases.
- The coordinating session graded the 22 cases at the request of the author, so the author has not confirmed them 1 by 1.
- Each case grades only Unnamed Part Failure on the class, and its row in the evals README names the details.
- Open point: these cases alone do not show the counts of the Verify line, which are 13 method cases, 3 field cases and 4 held-back cases, and no held-back case is named yet.
- Decision: 2026-12-24 — 2 more class answers, graded by the coordinating session at the request of the author. The count and the next time of a retry, loose on the polling state of a carrier scan, are a finding: `retry-fields-loose-on-a-polling-state` is the new case of it, and `polling-state-holds-the-retries-of-a-carrier-scan` keeps what it tested, names the retry in a type and stays clean. The customer type on the user of `category-held-as-two-enums` is borderline, and the other lines of that case do not change.
- New on 2026-12-24, 2 cases in 1 pair: `address-check-that-callers-of-an-order-service-reach`, a finding on a public method that only answers whether an address is complete, and `address-check-that-an-order-service-hides`, its clean twin with the check private. The author confirmed both answers: the public check offers a detail of another thing in the visible part of the class. A class of its own is clean too, and a method on the address is an open choice, so no case holds either.
- Count on 2026-12-24: 25 new class cases, the 22 of the 11 pairs, the case of the retry and the pair of the address check.
- 2026-12-30: left open. Missing: 13 method cases, 3 field cases, 2 and 2 cases of the same thing shown as such, the 4 held-back cases by name, and the confirmed answers.
- 2026-12-30 — Dropped: moved to epic-stable-eval-suite/story 3.20, by D526 (a).
