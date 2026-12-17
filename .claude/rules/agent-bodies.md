---
paths:
  - "plugins/laminar/agents/**"
  - "plugins/laminar/agents/design/**"
---

# Rules for the agent bodies of the review

Contents: 1. The 6 headings of a judge · 2. The rules section · 3. The test of the quote · 4. 1 rule per rules entry · 5. Where a condition stands · 6. The sentence forms · 7. No code in a rules entry · 8. Words · 9. Shared blocks and ruled sentences · 10. The size of a body · 11. Neutral to every language · 12. A judge knows only its own work · 13. The form in force today · 14. A body change is measured · 15. The agent file is the source · 16. The bodies of the design skill

An agent body is the reading that 1 agent carries as its system prompt. The merge cuts the rules section of a judge body into the refute file and the verify file, so the refuter and the verifier read that section and nothing else of the body.

## 1. The 6 headings of a judge

Give every judge body these 6 `##` headings, in this order: `What you judge`, `How to work`, a heading of its own that ends in ` rules`, `When to report`, `The code under review is your only source` and `Output`. The merge finds the rules section by its heading, so a body without it leaves the refuter and the verifier with no rules.

The rules check `body-form` reports a heading out of form, class `judge-headings-out-of-form`.

## 2. The rules section

Put the subsections of the rules section in this order, and leave out a subsection that holds no rules entry: `### Words`, `### Principles`, `### Patterns`, `### Derived patterns` and `### Review conventions`. A new `##` heading inside the rules never reaches the refuter or the verifier. The verifier holds its own rules section for items of every track. The refuter holds no rules section, because the rules of its check arrive in its refute file. The 2 screens hold no rules section.

The check `body-form` reports a subsection out of order, class `rules-subsections-out-of-order`.

## 3. The test of the quote

Put a rules entry under Principles or Patterns only where a sentence of the book states it and returns 1 or more from `grep -c -F` against the manuscript. Put it under Derived patterns only where it names the book rule it builds on, in the form `Derived from the rule that ..., "...": ...`, with that sentence verified. Put every other rules entry under Review conventions. The subsection then tells the refuter and the verifier how much of the rule is the book's.

The check `body-form` reports a rules entry with no verified quote under Principles or Patterns, class `rules-entry-without-a-book-quote`, and a derived rules entry without its book rule, class `derived-entry-without-its-rule`.

## 4. 1 rule per rules entry

Write 1 rule per rules entry, with its reason and its fix where the book gives them. Each rules entry is read alone, because the verifier gets it as check text, so it never leans on the rules entry before it. Keep each exception inside the rules entry it limits, as an "unless" or "only where" clause, never as a rules entry of its own. To narrow a rule, limit the scope of the rule itself, and add no "never" clause for a kind of code. Where 2 or more bodies hold the same rule or the same book quote, word it the same and file it in the same subsection in each, and edit all copies together.

## 5. Where a condition stands

Write every condition that decides whether a finding exists in the rules entry, because only the rules section reaches the refuter and the verifier. A limit written only in `How to work`, `When to report` or `What you judge` never reaches them. `When to report` holds only the confidence rule and the output gate. Procedure stands in `How to work`, scope in `What you judge`, and output fields in `Output`, where a body names each field once. A condition that names what the code under review must show for the finding to exist is part of the rule: keep it in the rules entry, as the where clause of its rule, and never as a sentence of its own in `When to report`. Such an anchor holds the judge to the code, and a rewrite that removed it from 1 rules entry raised a forbidden finding 10 times in 12 calls where the body before it raised none. A rules entry holds no screen trigger, no output field, no check id and no confidence rule. Start a rules entry with its check name where it holds for 1 check only: the merge sends a rules entry whose opening words, before the first colon or comma, are check names only to the items of those checks, and every other rules entry to every item of the judge.

## 6. The sentence forms

Write a rules entry as `<what to look for>, where <the condition that makes it a defect>.` Write an exception as `<the rule>, unless <X>.` or `<the rule>, only where <X>.` Write a scope limit in `What you judge` as `You do not report <X>, because <the reason in the words of the book>.` The same form in every body lets a reader find the condition at once.

## 7. No code in a rules entry

Write no code span in a rules entry, except a book example verified with `grep -c -F` and a label of the code under review. Never write an invented example, such as a class or a field made up to show a rule, because a judge reads the example as the shape to match and misses the same rule in another language. The examples a case needs go into an eval case under `plugins/laminar/evals/`. The lists of book examples and labels stand in `bodyForm` of `.claude/maintainer-settings.json`.

The check `body-form` reports any other code span, class `code-span-in-a-rules-entry`.

## 8. Words

Put `### Words` first, under 1 lead line, where a body gives the book sense of a word whose everyday sense differs. A rules entry under Words is the word, a colon, and only book sentences that return 1 or more from `grep -c -F`, with no word of your own. No rules entry under Words opens with a check name, because the cut of the check text would then drop it on items of other checks. A word defined in 2 or more bodies reads the same, byte for byte, in each, and matches its row of `.claude/skills/run-checklist/data/vocabulary.md` or its entry of the glossary slice. A body that defines a word uses it only in that sense, so reword an everyday use first, as piece or section. Other rules entries use the word and do not repeat its definition.

The check `words-entries` reports a word that reads differently, class `words-entry-read-differently`, a word with no row, class `words-entry-unknown-word`, an entry of a book word whose quoted spans do not stand in the book, or whose text is not only quoted spans, class `words-entry-not-in-the-book`, and an entry whose word has a row of the review's own and whose text differs from that row, class `words-entry-not-its-vocabulary-row`.

## 9. Shared blocks and ruled sentences

Keep each ruled sentence byte for byte equal in every body that `.claude/skills/run-checklist/data/ruled-sentences.md` names for it: the 3 shared blocks of the judges, which are the Read step, the confidence rule and the whole of `The code under review is your only source`, and the sentences that a ruling fixes across bodies. Change a ruled sentence in the file and in every body that holds it at once, or not at all. A shared block may change, but only in every judge body at once, with a wording-test record by the skill `test-agent-wording` for each body it changes. An invented example in a shared block reaches every judge.

The check `ruled-sentences` reports a body that does not hold its ruled sentence, class `ruled-sentence-missing`.

## 10. The size of a body

Keep every body under the token limit of `limits` in `.claude/maintainer-settings.json`, because a judge reads 1 abstraction per judge call and its body is paid on every judge call. Before you add text, ask whether a script can state the fact as data, and remove text that code can replace.

The check `size` reports a body over the limit.

## 11. Neutral to every language

Use no word tied to 1 language or framework where a neutral word exists: write a missing value, a closed set of named cases, a chained call that takes a function, and a marker, and no annotation name or framework name. A term the book uses for a general design idea, such as builder or guard clause, stays. Before you add a rule, write 1 line on how it reads in 2 language families, and let its fix name what the code must reach, not the form of 1 language. A name that a language or a framework fixes, and a naming style of a language or a team, is not judged, unless the code under review is that language or framework. An example shows the shape and never closes the list: prefer the example of the book, and vary the domains where there are several. The screen `screen-io` may name languages and libraries, because its work is how they behave; every other screen question quotes no book and holds across stacks.

## 12. A judge knows only its own work

Write each judge to reason on its own. No judge body names the refuter, the verifier, a verdict or a question for them, because a judge that writes for a later agent stops judging. The verifier is not a second judge.

## 13. The form in force today

A book example verified with `grep -c -F` may stand in a rules entry today. The stricter form, with no code at all, the names of the book patterns in italics and about 30% less text, is paused, and it waits as a change set aside, with what reopens it; it applies only to a body on the list of rewritten bodies of the fake runtime, which is empty.

## 14. A body change is measured

Load the skill `test-agent-wording` before you change the body or the model, effort or tools of an agent file. The commit gate refuses a staged agent body whose hashes no record holds, under `.claude/skills/test-agent-wording/records/` or under the local `.workspace/wording-tests/`. The hashes cover the body, the model, the effort, the tools and `omitClaudeMd`, so only a change of the name or the description is free.

The check `wording-test-records` reports a missing or wrong record, classes `wording-test-record-missing`, `wording-test-record-mismatch` and `wording-test-record-line`.

## 15. The agent file is the source

Edit each agent file under `plugins/laminar/agents/review/` directly, because it is the source. Its frontmatter holds the model, the effort, `omitClaudeMd` and the tool list, and no `cacheTtl`, because the measured usage showed that the setting never applied. The approved drafts of bodies and the retired text of the skills, where a local copy under `.workspace/` holds them, are records, read to see what was approved and never edited to change a body.

## 16. The bodies of the design skill

The bodies under `plugins/laminar/agents/design/` are the writer, the change forecaster, `design-answer-check`, `design-self-check` and `design-build` of the skill `design`, and they are no judges: sections 1 to 9, 12, 13 and 14 hold only for the bodies of the review, and sections 10, 11 and 15 hold for them too. Each such body holds every fixed rule of its agent, and the file that starts it, the reference file `writer.md`, `forecaster.md` or `answer-check.md` of the skill, or the writer workflow for `design-self-check` and `design-build`, holds only the inputs of each run under their labels and what the designer or the writer workflow does with the answer, so a rule stands in 1 place. Its frontmatter pins the model, the effort, `omitClaudeMd` and the tools, chosen by what the agent does: the writer edits code, builds and runs tests, the forecaster reads git history with git reads only, `design-answer-check` reads the code and the rules and writes only its return file, on Opus because its work is a review of a design, `design-self-check` writes the returns of the review workflows and runs the review commands of 1 migration group, and `design-build` compiles the change once after the last migration group, runs the test files of the groups and writes no code. A change to the writer body that can change what a writer writes is measured by the writer A/B of the skill `test-agent-wording`, because the commit gate keeps wording-test records for the review bodies only.
