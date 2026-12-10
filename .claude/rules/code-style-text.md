---
paths:
  - "plugins/laminar/skills/code-style/**"
  - "plugins/laminar/skills/check-conventions/**"
---

# Rules for the text of the code-style and check-conventions skills

Contents: 1. The form of a section · 2. Never renumber · 3. The mark narrower than the book · 4. A rule derived from the book · 5. Limits inside the rule · 6. Conventions files · 7. Common pitfalls equal their sections · 8. Words that tools read · 9. Neutral to every language · 10. Agreement with the judges · 11. A form the review asks about · 12. The line limits · 13. A text change is measured

A writer reads the `code-style` skill while it writes code, and `laminar:check-conventions` reads it to check a change. Code written with `laminar:code-style` must pass `laminar:review`, so the 2 skills and the judges say the same thing.

## 1. The form of a section

Give each section of a reference file this form: `## <n>. <title>`, then 1 paragraph that states the rule as what to do, with its reason in the words of a cognitive failure or of a correctness or performance reason, then the bullets `- Book (*<chapter title>*, *<section heading>*): "<quote>"`, then 1 last bullet `- Limits:` where the rule has limits. 1 form lets a writer and a check find the rule, its source and its limits in the same place.

## 2. Never renumber

Add a new section at the end of its file with the next number, and never renumber a section. `laminar:check-conventions` names a rule as `code-style <file> §<n>`, and findings of earlier reviews are discussed by that id.

## 3. The mark narrower than the book

Mark every rule the book does not state in 1 of 2 forms: `a rule of the skill, narrower than the book` for 1 rule, and `rules of the skill, narrower than the book` for several, inside the sentence that names what the mark covers. `laminar:check-conventions` finds the rules it checks by the words narrower than the book, and reads every unmarked rule as a design direction of the book that it never checks. The mark covers exactly what it names: where a paragraph holds a design direction of the book and a rule of the skill, put the rule of the skill in its own bullet with its mark, or name the covered rule in a marked sentence of the same paragraph or bullet, because a reader that finds a rule by its line does not see a mark on another line. An unmarked rule of the skill is checked by nobody, and a marked design direction is checked twice.

## 4. A rule derived from the book

Write a rule built on a book rule as `This is derived from the rule that ..., "<quote>".`, with the quote verified, and leave it unmarked. An unmarked rule is a design direction, so it must hold the test of the book. Where the derived rule goes past what the sentence of the book carries, it is a rule of the skill and takes the mark.

## 5. Limits inside the rule

Write a limit as the `- Limits:` bullet of its section, or as an "unless" or "only where" clause in the rule. To narrow a rule, limit its scope, and add no "never" clause for a kind of code. A limit of a rule of the skill is part of that rule and is checked with it.

## 6. Conventions files

Put the rules of 1 language or 1 framework in its own file under `conventions/`, and name language and framework words, such as a record type of 1 language or the markers of 1 framework, only there. Its opening paragraph marks the whole file as rules of the skill, narrower than the book, and says that a project convention wins only over them. Each rule points to the design direction it serves as `(<file>, section <n>)` and never restates it; a pointer does not make the design direction a rule to check. A framework file is read only where the code already uses that framework. A rule that holds in every language goes to a reference file, and its form in 1 language goes to the conventions file with a pointer.

## 7. Common pitfalls equal their sections

Keep each bullet of section 7 of `code-style/SKILL.md` a short form of 1 reference section: it names that section where the fix is not the book's own, and adds no scope, limit or example that the section does not hold. `laminar:check-conventions` checks every bullet of section 7, so a bullet that differs from its section gives a second rule. Change the bullet and its section in 1 edit.

## 8. Words that tools read

Keep the form of every word that a tool or an agent reads: the ids of `check-conventions`, the scale words, the words narrower than the book, the `Contents:` line and the `paths:` frontmatter of a project convention. Change such a word only together with what reads it. The formats that another session reads are listed in `.claude/skills/move-the-version/data/consumer-contract.md`, and a change to them follows the skill `move-the-version`.

## 9. Neutral to every language

Write the reference files and `SKILL.md` with no word tied to 1 language or framework where a neutral word exists: a missing value, a closed set of named values, a function passed to a call and a marker. A book term for a general design idea, such as builder or guard clause, stays. Write a name in an example in plain words, such as an order and its service, never as an identifier in 1 casing. Before a rule goes into a reference file, write 1 line on how it reads in 2 language families, such as 1 with classes and 1 with files of functions, and let it name what the code must reach. An example shows the shape and never closes the list: prefer the example of the book, and vary the domains where there are several, because a writer copies the single example it reads.

## 10. Agreement with the judges

Give a rule that `code-style` states and a judge also judges the same scope, the same limits and the same kind of example in both places. Where `code-style` is looser than the judge, code written with the skill draws a finding. Where it is stricter, that is allowed only for a marked rule of the skill. Compare with the rules section of the judge, because the refuter and the verifier read only that section. The pairs are: naming with the variable, method and class judges; methods with the method judge; classes with the class judge; modules with the module judge; tests with the test-method and test-plan judges; correctness with the prevention and validate-at-the-boundary judges; performance with the abstraction and I/O path judges; comments with the comment judge. Where the 2 texts differ, decide which one is right by the book and the recorded rulings before either changes. Where neither settles it, write `needs a ruling` and change neither.

## 11. A form the review asks about

Prefer in `code-style` the form that draws no consideration from a judge, where a judge asks about a form the skill allows, unless a recorded ruling lets both forms stand. A consideration is a cost to the reader of the report, also where it claims no defect.

## 12. The line limits

Keep each short skill file under its line limit, each short reference and conventions file within its line limit with a `Contents:` line that lists every section, and every conventions file within its character limit, because the hook adds a conventions file whole. The files and the limits stand in `scopes` and `limits` of `.claude/maintainer-settings.json`: the files of the skills `code-style`, `check-conventions` and `design`. A new rule first replaces or tightens text, and adds lines only where a cut would remove reasoning that a reader needs.

The rules check `size` and the test `code-style-files.test.mjs` report a file over a limit.

## 13. A text change is measured

Measure a change that can change what a writer writes with a writer A/B before it ships, by the reference `writer-ab.md` of the skill `test-agent-wording`.
