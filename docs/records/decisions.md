# Decisions

Every decision of this repository, decided or still open, so that no review or session raises a decided item again. Read the index with `python3 .claude/skills/run-checklist/scripts/decisions/decisions.py index`, open an entry with `show ID`, and find the entries a finding may repeat with `match TEXT`. The format is described in `.claude/skills/run-checklist/scripts/decisions/decisions-format.md`. `decisions.py check --fix` rebuilds the index.

## Index

| Id | Status | Title |
|---|---|---|
| D14 | DECIDED / changed | A finding on a boundary never stops the checks inside it |
| D23 | OPEN / fix owed | A deployable that reads the table of another deployable is a finding; parallel collections are not |
| D46 | DECIDED / changed | A field is a variable item only where its name says more than its type, and the changed fields of 1 class are 1 item |
| D47 | DECIDED / changed | The same finding on the same data at several boundaries stays several findings |
| D58 | DECIDED / changed | A result holds its item only where its quotes lie in its own lines, and the method judge compares only what a name claims |
| D67 | DECIDED / changed | A schema is judged from the schema change alone |
| D71 | DECIDED / changed | The verifier keeps, lowers, combines or rejects |
| D72 | DECIDED / changed | The rule sections of every body, and a type a platform forces into each service |
| D105 | DECIDED / changed | A typed read from an untyped store is no Fail Fast, and the status code of another application is its answer |
| D107 | DECIDED / changed | Every method name starts with a verb, and a name that relates instead of acting is a prediction failure |
| D135 | DECIDED / no change | The verifier stays on Opus |
| D151 | DECIDED / changed | A rule that flags a book example, and the builder step of the book |
| D152 | DECIDED / changed | When a parameter is too broad |
| D154 | DECIDED / changed | The summary of a finding is 1 short sentence |
| D164 | DECIDED / changed | A finding rests on the cognitive failure, and a type a module exposes is no copy of its domain type |
| D165 | DECIDED / changed | Edge classes may aggregate, and a field that is no part of its record is a belonging question |
| D184 | OPEN / fix owed | The inputs of the design skill |
| D191 | DECIDED / changed | The review judges run on the model; the design judges come from the book |
| D198 | OPEN / fix owed | A depth judge of the design skill, framed by cognitive failures |
| D210 | DECIDED / changed | The session commits each migration group; a writer never commits |
| D273 | DECIDED / changed | The review and fix loop: a finding key by script, a decided input, and conditions |
| D280 | DECIDED / changed | 1 list of end words serves the method judge, the script and the code-style skill |
| D281 | DECIDED / changed | A rename that only appends the noun of the parameter adds no meaning |
| D282 | OPEN / fix owed | 4 forms of a test and a log write that the book does not decide |
| D284 | DECIDED / changed | A wording with no measured effect may ship where it makes the skill more coherent with the book |
| D292 | DECIDED / changed | Findings name only names that stand in the code or the rule |
| D293 | OPEN / fix owed | Rulings on renames, libraries, work-class words, collection holders, name pairs, schema names, shared folders and test injection |
| D311 | OPEN / fix owed | The writers build after the last group by default, and that build only compiles where it would run every test |
| D320 | DECIDED / no change | A check of 1 status value beside a closed switch stands until a second value of its kind exists |
| D321 | DECIDED / changed | A consistency check keeps the book, the skills and the rules of a project from pulling code in opposite directions |
| D335 | OPEN / fix owed | The review judges move to a split by natural question, Sonnet first |
| D339 | DECIDED / changed | A check that several domain objects need is owned by a validator that takes the domain object |
| D348 | DECIDED / changed | The main session may delete any branch except main |
| D355 | DECIDED / changed | The maintainer settings are JSON files |
| D360 | DECIDED / changed | Project folders under .workspace/projects/ register a project |
| D372 | DECIDED / changed | The layout of the maintainer skills |
| D373 | DECIDED / changed | What the checklist and the hooks cover |
| D377 | OPEN / fix owed | A pull request lands its commits on main as they stand |
| D378 | DECIDED / changed | The checks over the newly published text |
| D403 | DECIDED / changed | The team uses BMad and everything it provides, and keeps its defaults |
| D407 | DECIDED / changed | The fixes of the 0.80.0 compare, ranked by the kind of check that proves each |
| D408 | DECIDED / changed | The book lives in its own repository of flat markdown files, and the glossary slice is tracked here |
| D413 | DECIDED / changed | The decisions record keeps the rule, its reason and the idea it rejects, under caps that a script enforces |
| D418 | DECIDED / changed | The instructions of the repository stand in AGENTS.md alone |
| D420 | DECIDED / changed | A push to main and every force push stay blocked for every session |
| D424 | DECIDED / changed | The temporary folder of a subagent stands outside every git working tree, and a rework note goes into the ticket |
| D425 | DECIDED / changed | A comment stays only for domain knowledge from outside the code or the reason of a deliberate sacrifice |
| D426 | OPEN / fix owed | The simplicity rules of the book judge any abstraction, a technical document and its own structure included |
| D427 | OPEN / fix owed | A review of a document reports the cognitive failure that its source shows, with no invented owner and no fix |
| D432 | OPEN / fix owed | The review of any abstraction ships as 2 skills, abstraction-guide and abstraction-review, which any writing process can call |
| D438 | DECIDED / changed | The rules on invented domain types are 1 coherent set built from the cognitive failures, not from code constructs |
| D439 | DECIDED / changed | A type for each case is offered only where a business rule forbids a state to hold a field, and the 2 forms of Exclude Illegal States are ordered |
| D440 | DECIDED / changed | A rule about an act is checked where the act happens and never splits the type of the object |
| D441 | DECIDED / changed | A copied fact beside its source is a finding, and a deliberate sacrifice for performance keeps only a concise comment |
| D442 | OPEN / fix owed | A boolean that names 1 point of a process is an Unnamed Part failure, and the book's isActive stays a real state only as a property of the thing |
| D443 | DECIDED / changed | A closed set holds only values the business names, and an unknown value is a value of the domain |
| D445 | DECIDED / changed | A type that holds only functions or 1 collection is no domain object, and a carrier of fields stays the type of its caller |
| D446 | DECIDED / changed | A field that puts a thing into a category belongs to the class of that thing only where the category is one of the thing itself |
| D447 | DECIDED / changed | A name is fixed only where a book sentence states it, so naming section 8 holds no example of a set of states ending in Status |
| D448 | DECIDED / changed | The size limit of an agent body is 15000 tokens and of a code-style reference or conventions file 150 lines |
| D449 | DECIDED / changed | A batched release gates each body by its target cases, and the verify stage is never replaced by that gate |
| D461 | DECIDED / changed | The checks of ignored files leave out the .jsonl logs under .workspace/ |
| D465 | OPEN / fix owed | A project narrows a laminar rule or turns off a code convention, and never turns off or extends a laminar rule |
| D467 | OPEN / fix owed | The eval documents follow the templates of the architect of BMad, cover each of them, and hold a part that no tuning reads |
| D474 | OPEN / fix owed | The review of any abstraction runs on a new engine and new judges beside the code review, which may later migrate onto them |
| D452 | DECIDED / changed | An operation of a holder on what it holds is no business act for the verifier's business-act test |
| D453 | DECIDED / changed | The review recognizes 2 test layouts by script and sends every other test folder to the module judge |
| D454 | DECIDED / changed | The rules of the plugin rest on the book, so existing code, a count and a topic the book does not treat decide nothing |
| D456 | DECIDED / changed | The one-shot goal is a fix cycle with a staged bar, and the final code of a real case is no oracle |
| D457 | DECIDED / changed | A To-consider item is a question the code cannot answer, so the refuter never checks it |
| D458 | DECIDED / changed | Stories of release 0.80.0 close with no change of the plugin where the rule stands or the miss does not reproduce |
| D459 | DECIDED / changed | The design stories of release 0.80.0 ship by 1 gate run of frozen copies, and a recheck ships only where it fires on its reference case |
| D460 | DECIDED / changed | No ticket is dropped by a triage hint, and the memory notes of the repository live in the repository |
| D477 | DECIDED / changed | A design plan ends ready only on a whole run, and the plan chain, the cut run and the stopped group follow fixed rules |
| D478 | DECIDED / changed | The answer check and the script checks gate a plan, and a script check ships by a script test with a clean twin |
| D479 | DECIDED / changed | The texts of the design and the code style rest on the book: a domain type holds its direct parts, a builder names its effects, a step words its own values |
| D480 | DECIDED / changed | A wording or a script ships by a pass rule fixed before the run, and a failed bar allows no endless new wording |
| D481 | DECIDED / changed | An input check stands at each entry of the application, and a validator of the input is never behind the api |
| D482 | DECIDED / changed | Release 0.80.0 ships on its full eval suite and the replays, with the one-shot run as the test of 0.81 |
| D483 | DECIDED / changed | The plugin and the fix loop of a project stay apart, and the loop takes the findings of later reviews by fixed rules |
| D493 | OPEN / fix owed | The architect and the product manager of BMad rule the open points of the review of any abstraction, and the architecture holds the design details |
| D495 | OPEN / fix owed | The review of any abstraction is written whole first with no run, on 1 branch the commit gate exempts, and tested and fixed after |
| D498 | OPEN / fix owed | Every agent of the review of any abstraction runs on Haiku at low effort, and each judge asks 1 fast question on 1 abstraction per call |
| D501 | OPEN / fix owed | The smaller engine has no screen, refuter, verifier or vote, ships both skills, and a judge is stable only with 0 flips on the whole eval suite |
| D503 | OPEN / fix owed | The first release judges only PF1, UP1, IM1 and IM2, each declared for the type generic-abstraction |
| D504 | OPEN / fix owed | 2 or more inner abstractions that belong to the same part of an enclosing abstraction are details of that part, and the part needs a name |
| D510 | OPEN / fix owed | The 1-round goal of the architect and the first 4 goals block the first release, and each judge stays only where it passes its own gate |
| D511 | OPEN / fix owed | A judge declares the types it judges, the data it is sent and the rule that data must meet, and answers pass or fail only |
| D512 | OPEN / fix owed | The book words of the abstraction model: enclosing and inner abstraction, visible part and internals of the abstraction |
| D513 | OPEN / fix owed | The code review takes the terms of D512 in its output: the relation sibling splits in 2, and a run folder with a retired key is refused |
| D516 | OPEN / fix owed | The 7 open points of the write phase of the review of any abstraction are settled before its first run |
| D517 | OPEN / fix owed | The review of phase 1 of the review of any abstraction keeps the tree and the ids, and under follows the tree |
| D518 | OPEN / fix owed | The unnamed part check compares the inner abstractions with each other, and the guide says how to find the place of an abstraction |
| D519 | OPEN / fix owed | The engine of abstraction-review runs a check as a short list of steps, each a small question or a script |
| D520 | OPEN / fix owed | Inner abstractions are compared by the 1 choice that their enclosing abstraction makes |
| D521 | OPEN / fix owed | UP1 also asks whether 1 inner abstraction takes several others as 1 thing, and what a field says of the whole |
| D522 | OPEN / fix owed | A check of the review of any abstraction asks the writer where the document does not settle the answer |
| D523 | OPEN / fix owed | A document is read by scripts where it has a fixed form, and by small questions on Haiku where it is plain text |
| D524 | OPEN / fix owed | Each question of the review of any abstraction carries its own id, 1 script stands for each failure, and generic questions run on every abstraction |
| D525 | OPEN / fix owed | The guide teaches the design of any abstraction by the book, and it may ask more than the review checks |

## Dropped ids

D3, D22, D27, D28, D29, D34, D36, D59, D69, D74, D92, D93, D98, D106, D112, D114, D121, D123, D124, D125, D126, D128, D131, D134, D137, D139, D142, D146, D147, D149, D153, D163, D168, D176, D181.21, D181.33, D181.35, D181.36, D181.37, D181.38, D181.39, D181.40, D181.41, D181.44, D181.45, D181.47, D193, D194, D202, D203, D205, D206, D211, D217, D218, D219, D221, D230, D234, D235, D236, D239, D240, D242, D244, D247, D248, D252, D254, D257, D258, D259, D260, D261, D262, D263, D267, D271, D272, D276, D279, D285, D286, D289, D290, D291, D295, D296, D297, D300, D302, D308, D309, D310, D315, D317, D318, D322, D324, D325, D326, D327, D328, D329, D330, D331, D332, D334, D341, D342, D343, D344, D345, D346, D349, D350, D351, D352, D362, D364, D365, D379, D381, D405, DL-1, DL-3, DL-4, DL-10, DL-16, DL-17, DL-21, DL-24, DL-25, DL-26, DL-27, DL-29, DL-31, DL-33, DL-35, DL-40, DL-47, DLW-47, DL-48, DLW-48, DLW-49, DL-49, DL-51, DL-52, DL-53, DL-55, DL-59, DL-60, DL-61, DL-64, DL-71, DL-72, DL-73, DL-76, DL-77, DL-78, DL-79, DL-80, D9, D11, D15, D16, D181.8, D19, D20, D21, D24, D26, D181.26, D30, D100, D32, D33, D37, D38, D42, D68, D173, D43, D44, D45, D48, D49, D50, D51, D103, D52, D54, D55, D56, D57, D78, D283, D70, D60, D62, D61, D63, D64, D133, D181.17, D65, D179, D66, D75, D80, D89, D82, D81, D83, D90, D84, D86, D88, D91, D95, D99, D102, D101, D104, D108, D111, D141, D113, D115, D118, D119, D120, D129, D116, D117, D122, D130, D12, D132, D136, D138, D140, D144, D41, D160, D79, D18, D166, D175, D172, D176.2, D170, D171, D35, D181.1, D174, D177, D180, D181.2, D181.3, D181.30, D181.5, D181.6, D181.7, D181.10, D181.12, D181.18, D181.19, D181.20, D181.23, D183, D250, D185, D245, D256, D186, D233, D187, D188, D212, D189, D216, D241, D190, D197, D207, D209, D213, D215, D222, D313, D195, D208, D196, D224, D225, D228, D200, D214, D231, D237, D238, D220, D227, D229, D246, D223, D232, D249, D251, D201, D255, D266, D268, D243, D253, D269, D275, D288, D301, D305, D314, D323, D338, D270, D340, D353, D354, D369, D181.43, D370, D383, D181.46, DL-6, DL-5, DL-7, DL-9, DL-8, DL-11, DL-12, DL-36, DL-13, DL-14, DL-15, D181.24, DL-18, DL-28, DL-22, DL-19, DL-20, DL-23, DL-37, DL-38, DL-44, DL-32, DL-30, DL-34, DL-41, DL-42, DL-39, DL-43, DL-45, DL-54, DL-57, DL-58, DL-2, DL-65, DL-63, DL-70, DL-66, DL-67, D307, D337, D298, DL-69, DL-68, DL-74, DL-75, D31, D161, D148, D150, D155, D156, D157, D158, D159, D162, D444

## Details

## D14 A finding on a boundary never stops the checks inside it

- **Status:** DECIDED / changed
- **Idea:** Where an abstraction is wrong as a whole, skip the checks of what sits inside it.
- **Decision:** A finding on an abstraction never stops the review: every check of every abstraction inside it still runs, and nothing inside is dropped or ranked because of the outer finding.
- **Why:** A mechanical split keeps every inner defect, and the questions that find the first failure also find any new failure of the fix.
- **Decided:** 2026-09-10
- **Refs:** plugins/laminar/skills/review/SKILL.md
- **Keywords:** review: methods and classes, stage, inner defects, mechanical split

---

## D23 A deployable that reads the table of another deployable is a finding; parallel collections are not

- **Status:** OPEN / fix owed
- **Idea:** Parallel collections read by 1 index, and a deployable that reads the table another deployable owns, as findings.
- **Decision:** Parallel collections read by 1 index are no finding of their own. A deployable that reads a table another deployable owns is an Incomplete Mental Model at system scale; the finding says whether the repository holds an enforcement, such as an architecture test, and its direction names the owner's contract and that enforcement; a table declared a shared contract is no finding. Owed: no shipped judge reads such a table.
- **Why:** A table another deployable owns is the hidden implementation of a service, so a change to it gives the other deployable no signal.
- **Decided:** 2026-09-10
- **Keywords:** review: modules and boundaries, shared database, enforcement, system scale

---

## D46 A field is a variable item only where its name says more than its type, and the changed fields of 1 class are 1 item

- **Status:** DECIDED / changed
- **Idea:** Every field a change adds becomes a variable item, and most are injected dependencies named after their type.
- **Decision:** A field, constant, property or record component that the change adds or alters is a variable item unless its name only restates its declared type or is the plural of the single element type of a list or set; a map or any type with 2 or more type arguments is never left out, and a constant over a literal is always an item. The changed fields of 1 class that are items form 1 variable item, judged in 1 call that returns 1 finding per field.
- **Why:** A name that only restates its type gives no naming rule anything to judge, so it costs calls and finds nothing.
- **Decided:** 2026-09-25
- **Refs:** plugins/laminar/skills/review/scripts/code/extract/abstractions/variable/generic/fields/FieldItems.mjs
- **Keywords:** review pipeline and output, injected dependency, restates its type, keyed collection

---

## D47 The same finding on the same data at several boundaries stays several findings

- **Status:** DECIDED / changed
- **Idea:** Findings on 1 piece of data that a change carries across layers are grouped into 1.
- **Decision:** Where a change carries the same data across layers, a finding on it at each boundary is a finding of its own; the merge joins possible findings by abstraction and by the rules of plugins/laminar/skills/review/reference.md, never by the name of the data.
- **Why:** Each boundary is its own abstraction with its own fix, and 1 grouped finding hides the places a fix must reach.
- **Decided:** 2026-09-25
- **Refs:** plugins/laminar/skills/review/scripts/review/merge/draft/FixGroup.mjs
- **Keywords:** review pipeline and output, merge, grouping, boundary

---

## D58 A result holds its item only where its quotes lie in its own lines, and the method judge compares only what a name claims

- **Status:** DECIDED / changed
- **Idea:** A finding lands on the wrong holder, or the method judge reads a step that produces the named result as a difference of scope.
- **Decision:** In the merge a result holds the item only where every line it quotes lies inside its own lines, an annotation directly above its first line included. The method judge compares only what the name and signature claim, what the method gives back, what it changes and its effect outside; a step that produces the named result or change is no difference of scope at any level, and a class named for a workflow holds its coordinating method and each step as parts. A must-not line of the grader matches only the holder it names.
- **Why:** A finding on the wrong holder sends the fix to the wrong place, and a name predicts what a method does, never every step.
- **Decided:** 2026-09-30
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review pipeline and output, holder, merge, difference of scope

---

## D67 A schema is judged from the schema change alone

- **Status:** DECIDED / changed
- **Idea:** Judge a schema name against the implementation behind it, or leave out a field that restates its type.
- **Decision:** A naming or abstraction problem in a schema is found from the schema change alone. A name copied from a third party or a table is no rule of the book: the name must predict what the field holds. Every changed schema field is scheduled for the variable judge, and none is read as restating its type; the variable and class judges get no fill or caller of a schema item, only the same name on other types, and the entry boundary judge keeps the producer side. A type bound to a schema type, resolved through the framework and never by bare name, is judged in its code form, with the schema type printed under Declared by the schema and never a second finding or Also in place; a type a framework generates from a schema is the exposed type of the boundary.
- **Why:** A reader of the schema sees only the schema, and 1 thing declared in 2 forms is 1 contract that the reader fixes where it starts.
- **Decided:** 2026-10-01
- **Refs:** plugins/laminar/skills/review/scripts/code/extract/abstractions/variable/generic/fields/FieldItems.mjs
- **Keywords:** review: methods and classes, schema field, restates its type, implementation names
- **Merged:** D181.9

---

## D71 The verifier keeps, lowers, combines or rejects

- **Status:** DECIDED / changed
- **Idea:** The second read can only keep, lower or reject, so 2 checks naming 1 missing decision print as 2 findings.
- **Decision:** The verifier keeps, lowers, rejects, or combines 2 or more possible findings of 1 item that rest on the same lines and name 1 missing decision into 1 finding, whose lead names each check joined by ` / ` and gives each direction; different defects stay separate. It never raises a confidence and never turns a finding into a consideration or back. Every judge body says 1 possible finding per finding, and a question to the author counts as 1.
- **Why:** 2 checks on 1 missing decision are 1 defect for the reader, a confidence raised by a second read adds no fact, and other output forms moved a judge to findings the cases forbid.
- **Decided:** 2026-10-01
- **Refs:** plugins/laminar/agents/review/verifier.md
- **Keywords:** review pipeline and output, combine, keep, lower
- **Merged:** D181.32

---

## D72 The rule sections of every body, and a type a platform forces into each service

- **Status:** DECIDED / changed
- **Idea:** Judge body headings say the same thing twice, and a type a platform makes each service declare draws a full finding.
- **Decision:** Every judge body and the verifier name their rule section `<X> rules` with the subsections Principles, Patterns (each quoted), Derived patterns (built from a named principle) and Review conventions (what the book leaves open), plus When to report. No body names a decision entry, a date or a maintainer file. A type the platform makes each service declare may draw at most 1 Incomplete Mental Model at low confidence.
- **Why:** 2 headings that predict the same content hide where a rule stands, and a copy the platform forces is no choice of the author.
- **Decided:** 2026-10-01
- **Refs:** .claude/rules/agent-bodies.md
- **Keywords:** review pipeline and output, Principles, Patterns, Derived patterns

---

## D105 A typed read from an untyped store is no Fail Fast, and the status code of another application is its answer

- **Status:** DECIDED / changed
- **Idea:** A read from an untyped store that gives the missing answer on a type mismatch is Fail Fast, and a literal compared with another application's status is a copied decision.
- **Decision:** A read from an untyped store that checks the type and gives the normal missing answer on a mismatch is no Fail Fast finding, whether or not writes of the key are controlled. Comparing the status code another application returns with the literal it returns is reading its answer, so the literal on both sides is no finding; where 1 application decides again a rule another owns, the copy is the defect and the reason comes from the owner.
- **Why:** A store of any type gives no promise a typed read can break, and another application's status is its answer, not a second home of its rule.
- **Decided:** 2026-10-08
- **Refs:** plugins/laminar/agents/review/correctness/judge-prevention.md
- **Keywords:** review: correctness and tests, reads the answer
- **Merged:** D87

---

## D107 Every method name starts with a verb, and a name that relates instead of acting is a prediction failure

- **Status:** DECIDED / changed
- **Idea:** A noun phrase, a value name over a method, or a name starting or ending with a relating word does not say what a method does.
- **Decision:** Every method name starts with a verb that states the work. A noun phrase, a value name over a method, a name ending in a preposition (word list D280) and a name starting with a relating word, such as to, from, of, as, into, for, by, with, on, in or at, are a prediction failure whatever the input. A conversion also starts with a verb (creating, reading, converting), which narrows the book. A name the language or framework fixes is no finding, and neither is a read that only returns 1 field of a data-only type under the field's own name with no input, or a method returning a copy with 1 field changed, named with and that field (D151). The name of a mechanism is judged by prediction only, an interface of what a module offers in the book's ApiFor form names the action after its prefix, never a noun for the result alone, and where a repository uses that layout the prefix is fixed. The fields of Query in a schema are data and no methods, so no verb is asked of them, also where a field takes an input (D525).
- **Why:** The receiver that would make a relating word predict is often missing where the name is read, as in a method reference, so only a verb tells the reader what the method does.
- **Decided:** 2026-10-08
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review: names and values, review: decisions and copies, verb rule, conversion name
- **Merged:** D109, D17

---

## D135 The verifier stays on Opus

- **Status:** DECIDED / no change
- **Idea:** Move the verifier to Sonnet to save cost.
- **Decision:** The verifier stays on Opus.
- **Why:** Opus gives the better verdicts, and a verifier on another model reads evidence with other habits than the judge that wrote it.
- **Decided:** 2026-10-11
- **Refs:** plugins/laminar/agents/review/verifier.md
- **Keywords:** review pipeline and output, model, Sonnet

---

## D151 A rule that flags a book example, and the builder step of the book

- **Status:** DECIDED / changed
- **Idea:** A rule flags an example the book shows as good code, or a builder step is defined more narrowly than the book.
- **Decision:** A review rule may flag a book example only by a ruling that names the example, and the eval case built on that listing then allows the finding at low confidence or as a question and never requires it. A builder step is defined by the book's sentence, each call mutates the builder and returns it, with no condition on what or how much it sets.
- **Why:** A rule that contradicts the book makes the review report what the book calls good code.
- **Decided:** 2026-10-13
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review: methods and classes, ruling against the book, narrower than the book
- **Merged:** D181.22, D110

---

## D152 When a parameter is too broad

- **Status:** DECIDED / changed
- **Idea:** A method that reads 1 field of an object it takes is always a finding.
- **Decision:** The test is the book's sentence that parameters match what the method name describes, not above or below it. Reading 1 field is the signal to look, never the verdict: a method that relates 2 things may read 1 field of each where its name names both. A parameter whose type sits above what the name names, such as a shipping calculation that takes a whole cart, is a Prediction Failure, and the direction is to rename to what the method takes or narrow the parameters. The skill holds the count as the book states it, 4 parameters or fewer, beside Scoped Parameters, counted on a method's parameters and not on the fields of a record. The book's isInAllowedCategory(product, customer) is flagged by this ruling (D151), so its eval case allows the finding and never requires it.
- **Why:** A strict 1-field rule would forbid a method that coordinates 2 things, while a parameter above the name hides what the method depends on, and the raw count matters because parameters resist compression.
- **Decided:** 2026-10-13
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review: methods and classes, Scoped Parameters, 1 field, Prediction Failure
- **Merged:** D181.4

---

## D154 The summary of a finding is 1 short sentence

- **Status:** DECIDED / changed
- **Idea:** 6 simplicity bodies ask for a summary under 25 words, the other bodies for 1 short sentence.
- **Decision:** Every body asks for a summary of 1 short sentence, the 6 simplicity bodies (method, class, variable, module, comment, decision) included.
- **Why:** The number does not bind the judges, and 1 form in every body keeps equal things equal.
- **Decided:** 2026-10-13
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review: methods and classes, summary length, 25 words, output field

---

## D164 A finding rests on the cognitive failure, and a type a module exposes is no copy of its domain type

- **Status:** DECIDED / changed
- **Idea:** A review follows a pattern such as command-query separation for its own sake, and reports an exposed type as a copy of its domain type.
- **Decision:** A finding is judged by the cognitive failure a reader meets, never by adherence to a pattern, so a cache that only remembers the answer of a query is no prediction failure for its caller. A type that 1 module exposes and maps to and from its own domain type, and a type that carries the data of a call across the edge of the application beside its domain object, are no copy of that type. The verb rule of D107 stays.
- **Why:** A boundary type mapped to the domain type is the price of the boundary, not a second home of a fact.
- **Decided:** 2026-10-15
- **Refs:** plugins/laminar/agents/review/simplicity/judge-decision.md
- **Keywords:** review: names and values, pattern adherence, command-query separation, boundary type
- **Merged:** D10

---

## D165 Edge classes may aggregate, and a field that is no part of its record is a belonging question

- **Status:** DECIDED / changed
- **Idea:** An edge class that combines several operations, and a record holding a field of another thing, are judged by the wrong rule.
- **Decision:** A field that names a thing which is no part of what its record describes is an Unnamed Part Failure on the record, owned by the class judge's belonging question, not the variable judge. Classes in the in and out folders may aggregate: an edge class combining several api operations, maps and routes is no finding, only a business decision at the edge is. A key matching answers to requests is no finding where 1 place makes the keys, makes the call and maps the answers back; the defect is such a key matched in several places across a boundary, and a bug in it is out of scope.
- **Why:** The review does not hunt bugs, and an edge that only translates, routes and maps decides nothing of the business.
- **Decided:** 2026-10-15
- **Refs:** plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** review: modules and boundaries, edge aggregates, controller, facade

---

## D184 The inputs of the design skill

- **Status:** OPEN / fix owed
- **Idea:** The design skill takes only a review report, or also a plan, free text and the codebase.
- **Decision:** The skill takes a described change, free text such as a feature, a ticket or a folder structure, or a plan file, and the run folder of a review run; a plan and free text differ only in how the designer finds the scope. The codebase input, a folder or module with no described change, is ruled too: a script renders the current tree of the scope as a shape model with every folder modified, every class with its fields and method signatures and no body, the shape check judges it at module and class scales, and its review is then an input of the second kind.
- **Why:** A review report, a plan and an idea are 3 ways to name 1 change, and a redesign of existing code needs a render of the current tree because the shape check reads no body.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/design/SKILL.md
- **Keywords:** input, described change, plan file, free text

---

## D191 The review judges run on the model; the design judges come from the book

- **Status:** DECIDED / changed
- **Idea:** Judge the design with new judges for each habit of 1 stack.
- **Decision:** The existing review judges run on the design model through the prepare command where the model holds what they read: in a shape run folders allow the module judge, classes the class, variable, performance and prevention judges, and a body the method, variable, decision and performance judges. The decision and prevention judges joined shape runs, and another joins only where a real stop shows it would have caught the defect. Design judges are generic and come from the book, never from the habits of 1 stack. The design check holds 3 script checks: the cycle check, a computation whose calls reach an exit, and an exit reached from 2 classes in 2 zones. Not written: the command half of command-query separation, a naming grammar judge (a project convention) and a placement judge. The depth judge is D198.
- **Why:** The same failures hold for a planned structure as for existing code, and a judge built from the habits of 1 stack misfires on every other stack.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/review/shape-model.md
- **Keywords:** design skill, shape run, exit checks, computation reaches exit
- **Merged:** D287, D319

---

## D198 A depth judge of the design skill, framed by cognitive failures

- **Status:** OPEN / fix owed
- **Idea:** A review judge could judge depth, but no review judge reads the forecast.
- **Decision:** The depth judge is an agent of the design skill, run by the designer and never by the review workflow: 1 call per level that hides a choice, with the level, its implementations, the forecast line and the callers of the owner. Its 2 findings take the book's frame: a level with 1 answer and no forecast is a boundary that hides no decision, the over-extraction failure; a choice copied into the methods of 1 class is a decision in many places. The forecast line is evidence that decides between them, never the check.
- **Why:** The prepare command ignores decisions, so a review judge cannot read the forecast, and a check framed by a cognitive failure reports only shapes that cost the reader.
- **Decided:** 2026-11-04
- **Keywords:** forecast, over-extraction, Depth Is a Design Decision, Open-Closed Principle

---

## D210 The session commits each migration group; a writer never commits

- **Status:** DECIDED / changed
- **Idea:** Each writer commits its own migration group.
- **Decision:** A writer never commits: it returns its files and a commit message, and the session commits each finished group in the order of the group numbers. A writer that stops leaves its files uncommitted and returns them with the stop; the next writer of that group goes on from them. A group whose build failed, or whose tests failed, is stopped and not committed, and a group that depends on it does not start.
- **Why:** A commit only the session makes keeps 1 writer of git, and a group that did not build or pass is no finished step the next group may build on.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/design/references/writer.md
- **Keywords:** design skill, commit, stop, build-failed
- **Merged:** D306

---

## D273 The review and fix loop: a finding key by script, a decided input, and conditions

- **Status:** DECIDED / changed
- **Idea:** A long review and fix loop spends its cost on full reviews and on findings that came back under a new name.
- **Decision:** A tool that matches findings across runs matches on the check id and the abstraction, never on lead words, and no finding key is built in the review output: the existing identity already matched repeats, which come from each full run judging them again. A decision covers a stated scope in 3 closed forms, 1 abstraction followed across renames, every class of 1 simple name, or 1 folder itself and never its contents; the user states the scope and a script matches it. The decided input of the review is matched by a script after the judge phase: a matched result skips the refuter and the verifier, is printed apart with the decision's words and who decided it, and is never dropped, rejected or lowered; an answer that asks for a code change never counts as decided. Project conventions never refute or lower a finding; a project marks it decided with the reason class project convention. No plugin rule names a tool for architecture tests. The design skill takes no finding of another review skill as input. The key reopens only for a branch where renames decide the match or a second consumer that needs it.
- **Why:** A key an agent writes changes from run to run, a key that breaks on a rename makes a decided finding look new, and a decision that hides a finding hides it from the user.
- **Decided:** 2026-11-10
- **Refs:** plugins/laminar/skills/review/SKILL.md
- **Keywords:** design skill, rename chain, decision scope, project convention
- **Merged:** D274

---

## D280 1 list of end words serves the method judge, the script and the code-style skill

- **Status:** DECIDED / changed
- **Idea:** The judge, the script and the code-style skill each read a different list of end words.
- **Decision:** The rule stays ends in a preposition, open in the text of the judge and the code-style skill. The script holds 1 closed list in the vocabulary: the 11 words of the rule plus a wider set of prepositions. A word outside the list stays with the judge and joins the list in its own change, with 1 line on why it holds across stacks. Names a language or framework fixes stay exempt.
- **Why:** 1 list gives 1 verdict, and a closed list lets a script settle a name the same way every run while the open text keeps the judge free for a new word.
- **Decided:** 2026-11-12
- **Refs:** .claude/skills/run-checklist/data/vocabulary.md
- **Keywords:** review: names and values, end word list, preposition, vocabulary
- **Merged:** D278, D277

---

## D281 A rename that only appends the noun of the parameter adds no meaning

- **Status:** DECIDED / changed
- **Idea:** A rename such as starts-before to starts-before-moment passes the preposition rule.
- **Decision:** A rename that only appends the noun of the parameter keeps the preposition and adds no meaning. The direction of a rename, in order: a verb that takes its object directly, such as precedes, fits, covers or holds; then drop the preposition where the verb still reads with its parameter, such as is-open with an hour; then name the object only where the name then says something the parameter does not. The script flags no appended-noun name; this is a direction for writers and fixtures.
- **Why:** A name that passes a rule without meaning hides the defect the rule targets.
- **Decided:** 2026-11-12
- **Refs:** plugins/laminar/skills/code-style/references/naming.md
- **Keywords:** review: names and values, preposition, appended noun, direction of a rename

---

## D282 4 forms of a test and a log write that the book does not decide

- **Status:** OPEN / fix owed
- **Idea:** A cache tested by a fake's request count, an assertion in the Given, a check of a call with an argument captor, and a log write in a method whose name does not mention it.
- **Decision:** A cache tested by reading from a fake how many requests it received is fine, and the test may also check the cache itself. An assertion in the Given that only confirms the setup is part of the context; a finding is only the same assertion made twice, or an assertion in the Given of what the checking stage is there to find. A check that the code called a substitute is no test of behavior, also with an argument captor; the direction is a substitute that keeps the message, read back in the checking stage, and a library substitute that captures the argument is fine where the test reads it back. A log write is no side effect that a method name must mention. Owed: 3 judge wordings with their wording tests, as the test-method judge still raises the Given assertion and the method judge a query that writes a log line.
- **Why:** Each form either verifies behavior or sets up its context, and a log write changes nothing a caller depends on.
- **Decided:** 2026-11-12
- **Refs:** plugins/laminar/skills/code-style/references/tests.md
- **Keywords:** review: methods and classes, test form, cache test, Given assertion

---

## D284 A wording with no measured effect may ship where it makes the skill more coherent with the book

- **Status:** DECIDED / changed
- **Idea:** A sentence that shows no measured effect is always kept out, also one that brings a body in line with the book.
- **Decision:** A wording with no measured effect may still ship where it reads more consistent or more in line with the book and the glossary: a second ground beside the measured effect, which removes neither the controls nor the hash record. A sentence with no reading in the book that only repeats a line of a script stays out.
- **Why:** Bodies that drift from the book and glossary read as 2 vocabularies, and coherence with the book is a quality of its own even where a run shows no change.
- **Decided:** 2026-11-12
- **Refs:** .claude/skills/test-agent-wording/SKILL.md
- **Keywords:** eval method and measurement policy, wording test, coherence, glossary

---

## D292 Findings name only names that stand in the code or the rule

- **Status:** DECIDED / changed
- **Idea:** Findings invent names, the merge reads judge returns from another prepare, and the direction of an unnamed part failure starts with the extraction.
- **Decision:** A finding names only names that stand in the code or the rule. The merge drops a possible finding with no code under review, with a stated reason, and stops on judge returns of another prepare by a prepare fingerprint. The fixed direction of an unnamed part failure of a method and a class names the move up to the caller first and the move down into a named part second.
- **Why:** An invented name sends the reader to code that does not exist, and returns of another prepare describe other code.
- **Decided:** 2026-11-12
- **Refs:** plugins/laminar/skills/review/scripts/review/merge/returns/ReturnsOfAnotherPrepare.mjs
- **Keywords:** review pipeline and output, invented name, merge guard, fingerprint

---

## D293 Rulings on renames, libraries, work-class words, collection holders, name pairs, schema names, shared folders and test injection

- **Status:** OPEN / fix owed
- **Idea:** Open questions of a study of review and fix loops: when a rename is fine, which libraries to use, and how far the naming and module rules reach.
- **Decision:** (1) A rename is fine where it makes the name better, and the designer says in 1 line why. (2) Use established, widely used libraries and those of the project's framework before own code, and a utility of a library the project already depends on before writing it again. (3) A class that does work takes the word the industry and its framework commonly give that work. (4) 2 names of 1 folder made of the same words in another order, or near-synonyms, are judged by the module judge's existing checks. (5) Table and column names are names. (6) The review should see a search with no index; races are no waste now. (7) A module holds no common or shared folder; a use of another module goes through its in and out. (8) Field injection is fine in a test, constructor injection is for production code. (9) A suffix such as Data gets no plugin rule. (10) Fail fast against validation, logging rules and ranking by criticality wait in the backlog. (11) A type whose only state is 1 collection of 1 element type with only the standard collection's operations hides no decision and is a finding, whatever its name; the owner domain type holds the collection and enforces a rule over it, or it is passed as the standard collection and checked once at the boundary; a type named for a business idea whose own operations its name predicts passes, and so does a slice a language API requires. (12) A method name does not repeat its parameters, except where of 3 or 4 parameters only 1 is crucial. (13) A listener under an out or spi folder is an item to consider, never a finding. Owed items stand as tickets.
- **Why:** A rule that names the form a reader already knows lets the reader predict the code, and a wrapper with no rule of its own adds a name and no decision.
- **Decided:** 2026-11-12
- **Refs:** plugins/laminar/skills/design/SKILL.md
- **Keywords:** design skill, rename, renamed-without-finding, work class word
- **Merged:** D294

---

## D311 The writers build after the last group by default, and that build only compiles where it would run every test

- **Status:** OPEN / fix owed
- **Idea:** Each writer builds and tests its own group, or 1 build follows the last group.
- **Decision:** The writers build once after the last group by default, and per-group becomes the setting. Where the build tool would run every test, that build only compiles the code and runs the test files of the groups, and the session runs the whole suite once after the round. Owed: the default of the writer workflow still is per-group; the fix call that repairs nothing is a known fault.
- **Why:** A build and test run per group repeat the work of the whole build for each group, which 1 build at the end does once.
- **Decided:** 2026-11-12
- **Refs:** plugins/laminar/workflows/design-writers.js
- **Keywords:** design skill, per-group, compile only, design-build
- **Merged:** DL-46

---

## D320 A check of 1 status value beside a closed switch stands until a second value of its kind exists

- **Status:** DECIDED / no change
- **Idea:** A private method that checks 1 status value, beside a closed switch over every status, is a prevention or decision finding.
- **Decision:** A check of 1 status value beside a closed switch over the same status type is legitimate while that value is the only member of its kind; the fix is due once a second value of that kind exists, as 1 named question that holds the kind, such as a method on the status or a named constant set with a contains check.
- **Why:** 1 value is no kind yet, so a named kind for it is a forecast of change the code does not show.
- **Decided:** 2026-12-02
- **Refs:** plugins/laminar/agents/review/correctness/judge-prevention.md
- **Keywords:** review: names and values, named constant set

---

## D321 A consistency check keeps the book, the skills and the rules of a project from pulling code in opposite directions

- **Status:** DECIDED / changed
- **Idea:** 1 judge asks to extract what another asks to inline, or a project rule asks the opposite of a judge.
- **Decision:** A consistency check compares the book, the shipped skills and agent bodies and each registered project's rules, inside 1 source and between 2: a churn script lists at $0 the members of stored runs flagged or changed in opposite directions, and a text read by Opus agents finds the conflicts. Settled conflicts: the book draws the line between extracting a detail into a named method and inlining a method with 1 caller by single level of abstraction, so a method that names a part of its caller stays; a field with 1 reader is not yet a class; a constant whose uses name 1 value that must change together keeps its name, and a coincident literal may be inlined; across 2 applications a frontend that checks a status to decide what it shows and a backend that checks it to act are no copy; Scoped Parameters narrows a parameter only where the unread fields belong to another concept, and no judge asks a field to be required unless the code states the business requires it.
- **Why:** A review whose judges pull 1 shape in 2 directions makes code churn between them and never settles.
- **Decided:** 2026-12-02
- **Refs:** .claude/skills/check-consistency/SKILL.md
- **Keywords:** churn, extract, inline, single level of abstraction

---

## D335 The review judges move to a split by natural question, Sonnet first

- **Status:** OPEN / fix owed
- **Idea:** 1 judge body of many rules works worse and varies more than 1 call per question.
- **Decision:** The judges move to a split by natural question boundaries, 1 question per call, on Sonnet as the base model; a check moves to Haiku only after it matches Sonnet on items it was not tuned on, and effort is not a lever. The migration ends with a run of the existing evals on a fresh held-out set, judged against today's whole body.
- **Why:** A failure stays local to 1 check so each can be fixed and tested alone, while a body of many rules hits the size limit and varies between runs.
- **Decided:** 2026-12-03
- **Keywords:** review pipeline and output, micro-check, Haiku, judge body
- **Merged:** D299

---

## D339 A check that several domain objects need is owned by a validator that takes the domain object

- **Status:** DECIDED / changed
- **Idea:** A check that 2 domain objects call, such as the fit of values to a storage column, lives on an id type, in a class of static functions, or in a value type made only to host it.
- **Decision:** Such a check is owned by a regular validator class that takes the domain object itself, not by the id type and not by a value type invented only to host the rule; for a storage column constraint the framework's declarative constraints are the likely form. A rule of what 1 object holds stays owned by that object.
- **Why:** A type invented only to host a rule looks like a thing of the domain while it is not, and an id type that checks another field holds a decision that is not its own.
- **Change:** Amended by D481 on 2026-12-18: a check of the form of the input, such as a column fit, stands at each entry where the entry may call it, never behind the api, and takes the request type that the entry already takes where the entry may not use the domain object; this entry stays for a check that several domain objects need.
- **Decided:** 2026-12-03
- **Refs:** plugins/laminar/skills/design/references/design-decisions.md
- **Keywords:** review: methods and classes, owner of a check, storage column, invented value type
- **Merged:** D312

---

## D348 The main session may delete any branch except main

- **Status:** DECIDED / changed
- **Idea:** The hook refuses every branch delete from a session.
- **Decision:** The main session may delete any local branch except main, with git branch -d or -D; a push that deletes a branch on origin asks like every push, and main is never deleted, locally or on origin. A branch delete or push whose name comes from a variable, command substitution, xargs or a glob is denied, because the guard cannot tell whether it deletes main. Every force form of push and of branch without a delete stays denied, and a subagent runs only the reading list of git.
- **Why:** Removing a finished worktree needs its branch deleted, and a guard that cannot read a branch name must fail closed.
- **Decided:** 2026-12-04
- **Refs:** AGENTS.md
- **Keywords:** push, hook, guard, fail closed

---

## D355 The maintainer settings are JSON files

- **Status:** DECIDED / changed
- **Idea:** Where the paths, projects and limits of the maintainer tooling are set.
- **Decision:** The settings are JSON files under .claude/: maintainer-settings.json (shared, tracked), maintainer-settings.local.json (personal, ignored), a tracked local example and a tracked schema. The loader reads the local file from the main worktree, so every worktree sees the same book and projects. The tooling reads no LAMINAR_* environment variable, except the shipped LAMINAR_CONVENTION_HINTS of the plugin, and local eval data stays local. Projects are registered by folder (D360).
- **Why:** Hooks read JSON with no package, scripts need exact values a prose file cannot give, 1 source of settings is 1 place to check, and the word maintainer keeps the files apart from Claude Code's settings.
- **Decided:** 2026-12-07
- **Refs:** .claude/maintainer-settings.json
- **Keywords:** local settings, schema, worktree
- **Merged:** D356

---

## D360 Project folders under .workspace/projects/ register a project

- **Status:** DECIDED / changed
- **Idea:** Each person lists private projects with an alias, a path and a words file in their local settings.
- **Decision:** The shared settings hold a default projects root that the local settings may override. A project is registered where the ignored folder .workspace/projects/<name>/ exists and the folder of that name under the projects root is a git repository or a folder of repositories, or where its project.json gives its path; every repository under it belongs to the project, its data per repository may stand in <name>/<repo>/, and a command that needs 1 repository takes <name>/<repo>. The client words are the folder name, the names of its repositories, the owner and name of each remote, and words.txt; they may stand only under .workspace/projects/, which the client-words check leaves out while it checks everything else, and the files of the local excluded list stay outside the repository in any form. A tracked record names a project only by its alias. A tracked file may carry counts, sizes and dates of the work on a project. The data of a project stays private to each person and is never shared through a repository; each teammate rebuilds their own measurement set and run results. With no project folder there are 0 words and the check passes. The measurement set of a project stays outside the repository, named by measurementSetFolder, until a backlog ticket lets the checks skip it, because they read every file of .workspace/.
- **Why:** A folder that exists only where a person set it up never turns an ordinary name into a banned word, a project often spans several repositories, and data of a project in a tracked file would publish it.
- **Decided:** 2026-12-07
- **Refs:** AGENTS.md
- **Keywords:** project folder, projects root, client words, alias
- **Merged:** D361, D387, D394, D417, D410

---

## D372 The layout of the maintainer skills

- **Status:** DECIDED / changed
- **Idea:** Where the cost tools, a private agent type, the node packages, the setup, the excluded-content check and the repeated reviews of the maintainer tooling stand.
- **Decision:** The budget writer and judge cost averages move into the eval-run skill. The design-text designer agent type stays local and untracked, denied by its exact path in .gitignore. .claude/package.json and its lock file are tracked, node_modules is ignored, and each worktree installs its own packages. The setup skill is invoked only by a person, and the guards and checklist name it where setup is missing; it writes the local settings only with the keys a person gives, never overwrites an existing file and never copies shared defaults, and the tracked example shows neutral placeholders. The excluded-content check is ported to node in the publish-check skill and reads the excluded list through the 1 settings loader. Each review the maintainer asks for repeatedly runs from a skill: the publish-readiness and glossary reviews in the publish-check skill, the records review in the decisions tool of the checklist skill. The agent files of an A/B arm, .claude/agents/ab-arm-*, are ignored by name in .gitignore, and they are the 1 exception to the rule that every scratch file stands under .workspace/. A maintainer skill carries no laminar- prefix and is named by what it does, verb first, and the settings loader has no compatibility export for the old config. The maintainer skills are reviewed again all the time, in 2 ways. The checklist runs a script that finds what went stale in a skill or a rules file, such as a path, a script or an option that no longer exists. And before the pull request of each track, and after a round of work that needed a script made by hand, the retrospective skill of BMad, with the customization of this repository, reads the finished work and proposes what a skill must gain, change or lose. A person sees the proposals before a new skill is made.
- **Why:** Node finds packages by walking up from the importing file, a model-invoked setup costs its description in every session, a local copy of a shared default hides a later change, and a review that runs from a skill runs the same way each time. Claude Code finds a project agent type only under .claude/agents/. A rule alone did not stop work from being repeated by hand, so a fixed moment and a script must find it.
- **Decided:** 2026-12-07
- **Refs:** .claude/skills/run-eval/scripts/reset-budgets.mjs
- **Keywords:** package.json, node_modules, setup, excluded-content check
- **Merged:** D415, D411, D371

---

## D373 What the checklist and the hooks cover

- **Status:** DECIDED / changed
- **Idea:** A guard or a rules check breaks under a clean stamp, or a missing hook script switches a guard off. The full checklist runs before every commit.
- **Decision:** The full checklist, with every test, is required before a push and not before a commit. While a change is made, the tests of what it changes run. A commit needs a clean run of the rules checks over all files, which takes seconds and holds the checks on client words and banned strings. The git guard denies a push whose content has no stamp of a clean full checklist. A subagent runs the rules checks and the tests of what it changed, and no full checklist. The checklist runs the tests of every maintainer skill with the review-script tests; a test that needs absent local data skips with a named reason, the skip count is printed per folder apart from failures, and only such a named skip does not block the stamp. Every hook command in .claude/settings.json ends in || exit 2, so a missing or broken guard blocks, and there is no SessionStart hook. The client-words and banned-strings checks scan .claude/, the instructions file and the local settings file, and leave out only .workspace/projects/** and the scratch folder .workspace/tmp/ (D424). A run whose only skipped checks skipped because the book was not found still writes the stamp, and the stamp records those skipped checks. Where the rules checks of a commit skip for the same reason, the commit gate refuses a staged change that adds or edits a line of shipped prose that the check quotes reads, and asks a person with the book to run them; every other part of the gate stays.
- **Why:** A commit that is not pushed can still be folded, so a fault found before the push is repaired in the commit that made it. The full run takes minutes and every core, and running it in each agent and again before each commit finds nothing that the run before the push does not find. A guard must fail closed, and a check of what publishes must cover every file that publishes. A clone without the book can then commit a rule, a skill or AGENTS.md, while a quote of the book still passes only a run against the manuscript.
- **Decided:** 2026-12-29, for the run before a push; 2026-12-07, for the rest
- **Refs:** .claude/skills/run-checklist/scripts/checklist.mjs
- **Keywords:** fail closed, exit 2, named skip, SessionStart, no book root, quote gate, before a push, stamp, subagent

---

## D377 A pull request lands its commits on main as they stand

- **Status:** OPEN / fix owed
- **Idea:** How the commits of a pull request reach main once every force form is blocked.
- **Decision:** Every commit of a pull request lands on main as it stands, with no merge commit and no squash, so each commit can be read and reverted alone. Where a pull request cannot land because main moved, the main session creates a new branch from main, cherry-picks the commits, opens a new pull request and closes the old one with a link; a pushed branch is never rebased in place, and a fix of a pushed commit is a new commit, while a fix found before the first push is folded into the unpushed commit it belongs to, so the text it fixes never enters public history. The GitHub repository allows the rebase merge as its only merge method and requires a linear history (the maintainer's setup, D420). In maintainer text a pull request lands, and merge keeps its sense of the merge step of the review. A backlog ticket owes the check that the first pull request of a teammate reads review required and blocked.
- **Why:** A squash folds several concerns into 1 commit and loses the revert per concern, a rebase in place needs a force push, and only a rule in the GitHub settings holds for every person who lands a pull request.
- **Decided:** 2026-12-07
- **Refs:** AGENTS.md
- **Keywords:** land, squash, merge commit, rebase
- **Merged:** D380, D374

---

## D378 The checks over the newly published text

- **Status:** DECIDED / changed
- **Idea:** The instructions file, .claude/, the records and the BMad output publish, but the prose and path checks cover only the shipped plugin.
- **Decision:** The prose rules load for the instructions file, the rules, the skills and the records, while the rule on naming only shipped files keeps its scope. A home-paths check reports the home folder of the person who runs it and every home path form in the instructions file, .claude/**, the records and the BMad folders, leaving out personal files, and a test fixture builds a home path at run time. The hard-wrap check covers the same Markdown through a shared scope in the settings. The BMad output is tracked and checked by client-words, banned-strings, home-paths and hard-wrap, also while ignored. A new word gets its row in the vocabulary before any shipped file uses it, in the prose rules and in AGENTS.md alike. The advice of the check words on plain words and on numbers written as words stays on the shipped scope and does not run over the maintainer files. The excluded-content check subtracts the text already public, a match is fixed at its source and never by an exemption, and it has no ticket rule, because text already public cannot leak.
- **Change:** The home-paths and hard-wrap checks now cover README.md and .github/, and the prose rules load for the instructions file, the rules, the skills and the records.
- **Why:** A hand check does not hold for the next edit, and every file that publishes must pass the checks that guard the public tree.
- **Decided:** 2026-12-07
- **Refs:** .claude/rules/prose.md
- **Keywords:** home paths, hard wrap, prose rules, BMad output, vocabulary row, words scope
- **Merged:** D388, D419, D386

---

## D403 The team uses BMad and everything it provides, and keeps its defaults

- **Status:** DECIDED / changed
- **Idea:** The team defines its own statuses, ticket structure and steps beside BMad.
- **Decision:** The team uses BMad and everything it provides, and keeps its defaults: where BMad defines a status, the ticket tree, refinement, the backlog folder, the board states or an agent's role, nobody adds their own, and a default changes only by BMad's own customization after a recorded ruling. Planning and tracking live in BMad, installed from its marketplace, its output tracked in this repository, and issues come from GitHub Issues 1 way, and a ticket created in BMad is never pushed to GitHub, because 1 tracker serves the team. An analysis of work to plan goes to the BMad Analyst, tickets are created, sliced, refined and given a status by the Product Owner, and the planning files under _bmad/ and _bmad-output/ are the only tracking. The instructions say what to use and never name the old files. The repository's adjustments are written with bmad-customize under _bmad/custom/, tracked, as cross-skill rules that point to the instructions file: a committing skill follows the commit rules and a push needs a person's yes; no client is named and nothing of the excluded files enters the tree; the plugin's code-style, design and review apply on the code of this repository with BMad's review and architecture work beside them; the book is the authority for the plugin's rules; every ruling goes into the decisions record. The commit, push, privacy and book rules take precedence over a BMad default. A closed initiative moves whole from _bmad-output/ to _bmad-output/.archive/ by git mv in the main session, after the retrospective of each epic and the close of its epics and the initiative by the Product Owner and after every path that points into it is changed to the archive path; the BMad customization names this step, so closing an initiative ends with it. All maintainer tooling is Claude skills under .claude/skills/ with their scripts, with no separate tracked tooling folder. Only bmad-core-tools and bmad-method are installed and never pinned, and bmad-loop is never installed, because it runs commits and merges with no person present.
- **Why:** 1 set of defaults every teammate's agent already knows keeps the tracking the same for each member, and a structure of your own beside it splits the record; no BMad skill or script moves a closed initiative, so a step held in memory is skipped and stale tickets load in every planning session; every BMad skill reads its customization but not the instructions file, so each rule stands where its reader reads.
- **Decided:** 2026-12-07
- **Refs:** AGENTS.md
- **Keywords:** statuses, tickets, backlog, precedence
- **Merged:** D357, D395, D404, D359, D390, D367, D422

---

## D407 The fixes of the 0.80.0 compare, ranked by the kind of check that proves each

- **Status:** DECIDED / changed
- **Idea:** The 0.80.0 fixes follow no fixed order, so each waits for a choice.
- **Decision:** The fixes run in a ranked order, each proved by the cheapest check that can show it: a $0 fake run or stored return for the writer workflow, a design-case run for design fixes, a wording A/B for judge wording, a $0 rerun for a maintainer tool. A fix that stops a writer on a test a later run replaced comes first, because it costs the re-plan and the fixes after it. Each fix holds on code of another domain. The order changes only on new evidence, logged in its own entry. The fixes are filed as BMad tickets, 1 per ranked fix, and their work starts after the close of the team-setup initiative.
- **Why:** A stop on a replaced test costs the most, tracking by tickets lets any member continue the work, and the team setup comes first so the tools are the same for every member.
- **Decided:** 2026-12-07
- **Refs:** plugins/laminar/workflows/design-writers.js
- **Keywords:** writer workflow, design, review, code-style
- **Merged:** D409

---

## D408 The book lives in its own repository of flat markdown files, and the glossary slice is tracked here

- **Status:** DECIDED / changed
- **Idea:** The book sits in a project with a glossary, and the slice this repository uses stays private.
- **Decision:** The book lives in its own repository of flat .md files, with no glossary or project around it. The glossary slice this repository uses is tracked and published beside the vocabulary, and holds per entry only the term, its 1-line definition and its retired wordings, leaving out every entry whose definition is not curated; more entries than the agent bodies carry is fine. The settings loader reads a flat book root, where the folder itself is the manuscript, and keeps the current layout working. The slice is rebuilt only where a glossary file exists or is given on the command line.
- **Why:** The book is published and most of its glossary entries already stand in the agent bodies, so a tracked slice leaks nothing; the full glossary carries an editorial log the printed book does not, and the checks read only the term, definition and retired wordings.
- **Decided:** 2026-12-07
- **Refs:** AGENTS.md
- **Keywords:** book root, first steps
- **Merged:** D412

---

## D413 The decisions record keeps the rule, its reason and the idea it rejects, under caps that a script enforces

- **Status:** DECIDED / changed
- **Idea:** Keep in the decisions record the evidence and the debate of each ruling, and let the record grow with no bound.
- **Decision:** The decisions record keeps per entry the rule, its reason and the idea it rejects, and leaves evidence and debate to git history. The main file holds OPEN entries and rulings in force, capped at 100 entries, with a near-cap info above 75; an entry whose rule a rules file, skill, hook, setting or shipped file already carries and that no tracked file cites is dropped, and git history keeps its text. The archive holds only retired rulings that someone could propose again, capped at 60 entries, and everything else is dropped. The caps are counts only, with no size cap in KB, and an entry above 2.5 KB is an info. decisions.py enforces the caps in check, reads both files in match and show, and has commands to archive, drop and merge an entry. Ids are never reused. The record is 1 file in the decisions format of the book plugin, and a reason is a general present-tense fact, never an event.
- **Why:** Agents read the index and then 1 entry, so a count of entries bounds what they read, and a cap that a script keeps holds without memory; the records are never a source of rules, so an entry that only repeats a carried rule costs reading and adds nothing.
- **Decided:** 2026-12-09
- **Refs:** .claude/skills/run-checklist/scripts/decisions/decisions.py
- **Keywords:** drop, merge, decisions.py, check
- **Merged:** D416, D376, D423, D368

---

## D418 The instructions of the repository stand in AGENTS.md alone

- **Status:** DECIDED / changed
- **Idea:** Keep a CLAUDE.md beside AGENTS.md, or point one to the other.
- **Decision:** The instructions of the repository stand in AGENTS.md alone, with no CLAUDE.md, written and refreshed with the BMad skill bmad-project-context; Claude Code 2.1.277 or later reads AGENTS.md by default where no CLAUDE.md exists, and the setup checks that version.
- **Why:** AGENTS.md is the file every agent tool reads, a second file would only point to it, and BMad keeps it lean.
- **Decided:** 2026-12-09
- **Refs:** AGENTS.md
- **Keywords:** AGENTS.md, CLAUDE.md, bmad-project-context, setup, Claude Code version
- **Merged:** D414

---

## D420 A push to main and every force push stay blocked for every session

- **Status:** DECIDED / changed
- **Idea:** Let the push hook allow the maintainer a push to main.
- **Decision:** A push to main and every force push stay blocked by the hook for every session, the maintainer's included, and every change reaches main by a pull request. GitHub lets the maintainer bypass the ruleset, so an exception is a push the maintainer runs in a terminal or with the ! prefix, after saying so in their own words.
- **Why:** A default that holds for everyone keeps a public history safe, and an exception stays a deliberate act of 1 person. The ruleset of main is active: no deletion, no force push, linear history, a pull request with 1 approving review, rebase merge only; the repository allows only rebase merges and deletes a branch after its merge.
- **Decided:** 2026-12-09
- **Refs:** AGENTS.md
- **Keywords:** hook, ruleset, bypass, pull request
- **Merged:** D421, D358, D363

---

## D424 The temporary folder of a subagent stands outside every git working tree, and a rework note goes into the ticket

- **Status:** DECIDED / changed
- **Idea:** A brief sets TMPDIR to a folder under .workspace/tmp/, and the note of a Sonnet or Haiku result that needed rework goes into the decisions entry of its ruling.
- **Decision:** A brief that runs tests, scripts or an eval sets TMPDIR to a folder outside every git working tree, under the name of its subagent, such as in the scratchpad of the session or in the system temporary folder. The folder .workspace/tmp/ is the own scratch folder of a person and never the TMPDIR of a subagent; every rules check that reads ignored files leaves it out by scopes.maintainerFilesLeftOut, while the checks of tracked files and both publish checks stay unchanged. The note of a Sonnet or Haiku result that needed rework goes into the ticket of its track, not into the decisions record.
- **Why:** The round-trip and fixture tests refuse a temporary folder inside a git working tree, and a scratch repository inside this tree is a repository inside a repository. Git ignores .workspace/, so nothing under .workspace/tmp/ can publish. A decisions entry keeps the rule, its reason and the idea it rejects, never an event, and the ticket is where every member reads the state of a track.
- **Decided:** 2026-12-09
- **Refs:** .claude/rules/session-work.md
- **Keywords:** TMPDIR, temporary folder, scratchpad, rework, model split, ticket, .workspace/tmp

---

## D425 A comment stays only for domain knowledge from outside the code or the reason of a deliberate sacrifice

- **Status:** DECIDED / changed
- **Idea:** A why comment is a class of comment that may stay, as long as it explains the code.
- **Decision:** A ruling of the book's author: a comment stays only for domain knowledge from outside the code or the reason of a deliberate sacrifice; there is no class of why comments, and a comment that explains the shape of the code is a missing name. The skill code-style, the comment judge and the rules of the scripts of this repository state the same 2 exceptions.
- **Why:** The book says there must be no comments by default, and a wide reading of a why exception let comments back in that a name should carry.
- **Decided:** 2026-12-09
- **Refs:** plugins/laminar/skills/code-style/references/comments.md, plugins/laminar/skills/code-style/SKILL.md, plugins/laminar/agents/review/simplicity/judge-comment.md, .claude/rules/review-scripts.md
- **Keywords:** comment, why comment, domain knowledge, deliberate sacrifice, missing name

---

## D426 The simplicity rules of the book judge any abstraction, a technical document and its own structure included

- **Status:** OPEN / fix owed
- **Idea:** Review technical documents by the simplicity rules of the book, with checks of migrations, stack, cost and security too, with 1 naming dimension for the whole document, and with prevention, tests and waste kept to code.
- **Decision:** Every name is an abstraction with a boundary and internals, and the simplicity rules hold for it at every scale, from a method to a system and beyond software; the book shows them on software only because software is its subject. A writer of a technical document gets the design rules in advance, and the finished design is reviewed by the same rules. The structure of the document is an abstraction tree too: its title, chapters, sections and subsections are judged by encapsulation and single level of abstraction. The inner abstractions of 1 enclosing abstraction stand on 1 level inside it, and those of another may use another naming dimension, such as history eras in 1 chapter of the book and cognitive terms in the next. The review reports a gap only where a failure of the book applies, and every other check stays with the rubric of the writing process. The correctness and performance checks run on abstractions of software at any scale, such as the services of an architecture document, in the later epic of system-scale rules, backlog story 111.
- **Why:** A design written with the rules known in advance needs less rework, and the rules come from how a reader understands any named whole, so the kind of the thing named does not change them. Single level of abstraction is judged inside the encapsulated enclosing abstraction, so 1 dimension forced across several reports simple structures. No book sentence limits correctness and performance to code: the book states them at every scale of software and is silent beyond software.
- **Decided:** None
- **Keywords:** technical document, architecture document, any abstraction, document structure, headings, design rules in advance, single level of abstraction, nesting, siblings, naming dimension, scope, system-scale rules, rubric, story 111, correctness, performance, beyond software
- **Merged:** D428, D434, D468

---

## D427 A review of a document reports the cognitive failure that its source shows, with no invented owner and no fix

- **Status:** OPEN / fix owed
- **Idea:** A review of a technical document could also suggest how to redesign it, such as a single owner for a rule, and its extractor could name an owner that the document does not name.
- **Decision:** The review reports the cognitive failure that a reader meets, such as an Incomplete Mental Model where 1 rule stands in several places. A fix, such as a single owner of that rule, is 1 way to remove the failure and belongs to the design. A finding carries no direction line and no field for a fix, because it names 1 of several fixes and is read as the fix. The extractor invents no owner: a rule that the document states with no owner is a decision of its own under each section that states it, and no abstraction of its own, so the check of 1 decision in several places sees it in each. That finding says that the document states 1 decision in several sections, which holds whatever the code does; a finding on the described design stands only where the document itself gives the same decision to 2 or more abstractions that it names. Each abstraction carries a field for the limits its source states, such as a maximum count or a required value.
- **Why:** A review is easier and more reliable than a design, and a review that mixes in design proposals loses that reliability. The text alone cannot show whether the code holds 1 or several copies of a rule. The prevention judge found nothing until the stated limits reached the model.
- **Decided:** None
- **Refs:** D292, D426
- **Keywords:** review not design, cognitive failure, single owner, fix direction, fix field, extraction, stated limits, no invented owner, rule with no owner, Incomplete Mental Model, document tree, several sections
- **Merged:** D431, D433, D469

---

## D432 The review of any abstraction ships as 2 skills, abstraction-guide and abstraction-review, which any writing process can call

- **Status:** OPEN / fix owed
- **Idea:** The work on documents could be 1 skill or 2, with the guide named design-guide or abstraction-design, and be built into the architect of BMad.
- **Decision:** 2 skills: abstraction-guide, a design guide that a writer reads before the work, and abstraction-review, which judges the finished work. The first release ships the generic judges only; the judges bound to a kind of code come later, and both kinds stand in the end. Both skills take their input and return their result through a plain interface that any process can call at its own step. The hook into the architect workflow of BMad is designed and tried before the release, and a hook that changes BMad goes through its customization only. For the hook trial only, this repository adds the entries of the hook design under its own customization folder of BMad, with the skill that customizes BMad: the guide entry of the architect only where the guide ships, and the review seat tried in its order. Each entry limits itself to the fictional trial brief, names no project and stands only on the branch of the write phase; the commit that records the result removes it, and keeping a hook for this repository needs its own ruling. Each hooked run waits for the go of the maintainer.
- **Why:** A document holds no call sites, arguments or literals, so the generic judges are enough for it. The shared word pairs the 2 skills and says they work on any abstraction, and guide says it gives rules a writer applies, while a name with design reads as the design skill.
- **Decided:** None
- **Refs:** D426, D474, D495
- **Keywords:** design guide, generic review, 2 skills, skill names, abstraction-review, abstraction-guide, naming, hook, BMad architect, BMad customization, writing process, integration, hook trial, scoped entry, removed after trial
- **Merged:** D435, D473, D491

---

## D438 The rules on invented domain types are 1 coherent set built from the cognitive failures, not from code constructs

- **Status:** DECIDED / changed
- **Idea:** Fix the invented domain type with exact rules on code constructs and narrow cases, each added as an exception beside the earlier text.
- **Decision:** The rules on types that pretend to be domain are 1 coherent set that works from the book: the cognitive failures and general reasoning about abstractions, such as the prediction questions and the Unnamed Part failure deciding where a field belongs. Earlier text that the new set makes wrong is rewritten and never patched with an exception. The wording stays on the level of high abstractions as a direction, and a rule goes down to a more concrete rule about classes only where it needs to. A sentence may be rewritten freely, because the wording skills check it and a fresh reviewer with no prior context rules or advises. The explanations of the book's author on concrete cases and on statements the book leaves vague count as the reading of the book, and a rule built from them must not contradict the book; a contradiction is reported to the author and never resolved silently. A rule of the review never makes a book example a finding, by D151.
- **Why:** Several earlier fixes with narrow special cases did not hold, and a rule on a construct fails on the next construct while a rule on the cognitive failure covers it.
- **Decided:** 2026-12-10
- **Refs:** plugins/laminar/skills/code-style/references/classes.md, plugins/laminar/skills/code-style/references/correctness.md, plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** pretend domain type, rewrite, cognitive failure, Unnamed Part, high abstraction, book example
- **Merged:** D451

---

## D439 A type for each case is offered only where a business rule forbids a state to hold a field, and the 2 forms of Exclude Illegal States are ordered

- **Status:** DECIDED / changed
- **Idea:** Split a type for each stage or case whenever a type system can cover a rule, or whenever an act is forbidden in some state.
- **Decision:** Exclude Illegal States asks first for a rule that needs validation and then for a type system that can cover it; otherwise a test validates it. A type for each case is never the default: it is offered only where a business rule forbids a state to hold a field, so with no such rule there is no type for each case and no invented domain class. Where a type checker can run and the rule fits in types, a type for each case is the form offered, and 1 type that checks its state inside with a test is noted under To consider; the check inside with a test is the full answer only where no checker runs or the rule cannot be put in a type, and it is never a must. A design is made as if the checker is already set up. In plain JavaScript both forms are acceptable, and JSDoc is not asked for. In a schema no compiler checks the shape of a case, so no type for each case is asked there (D525). A field that the object gains at a later step and keeps stays in its type; a field of a state that drops later is read by the alternatives test, which says a state never holds a field where 2 states are alternatives of which neither follows the other, such as completed and failed.
- **Why:** The Payment example of the book is about correctness: a type check is the fastest and simplest test, and it needs a rule to check. A split without a rule invents classes that the domain does not name.
- **Decided:** 2026-12-10
- **Refs:** plugins/laminar/skills/code-style/references/classes.md, plugins/laminar/skills/code-style/references/correctness.md, plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** Exclude Illegal States, type per case, sealed, alternatives test, type checker, plain JavaScript

---

## D440 A rule about an act is checked where the act happens and never splits the type of the object

- **Status:** DECIDED / changed
- **Idea:** Offer a type for each case where an act, such as picking only a paid order, is forbidden for some states.
- **Decision:** A forbidden act never justifies a type for each case. A rule about an act is a policy of 1 process and no fact of the object: it often is not strict, because work may start in advance and payment may run apart from delivery in a business sale, it differs between subdomains, and types split by such rules multiply across subdomains, such as a shippable paid order beside a paid order that cannot ship. The rule is checked where the act happens, inside the object for its own transitions or in the class of work that does the act. A question that reads several status values of an order and the work around them, such as whether the order is finished, goes to a service and not onto the status; this replaces the example of a method on the status in D320.
- **Why:** The object holds its facts, and each process holds its own rule about them, so a split by a process rule copies the policy into the type of every subdomain. The writer test of the pick list that takes only paid orders passed in both arms with no new type.
- **Decided:** 2026-12-10
- **Refs:** plugins/laminar/skills/code-style/references/classes.md, plugins/laminar/skills/code-style/references/correctness.md, plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** act, policy of a process, paid order, status, service, type per case

---

## D441 A copied fact beside its source is a finding, and a deliberate sacrifice for performance keeps only a concise comment

- **Status:** DECIDED / changed
- **Idea:** Accept a copied field, such as the time of payment on an order beside its payment transactions, as a design, or demand a long comment on it.
- **Decision:** A copied fact, such as a payment time on an order beside its payment transactions, is a simplicity finding in the code alone, because the same fact lives in 2 places. It is accepted only as a deliberate performance decision made by the rules of the book, such as a sort by that field that measured slow through the join; the book already allows a trade of simplicity for performance in general words, so the case needs no exception of its own. The refuter and the verifier check that the copy is really used for the speed it claims, such as an endpoint that sorts by it and a query that sorts or filters by it, and drop the finding where it is; where the review finds no such use the copy is a finding, also where a comment says it was made for performance, because a comment on the copy is optional, never enforced and never the proof. Where a comment stays for a deliberate sacrifice, it is concise, such as Performance improvement for sorting, and the rules gain a direction that keeps such comments short. An order that holds a status with a value for waiting for payment and a time of payment, with no other payment data, is fine and gives no finding. A copy read through a store query that sorts or filters by it is graded at the judge stage only, because no item shows the query to the final stage.
- **Why:** The finding keeps the simplicity cost visible, and a short comment records the sacrifice without a story. In the A/B of the changed bodies the comment body passed with 12 of 12 positives in both arms, and the decision body kept its 7 positives at 12 of 12.
- **Decided:** 2026-12-10
- **Refs:** plugins/laminar/skills/code-style/references/comments.md, plugins/laminar/agents/review/simplicity/judge-comment.md, plugins/laminar/agents/review/simplicity/judge-decision.md
- **Keywords:** copied fact, performance, deliberate sacrifice, comment, refuter, verifier, payment time

---

## D442 A boolean that names 1 point of a process is an Unnamed Part failure, and the book's isActive stays a real state only as a property of the thing

- **Status:** OPEN / fix owed
- **Idea:** Keep a boolean as a boolean wherever a contract or a first flag holds it, or flag every single boolean as a category that needs a closed set.
- **Decision:** A boolean that holds a property of the thing itself stays a boolean, and a boolean that marks 1 point of a process the business names, such as an order active while its payment is unfinished, is better as a closed set, so 2 conditionals on such booleans are 1 decision in 2 places. The book names isActive and isValid as the 2 most common field names that often hold a real property, like dead or alive; the test is general and never bound to a name, and a later edit may add that a boolean is usually no real state, so a judge does not overthink it. A single boolean such as fragile is fine, and so is a closed set, and the choice follows how much flexibility is wanted; a closed set is due once a second value of the same category appears, such as fragile beside frozen, so 2 booleans of 1 category are an Unnamed Part failure of that category, and a set named for 1 way of handling, such as box handling, holds no second value and is no fix. A single boolean beside a closed set of the same category on another class, such as a delivery van approved for hazardous goods beside the goods kinds general, frozen and hazardous on an order line, is a finding, and the class holds the kinds it may take, because a thing rarely takes all or nothing of a category and a new kind must not count as taken by the old objects; a set of the same category in sight on another class counts as the second value. The plugin texts state no growth reasoning anywhere, not for booleans, not for create methods and not for question methods; they use the general wording on the single level of abstraction and the Unnamed Part failure, which decides when to stop and what does not fit, and a count that the book gives for too much of something is only a direction. A data contract defined by someone else, such as a third-party system, never excuses a design problem: where the review sees an issue it is an issue, and a problem of the contract, so a boolean that a contract holds is judged like any other code.
- **Change:** Owed: the text of classes.md and of the class judge that asks for a finding on 1 boolean with no second value in sight, and the added sentence on the real states, through backlog ticket 125, with a new round of A/Bs; release 0.80.0 ships as it stands.
- **Why:** The answers of the book's author separate a state of the thing from a point of a process, and a rule of the review never makes a book example a finding, by D151. A first flag is often followed by a second, but that growth is no reason of the plugin texts, so a single boolean alone gives no finding.
- **Decided:** 2026-12-11
- **Refs:** plugins/laminar/skills/code-style/references/classes.md, plugins/laminar/skills/code-style/references/correctness.md, plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** boolean, Enums Over Boolean Flags, isActive, isValid, contract, Unnamed Part, process point, fragile, single boolean

---

## D443 A closed set holds only values the business names, and an unknown value is a value of the domain

- **Status:** DECIDED / changed
- **Idea:** Add a value to a closed set for no data found, for none, or for how another system answered.
- **Decision:** A set of its own that says whether data exist is due where the business names that category, such as no data found, and a marker that only says the answer of another system lacked data, or that it sent no value, stays at the edge. An unknown case of a closed set, which says only that the business does not know the value, is a value of the domain and no detail of the edge, because the edge maps a value that no case names, or a value the other side did not send, to that case, as correctness section 8 directs the writer. Values of a set that the change adds show that the set exists. A value for the start state that every new object of its kind has, and that the business names for the whole object, such as an empty shipment, passes. The class judge keeps the clean cases on data found; after the second A/B its clean cases that still raise a finding, gift wrap 10 of 12 and stock data 4 of 12, are no worse than the old body, 11 and 9 of 12, and go to the release suite as known items. The book's CustomerType listing with NONE beside UserRole stands and is never flagged, because it is a book example and because a manager with a premium customer type is a valid combination, such as an employee with back office access who buys on the storefront at a premium discount; 2 sets of 2 independent dimensions are not checked against the rules of the business of today, because a design also keeps room for later rules.
- **Why:** The source of a closed-set value cannot be judged without the code around it, and the edge, not the domain, owns how another system answered.
- **Decided:** 2026-12-10
- **Refs:** plugins/laminar/skills/code-style/references/classes.md, plugins/laminar/skills/code-style/references/correctness.md, plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** closed set, enum, empty case, unknown, no data found, edge, NONE, CustomerType

---

## D445 A type that holds only functions or 1 collection is no domain object, and a carrier of fields stays the type of its caller

- **Status:** DECIDED / changed
- **Idea:** Fix a type per case or a mixed type with a holder of the functions that its callers pass in.
- **Decision:** A class whose only fields are functions that its callers pass in, or 1 collection of the language, and whose methods are none or only pass on what those fields hold, is a Prediction Failure whatever its name, by D293 (11). It passes where it adds a rule of its own over what it holds, or where it declares the contract of a variation that each implementation fills, such as an interface that several classes implement. Modules section 13 takes the same bound as the class judge. The carrier entry of the class judge keeps its condition that the code under review shows no other use of the type, and the judge files a finding it cannot confirm at low confidence with what would confirm it; the fact that no field, parameter or other method names the type comes from a script of the prepare step, by a backlog ticket, and the check never moves to a judge that sees references, because the finding is on the name of the type. The record of only a charge function and a refund function went from 0 of 12 raised in the old arm to a raise in 8 of 12 of the new arm as an expected finding.
- **Why:** A holder of functions hides a variation behind a name that predicts a domain thing, so the reader looks for a rule that is not there.
- **Decided:** 2026-12-10
- **Refs:** plugins/laminar/skills/code-style/references/classes.md, plugins/laminar/skills/code-style/references/correctness.md, plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** holder of functions, carrier, interface, collection holder, Prediction Failure, class judge

---

## D446 A field that puts a thing into a category belongs to the class of that thing only where the category is one of the thing itself

- **Status:** DECIDED / changed
- **Idea:** Move every category field to the class that holds the thing.
- **Decision:** A category of a part of a thing, or of a thing it holds or relates to, is a detail of that part, as a kind of warehouse on the stock of 1 warehouse belongs to the warehouse, by Single-Level Fields. A part with its own data that may be empty and always comes together, such as a tool return with its day and condition on a rental, is 1 whole that the business treats as 1 thing, so the rental is no type per state; a part named only after a state of the rental, such as a returned rental, still fails. A cancelled order among the values of the payment status of an order, and the order status held with the payment status, show the field in the wrong class and the class judge raises them. The steps of 1 object are no cases of 1 closed set where a later step gains a field and keeps it; the type-per-variant judge clears the cases of 1 closed set only where a business rule forbids each case to hold the fields of the others, and this limit stands in the entry that clears them under Review conventions, with its book quote.
- **Why:** The Unnamed Part failure decides where a field belongs, and the placement by the part keeps each class on 1 level of abstraction.
- **Decided:** 2026-12-10
- **Refs:** plugins/laminar/agents/review/design/judge-type-per-variant.md, plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** field placement, category, part, Single-Level Fields, type per variant, rental, warehouse

---

## D447 A name is fixed only where a book sentence states it, so naming section 8 holds no example of a set of states ending in Status

- **Status:** DECIDED / changed
- **Idea:** State that a set of states ends in Status in the naming reference.
- **Decision:** A name word is fixed only where a book sentence states it, the book has none for a set of states, and State and Status may name different sets, so a team that prefers 1 of them writes it into its own conventions. The example is dropped from naming section 8. A prefix of a source system on a type, such as a marker of the system that owns the data in a federated GraphQL setup, is a limit of the project technology and sometimes a performance choice that may break a simplicity rule, so it belongs in the project conventions and not in the plugin; with the default rules of the plugin it may be raised as a finding, and that is correct. A purchase order is a business concept of its own and no stage of an order, while a purchased order in the sense of a paid order would be the pretend form. The short form impl is a known name for a folder that holds implementations, so naming section 2 lists it with id, URL and JSON as a whole word, and the name is no Prediction Failure; it is a rule of the skill, narrower than the book, and no folder needs that name.
- **Why:** A rule on a word without a book sentence behind it is a rule of the repository narrower than the book, and the book's author decides those. A reader knows impl as the word for implementations, so the short form predicts what the folder holds.
- **Decided:** 2026-12-10
- **Refs:** plugins/laminar/skills/code-style/references/naming.md
- **Keywords:** naming, Status, State, source system prefix, purchase order, project conventions, impl, short form, abbreviation, folder name, implementations

---

## D448 The size limit of an agent body is 15000 tokens and of a code-style reference or conventions file 150 lines

- **Status:** DECIDED / changed
- **Idea:** Keep an agent body under 10000 tokens and a reference file under 100 lines.
- **Decision:** The size limits of the maintainer settings are raised: an agent body to 15000 tokens and a reference or conventions file of the code-style skill to 150 lines; the SKILL.md of code-style stays under 100 lines and a conventions file stays within its character limit. The 150-line limit holds for every short reference and conventions file that the settings list, the design references included.
- **Why:** Cuts made to stay under the old limits removed reasoning that the judges and writers needed, and the reason of the raise holds for every text an agent reads in full.
- **Decided:** 2026-12-10
- **Refs:** .claude/maintainer-settings.json
- **Keywords:** size limit, tokens, lines, agent body, reference file, maintainer settings

---

## D449 A batched release gates each body by its target cases, and the verify stage is never replaced by that gate

- **Status:** DECIDED / changed
- **Idea:** Run the controls and the verify stage of test-agent-wording for every changed body before the release.
- **Decision:** Changed bodies ship as 1 batched release: the gate of each body is its target cases at 12 calls per arm, and the release suite after the landing is the control. In a batched release the gate of targets replaces the controls of test-agent-wording section 4 and never the verify stage of section 5, because the suite of the release runs each case too few times to show a refuter that clears a true finding. Before the landing the stored runs are merged again with the head of the branch, and each body that adds or widens a clearing clause gets a positive control through the refuter at 12 calls per arm, from a stored run that holds a true finding of the same check. The verifier A/B takes its input only from stored review runs re-merged with the new body, never from the returns of an A/B arm, and the claims that only the new decision body raises reach the verifier first in the release suite. The prevention arms get the exact screen answers line, because the judge reads it in production. A case whose expected line no judge can reach gets a second reader or is dropped. Results: the method, comment, decision and verifier bodies passed their targets. The prevention and class bodies lost positives or broke a clean case at first and were applied only after a narrower wording on the same targets; the verifier stored claims kept 182 of 204 outcomes on a re-run of 100 stored runs.
- **Why:** A gate of targets shows the change helps its cases, and only the verify stage shows that a clearing clause does not clear a true finding.
- **Decided:** 2026-12-10
- **Refs:** .claude/skills/test-agent-wording/SKILL.md
- **Keywords:** batched release, A/B, targets, verify stage, refuter, verifier, stored runs, test-agent-wording

---

## D461 The checks of ignored files leave out the .jsonl logs under .workspace/

- **Status:** DECIDED / changed
- **Idea:** The client-words and banned-strings checks read every ignored file outside the project folders and the scratch folder, with the raw logs of the stored runs.
- **Decision:** Every rules check that reads ignored files leaves out each .jsonl file under .workspace/, by scopes.maintainerFilesLeftOut. Every other file under .workspace/ stays in the checks, also the notes, the cases and the reports of the stored runs, and the checks of tracked files and both publish checks stay unchanged.
- **Why:** A .jsonl file under .workspace/ is the raw output of a run, git ignores it and nobody edits it, and these logs are most of the data that the 2 checks read. A word that a person copies from a log into a tracked file is still reported there. The notes and reports stay in, because their text is reused in tracked files.
- **Decided:** 2026-12-16
- **Refs:** .claude/rules/projects.md, .claude/maintainer-settings.json
- **Keywords:** jsonl, log, transcript, memory, ignored files, client-words, banned-strings, .workspace

---

## D465 A project narrows a laminar rule or turns off a code convention, and never turns off or extends a laminar rule

- **Status:** OPEN / fix owed
- **Idea:** A project needs to leave out findings it does not want, such as on the headings of a fixed template, and today's code judges mix rules of abstractions with rules of code forms.
- **Decision:** Rules stand in 3 layers: the laminar rules, which judge abstractions at any scale; the code conventions, which judge forms of code, such as a boolean argument or a literal in a condition; and the rules of a project. The review of any abstraction holds only laminar rules; each rule of today's code judges is sorted into a layer against the book, and a miss on a code convention is no miss of that review. A project may narrow the scope of a laminar rule through its own conventions files, and may turn off a code convention; it never turns off a laminar rule and never adds to one. The report lists each abstraction a narrowing leaves out, and section 9 of the rules on authority says so in 1 sentence. The review reports a heading of a fixed template like any name. Apart from a narrowing, a writer keeps an optional file of decided findings in its own project and passes it through the plain interface: each entry holds the failure and the abstraction id, a scope of 1 item, every item of 1 name, or 1 section itself, the reason in the words of the writer, who decided and a reason class. A script matches it after the judges, and a matched finding prints in its own section with the decision and is never dropped or lowered. A rename gives a new id, so the finding returns.
- **Why:** No project setting can bypass the laminar rules, and only the project knows which template it keeps on purpose.
- **Decided:** None
- **Refs:** D273, D432, D474
- **Keywords:** project override, narrow a rule, narrowing, authority, bypass, separation of rules, laminar rules, code conventions, project rules, decided findings, reason against a finding
- **Merged:** D430, D464, D490, D494

---

## D467 The eval documents follow the templates of the architect of BMad, cover each of them, and hold a part that no tuning reads

- **Status:** OPEN / fix owed
- **Idea:** The eval documents of the review of any abstraction could be free-form fictional documents, and 1 graded run could be enough.
- **Decision:** The eval documents are written in the templates of the architect of BMad, at least 1 per template, so a run also shows that every part form of those templates enters the model. They hold planted failures and a held-out part that the graded runs read and no tuning reads. They hold no text of a real architecture document. The gate of the thin slice, 2 of 3 graded runs that keep the planted failures with no forbidden finding, is set aside for 3 runs with 0 flips, by D501; it returns only where a ruling on measured results gives up 0 flips. The forms that the thin slice left to its builder are ruled by D493.
- **Why:** Judge calls vary between runs, so 1 run proves nothing.
- **Decided:** None
- **Refs:** D426, D427, D493, D501
- **Keywords:** eval documents, BMad templates, planted failures, held out, measurement set, thin slice, graded runs, 2 of 3
- **Merged:** D476

---

## D474 The review of any abstraction runs on a new engine and new judges beside the code review, which may later migrate onto them

- **Status:** OPEN / fix owed
- **Idea:** The review of any abstraction could reuse or rewrite the judges, the merge and the render of the code review, or run without the Workflow tool so that other hosts can run it.
- **Decision:** The review of any abstraction gets new generic judges, 1 natural question per call, and runs on a new engine, written once as the target the code review may migrate onto at the judge split. No file of the code review is copied or changed, and its judges stay as they are; a code judge moves only where a generic judge matches it on its eval cases, and D501 leaves the move itself to a later ruling. The engine uses the Workflow tool only to start the calls in parallel, check their output against a schema and resume a stopped run; scripts do the plan, the checks, the render and the cost. Whether to drop the Workflow tool for another runner stays a backlog question. The engine copies the 3 rows of token prices it needs, and a test keeps them equal to the table of the code review.
- **Why:** A generic judge written once for any abstraction can serve both reviews, and the code judges keep their measured behavior until a generic judge proves it can replace them. The merge and the render of the code review read code facts, such as changed lines and code fingerprints, at every step that decides.
- **Decided:** None
- **Refs:** D335, D426, D498, D501
- **Keywords:** new engine, reuse, merge, render, generic judge, judge split, migration of the code judges, Workflow tool, runner, host, thin layer, parallel calls, token prices
- **Merged:** D429, D472

---

## D452 An operation of a holder on what it holds is no business act for the verifier's business-act test

- **Status:** DECIDED / changed
- **Idea:** A store write inside add on a collection holder, such as a log or a save of the added entry, is a part of the business act that the name add states, so the verifier rejects a claim that the name hides it.
- **Decision:** An operation of a holder on what it holds, such as add on a collection holder, is no business act for the business-act test of the verifier. A name that states a read, a check, a calculation or such an operation states no business act, so a write to a store inside it is an effect of another kind and the name must predict it. The notification-state sentence of the entry is a bound that keeps a field or a type that holds the state of a notification outside the permission, and no clearing clause. Without this, the stored RentalBikes case loses its Prediction Failure line at the refuter and the verifier. The verifier wording says an operation on the data its own class keeps, because the vocabulary retires the word holder, and the entry means the same. A must-not control built from an A/B judge return is dropped, because test-agent-wording forbids such a return as input; the A/B runs 3 arms, old, the entry alone and both stories, with the entry committed first.
- **Change:** The business-act entry of plugins/laminar/agents/review/verifier.md holds the 2 sentences, gated by the verify-stage A/B of story 2.23 on the stored runs merged again. The same list in judge-class.md changes only if the verifier still rejects after that.
- **Why:** A name such as add on a collection holder predicts the add and its check, and a store write is an act of another kind, so a verifier that treats it as a part of add clears a true must-raise line. The alternative of calling the loss variance of the claim text is rejected, because the stored runs show 12 of 12 refuted on one file and 12 of 12 not refuted on a file that differs only in the belonging answers.
- **Decided:** 2026-12-11
- **Refs:** plugins/laminar/agents/review/verifier.md, plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** business act, holder, collection holder, add, verifier, refuter, store write, notification state, RentalBikes, verify stage

---

## D453 The review recognizes 2 test layouts by script and sends every other test folder to the module judge

- **Status:** DECIDED / changed
- **Idea:** Judge every test folder with the module judge, or clear a test folder by a fixed list of folder names.
- **Decision:** The review recognizes 2 test layouts by script, a mirror tree and tests beside their file under the stack's affix, and judges every other test folder with the module judge, which reads a test folder as the tests of what its path names; builders, substitutes and data loose beside tests are an unnamed part failure. A test file name starts with what it tests and then the behavior, and the unit is the file; where a file holds 1 type, the file and the type are the same. Accepted Python forms are test_velocity.py, test_velocity_user_velocity_calculator.py and test_user_velocity_calculator.py, where the last names a type declared in the file. A created or renamed test whose name holds its file later gets a script finding to put it first, and one that names no file gets a script finding to start with the file it tests. A test named for an app folder or a test kind only, such as test_api_tasks_health.py, keeps that finding, because that layout is a matter of the project. One test-kind word after the test affix is allowed. The skill `code-style` is narrower: a TypeScript test goes in the mirrored test folder, also where the runner finds it beside the code, because 1 fixed place lets a reader predict where a test is. A project convention that keeps tests beside the code wins, and the review accepts both layouts, because the book rules on neither.
- **Why:** The book says "Each name still starts with the class", so a test name starts with what it tests; a test folder is a folder whose path names its contents, so the module judge reads it by that name, and a script clears only the 2 layouts whose reading never varies.
- **Decided:** 2026-10-17
- **Refs:** plugins/laminar/skills/review/scripts/code/index.mjs, plugins/laminar/agents/review/simplicity/judge-module.md
- **Keywords:** test layout, test folder, mirror tree, beside their file, module judge, test file name, affix

---

## D454 The rules of the plugin rest on the book, so existing code, a count and a topic the book does not treat decide nothing

- **Status:** DECIDED / changed
- **Idea:** Let the size of a folder or a list, the form that a code base already uses, or a concern the book does not treat decide a rule of the plugin.
- **Decision:** Existing code in a project is never a reason to keep or to reject a form: "Existing code can't be used as an excuse or reason to reject." A count never decides a design question at any scale, such as the files of a folder, the classes of a module, the methods of a class, the lines of a method, the parameters of a signature or the items of a list; an Unnamed Part failure or a mixed level of abstraction decides, and where the maintainer names a count it is a signal that such a failure almost surely stands there, never a threshold. The book keeps its own count where it names one, so the parameters of a signature stay under the book's limit of 4 or fewer, whose failure is Working Memory Overload. Before a rule that the book does not state goes to the book's author, ask whether its topic is one of the 3 qualities of the book at all; a concern that the book does not treat, such as keeping stored data readable after a rename, is a project convention, and no question goes to the author. So the plugin adds no compatibility step for a rename of a stored name: it words its stored-name check as the fact that the name is stored and that a rename changes what old data reads, and points to the conventions of the project. The rules on authority hold also for the text of the checks and the messages of the scripts of the plugin: a story that adds or changes a rule of the plugin names its book sentence or states that the rule is a project convention, through a customization of BMad, and the audit of the agent bodies also reads the check messages of the design and review scripts. The word kind leaves the shipped texts after the one-shot goal holds.
- **Why:** The book is the sole authority for the rules of the plugin, so a rule built from a count, from the habit of a code base or from a topic that the book does not treat is a rule narrower than the book. A large count only points at an Unnamed Part failure, and the failure is what decides.
- **Decided:** 2026-12-12
- **Refs:** plugins/laminar/skills/code-style/references/modules.md, .claude/rules/authority.md
- **Keywords:** existing code, count, threshold, Unnamed Part, project convention, stored name, book authority, check message, kind

---

## D456 The one-shot goal is a fix cycle with a staged bar, and the final code of a real case is no oracle

- **Status:** DECIDED / changed
- **Idea:** Grade the one-shot work as 0 findings in 1 pass on a real case, with the final code of the case as the expected answer.
- **Decision:** The goal is a fix cycle: "review can find issues on some code, then design prepares design how to fix all of them, so after design fixing next review finds nothing". The end goal stays 0 kept findings after 1 redesign. The staged bar of 2026-11-18 is the first stage: 0 to 10 method or variable issues after the first redesign, fixed by a second design round, and then a stable 0, which is 0 in 2 review runs or in 4 of 5. Release 0.80.0 passes where its db-scheduler fix cycle is clearly better than compare-10 on 0.79.0, which had 22 open items, 4 escaped misses and 11 caught and left open, item by item: "For 0.80 we can have lower bar, but it must be really better then current one". The final code of a real example is only an input that is just good enough, never an oracle of 0 findings, and a wrong finding, or one outside the change, in the first review never counts against the design.
- **Why:** A fix cycle is what a team gets from the plugin, and a bar of 0 in 1 pass on code that holds faults of its own would grade the example and not the plugin. A staged bar shows the progress to the end goal without hiding how far the release still is.
- **Change:** Amended by D482 on 2026-12-18: release 0.80.0 ships on the full eval suite and the replays, and this bar is kept as the measure of the one-shot run of 0.81.
- **Decided:** 2026-12-12
- **Refs:** .claude/skills/run-eval/SKILL.md
- **Keywords:** one-shot, fix cycle, staged bar, stable 0, compare-10, oracle, first stage

---

## D457 A To-consider item is a question the code cannot answer, so the refuter never checks it

- **Status:** DECIDED / changed
- **Idea:** Let the refuter search the code to refute a To-consider item.
- **Decision:** A To-consider item is a question that the code cannot answer, so the refuter never checks it, and the verifier drops one only with a fact from the code: "Consider are the questions the code cannot answer. The refuter should not help here." This is the behavior of the review today, where the refuter selection leaves out every consideration, and a later change, such as a refuter with a smarter search, keeps it.
- **Why:** A refuter that searches for an answer to a question of design turns a question into a verdict that the code cannot support.
- **Decided:** 2026-12-12
- **Refs:** plugins/laminar/skills/review/scripts/
- **Keywords:** To consider, refuter, verifier, consideration, question

---

## D458 Stories of release 0.80.0 close with no change of the plugin where the rule stands or the miss does not reproduce

- **Status:** DECIDED / changed
- **Idea:** Change the plugin for each story of the release, or keep a story open without proof.
- **Decision:** Story 2.1 closes as done: its 2 dropped must-raise lines were correct drops, because the judge aimed each claim at the wrong member, and no fixture is wrong; the line that the checking stage still drops, RentalBikes S2, runs as the story of D452. Story 2.13 closes with no change: the closing review of a design run keeps the branch merge base as its kind base, because a reviewer of the pull request sees the whole branch and the design skill promises that the later review finds nothing; a base from the start of the design run would hide findings that the pull request raises, and a script for lines changed only by an inline or a rename moves no target at the merge base, so a grade that sets such lines apart belongs to the one-shot grader. Story 2.3 closes with no new wording: the name of a call decides whether it is a value read, never its lines, as the A/B of D452 shows, where 8 of 9 verifier rulings on the target name the call a value read by its name. Story 2.10 closes with its script part, which judges the last result of each class; the writer body saying that a rerun of a class supersedes its earlier result moves to a backlog story outside the release, because it needs its own A/B. Story 2.15 is set aside into the backlog by the stop rule that its harness fixed before any run: in the smoke run the writer with the old texts already renamed the moved constant to a name that says what it limits, so the miss does not reproduce; its sentence, its 2 cases and its harness are kept.
- **Why:** A closing with its evidence keeps the release small, and a stop rule fixed before the run keeps a story from shipping a change that no miss asks for.
- **Decided:** 2026-12-12
- **Refs:** plugins/laminar/skills/design/
- **Keywords:** story 2.1, story 2.3, story 2.10, story 2.13, story 2.15, merge base, value read, stop rule

---

## D459 The design stories of release 0.80.0 ship by 1 gate run of frozen copies, and a recheck ships only where it fires on its reference case

- **Status:** DECIDED / changed
- **Idea:** Ship each design story only after its own proof case reproduces the old miss, or narrow each story to 1 case.
- **Decision:** The design stories 2.6, 2.11, 2.5 and 2.14 are built in that order on the epic branch and share 1 design gate run of frozen old and new copies, after a smoke run. By the gate run and its diagnosis, no plan of the new arm is worse than the old one by the book or the rules of the design skill: the 2 questions that read 2.5 as failed are run variance, an S5 claim on the column check that appears in all 6 runs of both arms, and the line ready with 0 questions never reached the sentence of 2.5. Story 2.6 ships, because its recheck prints on the original plan and the old arm prints nothing. Stories 2.5 and 2.14 ship as unproven but consistent with the rules, never narrowed to 1 case. Story 2.11 ships its prose, and its recheck ships after a trace at $0 shows that it fires on its own reference case: every path that builds the object reaches the listed caller of the owner, so silence is correct, and with that caller removed the recheck fires. REQ-02 of 2.11 reads that no path stores a value its column cannot store, because a column fit is no invariant of the object by D339 and D345, so the check may leave the constructor where every path that stores the object calls its owner; REQ-02 of 2.14 holds for an owner through its placement. The proof cases for 2.5, 2.6 and 2.11, which reproduce the old misses, become 1 backlog story. Story 2.21 ships with no paired token run, because the narrowed check after the ceiling has the same default output on 86 stored pairs and its script tests pass; its tokens are read in the full one-shot runs against the 3.7M of the ticket.
- **Why:** 1 shared run measures the final texts of all the design stories together, and a recheck that fires on its own reference case shows that it works, while a case built to reproduce an old miss waits for its own story.
- **Decided:** 2026-12-12
- **Refs:** plugins/laminar/skills/design/
- **Keywords:** design gate run, frozen copy, recheck, story 2.5, story 2.6, story 2.11, story 2.14, story 2.21, column fit

---

## D460 No ticket is dropped by a triage hint, and the memory notes of the repository live in the repository

- **Status:** DECIDED / changed
- **Idea:** Drop a backlog ticket on a hint of a triage, and keep the notes of a track in the private memory of a session.
- **Decision:** No ticket is dropped by a triage hint, and nothing of the idea list is lost: "I haven't agreed to drop any ticket." A hint to drop is void until the maintainer rules on the ticket, and a ticket that was answered is closed into the ticket that carries its answer. The memory notes of the repository live in the repository for every member: "We can empty memory files and move it into repo, so they are used by everyone." A lasting rule of a note goes into the maintainer skill that it belongs to, in the form of that skill, and the state of a release, such as a branch head or the next runs, is no rule and stays out of the repository.
- **Why:** A ticket dropped by a hint loses an idea that nobody ruled on, and a note in the memory of 1 person is invisible to the others, so a rule must stand where every session reads it.
- **Decided:** 2026-12-12
- **Refs:** .claude/skills/move-the-version/SKILL.md, AGENTS.md
- **Keywords:** backlog, drop, triage hint, memory notes, repository, maintainer skill

---

## D477 A design plan ends ready only on a whole run, and the plan chain, the cut run and the stopped group follow fixed rules

- **Status:** DECIDED / changed
- **Idea:** Let a plan end ready on a shape run with a failed check, count every plan toward the re-plan cap, and run the writer again for a group whose self-check did not run.
- **Decision:** A shape run with any failed check, counts.failed above 0 in its merge return whatever the cause, is a cut run: the finish command of the design refuses to end the plan ready on it and names the shape run to run again. The re-plan cap is 3 plans in a row, the first and 2 that answer stops, refused at the start of the fourth; an autonomous run ends there with the reason replan-cap and a person can pass a higher number. The plans in a row are a plan chain and a round keeps 1 meaning, 1 pass of the writers of 1 plan with its review; a held item stays open through the whole chain until a plan takes it. A name or a visibility on a committed group starts no plan alone and waits for the next plan, or for 1 last plan of the round. A plan whose writers never ran is not counted in the row, unless the plan before it also had no writer run, and a plan that commits the group stopped in the plan before starts a new chain, while repeated commits of other groups do not. The start command follows a table of states: every input is checked before anything is written, so a refused start leaves the state as it was; a plan that ends before it ran holds only its outcome and the next plan takes its number; the stops of 1 plan are recorded once; a start that only held items exits with code 3 and a first line that starts with "held:"; with the last-plan input, where the cap is reached and only items of committed groups stand, the items stay open and are listed with exit code 3 and no outcome stop, and replan-cap stands only where a stopped group is open; the design skill takes the inputs last-plan and plan-cap; the script collects the needsModelChange answers of the self-check and carries the answers of a stopped group into the text of that stop. A self-check that did not run keeps stopping its group, and the writer workflow has an entry that runs only the self-check of a written group from its files, build result and tests, so a caller checks such a group again with no writer and no re-plan; a group whose build did not run stays a stop. The kept-behavior check compares the inner text of a model body, so a written body equal to it is no lost behavior, and a stop that no writer tried again is no second stop. The migration writes every changed, new or unwritten class, or reports class-left-out. The line of design-findings.md that lists the stop reason self-check-not-run, and a consumer-contract line of a new stop, ship without a design gate, because they describe an output and give the designer no new judgment.
- **Why:** A plan that ends ready on a cut run grades a fix cycle wrongly. In real runs the cap refused a re-plan because it counted a plan whose writers never ran, and the kept-behavior check reported lost conditions that had only moved, so both stops were faults of the plugin and not of the design. An answer that a caller must remember gets lost, and a refused start that leaves half a state cannot be repeated.
- **Decided:** 2026-12-18
- **Refs:** plugins/laminar/skills/design/, plugins/laminar/skills/design/references/design-findings.md
- **Keywords:** cut run, shape run, replan-cap, plan chain, plan cap, start command, self-check-not-run, checkOnly, kept behavior, migration, class-left-out, stopped group

---

## D478 The answer check and the script checks gate a plan, and a script check ships by a script test with a clean twin

- **Status:** DECIDED / changed
- **Idea:** Let the designer answer each question of the design check and each lost behavior itself, and put each new rule of the design into a sentence of the text.
- **Decision:** The last step before a plan is ready is 1 Opus agent that did not write the design: it judges every answer to a question of the design check and every changed body against the code it replaces, no verdict for an item means no ready plan, and at most 3 checks run per plan; a plan that ends with a question after 3 checks goes to the person, whose answers re-open stage 1 as a re-plan that keeps the model and the verdicts. An item judged wrong is judged again once its planned code changed, and a kept test that asserts a lost failure text keeps the defect open against an answer of no reach and is shown to the answer check. More than 4 parameters on a planned method is a defect and no question, with the limits of methods.md section 12. The step for the documents finds every old name, also of a removed class that the model still lists and of a renamed configuration key, in every place that holds it. A field that the constructor does not take, a caller that the model leaves unchanged while the return type it calls changes, and the same pair of conditions in 2 queries of the model are asked; a package-private member that a move between packages cuts off is reported. A rule that stands in the text while nothing asked the designer becomes a script check, proven by script tests with a clean twin, and not a sentence with an A/B; each new check is counted on the stored models before it ships. The check of an interface-typed field stays silent where the interface lacks a used method, because it must not push a design to widen an interface. The check new-fact-in-2-types asks which thing each type stands for, where a change adds 1 fact to 2 domain types, 1 of them holds the id of the other, has no id of its own and repeats 2 or more of its fields. The check value-computed-in-a-query-too stays although its case shows no pass, because it costs nothing and asked no false question in 144 stored plans.
- **Why:** In a real run the scripts asked, the designer answered, and nothing checked whether an answer was true, so false answers passed as reasons. The answer check found both false answers in 3 of 3 repeats and reopened at most 1 of 20 true answers. The new-fact check passed 3 of 3 against 0 of 3 on the old version and 0 of 2 with the sentence alone, because a sentence that asks for a list nobody keys makes no designer answer, and over 741 stored models it asked 12 times, all on its own case.
- **Decided:** 2026-12-17
- **Refs:** plugins/laminar/skills/design/, plugins/laminar/skills/design/references/designing.md
- **Keywords:** answer check, script check, clean twin, stored models, new-fact-in-2-types, value-computed-in-a-query-too, parameters, kept test, lost behavior, package-private

---

## D479 The texts of the design and the code style rest on the book: a domain type holds its direct parts, a builder names its effects, a step words its own values

- **Status:** DECIDED / changed
- **Idea:** Decide whether a member belongs to a class by what its name predicts, and add a rule of its own for each kind of fact, for the name of a builder, for the shared step and for a type per state.
- **Decision:** A domain type holds only its direct parts, decided by the criterion of chapter 4, "does it belong to what the name describes", and where that is unsure by "what is this for": the latest scan of a carrier and the state of its polling are no part of a shipment, and the data of a scan as fields of the shipment is a finding, while the scan is a class of its own that holds the id of its shipment; a shipment may refer to its latest scan by its type or by its id, and a record nested in the shipment is fine because the scan has a type of its own. A support call is not about the order and keeps its finding. No rule on events, actors or kinds of facts is added, because no generic question tells a predicted member that is no part from a true part, and the class judge as it stands decides each case by the 1 question of the book; the writer text from the criterion ships. A method that builds or prepares a technical object states no business act, so an effect that its name leaves out, such as a folder or a schema that it creates, is a finding and the effect gets a name of its own; the clause on a business act in naming.md, section 1, and in the design writer body is narrowed by it, with equal words in both. Where the callers of a step hold different values, 1 step for each thing that happened and 1 shared step that takes a missing value are both fine and neither contradicts the book, so the writing guide prescribes neither: it keeps the rule that the step words its own values and names the step for each event as a possible form. A sentence that a value ends or is cleared says when it goes and states no rule; only a sentence that the state must never hold the field, or 2 outcomes that exclude each other, does, so the sealed form of java.md and a type for each case stand only under that rule, and a grouping of fields keeps the condition of the book that the business treats them as 1 whole. The class judge may be shown existing unchanged types with the same business word, also of a schema, as context and never as items it judges. The word "kind" leaves the shipped texts once the one-shot goal holds (backlog 80).
- **Why:** The book states the criterion and no rule for a fact with a life of its own, so a rule added for 1 kind of fact would be narrower than the book. The name of a builder predicts an object while the method also changes a store, and the book asks that a name hold no side effect it does not mention. The few lines of the calls show no failure in either form of the shared step, and the wider code can decide between them. Without the existing type the judge cannot see that the thing already stands in the code.
- **Decided:** 2026-12-17
- **Refs:** plugins/laminar/skills/code-style/references/naming.md, plugins/laminar/skills/code-style/references/methods.md, plugins/laminar/skills/design/references/designing.md
- **Keywords:** direct part, Unnamed Part, latest scan, builder name, side effect, business act, shared step, type per state, sealed, kind, same word types

---

## D480 A wording or a script ships by a pass rule fixed before the run, and a failed bar allows no endless new wording

- **Status:** DECIDED / changed
- **Idea:** Change the text of a judge or a writer on a plausible reading, and try wordings until one passes.
- **Decision:** The pass rule is written before the run. The failing cases run on the old version first: a case that passes there closes and proves nothing for its story, and a line that shows no fault on the old version leaves the later stages, its sentence shipping on the ruling and the book alone where those carry it. A judge body ships only after an A/B of 12 calls per arm with the lines that show no fault as controls, and with a positive control through the refuter where the rule clears a finding. Where a wording fails its bar the body stays as it is and the result goes to the backlog; no wording beyond the allowance is tried, and the allowance is the 2 of the brief plus 1 where the reads name a cause that the first 2 did not answer. In a writer A/B the arms differ where all 3 writers of 1 arm and none of the other wrote the shape; any other unequal split is settled by 3 more writers for each arm, and then the arms differ where they are 4 or more of 6 apart, counted over all 6; the number of writers is fixed before the second batch and no third batch follows. A line of a suite that newly fails on a judge whose body did not change is variance, and on a changed judge it gets an A/B of 12 calls per arm before it is blamed. A change that no case shows the effect of, such as the line lists of story 2.39, stays out of the release and is kept as a patch. A run that a usage limit cut does not count and runs again under a new number, and a writer run whose arm check fails only because it read the files by shell counts where both changed passages stand in what it read. A design case run uses a frozen plugin copy checked by a hash, restarts after each change of the texts, and passes only at 3 of 3 runs, an ambiguous reading counting as a fail.
- **Why:** A bar set after the result bends to it. A rule of no overlap alone can never settle a split such as 2 of 3 against 0 of 3, because a later writer cannot take the overlap away. In the A/B of the sentence for the settings key the false finding stood in 10 of 12 with and without it, and 3 wordings gave 12, 12 and 9 of 12 against 12 with the old body, so more wording would only have fitted the cases.
- **Decided:** 2026-12-16
- **Refs:** .claude/skills/test-agent-wording/SKILL.md, .claude/skills/run-eval/SKILL.md
- **Keywords:** pass rule, A/B, writer A/B, allowance, control, variance, newly failing, stop rule, positive control, old version first
- **Merged:** D450

---

## D481 An input check stands at each entry of the application, and a validator of the input is never behind the api

- **Status:** DECIDED / changed
- **Idea:** Place a check of the form of the input, such as the fit of a value to a storage column, in a class of work that takes the domain object, as D339 rules, and let the design put it behind the api.
- **Decision:** An input check, such as a missing or blank field, a forbidden character or the length of a storage column, belongs at each entry of the application: the controller, its input type or the adapter that takes outside data; only a business rule, such as no update of a closed order, stays in the domain. A validator of the form of the input stands where the entry may call it, never behind the api, because a method of the api and the first lines of its implementation are inside the application. Where the entry may not use the domain object, the validator takes the request type that the entry already takes, never a type made for the check, and a check in the compact constructor of the request type that the entry builds is a check of the entry. The class of work of D339 stays for a check that several domain objects need. The rule stands in designing.md section 9 with the script check input-check-behind-the-api, and in code-style SKILL.md (Single-Level Methods), classes.md section 2 and correctness.md section 8. The amendment of D339 was ruled by the session on the delegation of the maintainer, after an independent critical review.
- **Why:** On a real plan D339 sent a column-fit check to a class of work that takes the domain object, which led the designer to place the input checks under the domain. The script check reports exactly the 2 faults of that plan and once more over 645 stored models. In a writer A/B the new case moved from 4 of 4 behind the api to 3 of 3 beside the entry with the 2 earlier cases unchanged, and in 3 design runs every run kept the closed-status rule on the order and no input check behind the api.
- **Decided:** 2026-12-18
- **Refs:** plugins/laminar/skills/design/references/designing.md, plugins/laminar/skills/code-style/references/classes.md, plugins/laminar/skills/code-style/references/correctness.md
- **Keywords:** input check, entry, validator, behind the api, column fit, class of work, request type, Single-Level Methods, business rule

---

## D482 Release 0.80.0 ships on its full eval suite and the replays, with the one-shot run as the test of 0.81

- **Status:** DECIDED / changed
- **Idea:** Prove release 0.80.0 by a passing fix cycle on a real project before any push, as D456 rules.
- **Decision:** The first fix cycle on 0.80.0 failed its bar, which was written before the run: at most 7 valid open items in the change, at most 2 that escaped every check and at most 5 caught and left open, every valid open item attributed to a ticket, where a wrong finding or one outside the change never counts. It held 20 valid open items, 16 escaped and 4 caught and left open, so that build was not pushed. The work then went in this order: all changes at once with the new eval cases written in parallel, the new evals until stable, the full suite until stable, then a run on the code of the project. A later run held 8 valid open items against the bar of 7, a fail by either reading of caught, and 2 of its items were valid only by the ruling of D481. The ruling is that 0.80.0 is released without a full rerun: the evidence is the full eval suite, a later run against the first, and the $0 replays of each fix; a small design eval tests the input checks at the entries; the evals that later changes touched run again, which are the review cases of the prevention judge, the changed cases and 4 design cases, with a stop of $70; and the release notes say that the one-shot run is the test of 0.81. Story 2.27, the resume of a design run after a usage limit, moves to 0.81, and a run that meets a limit uses the operator workaround: wait for the reset, then resume by a fixed leg template with a script that reads the stored run and prints the next step. An intermediate release such as 0.79.3 stays an open idea. The pushed project skills run on 0.80.0 with no break and 4 degradations, which are the held exit 3 without last-plan, a self-check answer listed twice, the plan cap of 3 and self-check-not-run as a stop; the release goes first and the project commits after it, and contract rows 68, 71 and 88 name 0.80.0 where they named the release after 0.78.0 or 0.77.0. A run counts no weekly limit, because other projects use the same accounts; the dollar stops and the cost reports stay. A release is proven from a local install of its branch before any push, because a push cannot be taken back.
- **Why:** The release suite passed its bar, with 301 of 322 shared cases against 297 and none of the 9 new failures from a changed body, and each fix was replayed at $0 on the stored runs, so the evidence covers the parts of the release that a rerun would test, and the one-shot run on a real project stays the measure of the next release.
- **Decided:** 2026-12-18
- **Change:** The earlier ruling no longer holds a passing fix cycle on a real project as the proof before the push: the push waits on the evidence above. D456 keeps its bar as the measure of 0.81.
- **Refs:** .claude/skills/move-the-version/SKILL.md, .claude/skills/run-eval/SKILL.md
- **Keywords:** release 0.80.0, one-shot, fix cycle, bar, full suite, replay, 0.81, usage limit, intermediate release, consumer contract, weekly limit
- **Merged:** D455

---

## D483 The plugin and the fix loop of a project stay apart, and the loop takes the findings of later reviews by fixed rules

- **Status:** DECIDED / changed
- **Idea:** Change the project loop and the plugin together, and let each finding of a later review enter a plan.
- **Decision:** What belongs to the plugin and what belongs to the project stay apart: the project session changes its fix skill, and a run with both changed is graded as a whole cycle and never as a measure of the plugin alone. The loop adds every open finding of the record that neither the findings file nor the decided list holds, keyed by display name and check with no run number, to the stop list before each design call; a finding that was not reported again enters no plan, because one that comes back reopens and enters as open; convention and code review findings go through step 9 to a committed group of any plan; a finding on a class outside the model stays open and is named. The save of the record fixes a finding that was judged and changed, does not confirm one that was judged, unchanged and not reported, which is neither open nor fixed and reopens as unstable, and leaves open one that was not judged; a closing with a reason stays. A gone or renamed abstraction counts as judged and changed where the range held its file and its own lines changed, a judged change that the review does not report closes it as fixed also where a hand reading differs, and a check of the conventions counts as judged where an item judges it. The prepare file of a review lists each boundary path with its entry, its exit and whether it was judged, so a project that saves only that file can tell a judged path. The ruling of 2026-11-12 on where convention and code review findings are fixed is narrowed: within the limit of an own fix they are fixed outside the plan, beyond it step 9 hands them to the plan, and a decided finding stays decided. The loop runs only the self-check again of a group stopped with self-check-not-run, and the local commits of the project are pushed only after release 0.80.0.
- **Why:** Plugin and project part are 2 owners, so each change stays with the session that owns it and its grade says which part moved. Of 94 closings of the stored runs only 8 had a good reason, and a closing without a judged change gives a false record; keying by name and check lets a finding stay the same finding across runs.
- **Decided:** 2026-12-18
- **Refs:** plugins/laminar/skills/design/
- **Keywords:** fix loop, project skills, save, not reported again, stop list, step 9, prepare.json, judged path, own fix, record

---

## D493 The architect and the product manager of BMad rule the open points of the review of any abstraction, and the architecture holds the design details

- **Status:** OPEN / fix owed
- **Idea:** The plan left design details and product questions open, which each builder would otherwise decide alone, and the PRD and the architecture differed on 5 points.
- **Decision:** The architect agent rules on the open design details and the product manager agent on the open product questions of the PRD, each as a decider inside the rules, the book and the recorded rulings; the main session applies their rulings. A spend, a change of the settings of Claude Code and every other point that the decider rules keep with a person stay with the maintainer. The architecture document holds each design ruling, so no builder decides one alone: the form and the ids of the abstractions, the extractor batches, the partial abstractions, the input names, the narrowing line, the interface, the hook text and the judges. An abstraction stores no siblings, which come from its enclosing abstraction, and a check may still declare them as an input. A second Incomplete Mental Model check, IM2, judges 1 part that 2 or more abstractions write, such as 1 table, because a reader of 1 writer cannot see the other, never as a check of a single owner. The interface takes text from the request on standard input and writes it to the run folder, which is never inside the git working tree of the source. The kind list, the data lines of a check and the sentences shared by 2 refuter and verifier pairs are set aside by D501, D503 and D511, and return only with the stage or the types they served.
- **Decided:** None
- **Refs:** D495, D501, D503, D511, D510
- **Keywords:** decider, open questions, architect, product manager, delegation, design details, architecture, IM2, item form, interface, merge, hook text, siblings, single owner, Incomplete Mental Model
- **Merged:** D475, D486

---

## D495 The review of any abstraction is written whole first with no run, on 1 branch the commit gate exempts, and tested and fixed after

- **Status:** OPEN / fix owed
- **Idea:** The plan built the thin slice first and checked each story with paid runs before the next one, with a paid pilot of 1 judge before the architecture of the smaller engine and unit tests run by each builder.
- **Decision:** The initiative is built in 2 phases. In the first, every story of the epics E01 to E07 is written, the texts, skills, agent bodies, eval cases, tests and code, so they read as working, and no builder runs a test, build, checklist, fake run, eval or laminar review; no pilot runs. The main session runs this phase to its end without asking, applies the recommended decision where a question arises and records it, and stops for the review of the maintainer. In the second, the work is tested, evaluated and fixed until it can be released, and each paid run needs the go of the person who runs the session. On the 1 branch of the write phase, write/review-any-abstraction, the commit gate asks for no wording-test records. No branch is exempt from the rest of the commit gate, because the gate no longer asks for the full run (D373); the publish check before a push, the git guard and every other rule stay in force. The branch holds the change of the gate, the tickets of both phases and the whole write phase, and lands on main as 1 pull request after the second phase, with a clean checklist run and a wording-test record for every agent body. The exception ends when the branch lands, and its last commit clears the setting that names it.
- **Why:** The write phase changes many files with no runs, and a commit per story keeps its history and lets it be reverted. The 2 phases already separate writing from measuring.
- **Decided:** None
- **Refs:** D432, D474
- **Keywords:** 2 phases, write phase, write first, test after, no tests, no paid run, no pilot, autonomous, review before test phase, commit gate, branch exception, checklist stamp, wording-test records
- **Merged:** D484, D485

---

## D498 Every agent of the review of any abstraction runs on Haiku at low effort, and each judge asks 1 fast question on 1 abstraction per call

- **Status:** OPEN / fix owed
- **Idea:** The generic judges start on Sonnet and move to Haiku 1 at a time after a held-out A/B, as D335 holds for the code judges, and the leaf abstractions of 1 enclosing abstraction share 1 call to cut the number of calls.
- **Decision:** D335 and the Sonnet start hold for the judges of the code review only. Every agent of the review of any abstraction, the generic judges and the extractor, runs on Haiku at low effort from its first version. Each judge asks 1 fast question of recognition, such as whether the name predicts what the abstraction holds, with a short body: the rules of its failure, the input it reads and the output form, and no long procedure. It judges exactly 1 abstraction per call. The run plan alone sets the model of each call, and no defaults map of a workflow overrides it. The held-out cases stay, and phase 2 measures each agent on Haiku against its expected lines; an agent moves to a larger model only where that measure fails, by its own agent file. A shared call for up to 20 leaf abstractions is set aside, and is weighed again only where the measured time of a run is too long for the step of the architect.
- **Why:** A check of the cognitive failures is a fast judgment of recognition, so a short body on a small model fits it, and the large lever on the cost of a run is the model, not the body. A message about 1 abstraction is small and the same on every run, which a judge with 0 flips needs, while an answer in a shared call depends on the other abstractions in it.
- **Decided:** None
- **Refs:** D335, D501, D511, OKR-9
- **Keywords:** Haiku, low effort, fast question, short judge body, system 1, model of a call, 1 abstraction per call, small judge, no grouping, leaf grouping
- **Merged:** D496, D506

---

## D501 The smaller engine has no screen, refuter, verifier or vote, ships both skills, and a judge is stable only with 0 flips on the whole eval suite

- **Status:** OPEN / fix owed
- **Idea:** Keep a generic refuter and a verifier on Opus until a pilot, or let a vote of 3 Haiku calls replace them, ship the review alone first, and allow a flip rate band on items that are neither planted failures nor simple forms.
- **Decision:** The engine of the review of any abstraction has no refuter and no verifier, its results are the raw rows of the judges, and no vote of repeated calls stands in for them, because noise of a judge is kept low by its design. No screen runs before the judges. A script derives the coverage report from the places of the kept abstractions, so no agent claims that a part entered. A judge is stable only where no result of any pair of abstraction and check flips across 3 runs on the whole eval suite. The first release ships both skills, the review and the guide: the goal is that the architect writes a document with the guide, the review finds nothing, and in the worst case 1 fix with the guide makes a second review find nothing. Whether the code review moves onto this engine is decided later, and the precision of the raw rows is the evidence for it. The generic refuter and verifier, which kept the method of the code ones on places of any source, are set aside, and the test phase may decide this again on measured results.
- **Why:** The review exists to let a design pass in 1 round, so its judges must give the same answer every time and the guide must come with it. A stage or a vote that hides the noise of a judge does not fix it and is not part of a small engine.
- **Decided:** None
- **Refs:** D265, D474, D498, D503, D511
- **Keywords:** no refuter, no verifier, no vote, noise, screen, coverage report, thin slice, verifier model, flip rate 0, both skills, one-shot design
- **Merged:** D436, D471

---

## D503 The first release judges only PF1, UP1, IM1 and IM2, each declared for the type generic-abstraction

- **Status:** OPEN / fix owed
- **Idea:** The first release types document abstractions at module or system scale and adds judges for 1 scale, a judge lists kinds or the value any, and generic judges also check Working Memory Overload (WM1) and Compression Failure (CF1).
- **Decision:** The first release writes only checks that hold for any abstraction: Prediction Failure (PF1), Unnamed Part Failure (UP1) and Incomplete Mental Model (IM1, IM2). Each declares the type generic-abstraction, which stands for every type, and every document abstraction has that type. The word for what an abstraction is, and for what a judge can judge, is type in every file, script and record of the engine, and kind, scale and the value any are not used for it; scale names only the values of that list that stand for the scales of the book, as in a question of 1 scale (D524 (c)). The list of types is closed and grows by a new value. Types of 1 scale, roles and groups come with the checks of code. WM1 and CF1 are set aside with their judges, records, eval lines and guide sections, and return only in a form that a judge can answer from the text alone; the code review keeps its own rules on working memory and compression.
- **Why:** A check of the book's cognitive failures asks the same question at every scale, and 1 word for 1 thing keeps the records, scripts and judges readable as 1 model. A document does not show which elements a reader folds into 1 working memory item, so WM1 cannot count and nobody can verify its findings. Whether a reader knows a schema depends on what the reader has seen, and a shared purpose can almost always be named, so CF1 cannot give the same answer every time; UP1 finds the inner abstraction that belongs to an unnamed part from the text.
- **Decided:** None
- **Refs:** D426, D501, D511
- **Keywords:** first release, type, generic-abstraction, any, kind, no roles, no groups, Working Memory Overload, WM1, Compression Failure, CF1, compression, schema, shared purpose, drop check
- **Merged:** D499, D500, D507

---

## D504 2 or more inner abstractions that belong to the same part of an enclosing abstraction are details of that part, and the part needs a name

- **Status:** OPEN / fix owed
- **Idea:** Decide how the belonging question of the book answers for an inner abstraction with the other inner abstractions in view.
- **Decision:** The belonging question of the book decides for every inner abstraction, which is a file or a subfolder of a folder and a public method or a field of a class: does it belong to what the name of the enclosing abstraction describes? Only the visible part of the abstraction is judged, and the internals of the abstraction are not. The name of a folder is its whole path, because the outer name gives context to the inner one, and the path predicts the parts of the folder, by what they do or by what code they contain. An inner abstraction that is 1 of these parts belongs. An inner abstraction that is for 1 of these parts is a detail of it. So where 2 or more inner abstractions are for the same part and the name does not name that part, each of them is a detail, and the part needs a name of its own, which in a folder is a subfolder. Where 1 of the other inner abstractions already names its part, the detail belongs inside that one. That the parts of a folder do not overlap follows from this question and is no rule of its own: where what 1 inner abstraction holds also belongs to another one, it is a detail of the other and no direct part of the enclosing abstraction. An answer that only repeats what the enclosing abstraction names divides nothing, so the question is asked again inside that answer. No rule stands on a group, a count, a name ending, a kind of class or the name of 1 folder. The answers on single folders stand in the eval cases and never here. The wording of the judge is not decided here. The first release accepts at most 3 wrong findings on 60 ordinary folders, and a new positive case that it still misses is named as a known gap.
- **Change:** Measure the module judge of 0.80.1 on 60 ordinary folders against the bar of at most 3 wrong findings, and file a ticket for each known gap.
- **Why:** The book says of the stock lines that they are all details of one part, and that part has no name anywhere, and that everything inside an abstraction is a part of what the name describes.
- **Decided:** 2026-12-22
- **Refs:** D119, D438
- **Keywords:** unnamed part, sibling, module judge, utilities folder, narrower part, subfolder

---

## D510 The 1-round goal of the architect and the first 4 goals block the first release, and each judge stays only where it passes its own gate

- **Status:** OPEN / fix owed
- **Idea:** Report the 1-round goal beside the release, cut judges before any measure, and read the cost from the estimates of the trials.
- **Decision:** OKR-10, where the architect writes a document from a brief with the guide and at most 1 fix with the guide makes a second review find nothing, blocks the first release at its Passable band; where it fails because of the architect agent and not of the judges or the guide, the test phase may relax it on that evidence. The release also needs the first 4 OKRs at Passable and the hook tried. A judge stays only where it keeps 0 findings on simple forms and invented names and has 0 flips; one that fails becomes a backlog ticket with its measured result, and only PF1 blocks the release. The trigger eval stays in. Bands, Passable, Good, Excellent: planted failures found 70, 85, 95 percent; simple forms and invented names 0 in every run; coverage 100 percent; the plan outside software half, all, all in 3 of 3, with 0 on its simple forms and no gate; cost per planted failure at most the first graded run of the same documents and judges, 25 and 50 percent below it; full measured cost per run at most 6.44 dollars, then as D509 rules; the hook tried once, on 2 templates, on every template. Each paid run compares its own cost plan with its measured cost per stage, and the trial numbers are only a bound; past 2 times its estimate it stops until the maintainer approves a new one, and the measured averages replace the copied ones. The A/B after the verify stage, the gate of 2 of 3 stable runs, the Haiku and migration bands and the guide A/B of 30 and 50 percent fewer findings are set aside, and return only by a ruling on measured results.
- **Why:** 1-round design is the reason the review and the guide ship together, so a release that misses it misses its purpose.
- **Decided:** None
- **Refs:** D501, D509
- **Keywords:** OKR-10, 1-round goal, release gate, per-judge gate, trigger eval, OKR bands, baseline, cost per planted failure, cost plan, measured cost, trial bound, OQ-12, OQ-13, OQ-14
- **Merged:** D487, D488, D489

---

## D511 A judge declares the types it judges, the data it is sent and the rule that data must meet, and answers pass or fail only

- **Status:** OPEN / fix owed
- **Idea:** A map of kinds or 3 keys, needs, roles and reads, choose the judges of an item, a judge may answer cannot-judge, and the record of a check stands as data lines in its body.
- **Decision:** A judge declares its check in its frontmatter under 1 key that the commit gate hashes. The key holds types, the types of abstraction it judges; sends, the pieces of data its message holds, such as the abstraction, its enclosing abstraction or its relations of 1 type; and requires, 1 logic expression over the sent data. The script sends a judge only an abstraction of its types whose sent data makes the expression true, so 1 judge serves many types, 1 type reaches many judges, and a thin abstraction never reaches one. The message holds exactly the pieces of sends that exist; a piece that requires does not name is sent where it exists and never blocks a call. A role is a field of the abstraction, checked in requires. A Prediction Failure check needs a name and at least 1 statement of what the abstraction holds or does; it compares the prediction from the name only with what is stated, and an absence is no finding. A judge answers pass or fail, and never cannot-judge. The data lines in the judge body and the judge file with its fixed lines are set aside, and return only where the frontmatter cannot hold a declaration.
- **Why:** 1 split between what a judge sees and when it is worth a call reads as 1 sentence, and the same message for the same input keeps a judge stable. A third answer gives a small model a way out on a thin abstraction, while a gate of the script decides it the same way every time.
- **Decided:** None
- **Refs:** D498, D501, D503, D508
- **Keywords:** laminarCheck, types, sends, requires, logic expression, judge matching, many to many, needed inputs, bare name, Prediction Failure, pass or fail, no cannot-judge, input gate, rule record, judge file
- **Merged:** D437, D463, D470, D497, D502

---

## D512 The book words of the abstraction model: enclosing and inner abstraction, visible part and internals of the abstraction

- **Status:** OPEN / fix owed
- **Idea:** The abstraction model, the review of any abstraction, its guide and the other skills name the structure of an abstraction with tree words (parent, child, children) and the fields boundary and contents, which the book does not use for an abstraction.
- **Decision:** Every file of the plugin and of the maintainer setup names the structure of an abstraction with 4 terms: enclosing abstraction (now parent), inner abstraction (now child), visible part of the abstraction (now the field boundary) and internals of the abstraction (now the field contents). In prose, message labels and agent bodies each term is always written whole. A word stands bare only inside the structure of an abstraction, so the JSON keys are visiblePart and internals, but a relation names its other end: enclosingAbstractionId, innerAbstractionIds, and the sent pieces and CEL names enclosingAbstraction and innerAbstractions; name stays as the boundary name. Everything in software is an abstraction, folders included, so the folder model of the design skill is renamed too; a word of a language or tool, such as a parent path or a parent commit, stays. The inner abstractions are never called parts, because part is the verdict of UP1 against detail; named part is retired for abstraction, and siblings are the other inner abstractions of the enclosing abstraction. Book quotes keep their words. The rules check words enforces the terms as a defect over the files already renamed, and its reach widens with each step. All 4 steps are written in phase 1 before any run: the review of any abstraction with its guide, evals and vocabulary; the abstraction tree of the code review and the folder model of the design skill; the maintainer rules and skills; the code review judge bodies. The A/B wording tests of the changed code review bodies run in phase 2. The key change of the design model ships in the next version move of the plugin, after 0.80.2, with a release note.
- **Why:** The book says the boundary is the visible part of each abstraction and the rest stays hidden behind it, names the enclosing abstraction and the inner abstraction, and uses parent and child only for class inheritance; the tree words made the UP1 question use part for both the abstraction and its verdict. Renaming before phase 2 costs no model run, while a rename after the wording records and the frozen files is paid twice.
- **Decided:** None
- **Refs:** D498, D501, D508, D509, analysis-book-wording-of-the-abstraction-model.md
- **Keywords:** enclosing abstraction, inner abstraction, visible part, internals, parent, child, boundary, contents, words check

---

## D513 The code review takes the terms of D512 in its output: the relation sibling splits in 2, and a run folder with a retired key is refused

- **Status:** OPEN / fix owed
- **Idea:** The code review relates an open result to a decision of the same check by 1 relation named sibling, in related_decisions of review.sarif and in review-evidence.md; a run folder of 0.80.2 or earlier holds the key children in review-abstractions.json, which a reader of the new keys reads as a flat tree; and the code graph has the getters boundary and hidden.
- **Decision:** The relation sibling becomes 2. otherInnerAbstraction holds for 2 members of 1 declaring class at the same scale, with the text: the same check on another inner abstraction of the same class. nestedTypeOfTheSameName holds for 2 nested types with 1 simple name, also in different classes, with the text: the same check on a nested type of the same name. memberAndClass stays, and which decisions relate to which results does not change. Every command that reads a stored review-abstractions.json or code graph, in the code review, the design skill and the eval scripts of the maintainer, stops where the file holds a retired key of the tree, with a message that names the file, the key and the act to take, which is to run the review again. No reader of an old value or key is kept. Both changes ship in the next version move after 0.80.2, with a line in the release note and the consumer contract. The getters boundary and hidden and the class Boundary of the code graph keep their names.
- **Why:** 1 word named 2 relations, and no judge reads the value, so it needs no wording test; a release that already renames published keys breaks a reader once. A silent flat reading loses nested classes and methods and looks right, while a stop tells the person what to do, as the shape model and the design model already do. The boundary of the graph holds the name, which visiblePart leaves out, hidden lists only the inner abstractions off the boundary, and no published output holds either.
- **Decided:** None
- **Refs:** D512
- **Keywords:** sibling, related_decisions, otherInnerAbstraction, nestedTypeOfTheSameName, SARIF, children, review-abstractions.json, run folder, refused, retired key, suite-compare, code graph, boundary, hidden
- **Merged:** D514, D515

---

## D516 The 7 open points of the write phase of the review of any abstraction are settled before its first run

- **Status:** OPEN / fix owed
- **Idea:** The write phase left 7 points open: the reach of UP1, the rule line under a heading, the default models, the goal bands, the blocking check in the report, the skipped code and the length of the extractor.
- **Decision:** (a) Where no enclosing abstraction is stated, the script makes an abstraction that a section states an inner abstraction of the abstraction of its heading, for headings only; the forbidden IM2 line of the production-readiness held-out case moves to a case whose document states 2 writers. (b) The heading script reads the Rule: line under a heading and sets the decision on the abstraction of the heading, and the extractor skips it. (c) DEFAULT_MODELS and DEFAULT_EFFORT hold for the code review only, and the review of any abstraction takes model and effort from the frontmatter of each agent file. (d) The goal bands are those of D509 and D510 only; the step that marks the cause of each fail, the architect, the judge or the guide, stays; a document that dodges its brief counts as a fail. (e) The report states in 1 line that a PF1 fail blocks and every other check informs. (f) The code-run way in keeps skipping test code and a file it cannot read, and lists what it skipped in the coverage output. (g) The extractor body is trimmed to about 500 words before the first paid extraction, and rules of form move to the script checks.
- **Why:** (a) decides the tree that the frozen abstractions files hold, so it comes before they are built, and a reader sees what a section states as inside that section. A script gives the same result on every run, which holds for (b) and for the rules of form in (g), and a short body suits Haiku at low effort. A silent skip and a report that does not say what blocks each leave the reader to guess.
- **Decided:** None
- **Refs:** D498, D508, D509, D510, D512
- **Keywords:** UP1, IM2, rule line, DEFAULT_MODELS, bands, PF1 blocks, coverage, extractor length

---

## D517 The review of phase 1 of the review of any abstraction keeps the tree and the ids, and under follows the tree

- **Status:** OPEN / fix owed
- **Idea:** The id of a design abstraction could follow the heading that holds it, so that a filter by a section id also reaches it; the scope of a decided finding for 1 abstraction could keep the word item; and the extractor body could be cut again to about 500 words before it runs.
- **Decision:** (a) An abstraction of the design tree keeps its own id under a heading. Under means the tree and never the id alone: the option --under of the plan and the narrowing line leaves out under both reach an abstraction where it, or an abstraction on its chain of enclosing abstractions, has the given id or an id below it by whole segments. A rule or a part whose stated owner stands in another section follows its owner. (b) The scope of a decided finding for 1 abstraction is named abstraction, and item is refused. (c) The extractor body of 639 words is accepted in place of the about 500 of D516 (g), and the first extractions measure it; it is cut again only where they show a miss that the length explains. (d) 2 abstractions with 1 name in 2 batches, with no stated owner and each with a described content, stay 2. (e) The version of results.json stays 1 until the first release. (f) The getters boundary and hidden and the class Boundary of the code graph, which only tests read, go in a ticket of their own. (g) Each paid run of the test phase waits for the go of the person who runs the session, also where the local limits allow it without one.
- **Why:** A section holds what it states since D516 (a), so a filter by the id alone reviews a section without most of its abstractions and says nothing. An id that moves with the heading changes at each move of a paragraph, and a decided finding is then lost. A cut to 549 words lost rules that decide the tree. 2 jobs can each have a step named Run, and a wrong join gives a false finding, which the release gate allows 0 times. A rename of a file key after the release breaks the files of users.
- **Decided:** None
- **Refs:** D503, D510, D513, D516
- **Keywords:** --under, leaves out under, id prefix, narrowing, enclosing chain, decided findings, scope item, extractor length, 639 words, results.json version, getters boundary hidden, go before paid run

---

## D518 The unnamed part check compares the inner abstractions with each other, and the guide says how to find the place of an abstraction

- **Status:** OPEN / fix owed
- **Idea:** The unnamed part check could ask of each inner abstraction alone whether it belongs to the name, and the guide could hold only the failure questions, with no steps for where a new abstraction stands.
- **Decision:** Both changes are written in phase 1, for the skills abstraction-review and abstraction-guide only. (a) UP1 finds inner abstractions that are together 1 part that no name says, by a comparison of the inner abstractions with each other under the 1 choice their enclosing abstraction makes, and it writes its reason before its verdict and names the missing part with each of its details. (b) The guide holds a short procedure of questions for the place of an abstraction: what the whole path of names describes, which 1 choice the inner abstractions make there, which part the new one is or serves, whether it turns one beside it into a detail, and whether the name and not the place is wrong. Where the present list is wrong, the writer designs the right list first and places the new abstraction in it, and moves the old ones only where the change covers them. (c) The evals of UP1 hold failures in which several inner abstractions are details of 1 unnamed part, some of them written by an author who has not seen the judge text, with the verdict given before any run, and a line counts only where the named details are right. (d) Each paid run of these evals starts with no conversation behind it. No count, no name ending and no list of kinds decides in any of these texts, and an example stands in an eval case and never as a clause of a judge. The skills review, design and code-style stay as they are, and their part is a ticket of the backlog.
- **Why:** Each inner abstraction of 1 subject belongs to the name when it is asked alone, so a check that asks 1 by 1 passes several details of a part that nothing names. A reason written after the verdict only defends it. A host can copy the messages of a session into the agents of a workflow, and a judge that has read the expected answer measures nothing.
- **Decided:** None
- **Refs:** D495, D501, D503, D511, D510, D504, D517
- **Keywords:** UP1, unnamed part, compare inner abstractions, one choice, placement, where does it belong, path, guide procedure, blind evals, named details, reason before verdict, headless run

---

## D519 The engine of abstraction-review runs a check as a short list of steps, each a small question or a script

- **Status:** OPEN / fix owed
- **Idea:** The engine could keep 1 judge call per check, or get new checks for a mix of business and technical and for 1 level, and the choice could wait for a test of the present engine.
- **Decision:** The engine is rebuilt in phase 1, before anything of it is released or run. A check is a declaration of its steps, of what each step sees and of the form of each answer, with 1 function that decides pass or fail. A step asks 1 small question, for the whole abstraction or for each inner abstraction, and a later step may read earlier answers. Each question has an agent of its own, and the agent file is the only place of the question, as with the judges of the code review, so the question has 1 text and a call sends only the text under review. Every agent file starts with the same short frame, and a rules check holds the frame equal in all of them. An answer is 1 word where 1 word answers the question. A step reports nothing, so 1 problem gives 1 finding, also where 2 checks meet the same detail. Another way to ask is another set of declarations and question files, with no change of the engine, so later tests compare the ways on the same frozen files. The flip measure reads 1 reviewed abstractions file per eval case, the same on every run, and the extraction is measured apart from the checks. A check needs no language for conditions, so the CEL subset is gone, and the scripts take no dependency outside Node. There is no loop, no step that creates steps and no old path beside the new one. PF1 asks first what the name alone predicts, and then what each statement does to that prediction: the reader expected it, it is new and the prediction stays true, or the reader must take the prediction back. Only the last can give a finding, and it gives one only where 1 more question, which does not see the prediction, confirms that the text denies the name in the meaning that fits best. A name that delivers less than it promises is a prediction failure too, because the book asks for a name whose promise matches the behavior "exactly". So is a name that promises only to give something while a statement says that it also changes something. The present questions find both on statements that say so plainly, so neither gets a question of its own, and a form that asked all in 1 set of new words lost planted names. This opens again with a miss of such a name whose statements stand complete in the message. A form that adds a comparison of the whole with the prediction, the hidden change and the vague name to the present questions, and runs them only where a reader must open the abstraction, is set aside: on cases that no writer had read it finds about 1 in 6 names that mislead, and it hits more clean names than the goal allows. A name to which no statement fits as expected, and which does not lead a reader to its content, gives a question to the writer. IM1 asks which other decisions settle the same point, then for each of them whether it repeats the decision, contradicts it or does neither, and then for each place on its own who works out the answer. UP1 asks whether the name of the abstraction itself already says the part, before it calls a part missing, because the details of the thing that the name describes are its own parts. The mix of business and technical is a sign that a step may read and no finding by itself, so there is no check UP2 or UP3. The same decision stated with 2 different choices is a finding of IM1. Phase 1 still runs nothing, and a free trial of the way the stages pass files is the first step of phase 2. A question file may hold a few short examples from an invented field, and never an example of a ruling or of an eval case, also not one that copies its structure. The agents stand in 2 folders, by the 2 steps of a review: `find-abstractions` holds the questions that find what the text holds, and `analyse-abstractions` holds 1 folder for each failure of the book. The skill holds only the code of the checks. The name of an agent file says what its answer tells. The run folder of a session is a folder that Claude Code lets this session read: the scratch folder of the session where it has one, else a folder that the user added to the session.
- **Why:** Nothing is released, so the size of the change is no cost, and no measure exists that could choose between the ways to ask. An engine that holds each of them as a declaration makes that measure cheap. A question in the prompt of its agent is read from the cache from the second call on, stands apart from the text under review and is tested alone, while a question in the message is written again on each call. A judge that sees the name and the internals together cannot give a prediction that the internals did not shape. This replaces, for the question files, the part of D518 (c) that lets no example stand in a judge, because a small model reads a short example faster than a rule. The model and the effort of a call stand in its step, which replaces the part of D516 (c) on the agent file. A reader sees from the folders which question serves which failure, and from the name what a question asks. A question file in the skill beside a generated agent is a second copy that no run needs, because only the agent runs. The free trial shows that a workflow loads a stage file only from a folder that the session may read, and that the temporary folder of the system is no such folder, so a run in that folder stops before its first question. A question for what a reader would not expect asks for surprise, so every further fact fails, while the failure of the book is a prediction that turns out wrong. A list of deciders can leave out the place under review, so 2 deciders look like 1. The confirming question of PF1 loses some true findings, and it takes away most of the false ones and half of the answers that differ from run to run; a missed name costs an author less than a report that they stop to trust.
- **Decided:** None
- **Refs:** D492, D498, D501, D503, D511, D508, D510, D516, D517, D518
- **Keywords:** agent per question, agent file, prompt cache, step engine, question file, stages, classifier, labels, PF1, UP1, IM1, UP2, UP3, business or technical, flexible engine
- **Merged:** D505, D508

---

## D520 Inner abstractions are compared by the 1 choice that their enclosing abstraction makes

- **Status:** OPEN / fix owed
- **Idea:** The unnamed part question could compare the inner abstractions by their purpose alone, or by their form alone.
- **Decision:** UP1 and the guide first ask which 1 choice the inner abstractions of the list make, such as what they do, what they hold or which role they have, and then ask what each one is for in the terms of that choice. Those with the same answer, beside others with another answer, are details of 1 part. Where both answers are right for a list, the list is borderline, so an eval neither expects nor forbids a finding on it, and no question file uses it as an example. 1 detail alone is a failure as well, where what it serves is more specific than the name.
- **Why:** By purpose alone, things of 1 role pass because their subjects differ, and by form alone every pair with a shared word fails. The book asks for 1 choice at each step of a path, and that choice says in which terms the answers can be compared.
- **Decided:** None
- **Refs:** D504, D518, D519
- **Keywords:** UP1, one choice, purpose or form, role, borderline, lone detail

---

## D521 UP1 also asks whether 1 inner abstraction takes several others as 1 thing, and what a field says of the whole

- **Status:** OPEN / fix owed
- **Idea:** UP1 could rest on the comparison of what each inner abstraction is for alone, and treat a field, an interface and its implementations like any other list.
- **Decision:** Written in phase 1, for the skills abstraction-review and abstraction-guide only. (a) UP1 also asks whether 1 inner abstraction takes several of the others as 1 thing; the several are then details of 1 part, and the part needs a name. One that is itself the same kind of thing as those it takes turns none of them into a detail. (b) A field that only tells who or what the whole is, or the 1 field that tells which other thing the whole is tied to, is a part; a field that says anything more of the other thing is a detail of it. An abstraction that copies the answer of another system at the edge keeps the shape of that answer. (c) An interface with its implementations and nothing else in the list is no failure, and the list is a failure when something else stands beside them. Where the name of the list already says what kind of thing stands in it and each one is a thing of that kind, a thing and its own piece are each a part, also beside others. An overview that only tells the reader of the abstractions beside it does not take them as 1 thing. Each of these questions is small and stands in its own file, and an answer that passes a list never hides several details of a part that nothing names. UP1 has no field that says what is private, so that rule stands in the guide alone. (d) The guide adds 3 things to the place of an abstraction: each list that a move changes is asked again, a thing that no reader outside needs belongs to the internals of the abstraction and not to its visible part, and a name is technical where only people who write software know the word, while a name that reads both ways is read as the names beside it. The question of UP1 on the 1 choice uses the same test, so in a list of pieces of code, a name that says a kind of code shows that the list chooses by the kind of code. Systems that run are no pieces of code, and what each does tells them apart. (e) An eval line that calls an abstraction clean gets the verdict of the maintainer before a wording is changed because of it. Where the book does not state a rule of this entry, the text marks it as the review's own. (f) UP1 looks at 1 list from 3 sides, with the whole list in view: which ones a reader remembers as 1 part, which ones a reader would not look for under the name, and under which entry each would stand in a table of contents. A script reports an inner abstraction only where 2 of the 3 answers name it. 2 more questions with a closed answer can pass the list: whether another system sends it, and whether the smaller thing is the name itself. These 5 questions replace the questions of UP1 in D520 and in (a) and (c), and what those say of a borderline list, a chooser and an interface stays the measure for the eval cases and for the guide. A question on each pair, on 1 inner abstraction without its list, on the purpose of each, or on what only 1 of the 3 answers names is set aside. So are 2 separate forms, 1 for a group with no name and 1 for a detail beside its entry, because they find more in folders and hit more clean lists of documents. This opens again with a form that finds more on lists that nobody has read, or with another cause than the words, such as the input, the cases or the model. 1 such cause is known: the questions ask of each inner abstraction whether it belongs under the name, while in the folder of the book that holds a controller, a service and a repository of the order, only a look at all of them together shows the part with no name. 3 forms that ask what they do together find more in folders and hit more clean lists, so they are set aside too, and the check misses most of these folders. UP1 stays on low effort. (g) The check PF2 asks whether each inner abstraction stands under the enclosing abstraction where a reader looks for it. 1 question sees the names of the abstractions that stand beside each other and the text of 1 inner abstraction, is not told where it stands, and gives every name under which a reader could look. A second question sees 1 name with its inner abstractions and gives each one that the name does not describe. A script reports an inner abstraction only where the first answer leaves out the name where it stands and the second gives it. PF2 asks only about what stands under the outermost names of a source, because the names lower down are often labels that return under each of their neighbors, and a reader finds them through the name above. This opens again with a form that is right on them. (h) Every question speaks of abstractions in the words of the book, and holds for a section, a folder, a class or a table alike. The forms of a source, such as a heading, a table or a list, are read by the scripts, and no question is made for 1 of them. (i) A changed question is measured on frozen copies of the plugin, with 3 runs of the present form and 3 of the new one on the same input, and never with 1 run. An eval document with no stored abstractions file is read fresh, and the forms of 1 round then share the same readings. (j) The questions of PF1 and UP1 are made right on code first. The scripts of the skill review build every folder, class, method and named value of a case of the code review suite, the skill abstraction-review takes them as its abstractions, and its questions judge them, so a wrong answer comes from a question and never from a reading. The cases are those of the suite that expect a prediction failure or an unnamed part failure, or forbid 1. A document proves the reading, and that a question right on code is right on a document too. (k) The 2 principles of the book may be asked directly, such as whether all inner abstractions stand on the same level of abstraction, or whether a boundary hides its details, beside the questions of the failures, and a trial on the code cases decides which of them stay. A no on a principle alone is a sign and never a finding, because the book uses a principle where a failure is present. (l) The findings are not decided by a script alone. A trial compares the script with 1 agent for each abstraction that reads the answers of all questions on it and says which failure they show, if any; the scripts keep the ids, the places, the plan, the cost and the check that each named inner abstraction exists. (m) The work goes on with the code cases until the questions and the decision hold there, then with generic lists, such as the rooms of a home, and the documents come after both. (n) Each question on the list for a prediction failure and an unnamed part failure stays in the trials with the deciding agent, because a question that finds little alone can still give that agent what it needs; a question leaves only where the decision is as good without it. In the trials no deciding agent came close enough to the present engine at a lower price, so the place of such an agent is an empty slot, by D524 (g). (o) A code case on which 2 judgements are both right is borderline, so it neither expects nor forbids that finding, and where only the details are open, each right set of details counts. (p) Where a folder of a domain object also holds a service, a facade or a repository, the domain object and each type that belongs to it are together the details of 1 part with no name, the model, so the domain object itself is among the details. (q) A boolean that stands where the business has a category, or that says what happened, is a check of its own on code, and no case line on such a boolean measures the questions on a part with no name or on a name that misleads. The check is part of the epic, because an architect needs it as well, and it comes after the generic questions. (r) Whether an inner abstraction is a direct part is judged against the name as it stands, and never by whether the code around it is good. A type that is named for an act and holds what came out of the act, such as the order and the mails that were sent, fails, because the name promises the act; the same type named for the result is clean, because the mails that were sent are a direct part of the result. This holds for a boolean and for a set of named values alike, and the boolean is the matter of the check in (q). (s) Every case line counts as it stands. Where the review misses a line or reports a clean one, the line is read again by the book first, because some lines were written with no person who confirmed them. Where the line is right, the work on the questions and on the decision goes on for it; where it is wrong or borderline, a person sees it as code and it changes. (t) The Single Level of Abstraction Principle decides whether an unnamed part failure is present, and the belonging question only helps to see it. That each inner abstraction can be said to belong to the name is no answer while some of them are together for 1 part that stands beside the others. What such a part is can be what its members do or what they are, as D504 says of the parts of a folder, so 2 services beside 1 repository in the folder of a loan are details of the services, a direct part of that folder with no name of its own. The 1 repository is alone for its part, so it needs no folder, and a folder for it is no failure either. (u) The questions on a name and on a part with no name stay small and stay with Haiku at low effort, each a quick answer that sorts or decides 1 thing, and no single large question to a stronger model takes their place. The work goes into what a small question lacks, such as a definition of a word it uses or a piece of what the abstraction holds. (v) What an inner abstraction is, and not only what it is for, may be asked, because the book asks at each step of a path whether the names say what the parts do or what code they contain, which is business naming or technical naming. (w) A field that says something of 1 other part and also of the whole, such as the heaviest parcel of a shipment, is borderline and counts neither way for the small questions. (x) The same holds for any abstraction: 2 bedrooms beside the kitchen and the bathroom of an apartment are details of the bedrooms, a direct part with no name, as 2 services beside 1 repository are, and the fix puts them under that name. (y) The questions look at the same thing from different angles, so asking all of them on 1 abstraction is the normal case. The engine may also choose questions by what a list tells, which is things, facts or steps, because each question stays generic and the choice never goes by the form of a source. (z) The inner abstractions of a class are compared in 2 separate lists, never in 1: the class name with its public methods, and the class name with its fields, where the second is mostly for data classes, such as records. A field is never compared with a method, because the book gives the class name with its public method signatures as the boundary, and the fields and the method bodies stay hidden behind it. The same question in the same words judges both lists, because the judge sees names below a name, and a method that only returns a value stands in the list of the public methods like any other. Both lists hold only what is public: a private field stands in no list, and a public method that returns it stands in the list of the methods. (aa) Where a whole holds further facts of another thing, such as the claim phone and the pickup time of the carrier of a shipment, the name of that thing is a detail of it as well, because the name of the carrier is a fact of the carrier; the field of (b) that alone tells which other thing the whole is tied to stays a part. (bb) 1 field alone that is a fact of another thing, where nothing else of that thing stands in the list, such as the paid time or the customer name of an order, is borderline and counts neither way, because it can be read as a property of the whole or as a detail of the payment or the customer. As soon as a second fact of that thing stands beside it, they are details of it. (cc) A list whose name says a thing passes with the operations on that thing, such as create, get, list and cancel under orders. A heading that says a kind of text, such as open questions, describes each text of that kind, whatever its subject. An entry that is alone and the whole of its part passes, and an entry that is only a small piece of a part does not. A name that joins 2 things that belong together, such as returns and refunds, passes, and one that joins unrelated things does not. Where every entry is a detail of 1 other thing and none describes the whole, such as street, city, postal code and country as all that a warehouse holds, the list fails, except for an interface with its implementations by (c).
- **Why:** Each of several choices is for its own case when it is asked alone, so a comparison of purposes passes them beside the one that chooses. The first and the last name of a customer are for 1 name, so the same comparison fails a plain record. A move repairs 1 list and can make the same failure in the list it moves into. A clean line that nobody judged for this question turns a right finding into a wrong one. A question on purpose lifts a detail to a role of the whole, so a later sort finds nothing to join, and a pair hides how large the other parts of the list are. 2 answers from different sides take away much of what only 1 of them gets wrong. A part in the wrong place denies nothing in its heading, so PF1 passes it, and UP1 sees only 1 list and never asks where else a reader would look. What only 1 answer names is wrong far more often than right, and 1 more question does not tell the 2 apart.
- **Decided:** None
- **Refs:** D504, D518, D519, D520
- **Keywords:** UP1, takes several as one thing, chooser, field, identity, customer name, interface, implementations, guide, move, private, visible part, technical word, clean eval line, overlap, agreement of questions, pair of entries, table of contents, effort, medium

---

## D522 A check of the review of any abstraction asks the writer where the document does not settle the answer

- **Status:** OPEN / fix owed
- **Idea:** A check of a document answers pass or fail only, so a decision that several places of a text state, or data that several places change, is always a failure.
- **Decision:** The document is the only source of the review, and it does not always show how the software works. A check therefore has 3 results: pass, a finding, and a question to the writer. The question stands in the section To consider of the report, as in the code review. It is no finding, and it says what the text leaves open. No finding of any check blocks anything and none carries a severity: the report shows each problem, as the code review does. (a) A decision needs 1 owner in the software, and a text may state it in many places. IM1 gives a finding where the text itself says that 2 or more abstractions each make the decision on their own, or where the places give different answers to the same question, because such a text contradicts itself whatever the software does. It passes where the text names 1 abstraction that makes the decision, however often the text repeats it. Where the text only states the decision in several places, all with the same answer, and names nobody who makes it, IM1 passes, because the failure of the book needs copies that can drift, and sentences that agree do not show them. IM1 first asks of each decision alone what it tells: a rule that will hold, an option, the state of today, an event or a step that happens once; only decisions that can hold at the same time are compared. 2 decisions are compared from both sides, and a script keeps a pair only where both answers give the same verdict. (b) Many abstractions may change the same data through the 1 abstraction that owns it. IM2 gives a finding where the text itself says that 2 or more abstractions change the data on their own, with no such owner. It passes where the changes go through the owner, and gives a question where the text does not say how the data is changed. The answer that an abstraction changes the data itself holds only with the words of the text that say it, which a script finds in the text, and without them it is the question. A text that calls the data a shared contract of its writers still names no owner, so it passes nothing here; D23 keeps its own case, a table that another deployable reads. (c) An abstraction that is a part of another one does not stand beside it in the same list, and the 2 count as 1 where IM1 or IM2 counts who decides or who writes. Where the text names 1 owner of some data, and says that 1 other abstraction changes the data itself, IM2 gives a finding, also where the text states no write by the owner.
- **Why:** The failure is a decision or a change of data that lives in 2 places of the software, and a second mention in a text is not that. A finding that the source cannot prove costs trust, and silence hides a real risk, so a question fits both. This replaces 3 parts of older rulings: in D427, that 1 rule in several places is a failure by itself; in D493, that IM2 never looks at an owner; and in D519, that a check gives only pass or fail. It also replaces, in D511, that a check gives only pass or fail. The named owner is the second place of the change, because the text says that it holds the data.
- **Decided:** None
- **Refs:** D23, D427, D493, D513, D519, D521
- **Keywords:** to consider, question to the writer, unclear from the document, IM1, IM2, single owner, contradiction, several writers, owner of the data

---

## D523 A document is read by scripts where it has a fixed form, and by small questions on Haiku where it is plain text

- **Status:** OPEN / fix owed
- **Idea:** 1 extractor agent on Haiku returns every abstraction, rule, limit and relation of up to 200 lines of a document in 1 answer.
- **Decision:** The extraction is rebuilt before phase 2 and replaces the extractor agent, with no old path beside it. (a) Scripts read each form that has a grammar: headings, lists, tables, Mermaid and PlantUML diagrams with their C4 forms, GraphQL, SQL and code. Each reader is 1 module behind 1 interface, so a new form is a new file, and a reader may later be an agent, as for a picture. The plugin takes no outside library. The readers of GraphQL and of code import the scripts of the code review and change none of them; what those scripts cannot read is listed as not read. (b) Small questions, each with an agent of its own by D519, read the plain text in groups of neighboring sections: what a table or a list says, which things are named, which sentence decides a rule and who works it out, which relation 2 things have, and what a thing is for. (c) Scripts check each quote word for word and join only names that are equal but for case, spaces and word marks. Names that may be 1 thing are listed and never joined by a guess, and where a check rests on such a pair, it asks the writer. (d) A thing that only stands below a heading, such as a box of a diagram or a type of a schema, is no inner abstraction of that heading; the checks judge a heading on its headings, its rules and what its own text, list or table names. This replaces part (a) of D516 for these things. (e) A sentence that only checks a rule, such as a test or a criterion, is no second place of the decision. Where it uses another limit than the rule of the same document, the 2 contradict each other, and IM1 gives a finding. (f) The text delivers a stated owner to IM2, and no finding says that nobody owns a change where the text names an owner. (g) The run folder holds a readable tree of all that was found, with the place, the reader and the reason of each item, and with everything that was not read. (h) A row of a table or a bold name of a list may become an abstraction. (i) PF1 reads only statements about the name itself: a heading gets its own text and not the lines of the things under it, a bare name of an inner abstraction is no statement, and a cell carries the name of its column. (j) An item of a list or a table stays under the heading of that list or table, whatever a sentence says of who keeps it. 2 fields with the same name in the tables or lists of 2 headings stay 2 things, listed as names that may be 1 thing. (k) The checks judge only a name that the document sets apart: a heading, the name of a list item or a table row, a name in a diagram, a schema or code, and a name in bold or code marks. A name that only a sentence mentions stays in the tree and in the relations, so it still counts as the one that decides or writes, and no check asks about it, and it is no inner abstraction that UP1 compares. The sentence of a rule is no such inner abstraction either, because it is no name. UP1 does not ask about the title of the document, because its sections come from the template of the document. UP1 compares only the entries of a list: a heading, the first cell of a row, an item by the name it starts with, and a line of a block; a name in code marks inside a sentence or inside another cell is no entry. Where the details are all the rows of 1 column, the head of that column names their part. The type and the key mark of a field are no statement about its name. PF1 asks whether the name leads a reader to what stands behind it only where the reader must open the abstraction to see it, as with a section, a folder or a class. The scripts that read a source set this mark, and a check reads the mark and never the form of the source. No question asks who settles a name before a result is reported, by D524 (m). (l) A sentence that settles several points stays 1 decision, and no question splits it. This opens again where IM1 gives more right results than wrong ones on the added decisions. (m) A script sets the abstraction that holds a rule, by the heading, the list or the table where the rule stands, and no question asks for it. A cell of a limit column is a rule by its column. For every other sentence, 1 question finds the rules, a second question reads each found rule alone, and a script keeps only what both answers call a rule. (n) A member of a schema joins an equal name only where the source makes them 1 thing. An item of a list or a table never joins a member of a schema that stands under another heading, and a sentence joins a field only where it names the type of that field. Else the 2 stay apart and are listed as names that may be 1 thing, because a wrong join puts everything below it under the wrong abstraction, and a missing join only leaves a question. Other equal names, such as a box of a diagram and a row of a table, join as before.
- **Why:** A real document mixes much text with tables, diagrams, schemas and code. A script reads a fixed form exactly, at no cost and the same on every run, while 1 long answer of a small model on 200 lines leaves things out in silence. A wrong join hides a true failure or makes a false one, and a reader can correct a tree that shows its places before any finding rests on it. A line about a thing under a heading says nothing of what the heading promises, and that thing is judged on its own. A sentence that names a holder can take the items of a list away from the heading that the reader sees above them, and then neither place has the whole list. A sentence uses many words that nobody designed, and a check that judges each of them hides the true findings under false ones, so an author stops reading. The price is a misleading name that stands only in a sentence, which no check reports. A reader must open a section to see what its heading holds, while the text of a row or a field stands on the same line as its name, so the question whether the name leads there helps only where the text does not stand beside the name. This replaces the parts of D516 (b) and (g) and of D517 (c) on the extractor agent. D517 (d) holds only for 2 things that the text itself tells apart, and else equal names join by (c). An asked holder of a rule changes from reading to reading, and then the same rule looks like 2 rules to a check. A split of such sentences gave IM1 more decisions to compare, and most of the results that it added were wrong, on invented documents and on a real one.
- **Decided:** None
- **Refs:** D426, D474, D498, D516, D519, D522
- **Keywords:** extraction, extractor, reader, Mermaid, PlantUML, C4, GraphQL, SQL, code snippet, table, list, plain text, not read, picture, same name, alias, readable tree, found.md, owner, heading

---

## D524 Each question of the review of any abstraction carries its own id, 1 script stands for each failure, and generic questions run on every abstraction

- **Status:** OPEN / fix owed
- **Idea:** An id such as PF1 names a check of several questions, each check has a script of its own, and a question is chosen by the scale or by what a list tells.
- **Decision:** (a) An id is the 2-letter marker of the failure and a number, and it names exactly 1 question, which is 1 prompt with 1 agent file. The name of the agent file starts with the id. An id may go to a new question, also after a release: the old prompt is dropped, or kept apart under another name where it is still needed. A change of the wording keeps the id. A measure keeps a copy of the prompts it ran, so a stored result stays readable. A line of a project that narrows the review names the id of a check, as today. An eval names the failure and not the question. The rules of form and their checks also cover the question files. (b) 1 script stands for each failure. It holds the questions of the failure with their order and conditions, and the functions that decide from the answers whether the failure is present, why and where. Inside it, questions that find different things decide apart, so a missing answer of 1 never removes a finding of another. (c) The scale, the needs, the order, the conditions and the decision of a question stand in these scripts and never in its agent file. The scale is 1 or more values of the closed list of D503, where generic-abstraction means every abstraction. A generic question names no scale and runs on every abstraction that holds enough for it, whether it comes from code, a document or a list. A question of 1 scale, such as whether a folder is divided by the business or by the technical layers, names its scale and runs beside the generic ones, never in place of them. The first version has generic questions only. Each of them runs on Haiku and is 1 small question that a reader answers at once, by a category or a choice, with no steps and no condition inside its prompt. Work of several steps is split into such questions, and the script chains them: it passes the answer of 1 question to the next and decides by the answer which question comes next. The chain is the same for every scale, for code and for text. D521 (h) and (y) hold for the generic questions. (d) The scripts and the question files stand in folders of the group, such as simplicity, and of the failure; a group gets its folder with its first question. (e) 1 shared workflow asks the open questions of all failures, and it knows no failure. (f) The work runs in 2 phases. The first writes every change, which is the scripts, the questions, the ids, the folders, the eval cases and the script tests, with no eval and no paid run, and a person reviews it. The second runs the evals and improves the questions, and near its end compares the present engine with the new one on the failures that both check, by findings, cost and time. (g) The engine has slots for further model calls that work on results, and all of them stay empty now. The script of a failure has 2: 1 that decides from the answers of its questions, and 1 where an agent with tools searches. A script of its own for the whole run, apart from the scripts with the questions, has 4: 1 that prepares something for all questions before the first one, such as which calls reach I/O, 1 that refutes a joined finding, 1 that then rules on the findings of 1 abstraction together and may keep, lower, combine or drop them, and 1 that adds a section of its own to the report, such as a test plan. A script starts a slot only where there is something to judge and reads its answer, and a run with empty slots makes no further call. The slots are there so that everything the present code review does can move into this engine later; a slot is filled when a measure shows its gain. (h) The review of any abstraction takes every input that the present code review takes, such as a branch, a pull request, a commit or files, and also documents and free text. Code comes in through the scripts of the present code review as they are. A request to review code starts the present code review, and the review of any abstraction is an alpha version for tests, first of all on the documents of an architect, so it starts on code only where the user names it. (i) The full code eval suite runs on the new engine near the end of the work, after the questions on an unnamed part and on a prediction failure hold, but (t) moves the comparison on all code cases into the second release, where this sentence places the suite at the end of this work. (j) The report gives no suggestion on how to fix a finding: that needs a view of the code around it, does not hold for any abstraction, and belongs to another skill. (k) The engine can ask a question several times and take 1 end result from the answers, where the script of a failure says so. The default is 1 time, and every question of this review is asked 1 time. The key for it comes with the first question that needs it. (l) The engine is built so that the present code review can move onto it with nothing lost: its judges are split by failure, so each fits the script of its failure, and its refuter, verifier and test plan go into the slots; the engine takes the place of the present one once the evals pass, and the prompts are split into small questions after that. The move is no part of this initiative, which builds only the generic questions on an unnamed part and on a prediction failure. (m) A finding is reported also where the code may break the rule on purpose, such as a copied value for speed; whether the code changes is weighed by the skill design and not by the review. A finding on a name that another source settles, such as the system of another team, is reported too: the review says what is not good, and the skill, the agent or the person who uses the report decides what to do with it, so no question filters a result before the report. (n) The questions that read a text into abstractions carry the marker EA, for extract abstractions. The unnamed part script first asks which inner abstractions are together for 1 thing, stops with a finding where that gives a group, and else asks the other 4 at the same time: direct part or detail, where each belongs, which schema, and which names only list steps. The question whether each entry belongs at all leaves, because the stored answers lose no right result without it. A chain of all questions one after the other is set aside, because it leaves out right results on classes. The script on a prediction failure asks which inner abstractions the name does not describe, and asks where a reader looks only for those. The flow charts of the architecture show each script with its question ids. Groups that share only 1 entry stay 2 parts. A line of a project names a check by the marker of the failure and the name of the check, such as PF/misleadingName, because a question id names only 1 question of a check. (o) The first release also holds 4 checks that the present code review has and that the content of design documents calls for: a failure that is told as success (Fail Fast), a business rule that a screen or a part that only passes data on decides (Leaked Details), 1 request for each item where 1 request takes all (Looped I/O), and a value among the values of a closed set that belongs to another part, which the unnamed part script judges on the values as a list. This widens the first release of D503 and moves the first and the third of them out of the later epic of D426. Their rules come from the judges of the present review, split into small questions by (c), with early ends where an answer settles the result. Looped I/O passes where the source says that the called system takes only 1 item, because no better request exists there. Their order starts from the stored runs and from judgement, and the existing eval suites test them. (p) A script also reads the REST contracts of a document, by D523 (a): a method with its path, a JSON body and an OpenAPI description become an endpoint with its parameters, its request, its response and their fields, so the same questions judge them. What the script cannot read is listed as not read, and a link to another document is not opened. (q) The guide holds for each check its id, its question, its guide sentence, the reason and the fix, and no line of a question agent, because the wording of a question changes with each measure and a writer needs the rule and not the prompt. The guide has 7 files, with 1 for correctness and performance. (r) The questions of a prediction failure, of an incomplete mental model and of the extraction keep their measured words in the first phase, although some hold steps, exceptions or a word for the form of a source against (c), because a new wording with no measure would replace a known result by an unknown one. The second phase splits one of them by (c) only where a measure shows that it misses or reports wrongly, and keeps the split where the evals show no loss, because a split of a question that holds can show no gain and makes its stored answers void. (s) Two findings join only where they are about the same thing, so 2 rules on 1 line give 2 findings. A place that an answer leaves out makes the answer invalid, and a missing answer of either side makes the pair not judged. The grader counts a forbidden line that no answer judged as not graded, never as passed. (t) The work has 2 releases. The first holds the checks that stand in the new engine, for the design documents of an architect, beside the present code review. Its questions are tuned first on the code cases of the present review, because these have the most lines with a known verdict, then on the documents and the generic lists, and 1 real design document is read early to look for causes and never to tune on it. The second release moves the other checks of the present review, group by group, each measured on its own cases before the next one starts. It is a piece of work of its own, and starts only where the first shows that small questions hold. Stored results of an earlier version of the present review serve as a rough comparison on the cases that did not change since then, and the ruling that the new engine takes the place of the present one needs both engines in their last version on the same cases. A run of 1 repetition can stop a form and never choose one. (u) A question may ask in another way than the book does, such as which entries are together, or whether all entries stand on 1 level of abstraction, also where the book asks only whether each one belongs. The book is the measure of the result and not of the form of the question: a question is wrong where its answer would report what the book calls simple, or pass what the book calls a failure. The finding still names the failure and never the principle, and a rule narrower than the book still needs the ruling of the book's author. (v) The questions of a failure and the script that joins their answers are tuned together, as 1 flow, and the measure is what the flow reports. 1 question alone may report wrongly or miss, because several questions ask about the same failure from different sides, run at once where that helps, and the script decides from several answers. So by (u) the flow, and not each question, must report nothing that the book calls simple. A measure asks all questions of the failure on every list and stores each answer, so each order, exit and join of the answers is counted on the stored answers with no further call, and a question leaves only where the flow without it is no worse. (w) The first release is judged by its reader: at least 60 percent of the planted failures are found on documents that no round has read, at least half of the findings on real design documents are useful or arguable, and at most 2 for each document are wrong. A check that misses this stays out of the release, and changed answers between runs are reported and block nothing. The stricter gates stay the goal of a later full release. Good numbers on eval documents did not mean useful findings on real ones, so the reader of a real document is the measure. (x) What the flows report on forms that the questions left open. The check of an entered value at the entry, beside the same check of the object that stores it, passes, and so does the check of who somebody is at a gateway. A right to do a business act that needs the state of the domain, such as who bought the order, is a business rule and does not belong to a gateway; a right by role alone gives no finding, because the book does not speak of it. A default that the design sets for a missing setting is true. Where the text leaves open which of 2 readings holds, the flow gives a question to the writer and no finding: an older value shown with no word on its age, an empty list after a lost answer, an act for each item with an outcome of its own, an act that a page offers under a business condition with no word on who works it out, 2 jobs inside 1 named service that write its data, a request for 1 item where the text does not say what the other system can take, and a writer beside a named source of truth. A run that logs a failed item and goes on with the others passes, unless it reports full success or somebody uses the failed item. 2 writers count only where both write at the same time, so an old writer that ends and a one-time task pass, and both writing during a move is borderline. A line that each writer only adds for itself, such as in a log, and a message put on a queue are no shared data. A technical choice such as a store or a cache time, a definition or a count that sets a limit, a condition that decides when a thing gets a state, and an acceptance criterion that gives a rule in general words are decisions that are compared; a worked example of a test is none. A set of names that returns under several headings is a set of labels. A numbered step that is only an act and its object is an entry of the list. (y) What stays open in the flows of a told failure and of requests. Where the text tells of a failure and not what the one who waits gets, the flow asks the writer. A value that the design chooses for the time after a lost answer, such as a flat price that is then charged, is a default and passes, because it is what holds; a value that states something nobody knows, such as 0 reviews, is not true. A request for each item to a system that the text says the same makers build is a finding also where the text does not say what that system takes, because its makers can give it a request that takes all; where the text does not say who builds it, the flow asks. Where 1 request takes the whole list and an item can be refused alone, the flow asks, because 1 request may then change the result of the other items. A question to the writer stays beside a finding on another text or another call of the same abstraction, and 2 results that are untrue in different ways are 2 findings. (z) Two rules with different conditions, such as 4 weeks for a member and 2 weeks for a new book, are 2 decisions and no contradiction, also where 1 case can meet both; the flow passes them, and no eval line counts them, because the book does not speak of a missing order between 2 rules. An owner that the text says stops being the owner, and a store that only holds the data, own nothing. (aa) Data that only a sentence names, such as the status of a berth, stays out of the checks by D523 (k). Where the text names 2 or more writers of it, the flow asks in which abstraction that the document sets apart, such as a table, this data is kept, and then judges that abstraction with these writers, because the failure is in the text and only its place has no name of its own. Where there is none, nothing is judged. What a question sees of a writer holds all that the reading found on it, also its rules, its limits and each sentence on a plan. (bb) A flow of the unnamed part failure passes its next round, on lists that did not shape it, where it finds at least 60 percent of the failing lists with the right details and reports at most 10 percent of the clean ones. A count of gains against the present flow does not decide it, because that flow finds nearly everything by reporting a third of the clean lists, so no quiet flow could pass. The engine never asks the same question on the same place more than 1 time to vote on the answers, so only 1 answer decides whether a flow passes; different questions on the same place are fine, and a join may need 2 of them to agree. A measure still repeats its runs, to show how much an answer changes. The lists that the review extracts from a document, such as folders, fields of a GraphQL API and classes, are judged in the same way as the lists of code, so a measure on such lists counts for documents too. (cc) The unnamed part failure stays out of release 1, because no flow of it passes the bar of (bb): the best one finds 57 to 59 percent of the failing lists with the right details and reports 9 percent of the clean ones, and 1 more question on folders brings the reported clean lists to 16 percent. Its questions and joins stay the start of the work of release 2, and the 60 unread lists stay unread for it. A new question, or a new flow of different questions, reopens it. (dd) The search for such a flow goes in this order: the failing and the clean lists are sorted into categories first, then each category shows which questions see it, and then flows are tried on them, such as a decision tree with a question that sets a harmless list aside, other questions, or a panel of different questions on 1 list. All results stand in 1 document. The flow stays on Haiku where that is possible; Sonnet is tried only after that, as a step on top of it, and a long prompt is used on neither model. (ee) 2 parts that each create a record that the work then goes on with, such as an order or a booking, share what makes such a record right, so they count as 2 writers of the same data, by D522 (b). Only a line that notes what happened, such as in a log or a list of movements, is a line that each writer adds for itself, by (x). (ff) The unnamed part failure and the misleading names come first, and their yardstick is the result of the present code review on the same lines. Fail Fast, Looped I/O, Leaked Details and the incomplete mental model are improved beside them, and no number that they must reach holds release 1; their results are reported with the release. (gg) A check of a value at the entry and the check of the object that keeps the value are 2 rules with 2 owners also where their limits differ, such as 1 to 999 at the entry and at most 80 in the object, so the 2 limits neither repeat nor contradict each other, by the same reason as (x). (hh) In release 1 the present code review stays the judge of a name in code. On 34 failing and 99 clean names no flow of short questions, chosen on 1 half and counted on the other, finds more than about a third, and a second look at what a name leads a reader to expect keeps 3 of 6 clean names. Only the question which outcome the name of a test tells holds, with 4 of 5 failing and 0 of 52 other test names reported in 1 run, and it waits for release 2. A new kind of question reopens this; the names in a document are not touched by it. (ii) In release 1 Fail Fast keeps the questions that ask for the form of the result and send an empty list or an older value to a question to the writer, because they report 0.3 of 10 clean lines in documents where the newer ones, which ask whether somebody goes on as if nothing was missing, report 2 of 10. Leaked Details keeps the longer questions with 6.7 of 8 found and 0 of 13 clean reported, where the 3 short ones have 6 of 8 and 1 of 13. All of these lines shaped the questions. The meaning behind the newer Fail Fast questions stays the aim: a null, an empty list, a default or no check fails only where somebody acts on what is not so. (jj) The agent files of the present code review keep the 4 book terms for the structure of an abstraction, and a full eval suite measures these texts before release 1 lands, because no stored suite holds their exact words. The suite is a paid run with its own estimate and its own go. (kk) UP stays out of release 1 after the order of (dd) ran to its end. On 47 lists that shaped no question the Haiku flow finds 80 percent and reports 18 percent of the clean ones, because a question on what belongs together also finds a group in a list that is fine. A second look at 1 named part, a second different question on Haiku and 1 short question on Sonnet each miss the bar of (bb) on 1 of the 2 sets of lists. The nearest is the join where such a group needs a second different question, with 55.1 and 5.4 percent on the older lists and 81.2 and 8.3 on the newer ones. It is the start for release 2, and the unread lists stay unread for it. (ll) UP goes into release 1, which ends (cc) and the first sentence of (kk): the bar of (bb) no longer keeps it out. Its measured numbers are reported with the release, and the join it ships with is chosen before the release from the forms of (kk). (mm) UP ships in release 1 with its 6 questions on Haiku and the nearest join of (kk), where a group needs a second different question of the same 6. It makes no further call, and neither an added Haiku question nor Sonnet stands on top. (nn) The path to release 1 is shorter: the final test on new documents has 1 run and not 3, the trigger eval, the repeat runs of PF on documents and the trial of the hook in BMad wait until after the release, and the full suite of (jj) starts now, beside the build, because the 2 reviews share no code. A change of the code review after that suite needs its part of the suite again. (oo) In a document, a part that stands under a heading where no reader looks is a finding of PF only where no other heading leads a reader to it. Where a reader looks under other headings, the result is shown as something to consider, because most wrong reports of PF in documents come from this one. The questions stay as they are. The form was chosen on answers already read, so its proof is the final test on new documents. (pp) IM ships in release 1 in the form that asks the writer where the text leaves the owner of a change open and that takes the check at the entry apart from the rule of the object. On 6 unread documents in 3 runs it keeps its rule of at most 1 wrong finding for each run, and it reports 1 of 9 due results, asks a question for 4 and misses 4. A rule in several places is proved on no unread document yet. The release states both. (qq) The 4 book terms stay in the 13 bodies of the code review, and the full suite of (jj) is their record in place of 1 A/B for each. It passes 438 of 476 cases, and 308 of the 336 older ones against 311 before. Of the 10 newly failing cases on a changed body, 7 fail in each of 3 runs: 4 of them fail with the older words too, 2 rest on a body that did not change, and the last one brings its extra finding in 7 of 10 runs with the older and with the newer words. A body that a later change gives a new behaviour needs its own A/B. (rr) The final test ran the whole skill 1 time on 12 unread documents: it finds 32 of 70 due lines, reports 15 of 74 clean ones, and an independent reader calls most of its other findings wrong. 3 repairs of the scripts follow before release 1, with no change of a question: 2 cells of 1 table row are never compared as 2 answers of a rule; Looped I/O asks the writer, and gives no finding, where the text shows no request; and an act offered under a condition with nobody named is a question of Leaked Details in every case. They are chosen on these 12 documents, so no number after them is a proof. The verdicts on the unnamed parts are open until a person has said how a list under a heading is read, because the name that the questions see there is the heading and not the thing that the list is about. (ss) A stage of more than 500 calls is asked in parts, 1 workflow after the other, as the text stage of the extraction already is, and the plan no longer stops there. A design of 500 lines passes that limit, and a review split by hand keeps only the report of its last part. The plan still shows all calls and dollars, and nothing starts without the yes of the user. (tt) The engine of abstraction-review is a proof of concept. The code review becomes that engine in stages: it is refactored step by step and takes over what the proof of concept built, such as ids for rules, small questions and a decision in a script, in place of a second engine beside it. The first stage gives the code review every input that abstraction-review takes, such as 1 design document or a text of the prompt with a name and what stands inside, beside the inputs that it has. A folder of documents is 1 input too, and its documents are judged in 1 run with 1 report. The present bodies judge a section of a document first, and a body of its own for sections comes only where a measure shows the need. This changes the direction of (dd) and of the later replacement of the code review. (uu) A result is judged by the book alone: right, arguable or wrong. A finding on a name or on a part with no name is what the review is for, so no reader calls it useless because the software works or because an author would leave it. This changes the measure of (w), which counts useful results, to right ones, and older counts of useless results do not decide a flow. (vv) A result to consider says that only the author can answer it, so somebody must have looked. A separate agent, and not the refuter, looks for the answer in everything that the run was given, such as the document, the folder or the repository, for a document and for code. An answer that clears the case drops the question. An answer that shows the failure makes it a finding, which goes to the refuter and the verifier like every other finding. With no answer it stays a question. The agent runs before the refuter, and 1 time more on a finding that the verifier lowers to a question. It lands after the first stage of (tt), when a trial shows that no real question is lost. (ww) No paid run on the code cases stands between the changes of the engine: the full suite runs 1 time after all of them and shows what got worse. The free compare of the scripts goes on after each step. This replaces the last sentence of (nn). (xx) The next stage of (tt) puts the engine of the proof of concept under the code review and keeps the present agents, their prompts and the flow between them as they are, so a changed result can only come from the engine. The proof is that every message to an agent stays the same, that the stored answers of the agents give the same report, and that the eval suite then compares with the stored one. Improvements, such as the split of an agent by failure or a new question in a decision tree, start only after that match. The engine must pass a question whatever it needs, such as 1 abstraction, several, a chain of calls or a whole document, and 1 decision tree must hold every kind of agent: small questions, agents that read files, agents that search and agents that investigate freely. (yy) The engine of the proof of concept is finished in its own folder first, and only then does the code review move onto it, because a gap in the engine is cheaper to find before the move. 3 present judges, which are the class judge, the over-extraction judge and the judge of I/O paths, serve as test inputs of the engine and go live nowhere before the move. The move has 2 stages, so a changed result has only 1 possible cause: first the data of the code review takes the new data structures while its present engine still runs, and then the engine changes. The proof of (xx) holds for each stage. About 10 code cases run before the move, as the 1 exception to (ww), because no present judge has run on the new engine yet. The skill design checks the data structures before the move. The move starts without a run of the skill review on the code of the engine. The reviews come near the end, most probably just before the full eval suite: the skill review reads the engine and the moved code, the writers of the skill design fix what it finds, and this cycle runs a few times. Then a review looks for bugs, the tests follow, and the full eval suite runs last. The engine counts as ready only after these cycles. The code review keeps the folders of the check files that the review of any abstraction has, so the entry script of a failure is found by its quality and its failure, such as simplicity and prediction-failure with PF.mjs. The skill abstraction-review goes only after a check shows that the code review has each of its functions, slots, step types and forms of a decision tree. Each paid cycle has its own estimate and go. A decision is a record of its own beside the abstraction, and both a business rule and a design decision count as a decision. Whether 2 texts state the same rule is the answer of a question and never its input, so 2 texts that state the same rule under 2 headings are 2 records, because 1 record would hide the failure that the question looks for. Whether an abstraction is code is a fact that a script can read and never a first level that sorts the abstractions, because the form of the source does not decide which failure can happen. The scales of the data structures are those of the new engine, which follow the ladder of the book, so a deployable service has the scale system. The field is called scale, in place of the word type of D503, and an abstraction with no scale, such as the name of a skill, leaves the field out, because the value generic says nothing. What a script prepares for a question is an enrichment, which stands in a record beside the abstraction, and every enrichment has the same generic form, because a form for each kind would bring a check, a printer and a collector of places for each kind. Each enrichment name declares the words that its items must and may hold, and the form check stops on an unknown or a missing one. (zz) The code review moves onto the new data and the new engine in 1 pass, on a branch of its own, in place of the 2 stages of (yy). No step writes the new form and reads it back as the old words, because that reader is thrown away at the switch and costs a build, a review and repairs for each part. The present review stays whole on the main local branch and in git until the pass is done, so no old path stands beside the new one inside the branch, and no hidden option chooses between them. The proof comes once, at the end: every message to an agent equals the stored one, and the stored answers give the same reports, both at no model cost. Git shows no fault and the eval suite varies between 2 runs of 1 input, so neither takes the place of this comparison. The rest of (xx) and (yy) stays: the present agents, prompts and flow stay as they are, a decision of a user is never lost because a folder is old and never applies to code that it cannot confirm, and each paid run has its own go. The order is: the whole pass is built, then it is tested and its bugs are fixed, then the skill abstraction-review goes, once a check shows that the code review has each of its functions, slots, step types and forms of a decision tree and the maintainer says yes, so no later step reads code that is about to go, then the review by laminar runs with its fixes, then the fixes are folded into their commits so the maintainer can read the change, then a small smoke run of a few cases shows that the review works from start to end, and the full eval suite comes last, because the fixes of that review change the code that the suite must prove. No review by laminar and no full comparison runs for a single change on the way. (aaa) A review of 1 document or of a text in the request, with no code, asks the small questions of each failure by default, and a review of code asks the present judges by default. The source decides this, not the words of the request, because the small questions are written for a text and also ask whether 1 decision stands in several places, whether a flow sends 1 request for each item and whether a text shows details that belong inside, which the judges do not ask of a document. No question stands behind a condition that is never true, because nobody can reach it and nobody notices when it breaks. The judges stay available for a document on request, so none of their checks is lost, and a question that only they can answer, such as whether a document allows invalid states, is such a request, because the small questions would give it no answer. A folder of documents keeps the judges by default, because the small questions take 1 document at a time. The words by failure still ask the small questions of code. The skill abstraction-review goes now, on the yes of the maintainer. The small smoke run comes before the review by laminar and not after it, because no model has run on the new engine yet and a fault would stop the costlier review; the maintainer reads the folded change before the full eval suite. (bbb) The review by laminar of the product code covers the 3 folders of the product code at the scales application, module and class, without the judges of the test plan, of waste inside 1 abstraction and of comments. It stops at $62: after the judges, the findings are counted, and the second checks start only where the total stays under that limit. (ccc) The fixes of the review by laminar of the product code are cut by module, which is a folder that hides its content, and not by scale over the whole code or by kind of failure, because a module that hides its content changes inside with no effect on the others. First the boundaries between the modules are set: which module may call which, and what moves; no module calls one that stands above it, and a test keeps this order. The tests that the move needs come before it. A test is deleted only where the test plan check of the review and planted faults both show that others cover it, and only after the move. The new engine then becomes the main local version, after the review of the maintainer and the full eval suite, and before the findings inside the modules are fixed, because most of them stood there before and none of them stops a review. After that, module by module from the bottom up, `design` and its writers fix the folders and then the classes and files of 1 module, where the name and the structure of a file are fixed together. Time, cost and the count of findings before and after are kept for each module, and the same review at the same scales is run again at the end. The boundaries themselves are moved without the writers, because that change only moves files. (ddd) A question to the author becomes a finding by an answer of the answer finder only where no case of it stays open and a line shows the defect in 1 case or more. Where 1 case stays open, it stays a question, because a proved fact, such as that a copy exists, does not answer whether the copy is wrong. A finding that the verifier lowered gets its confidence back by the same rule. A copy of a decision in another application, such as a check that a backend and a frontend both make, stays a question also where a line shows that both must give the same answer, because applications that deploy apart may both hold it on purpose, and it leaves the report where a line says so. No prompt changes for this. (eee) The release 0.80.3 comes before the fixes inside the modules, because those fixes change only the structure of the product code and no user sees them. The version stays 0.80.3, also where a row of the consumer contract changes, and each changed row is named in the plan of the release. The local commits are folded into a short list with the same content before the push. The eval cases that fail are named in the release notes and do not hold the release. The release serves first the architect of a project that plans with BMad: it reads the guide before it writes, and the review checks the closed document. (fff) The release 0.80.3 ships what stands. The text that connects the guide and the review to BMad is not changed before it, and what is known to be weak in it is named in the release notes: the review starts again after the fixes close the document, and a place that the writer keeps comes back in the next review. The records of an abstraction stay as they are until the fixes by module. Every check of the skill prepare-release runs before it, also the paid ones: the reads, the trigger eval, 1 trial with the architect on a fictional brief outside this repository, the eval documents and the full suite. The branch is pushed and its pull request is opened once they are done, and the landing on main stays with the maintainer. (ggg) The findings of the review by failure on a document are repaired by effort: a fix that a script can make and that the stored runs prove at no cost is made at once, and what needs new answers or a new design becomes a ticket of its own. A group of details that only UP4 names is still reported: a rule that asks for a second question there removes 2 wrong findings on documents and loses 12 of 75 right ones on stored lists of code. 1 sentence that names 2 deciders is a question to the writer and no finding, because it can mean that both act together. No fix rests on a list of section titles or column words. Whether a second look at each finding of a document comes back, which D501 leaves to measured results, is decided on a measure of the stored findings.
- **Why:** 1 id for 1 prompt lets a measure, a finding and a person name the same text. A reader opens 1 script to see why a question of a failure ran and how its answers decide. A question that is bound to 1 scale leaves a document with no question, while a generic one asks what the book asks at every scale, and what only 1 scale shows still needs a question of its own. Nothing is released, so the change of the ids breaks no reader.
- **Decided:** None
- **Refs:** D492, D503, D519, D521
- **Keywords:** question id, PF1, UP1, script per failure, mapping, scale, generic question, scale question, groups, simplicity, shared workflow, folder structure, technical layers
- **Merged:** D462, D466, D492

## D525 The guide teaches the design of any abstraction by the book, and it may ask more than the review checks

- **Status:** OPEN / fix owed
- **Idea:** The guide asks only what the review checks, so it leaves out what a boundary hides, and it holds rules that are narrower than the book.
- **Decision:** (a) The guide may ask a question of the book that the review does not ask. The label `(not asked by the review)` stands after each such question, because an author otherwise takes a review that finds nothing for an answer to it. (b) The questions of the book on Working Memory Overload and Compression Failure are 2 of them: a writer asks them of the own draft. The guide names no count of parts as a limit, and the review has no check of either, so D503 stays in force for the review. (c) Nothing in the guide contradicts the book. It prescribes no layout, so the sentence that moves a contract together with its implementations goes, because the book accepts several architectures. A type of a data model is tested by the question whether the prediction from its name matches what is inside, and a thing, a work and the data of 1 call are examples and no closed list. The status of a failed answer of an API belongs to the conventions of a project. Whether a request for many items is due depends on who owns the other side, by part (dd). What a text must state for the review to read it carries a label that says so. (d) Each contract stands in 1 place. Where that is a file beside the document, the document names each operation, its purpose and the owner of its rules, and the author goes through the checks for the file, because the review reads 1 source for a run. (e) The guide has SKILL.md at its root, and the files that it loads stand in references/: checks-of-the-review.md directly there, 7 files on any abstraction in references/any-abstraction/ and 4 files on software alone in references/software/. Each file holds 1 thing that a writer decides, because a file with 1 topic is found by its name and changed alone. A thing with no software loads no file on software. The check of the guide reads any layout of the folder, and GraphQL gets no rule set of its own. (f) The guide asks a few questions of correctness and performance for any abstraction, marked as an extension, because the book speaks of both for software. (g) The guide may ask whether a boolean hides a category before the review checks it. (h) The guide is built with no test before it. A design with no guide missed 0 of 10 planted details, and blind readers found 0 of 6 known weaknesses, so neither test decides on the guide. A later test of 2 held-out cases, with 3 runs in each arm, compared the new text of 87,049 bytes with the guide before it and with no guide. The new text passed 36 of 36 lines and had no bad line. The guide before it passed 31 and no guide passed 30, each with 2 bad lines. This shows no harm and proves no gain, because the set has only 12 lines and the judge is a model of the same family as the writer. Small additions and the final layout came after that text, and no run compared them with it, so no text claims an effect of the guide on a design. 4 runs on the final layout, 1 for each of 4 tasks, opened each file that SKILL.md names for their work, which is 1 run for each task and no proof of a gain. (i) What stays of D509: the questions that an author asks while writing are called failure questions; the guide gives no naming rule for API or schema types beyond the sentences of the book and the parts (s) and (u), and a rule narrower than the book needs the ruling of the author of the book; the goals of cost, extraction and time take the bands of the PRD; and a fix that a result suggests is a defect of the check. (j) Neither the guide nor its test holds a rule on a required order of calls. A design has several abstraction levels, and each exposes its own operations: an inner service can expose 2 operations, and an outer one joins them into 1 with its transaction, and only the outer one is exposed at the entry. A point of the test that a design can meet at any level between the entry and the data counts as met at each of them. (k) The whole guide has no upper limit. It is divided into files by the work that a writer does, and SKILL.md says which file is read for which work, so what counts is the text that 1 piece of work loads. A limit on the whole makes each new direction of the book push another one out. A direction of the book never goes for length alone, and a line goes only where the guide says it elsewhere, where it is a wording rule for the review, or where it gives no direction. (l) The rule that a result shows the age of an older value goes, because it is no sentence of the book and no useful result of it on a real document is known. The question of the book stays, whether a result looks right and is wrong. The checks file keeps the words of the check until Fail Fast changes with it. (m) In a design a category stands in place of a boolean almost always, and the guide says so in a plain sentence before its question. The guide asks for the idea of the business behind each yes or no and makes it a closed set, also where only 2 values are known today, because the book says that a category rarely stays at two values. A boolean for a property of the thing itself, whose 2 values are all that the business names for it, is the rare exception, as isActive and isValid in the book. A yes or no that marks 1 point of a process is a value of the state of that process. A boolean that only says whether an act is open for a thing goes, because the act refuses with a reason. The review keeps D442. (n) A thing is a part of another one where the name of the other describes it, and what somebody only owns or may do with it stands beside it. 2 ways to reach a thing are 2 questions, each with its plain input. A name says what tells the thing from the others where it stands, so what holds for all of them, such as the signed-in person or the present day, stands in no name, and *my* never does; under a name that asks stands the thing that comes back, and under a name for acts stands a verb. An act stands at the abstraction level of the thing that it changes, so a rename and a changed quantity are details of an update. A design of a schema or a type holds no comments: where one seems needed, the name or the structure is repaired, and a reason stands in the text of the design. (o) The guide stands on its own. It holds each general rule that a design needs, also where the skill code-style or a convention has it too, such as the use of words that the reader knows, because an architect loads neither while it designs. The setup of an architect loads the guide and points to no other file. What holds for 1 project alone stays in the conventions of that project. (p) The question of the unnamed part holds for each answer and each input too, and the guide says so in a plain sentence after the question, because the failure depends on no scale and on no number of values. What answers another question stands on its own. Values that make sense only together, and that people know as 1 thing, get 1 name, also where they are only 2. Values that are only sent together are no such thing. (q) A writer first looks for the known word for the whole idea, because a known word is read as 1 item and predicts what may be added later. A name is built from its parts only where there is no such word. A name says what the thing is or what people do with it, and not the form of its value, such as a count, a list or a flag, because the form does not predict what the value is for. Names that stand beside each other tell a reader apart what each one is. The guide prescribes no name for the numbers beside a search and shows none as an example. (r) The headings of the sections with the questions on a boundary name the principle: encapsulation for what a boundary hides and shows and for leaks, and SLAP for the parts of what the name describes. The table of the 6 failures names the principle as the repair, and a writer finds the section from that word. (s) A schema that is queried is a model of data. A thing that the business knows or a plain representation of its data stands in it, and the act of asking, such as a search, does not: it is the query itself with its input. A name that reads as a verb does not stand for data. A list and the numbers beside it in groups, such as by status, are 2 plain queries, and no type is made to hold both. The part of a long list that comes back takes the word that the readers of the field know for it, such as a connection in GraphQL. A known word does not bring the whole form of its standard with it, so a type around each entry that hides nothing stays out, and the part that is asked for is 1 value with a name. The number of all things that fit stands in the type of the part that comes back, only where people need to know it. (t) The values of a closed set are data and are named 1 time, in the set, because a new value must otherwise be added in 2 places. No type repeats them as the names of its fields, and an answer for each value names the value as data beside what is said of it. A design under test is measured by this form for the options of a search: 1 query beside the query for the list, with the same filter, whose type holds 1 list for each kind of option, where each entry names the value and how many things fit it. The guide does not show this form, because a design would only copy it. (u) D439 holds for a design too: a type for each case earns its place only where a rule must be enforced and something checks it by the type. Elsewhere the cases are values, and the owner of the thing refuses a wrong combination. A GraphQL schema uses no union and no interface for the cases of a thing or for the results of an act, because such types bring the reader nothing there for what they cost. The outcome of an act has 1 shared form for all acts of a boundary. An act that takes several items answers with 1 outcome for each item that was sent, which names the item, says whether it was done and gives the reason where it was not, so no act is divided for the sake of its answer. The name of a result says what was changed and that it is the result of a change, in the known word of the field, such as RoomMutationResult in GraphQL, and the word for the result alone is no name. (v) What could not be fetched, such as from a service that is down, stands in the place that the way of answering has for what went wrong, which is errors beside data in GraphQL, because a schema otherwise needs fields or a type around the answer only to carry the gap. Where there is no such place, the reason stands with the thing that it is about. What is known and says no stays a normal value in the data, because nothing failed. (w) That facts depend on the same input does not make them 1 thing, because the input tells how a fact is found and not what it is about. Each fact stands on the thing that it describes, and each may ask for that input. A type is named for what people know, such as a price or an availability, and holds only what that name describes, so no type such as an offer gathers facts only because they need the same input. (x) The guide holds no rule that each input on which an answer depends is named in the question. Whether it is named or comes from the surroundings of the request, such as a header, depends on how much the input matters in the domain, and a project says for itself which inputs these are. (y) A value that follows from what the thing already exposes, such as a count of its parts, and a part that is picked out of a list and shown a second time beside it, each need a reason of performance that the design names, such as a list that needs only the number and would load all parts to count them. No measured time is needed, because the book calls excess retrieval waste without a measurement. With no such reason there is no count, and the picked part itself says what it is. (z) The guide is good enough when a design that is made with it has no main fault, because each round of repairs adds text and new faults, and a person reviews a design anyway. For a list with numbers beside it that means that the thing, the list and the numbers in groups are plain queries, and that the part of the list that is asked for is 1 value with a name. A smaller fault is worth a try, and where its repair does not go well, it is listed for the person and the guide stays as it is. (aa) Query is a data class, like a record, and its fields are the names of data, so no verb is asked of them, also where a field takes an input. The rule on verbs holds for methods, and this is how D107 is read for a schema, in the guide, the review and code-style alike, because a reader of a schema reads what data there is. (bb) A type for each case is asked only where a compiler checks it, and no compiler does so in a schema, so there such types do not make a result more correct and only cost the reader. This is the condition of D439 and no exception to it, and it holds for the review and code-style too. (cc) No rule says that a result tells its reader which of several sources did not answer, and none says that a log line is enough, because how much a missing part matters is a fact of the case and not of the technique. The design decides for each case between a log line, the failure told to the user and a general error, and the review reports none of the 3 as such. Where the failure is told to a reader of GraphQL, it stands in errors, by part (v). In each case the result states nothing false. It holds for code-style and design too. (dd) Where the service on the other side is own code, single requests in a loop are a problem, and the service is redesigned to take many items, because what can be changed is waste with a known repair. Where the API is somebody else's and cannot be changed, the single requests are allowed, and they stand hidden behind an own operation that takes many items, so the callers stay the same when the other side offers more. The review reports the first as a finding and lets the second pass. It holds for code-style too. (ee) The form in which only the state of a thing gets a type for each case, and holds the data of the case, is turned down as a wrong design where most fields hold in every state. The data of a thing stands on the thing, and a field that comes at a later step and stays needs no type for each case, by D439. (ff) An act that takes a thing away is named delete in the api of a Spring application too, where the business has no word of its own for it, because developers know the word and 1 act then has 1 name from the schema to the code. (gg) Where another system does not answer a change, such as a payment, the work stops, and the answer never says that the change failed where nobody knows it: it says that the change is not confirmed, because a person who reads that it failed tries again, and then orders or pays 2 times. Where the own database holds the status of the thing, that status says the same, and somebody or some job finds out the result. Where another system owns the data, nothing is stored. It holds for the skill design too.
- **Why:** The book teaches how an abstraction is created, and a check reads only what a text shows. A writer who follows the guide must not be led away from a design that the book calls simple.
- **Decided:** None
- **Refs:** D107, D426, D439, D442, D479, D503, D509, D510, D521, D524
- **Keywords:** abstraction-guide, not asked by the review, encapsulation, what a boundary hides, narrower than the book, layout, contract, batch, extension, guide test, size, references, software, boolean, category, closed set, known word, unnamed part, SLAP, data model, query, search, connection, page, total, count, picked part, same input, offer, header, union, result type, mutation result, outcome for each item, gap, errors beside data, reason of performance, good enough, Query, data class, compiler, missing source, log line, general error, own service, third party, own batch operation, order state, delete, not confirmed, timeout
- **Merged:** D509
