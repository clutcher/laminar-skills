---
paths:
  - "plugins/laminar/skills/abstraction-guide/**"
---

# Rules for the text of the skill abstraction-guide

Contents: 1. Words that fit any abstraction · 2. 1 home for each rule · 3. A sentence of the book or a label · 4. What the guide leaves open · 5. The aim is the book · 6. The size · 7. Names and structure count in full · 8. The checks stand in 1 file · 9. A change is audited

The guide gives a writer questions for the own draft, before any review runs. `.claude/rules/authority.md` says where a rule may come from, with the client words and the tuning to 1 case, `.claude/rules/prose.md` holds the form of the text, and the start of the `SKILL.md` of the guide, before its section 1, says what each label means. This file holds only what the guide needs beside them.

## 1. Words that fit any abstraction

Write each question and each rule in the words of the book for any abstraction: the name, the name of the enclosing abstraction, a part, a detail, the boundary and the owner. Before a rule goes in, read it on 3 unlike cases, which are a thing with no software, such as a floor plan, a class and an API, and keep it where it reads right on all 3. The writer brings the technique, and the guide brings the question, so a rule in the words of 1 technique is lost to every other writer.

A technique stands in the text as an example or as a pointer to the general question.

## 2. 1 home for each rule

Write each rule 1 time, in the general files under `plugins/laminar/skills/abstraction-guide/references/any-abstraction/`, and let every other place point to it, because 2 wordings of 1 rule drift apart and the writer then follows the one that was read last. A place that must say a rule again, so that a writer opens 1 file less, names the place it stands in for. A file under `plugins/laminar/skills/abstraction-guide/references/software/` holds what the general question means for software and what the book says of software alone. Each file holds 1 thing that a writer decides, and `SKILL.md`, section 5, names the files for each kind of work.

The guide stands on its own. Write each general rule that a design needs into it, also where the skill `code-style` or a convention holds the rule too, because an architect loads neither while it designs. What holds for 1 project alone stays in the conventions of that project.

Add a file for 1 technique only after a trial or a review shows a design where the general questions, read right, are not enough. First repair the general question, because the repair then helps every technique.

## 3. A sentence of the book or a label

Let each sentence that tells the writer something about a design come from the book, word for word in quotes, or carry the label of a reading, so the writer knows whose word it is. An example, and a sentence that only leads through the guide, need no label. Quote the book for what the book uses the sentence for. Where a sentence goes past the book, label it, and where it goes against the book, take it out, because a label repairs no contradiction.

## 4. What the guide leaves open

Leave the layout and the order of calls to the writer, because the book accepts several of each. Show a layout only as 1 example among others.

Judge a rule or a state over all abstraction levels that a request passes, because an outer abstraction may settle what an inner one leaves open. Let a question say so where a writer could ask it of 1 abstraction level alone.

## 5. The aim is the book

Measure a change of the guide by the questions of the book: does the design that follows it hide what it should, predict what it does and give each decision 1 owner? A schema, a design or a document that exists already can show where the guide misleads, and its likeness is never the aim, because it carries the choices and the limits of its own project. State what such a case shows as a general question, and give it an example from another domain.

## 6. The size

Set no limit on the whole guide, because each new direction of the book would then push another one out. What counts is the text that 1 piece of work loads. Divide the files by the work of a writer, let `SKILL.md` say which file is read for which work, and move a question that a piece of work does not need out of the file that it loads. This command gives the bytes of each file and of all, and about 4 bytes are 1 token:

```bash
find plugins/laminar/skills/abstraction-guide -name '*.md' -exec wc -c {} +
```

Add the files that `SKILL.md` names for 1 piece of work, such as a whole design or a small change, and compare the sum with the one before your change. Where it grows, cut what the guide says in another place and what gives no direction. A direction of the book never goes for length alone, because the writer cannot see that it is missing.

## 7. Names and structure count in full

Give a wrong name, a part with no name and a wrong structure the same weight as a wrong owner or a wrong state: say what each costs the next reader and the next change. A writer who reads that a name is a small matter leaves it as it is.

## 8. The checks stand in 1 file

Write what the review checks, reports and leaves out only in `checks-of-the-review.md`. Elsewhere the label (not asked by the review) is the only word on the review beside a question, because a check changes more often than the book, and a writer designs for the reader and not for the check. The rules check `guide-records` compares the questions and the guide sentences of that file with the scripts of the checks.

## 9. A change is audited

After a change of a question, a rule or an example, let an agent that did not write it run the audit of the guide, by the skill `improve-guide`, which also gives the order of the whole work on a change. The writer of a sentence reads it in the meaning it was written with, and so misses the second one.
