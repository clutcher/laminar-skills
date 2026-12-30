---
id: 15
type: story
title: "The extraction measured on 2 or 3 eval documents, then 3 times on every one"
parent: epic-test-evaluate-fix
covers: [E09-REQ-11, E09-REQ-12, E09-REQ-41, E09-REQ-48, E09-REQ-57]
okrs: [OKR-13, OKR-3]
invariants: [INV-3, INV-4, INV-12]
context: [_bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md]
after: [14, "15.19", 58, 59]
refined: true
hitl: true
risk: high
---

# The extraction measured on 2 or 3 eval documents, then 3 times on every one

## Description

The first paid measure of the extraction by scripts and text questions (D523) runs on 2 or 3 eval documents, chosen to hold tables, diagrams and plain text. It is a smoke of 1 run on 2 or 3 documents, whose recall, unmatched count, cost and `found.md` are read. The 3 runs on every eval document happen only where a text question changes; the stored measure stands otherwise, as far as its call hashes are equal. A text question that misses is reworded or split, on Haiku.

## Requirements

- **E09-REQ-11 — Go first (INV-12):** IF a paid run has no go of the person who runs the session, THEN the run shall not start.
- **E09-REQ-12 — Estimate (INV-12):** WHEN a paid run is proposed, the session shall state its estimate before the run and its measured cost after it.
- **E09-REQ-57 — First paid measure on a few documents:** WHEN the extraction is first measured with a model, it shall run on 2 or 3 eval documents, and its recall, unmatched count, cost and `found.md` shall be read before the run on every eval document (D523).
- **E09-REQ-41 — Extraction measured:** WHEN the extraction runs 3 times on every eval document, its recall, its unmatched count and its stability shall be recorded against OKR-13 (90 percent found and 0 unmatched at Passable), and IF a text question misses after 1 fix of its question, THEN it shall be reworded or split, on Haiku (D524, D523).
- **E09-REQ-48 — No conversation behind a paid run:** Each paid eval run shall start as a fresh headless session in a new empty folder outside every git working tree, whose path names neither the plugin nor the case, with no MCP server, with the run folder added by `--add-dir`, and with a prompt that holds only the run folder and the steps, never an expected line, a verdict or the name of a case; a return from another session counts for nothing (D518 d).

## Invariants & Boundaries

- Binding invariants: `INV-3`, `INV-4`, `INV-12`
- Fixed by a ruling: Haiku at low effort, and a question that misses is reworded or split (D524).
- Estimate before the run: about $0.02 for a document of 300 lines and $0.13 for one of 2,000 lines, at $0.001 a call (section 5.5 of the extraction), unmeasured; `outline` prints the calls, and the go of the person who runs the session comes first.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| E09-REQ-57 | 2 or 3 eval documents | Recall, unmatched count, cost and `found.md` read before the full run | Extraction measure and read |
| E09-REQ-41 | 3 extractions of each document | Recall at least 90 percent and 0 unmatched at Passable, and the stability recorded | Extraction measure on the 3 outputs, read |
| E09-REQ-12 | Each run | The estimate before and the measured cost after are written | Read |

Verify: Done when the smoke on 2 or 3 documents is read with estimate, go and measured cost, and, where a text question changed, the 3 runs on every document are recorded against OKR-13.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/tickets/epic-test-evaluate-fix/epic-test-evaluate-fix.md, section Requirements
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-5, AD-18 and section The extraction by scripts and small questions
- source — docs/records/decisions.md, D498, D501, D511

## Notes

- Paid runs: yes, the first measure and then the whole suite, each with its own estimate; the go of the person who runs the session first.
- Replanned 2026-12-18 for the smaller engine (D498, D501, D503 and D508 to D511): starts after the maintainer's review of phase 1 (D495) and, for a paid run, after the go of the person who runs the session (INV-12).
- Decision: 2026-12-23 — the extractor it measures has the trimmed body of 639 words (D516 g, D517 c, story 12.8), which these extractions measure and which is cut again only where they show a miss that the length explains, and the script checks of story 12.3 run on its returns.
- Decision: 2026-12-24 — D519 and D518 (d): the extraction runs through stage files, and each paid run starts with no conversation behind it and passes the transcript check of story 15.19.
- Decision: 2026-12-24 — D523: rewritten for the text questions; no extractor body stands, and the file keeps its old name. The older notes of this story on the extractor are history.
- Measured: 2026-12-25 — 3 readings of all 18 documents find 830, 826 and 828 of 832 names (over 99 percent) and 89, 95 and 92 of 113 relations; 233 of 323 rules (72 percent) are the same in all 3. A first measure on 3 documents came before. Open: OKR-13 asks for 0 unmatched, and a stored measure still lists abstractions with no expected match; a text question changed since; no transcript check exists (story 15.19). Source: .workspace/reports/2026-12-25-stable-rules.md and 2026-12-24-extraction-diagnosis.md.
- Decision: 2026-12-25 — by D521 (m), the paid extraction of documents comes after the code cases and the generic lists, so what is left of this story waits for story 10.42. What was measured before stays.
- 2026-12-26: this paid step falls under the 1 limit of $25 for release 1 (E09-REQ-106) and needs no go of its own; it states its estimate before and its cost after.
- 2026-12-30 — Dropped: moved to epic-most-findings-of-a-document-are-right/story 7.8, by D526 (a).
