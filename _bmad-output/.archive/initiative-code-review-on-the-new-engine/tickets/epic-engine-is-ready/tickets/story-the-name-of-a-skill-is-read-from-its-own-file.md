---
id: 12
type: story
title: "The name of a skill is read from its own file"
parent: epic-engine-is-ready
covers: [E01-REQ-02]
invariants: [INV-1, INV-2, INV-4]
context: [_bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md]
after: [11]
refined: false
hitl: false
risk: medium
---

# The name of a skill is read from its own file

## Description

The name of a skill promises what the skill does, and a reader chooses the skill by it. So the check of such a name with its content is a main use of the engine. Today a person who gives a `SKILL.md` gets no question about that name: the script leaves out the front matter, where the name and the description stand, and takes the first heading as the title of a document. After this story the script reads both from the front matter, and the engine asks about the name as a promise.

## Requirements

- **REQ-01 — Name:** WHEN the front matter of a Markdown document holds a `name` and a `description`, and both have a value, the script shall make the outermost abstraction of the document from them. Its name shall be the value of `name`, and its place shall be that line. It shall have no scale and shall not carry `namesTheSubject`.
- **REQ-02 — Description:** The value of `description` shall be the visible part of the skill, with the place of all its lines, also where it stands in quotes or goes over several lines. IF the text does not stand word for word in these lines, THEN the lines shall be taken as they stand.
- **REQ-03 — First heading:** The first heading of the file of a skill, where it has level 1, shall be no abstraction of its own, because it is the title of the skill. The coverage shall name its line with this reason. A title that says something else than the name shall be a further statement of the skill, because no question would see it otherwise. A text under it shall keep it as its heading.
- **REQ-04 — Content:** The text before the first section shall be the internals of the skill, and each section and each step under the first heading shall stand directly in the skill.
- **REQ-05 — Promise:** The engine shall ask about the name of a skill as about any name that promises something, and not as about a title.
- **REQ-06 — Other front matter:** WHEN the front matter lacks 1 of the 2 keys, or 1 of them has no value, the document shall give the same calls as before.
- **REQ-07 — Agent file:** An agent file has the same 2 keys, and the script shall read it the same way, because its name promises what the agent does.
- **REQ-08 — Document review stays:** The document review of the skill `review` shares the script that reads the outline. It shall write the same messages as before, so only the review of any abstraction reads a skill.
- **REQ-09 — Each commit works:** WHILE the story is built, `abstraction-review` shall pass its tests after each commit.

## Invariants & Boundaries

- Binding invariants: `INV-1` (Equal proof), `INV-2` (Proof before payment), `INV-4` (Old path stays)
- Must not change: the messages and the report of the code review and of its document review, and the wording of each agent.
- Not in this story: files beside `SKILL.md` in the folder of a skill, and a check that compares the names of several skills.

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| REQ-01, REQ-03, REQ-04 | A skill `ship-orders` with a title, a text under it, 5 steps and 1 section | 1 outermost abstraction at the line of `name`, with no scale; the steps and the section stand in it; the coverage names the line of the title | Script tests, at no model cost |
| REQ-02 | A description on 1 line, in quotes, over 3 lines, and with an escaped mark | The visible part with the place of its lines, and no text that the check of the texts removes | Script tests, at no model cost |
| REQ-05 | The same skill as a document and as a file of abstractions | The same questions about its name, and no line that calls it a heading | Script tests, at no model cost |
| REQ-06 | A document with `status` and `date`, one with only a `name`, one with an empty `description` | The same calls as before | Script tests, at no model cost |
| REQ-06 | The 12 document runs | Equal calls | Comparison command, at no model cost |
| REQ-07 | 1 agent file | The same form as a skill | Script tests, at no model cost |
| REQ-08 | A `SKILL.md` under the document review of the skill `review` | The same messages as before | Script tests and the comparison command, at no model cost |
| REQ-09 | Each commit | The tests pass | Script tests, at no model cost |

Verify: Done when an invented `SKILL.md` that is given as a document has a plan with questions on its name as a promise, and the engine command shows equal calls for the 12 document runs.

## References

- parent — _bmad-output/.archive/initiative-code-review-on-the-new-engine/tickets/epic-engine-is-ready/epic-engine-is-ready.md, section Requirements
- architecture — _bmad-output/.archive/initiative-code-review-on-the-new-engine/architecture-code-review-on-the-new-engine.md, section 6, the example of a skill, and section 9, step 7
- source — docs/records/decisions.md, D524 (yy)

## Notes

- It lands before story 1.3, so the review of laminar reads its code, and so before story 1.4, whose third small eval takes a `SKILL.md` as a person gives it.
- `DocumentOutline.mjs` makes the outermost abstraction. The review of any abstraction calls it by `readFromMarkdown` and the document review by its constructor, so 1 option separates them.
- A heading of a document carries `namesTheSubject` by its form, in `AbstractionsOfTheThings.mjs`. The skill is the 1 outermost abstraction that does not.
- Decision: 2026-12-27 — the story is in progress on the branch write/names-from-documents.
- Decision: 2026-12-27 — the story is done.
- A `name` whose value stands on a line below its key, or runs over several lines, is not read, and the document is then read as before.

### Evidence, checked 2026-12-27 on commit 43cf8c37

Paths without a folder stand in `plugins/laminar/skills/review/scripts/document/extract/`. The test is `.claude/skills/run-checklist/tests/abstraction-review/name-in-the-front-matter.test.mjs`, and it passed in this check.

- REQ-01, REQ-02: `FrontMatterName.mjs` reads both keys and takes the lines as they stand where the value does not stand word for word; the test holds each form of a description.
- REQ-03, REQ-04: `DocumentOutline.mjs` leaves the first heading of level 1 out with its reason, and the test holds the steps and the section in the skill and a title that says something else.
- REQ-05, REQ-07: the test holds a name without `namesTheSubject` and an agent file.
- REQ-06: the test holds front matter that lacks a key or a value, and the 5 comparisons show 0 differences, as reported to this check.
- REQ-08: only `abstraction-review` calls `readFromMarkdown`, and the test holds the outline of the document review.
- REQ-09: the full checklist is clean with 7,313 tests on the joined state, as reported to this check.
- Verify: with made-up answers on the 21 skills of this repository FF plans 59 calls, PF 63 and UP 126, as reported to this check.
- Review: the findings of the reviewer are fixed, as reported to this check.
- Decision: 2026-12-28 — story 3 is dropped, so story 4 follows this story, and no review of laminar reads its code before the small evals.
