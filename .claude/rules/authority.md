---
paths:
  - "plugins/**/*.md"
  - "README.md"
  - "plugins/laminar/skills/*/scripts/**"
  - "plugins/laminar/workflows/**"
  - "plugins/laminar/hooks/**"
---

# Rules on what decides a rule

Contents: 1. The book is the authority · 2. Never against a sentence of the book · 3. Book names and names of the review · 4. Every check by its cognitive failure · 5. No tuning to 1 case · 6. No client word · 7. No taste the book does not state · 8. A ruling on 1 case stays with that case · 9. A repository convention never clears a finding · 10. No single design style · 11. The stance files are designs to pass · 12. Name words and folders · 13. A narrow rule is a project convention

These rules hold for every rule of the agent bodies, the `code-style` skill, the `check-conventions` skill and the eval suite, and for the text of the checks and messages of the scripts of the plugin. They decide where a rule may come from, so they hold before any rule of form.

## 1. The book is the authority

Build every rule on the book *Laminar Software Design*, and on its own sentence where one exists. The book is the only source of the rules of this plugin, so a rule with no root in the book is the taste of its writer. The book is published, so its words, the word Laminar and its defined words may stand in every shipped file. The repository of the book is private, and the team can read it. Its root is `book.root` of the local settings, `.claude/maintainer-settings.local.json`. The root may be a folder of flat `.md` files, where the folder itself is the manuscript, or a book project, where every other path of the book is read from its `book.yaml`. This repository never edits the book: where a book word should change, write a note for the book project, which the book's author decides.

## 2. Never against a sentence of the book

Write no rule that goes against a sentence of the book. A rule of the review or of the skill may be narrower than the book only by a recorded ruling of the book's author, and then it still applies the test of the book. An eval expectation never accepts a check that the book rules out. A contradiction with the book makes the review report what the book calls good code.

## 3. Book names and names of the review

Say which names are the book's and which are the review's own, and call a name the book's only where the manuscript holds it. A reader who looks for a name of the review in the book finds nothing and loses trust in every other citation.

## 4. Every check by its cognitive failure

Frame every check of the review by the cognitive failure it detects, or by its correctness or performance reason, and never as a check of a principle, such as an encapsulation check. The 2 principles say how to fix code, and a cognitive failure says why a reader fails, so a check framed by a principle reports shapes that cost the reader nothing. A question inside a check of the review of any abstraction may ask in another way than the book, also directly about a principle, where its right answer reports nothing that the book calls simple and passes nothing that the book calls a failure; the finding still names the failure. Reason from the general question of the book: the patterns of the book are examples and not targets, so no rule checks a shape against a pattern for its own sake.

## 5. No tuning to 1 case

Write every sentence for every case of its rule. Before a sentence or an example goes in, ask: is it still right on code of another domain and another language, which holds none of the names of the case? Where it is not, the content goes into the eval case and not into the rule. A fix proposed for 1 case is not a rule. A rule that fits 1 case moves the review on that case and pulls it the wrong way on the others.

## 6. No client word

Keep every client word of a project out of every file of this repository outside its project folder, in any form: the name of the company, its product names and its internal project names. The repository is public, and 1 such word tells every reader whose code the skill was measured on. A file names a project only by its project alias, by `.claude/rules/projects.md`. A misfire or a miss on 1 measured repository is never by itself the reason for a word or a rule, and a missed defect is acceptable, because the plugin is generic. The client words of a project stand only in its project folder under `.workspace/projects/`, which git ignores.

The rules check `client-words` reports such a word, class `client-word`, and names only the project alias. The check `banned-strings` reports the marker strings of the files of the local excluded list.

## 7. No taste the book does not state

Add a rule the book does not state only after an explicit ruling of the book's author, recorded in the decisions record in the words of the book's author. Without that ruling the rule is the taste of its writer, and the book's author rules only on what the book leaves open. Before such a rule goes to the book's author, ask whether its topic is one of the 3 qualities of the book at all, which are simple, correct and fast enough as the book defines them. A concern that the book does not treat, such as keeping stored data readable after a rename of a stored name, is a convention of the project by section 13, and no question goes to the book's author. A rule that clears a finding with neither a book sentence nor a ruling is removed. A rule the book's author declined comes back only by a new ruling. A shipped file never names a decision number, a date or a maintainer file, so the source of a ruling stands only in the decisions record.

## 8. A ruling on 1 case stays with that case

When a person rules on 1 piece of code, ask that person whether the ruling holds for every case before you write it as a rule, with the count of `.claude/rules/session-work.md`, section 5. A ruling on 1 case often rests on what that person knows about that code, which a judge of other code cannot see.

## 9. A repository convention never clears a finding

Keep every rule of the book in force where the reviewed repository repeats the opposite form. A finding may name a repository convention, a form that the reviewed repository repeats, as context, but no rule rejects or lowers a finding because the repository does the same elsewhere, and no rule of the `code-style` skill tells a writer to copy what the project already does. Otherwise every repeated defect clears itself. A project overrides only the rules of the skill, and only through its own conventions files, never a design direction of the book. The 1 exception is the review of any abstraction: there a project may narrow the scope of a check of the book through its own conventions files, such as to leave out the headings of a fixed template, and the report lists each abstraction that a narrowing leaves out. A project never turns off a check of the book and never adds to one.

## 10. No single design style

Let every design pass that the book accepts. A rich model and an anemic model both pass, and a guard that returns early and a condition that wraps the steps both pass. A rule may judge what a name predicts, and never which style the author of the code chose, because the book accepts both.

## 11. The stance files are designs to pass

Read the stance files of the book's author in the book repository, `thinking/author/stance.md` and `stance-details.md`, as code that a review must pass with no finding, and never as a source of rules. They show the designs the book's author holds good, so a rule that reports one of them is wrong.

## 12. Name words and folders

Fix a name word or a folder in a shipped rule only where a sentence of the book states it, such as the names and the folders of *Hexagonal Architecture*. Elsewhere let the rule ask for the word that the language, the framework or the field commonly gives that work, and give words only as open examples, because a word or a folder that 1 project chose makes the review report the good code of every other project.

## 13. A narrow rule is a project convention

Keep the plugin to general rules built on the book that fit every project, and put a narrow preference on a name or a shape into the conventions of a project. When a person corrects a name or a shape in code you showed, first check whether the plugin or the conventions of the project already state it. Where neither does, propose it as a convention of that project, or of the fictional project of an eval case through its own conventions folder, and never as text of the plugin. Propose a rule of the plugin only where the book states the direction and the rule holds for every project. An example that the book prints shows 1 idea and is no rule: a get may return a missing value or fail. A remark on 1 piece of code is a preference of its project, and many precise rules of the plugin would each pull the review the wrong way on other code.
