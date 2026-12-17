# The decisions of the design model

Contents: `conventions` · `owners` · `questions` · `renamedKeys` · Which script reads which key

This file holds the decisions half of the design model, the 1 top-level key `decisions`. The designer writes `owners` and `exits` in pass 1 with the tree, and the `placement` of each owner and the other keys in pass 2 on the tree that passed the shape check (`design-model.md`, section 2). Every key that names an abstraction holds a display name (`design-model.md`, section 5).

This file holds `conventions`, `owners`, `questions` and `renamedKeys`. `design-boundaries.md` holds `entries`, `exits` and `tests`, the decisions of each boundary, and `design-findings.md` holds `findings`, `stops` and `scriptCases`, which the designer fills from what the review, the checks and the writer return. Each key is a list of objects, except `conventions` and `tests`. A text key holds 1 sentence or a short phrase in the words of the business.

## `conventions`

An object, required. The designer reads the project conventions at step 1 of the procedure, before the tree, and records them here in pass 2. It records the project conventions the designer read, as the skill `check-conventions` finds them: each `.md` file under `.claude/rules/conventions/` of the repository whose `paths:` match a folder of the model or a file that the model creates, moves or modifies, a test file included, and each file there with no `paths:`. A project convention may set the zones and their zone order, the naming grammar, the folder layout and the test file suffixes. It overrides a rule marked narrower than the book, and never a format of this skill or a design direction of the book.

| Key | Type | Required | Read by |
|---|---|---|---|
| `folder` | text: the folder searched | yes | design check, render |
| `found` | true or false | yes; where it is false, `design.md` says so in its first line | design check, render |
| `files` | list of paths | yes; empty where none is found | design check, which reports a file of the folder that the list does not hold; render |
| `zoneOrder` | the path of the conventions file that holds the fenced block `zones` (`design-model.md`, section 3), or `default` for the default zone order of the design skill (`design-checks.md`, section 2) | yes | design check, render |
| `testNameForms` | list of texts: each form of a test name that the conventions file of the language of the tests states, such as `should<Outcome>When<Condition>` or `test_should_<outcome>_when_<condition>`, where a word in angle brackets stands for 1 or more words | no | design check, which reports a test name that fits no form; where the key is missing, it reports only a name that states no behavior: 1 word, or `test` and the name of a method of the model |
| `overrides` | list of objects: `kind`, 1 of `override`, `contradiction` and `proposed`, with the keys of its kind below | no; 1 object per clash of a project rule with a rule of the skill `code-style`, written once per plan | design check, which reports `override-on-a-book-rule` and `override-file-unlisted`; answer check, which judges each `override`; render, which prints each `override` and `contradiction` in the head of `design.md` and each `proposed` rule under its own heading |

```json
"conventions": { "folder": ".claude/rules/conventions", "found": false, "files": [], "zoneOrder": "default", "testNameForms": ["should<Outcome>When<Condition>"] }
```

Each object of `overrides` names its rules by the ids of the findings of the skill `check-conventions`: `project <file> §<n>`, with the path of the file under the conventions folder, and `code-style <file> §<n>`, with the name of a reference file or a conventions file of `code-style`. `says` quotes the clause of the `code-style` rule word for word.

- `override`: a rule that a project conventions file states wins over a rule of `code-style` marked narrower than the book. Keys: `kind`, `project`, `codeStyle` and `says`. Record it only from a rule that a file of `files` states, never from an answer alone. The writer and the skill `check-conventions` already follow the project file; the object records the clash once, so `design.md` prints it in its head and no question asks it again.
- `contradiction`: a rule that a project conventions file states contradicts a design direction of the book. The design follows the book. Keys: `kind`, `project`, `codeStyle` and `says`. `design.md` prints it in its head, and the skill `check-conventions` reports the same contradiction on the line of the conventions file.
- `proposed`: in the mode with a user, the user rules on a project form that no project file states, such as a suffix word that a rule marked narrower than the book forbids. Keys: `kind`, `codeStyle`, `says`, `question`, the id of the question that the user answered, and `rule`, the text of 1 project rule in the form of `../check-conventions/references/project-conventions.md`, for the project to add to its folder, with the bullet `- Overrides:` that names the rule of `codeStyle`, because the skill `review` and the skill `check-conventions` read the override only from that bullet. You write nothing into the repository, so a `proposed` object overrides nothing: until the project adds the rule to its folder, the rule of `code-style` holds for the names of the model and for the writers. In autonomous mode, write no `proposed` object, because an override that no file states would be a silent override.

The design check reads `overrides` at no agent cost. It reports `override-on-a-book-rule` where the section that `codeStyle` of an `override` or a `proposed` object names does not stand in the skill `code-style`, does not hold the clause of `says`, or holds no mark narrower than the book in a file whose lead does not mark the whole file. Where the line that holds the quoted clause, a paragraph or a bullet, carries the mark itself, the check reads that line alone: it prints nothing, unless the line also cites the book. Where that line cites the book too, or where the mark stands only in another line of a section that cites the book, it prints that defect as a recheck case, because whether the mark reaches the quoted clause is a reading. Such a clash is never an `override`, so write it as a `contradiction`, and the design follows the rule of `code-style`. With `--repo`, the design check reports `override-file-unlisted` where the file that `project` of an `override` or a `contradiction` object names is not in `files`, is not in the current tree, or holds no section of that number. The 3 kinds and the 2 defects are a format of this skill, not of the book.

```json
"overrides": [ { "kind": "override", "project": "project java.md §1", "codeStyle": "code-style java.md §2", "says": "use Optional" } ]
```

## `owners`

1 object per business decision that the change makes or moves. The book: "one abstraction owns the decision, and every caller reaches it through that boundary" (*What Correctness Means*, *Have a Single Owner*).

| Key | Type | Required | Read by |
|---|---|---|---|
| `decision` | text, in the words of the business | yes | design check, render |
| `owner` | display name of the class or method that makes the decision, never a type that only holds a value, a key, a table or functions that the callers decide with, other than a closed set of values, which owns only which values exist; a class of work whose method takes the domain object and makes the check itself, such as a booking validator, is an owner of a check that is no rule of what 1 of the objects holds, such as the fit to a storage column, while a rule of what 1 object holds stays owned by that object; a class of static functions is never the owner of such a check, also where the change already holds it | yes | design check, which reports 2 owners of 1 decision and an owner the model does not hold, and a new owner method whose values no input gives as a recheck case (`owner-without-its-values`, `design-checks.md`, section 4), and a refusing owner in a class of static functions as a recheck case (`owner-in-a-class-of-static-functions`); render |
| `placement` | text: 1 sentence on why the owner stands where it stands, which names the input or the reader that decides its place, such as the callers that reach it or the folder whose part it is | yes, written in pass 2 for every owner | design check, which reports an owner with no `placement` (`owner-placement-missing`); render, which prints it beside the owner |
| `callers` | list of display names, or the word `framework` for a method that the host framework calls, such as an exception handler or a scheduled method | yes; empty only for an entry | design check, which resolves each display name and accepts `framework`, and with `--repo` reports a path that builds an object whose constructor lost a check to this owner and reaches no caller (`check-left-the-constructor`, `design-checks.md`, section 4); render |
| `forecast` | object, written by the change forecaster | yes, before depth is decided | design check, render |
| `depth` | object: `shape`, `takenBy` and `reason` | only where the owner hides a choice, or where the forecast is high within 1 year, also where the minimum fix stands | render |

`forecast` holds `sixMonths`, `oneYear` and `threeYears`, each `low`, `medium` or `high` and never a number; `change`, 1 of `new variant`, `new rule`, `new caller`, `replaced technology` and `removal`; `evidence`, 1 of `domain`, `roadmap`, `churn` and `none`; and `reason`, 1 sentence that names the fact of the domain or the roadmap words. The render prints each forecast as an expectation, and a forecast whose evidence is `churn` or `none` as a guess; `forecaster.md`, section 5, says how far a forecast counts. `depth` holds `shape`, the shape the designer chose, `takenBy`, 1 of `user`, `forecast` and `designer`, where `forecast` stands only for a boundary that a forecast with evidence `roadmap` added (`designing.md`, section 7), and `reason`. The book: "a factory is worth adding only when the choice it hides has more than one answer in this system" (*The Encapsulation Principle*, *Depth Is a Design Decision*). The 3 values, the 3 horizons and the closed lists are a format of this skill, not of the book.

```json
{ "decision": "labour price", "owner": "InvoicePricing#priceLines", "placement": "only invoicing reads", "callers": ["JobInvoicing#priceWork"],
  "forecast": { "sixMonths": "medium", "oneYear": "high", "threeYears": "high", "change": "new rule", "evidence": "domain", "reason": "rates change yearly" },
  "depth": { "shape": "1 concrete class", "takenBy": "designer", "reason": "1 rate today" } }
```

## `questions`

1 object per fact the code does not show, such as the depth of a boundary, a threshold, a boundary between 2 applications, or a change of an existing output that a program outside the application reads. The form of a new output, such as the status code of a new failure, the fields of a new response or the form of a new line of a document, is no question: the code shows no fact that decides it, so the designer decides it and writes it in the model (`design-boundaries.md`, `entries`).

| Key | Type | Required | Read by |
|---|---|---|---|
| `id` | text with no space | yes | design check, which resolves each `failure.question` that names it; render |
| `fact` | text | yes | render |
| `options` | list of objects: `name` and `shape`, the tree or the signatures of that option, and `code` | yes, 2 or more | render |
| `code` of an option | text: the code of that option in the language of the scope, the signatures and the body of each method and the fields of each type that differ between the options, written by the skill `code-style` | where the option adds, removes, merges or splits a class, by the words of its `shape`, or removes or merges a class that its `shape` names | design check, which reports `option-without-code` where it is missing; render, which prints it under its option |
| `recommendation` | text: the option name, then the reason | yes | render |
| `autonomous` | `default`, `stop` or `open` | yes | design check, render |
| `answer` | object: `option` and `by`, 1 of `user`, `default` and `delegate`; with `delegate`, also `says`, who answered on the user's delegation | only once the question is answered | design check, render, which prints an answer by `delegate` as `answered on the author's delegation by <says>` |

`autonomous` says what happens where no user answers. `default`: the question takes its `recommendation`, for every kind of question, and `design.md` prints it as a decision taken by default; for a failure policy the recommendation is the first choice of the failure line that fits the execution. `stop`: the run stops before any writer runs. Only 2 kinds of question take it: a change of an existing output that a program outside the application reads, because such an output never changes without a user, and an open item of the answer check. The question on such an item has the id of the item (`answer-check.md`, section 5). `open`: the question stays a question, and the writer writes no code across it. Only a question that decides no line that a writer writes in this change takes `open`, and a question that decides a signature, a constructor or a failure line never does (`designing.md`, section 1). A shape finding open after the ceiling is no question and takes none of these answers: it has no recommendation, so it ends the plan with the outcome `question` where no user or decided list decides it (`design-findings.md`, `findings`). These answers are a format of this skill, not of the book.

```json
{ "id": "finish-response", "fact": "response readers", "options": [ { "name": "new response", "shape": "FinishedJobResponse" }, { "name": "1 more field", "shape": "RepairJob plus invoice" } ], "recommendation": "1 more field", "autonomous": "stop" }
```

## `renamedKeys`

1 object per key of a configuration file, such as YAML or properties, that the change renames. The model holds no class for such a file, so no `oldName` can state the rename. Empty or left out where the change renames no key. The migration script writes 1 step per group that names every place of the old key with its line: the configuration, the class that binds it, the tests and the documents (`design-checks.md`, section 5). `design.md` lists each new and old key with its reason after the tree.

| Key | Type | Required | Read by |
|---|---|---|---|
| `oldKey` | text with no space: the whole key with its path, as the configuration files of the current tree hold it | yes | design check, which looks for it in the tree; migration script; render; answer check |
| `newKey` | text with no space: the whole new key with its path | yes | design check, migration script, render |
| `reason` | 1 sentence: what the old key made a reader predict and the new key says right | yes | design check, render, answer check |

```json
{ "oldKey": "shop.orders.max-retries", "newKey": "shop.orders.retry-limit", "reason": "the first try counts too" }
```

## Which script reads which key

The prepare command reads no key of `decisions`, so no judge of the shape check reads a decision. The design check and the render read every key of this file, as each table says. The migration script reads `renamedKeys` alone.
