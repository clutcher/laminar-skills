---
type: epic
title: "A markdown document enters the model with a coverage report"
parent: initiative-review-any-abstraction
covers: [CAP-1, CAP-2]
okrs: []
invariants: [INV-1, INV-2, INV-3, INV-4, INV-5, INV-7, INV-9, INV-10]
sources: [docs/records/decisions.md, _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md]
refined: true
status: done
---

# A markdown document enters the model with a coverage report

## Description

Phase 1 rewrites the extraction for the smaller engine and writes only (D495). The extraction is split in 2: a script reads what the structure gives, the heading abstractions with their contents, the stated parts, the types, the ids, the relation ends by name and the coverage; a checked Haiku extractor returns only spans, for the named parts, the stated rules and the stated relations of the stated parts that are no heading, and the stated parts it left out with a reason (AD-5, D498). A project narrows a check by its id and scope in a line without a type. The stories of the change marks (3.4) and the full coverage report (3.2) stay as written; the stories 3.1 and 3.3 of the first pass are replaced by 3.5, 3.6 and 3.7.

## Outcome

Every part form of a markdown document enters the model as an abstraction with a span that stands word for word in its lines, or stands in the coverage report as left out with a reason, and no name or owner is invented.

## Requirements

*On 2026-12-24 epic extraction-by-scripts replaced the extractor agent, its batches and its return (D523). The requirements that name them hold only as the record of what phase 1 wrote first.*

- **E02-REQ-01 — Part forms:** The outline script shall list each heading, list item, table row, fenced block and paragraph as a stated part with its lines, write 1 abstraction per heading with its contents, and cut the batches by a constant that phase 2 measures. *The batches are replaced on 2026-12-24 by story 14.4 (D523).*
- **E02-REQ-02 — Where a part enters:** Each stated part shall enter the design tree or the document tree as an abstraction of the type `generic-abstraction`, or stand in the coverage report as left out with a reason.
- **E02-REQ-03 — Schema in a document:** WHEN a document writes a schema in a table or a fenced block, the extractor shall return its named tables and columns as spans, and each shall become an abstraction of the type `generic-abstraction` where its name stands in its lines (D503).
- **E02-REQ-04 — Limits:** The abstractions file shall keep each limit that the source states for an abstraction, standing word for word in its cited lines.
- **E02-REQ-05 — Quoted names for every form:** IF a span of any part form does not stand word for word in its cited lines, ignoring case and markdown marks, THEN the abstractions script shall drop it with its reason.
- **E02-REQ-06 — Change mark:** Each abstraction shall carry the change mark created, modified, unchanged or removed, with its change text, or no mark where the source describes and changes nothing.
- **E02-REQ-07 — Partial mark:** IF a modified abstraction has no listed current contents in its source, THEN the extractor shall mark it partial and list only its stated children.
- **E02-REQ-08 — Partial never whole:** IF an abstraction is partial, THEN a check that needs the whole shall write `!abstraction.partial` in its `requires` expression, and the match shall send it to no call of that check. *Replaced on 2026-12-24 by story 13.5 (D519).*
- **E02-REQ-09 — Stable id across an edit:** WHEN an edit renames no abstraction, moves none to another parent and adds no namesake before it, each abstraction id shall stay the same.
- **E02-REQ-10 — Full coverage:** The coverage report shall list each stated part of each part form with its status, and the count of parts by status.
- **E02-REQ-11 — Empty lookups:** IF a lookup finds nothing, such as a parent or a relation end, THEN the coverage report shall list it.
- **E02-REQ-12 — Absence is no finding:** The coverage report shall report no absence as a finding.
- **E02-REQ-13 — Narrowing read:** WHEN the paths of a project conventions file name the reviewed document, the reader shall read each narrowing line of that file, in the form `- Narrows: <check id> leaves out "<name>"` or `- Narrows: <check id> leaves out under <id prefix>`, with no type (AD-13).
- **E02-REQ-14 — Headings of a fixed template:** WHEN a narrowing line leaves out the headings of a fixed template for 1 check, the plan shall send those abstractions to no call of that check and list them as left out.
- **E02-REQ-15 — No rule in the skill:** The skill shall hold no rule for the headings of any template.
- **E02-REQ-16 — Never off:** IF a narrowing line names a check id that no judge declares, or names neither a name nor a prefix below the root of a tree, THEN the reader shall refuse it, because such a line turns the check off. *Replaced on 2026-12-24 by story 13.5 (D519).*
- **E02-REQ-17 — Type and ids by script:** The abstractions script shall set the type and build the ids and the children of each kept span, resolve each relation end by name, and list each name it cannot resolve; an agent shall never return an id, a type or a word of its own (AD-5).
- **E02-REQ-18 — Coverage reads abstractions:** A stated part shall count as entered only where a kept abstraction cites its lines, and the plan shall refuse to run before `coverage.md` and `coverage.json` exist.
- **E02-REQ-19 — Extractor return:** The Haiku extractor shall return only spans, each a line range and the quoted text, for the named parts, the stated rules and the stated relations of the stated parts that are no heading, and the stated parts it left out with a reason, 1 call per batch, at low effort. *Replaced on 2026-12-24 by epic extraction-by-scripts (D523).*
- **E02-REQ-20 — Extract workflow:** The extract workflow shall start 1 extractor per batch with the new return form, set `additionalProperties: false` in its schema and use the model and effort of the plan. *Replaced on 2026-12-24 by story 13.4 (D519).*
- **E02-REQ-21 — No invented owner or name (INV-3, INV-4):** IF the source states no owner for a rule, THEN the extractor shall keep the rule as its own abstraction under each section that states it, with its `decision` span set (D427); IF the source states no name or body for a part, THEN the extractor shall add none. *The extractor is replaced on 2026-12-24 by epic extraction-by-scripts (D523); the rule holds for the extraction.*
- **E02-REQ-22 — Unresolved relation end:** IF a relation end does not resolve to exactly 1 abstraction by its name, THEN the abstractions script shall drop the relation and list it with its reason.

## Story Coverage Matrix

| Story | Slice | Requirements Covered | Binding Invariants | OKRs Moved |
| --- | --- | --- | --- | --- |
| **3.4** | The change marks of a modified part | E02-REQ-06, E02-REQ-07, E02-REQ-08, E02-REQ-09 | INV-4, INV-9 | none |
| **3.2** | The full coverage report | E02-REQ-10, E02-REQ-11, E02-REQ-12 | INV-4, INV-5 | none |
| **3.5** | The script part of the extraction: heading abstractions, stated parts, spans and relations | E02-REQ-01, E02-REQ-02, E02-REQ-03, E02-REQ-04, E02-REQ-05, E02-REQ-17, E02-REQ-18, E02-REQ-22 | INV-3, INV-4, INV-9 | none |
| **3.6** | The Haiku extractor, its workflow and the checked return | E02-REQ-19, E02-REQ-20, E02-REQ-21 | INV-3, INV-4 | none |
| **3.7** | The project narrowing line without a type | E02-REQ-13, E02-REQ-14, E02-REQ-15, E02-REQ-16 | INV-9 | none |

## Done when

- Each story of this epic stands written with its tests, and each requirement above is read against its files; no test, fake run or paid run is part of this epic (D495).
- The coverage report lists each stated part as entered or left out with a reason, by script, and the plan refuses to run before the coverage files exist (AD-5).
- The measure of the extraction against `expected-abstractions.md` is written in epic E04 and run in epic E09.

## Boundaries

- Non-goal: the code review and its judges stay unchanged (D474, INV-10), and the rules that the book limits to code stay out.
- Non-goal: a Haiku extractor, which is a later A/B after the drop rate of the quoted-name check is known (AD-5, AD-18).
- Non-goal: the codebase as a source of the current contents of a modified part (backlog 50, AD-6).
- Touch point: the extractor, the items script, the plan and the coverage script of E01; owner: epic-thin-slice.

## References

- parent — _bmad-output/.archive/initiative-review-any-abstraction/initiative-review-any-abstraction.md
- prd — _bmad-output/.archive/initiative-review-any-abstraction/prd-review-any-abstraction.md, section Epic map and release slices, E02
- architecture — _bmad-output/.archive/initiative-review-any-abstraction/architecture-review-any-abstraction.md, AD-3, AD-4, AD-5, AD-6, AD-13
- source — docs/records/decisions.md, D426, D427, D430, D432, D465, D467, D493, D495, D501

## Notes

- Decision: 2026-12-17 — the epic is written in phase 1 and read in phase 2 (D495); its OKR-3, OKR-4 and OKR-7 are read by the stories of epic E09, so this epic lists no OKR.
- Decision: 2026-12-17 — the story of the project narrowing follows D465 and AD-13 (RULED): a project narrows the scope of a check, the plan leaves the items out before any call, and the render lists them; the earlier wording, an Overrides line that removes findings, is retired.
- Decision: 2026-12-17 — D493 rules the details that D467 left to the builder: the closed kind list with table and column (AD-3), the id across an edit (AD-4), the outline, the stated parts, the batches and the return of the extractor (AD-5), the change and partial marks (AD-6) and the narrowing line (AD-13). The architecture holds each ruling, and the builder decides none of them.
- Decision: 2026-12-17 — D465 rules that section 9 of `.claude/rules/authority.md` names the narrowing of D465 in 1 sentence; it is a change of a rules file outside this epic, and the epic never edits it.
- Decision: 2026-12-17 — the check ids are those of D492: PF1, IM1, IM2, WM1, CF1 and UP1; the narrowing line names 1 of them.
- Decision: 2026-12-18 — the smaller engine (D498, D501, D503 and D508 to D511) splits the extraction in a script part and a checked Haiku extractor (AD-5). The stories 3.1 (every part form enters both trees) and 3.3 (a project narrows a check) of the first pass are replaced by the stories 3.5, 3.6 and 3.7, and marked dropped; the stories 3.2 and 3.4 stay as written, with the item words renamed by story 3.5.
- Decision: 2026-12-18 — E01-REQ-15 and E01-REQ-16 of epic E01 move here as E02-REQ-21 and E02-REQ-18, because the extraction split is written in this epic.
- Decision: 2026-12-18 — the extraction measure, the expected abstractions and the frozen abstractions file are written in epic E04 and measured in epic E09; the batch size constant is measured there (AD-5).
- Decision: 2026-12-24 — D519 and D520: the extraction stays; its workflow runs through stage files, and `wholeOnly` of a check replaces `!abstraction.partial`. A requirement marked as replaced holds only as the record of what phase 1 wrote first.
- 2026-12-30 — closed by D526 (b): released with 0.80.3, which is its proof. The last 3 open tickets are done with a note on the record that falls away, and the goal of clean results on documents stands in epic most-findings-of-a-document-are-right.
