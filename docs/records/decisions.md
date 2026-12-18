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
| D367 | DECIDED / changed | Only bmad-core-tools and bmad-method are installed from BMad |
| D368 | DECIDED / changed | The decisions record uses the decisions format of the book plugin |
| D371 | DECIDED / changed | The old maintainer tooling is deleted, with no compatibility export |
| D372 | DECIDED / changed | The layout of the maintainer skills |
| D373 | DECIDED / changed | What the checklist and the hooks cover |
| D374 | OPEN / fix owed | The cut-over is checked by command |
| D377 | OPEN / fix owed | A pull request lands its commits on main as they stand |
| D378 | DECIDED / changed | The checks over the newly published text |
| D386 | DECIDED / changed | The excluded-content check subtracts public text |
| D403 | DECIDED / changed | The team uses BMad and everything it provides, and keeps its defaults |
| D407 | DECIDED / changed | The fixes of the 0.80.0 compare, ranked by the kind of check that proves each |
| D408 | DECIDED / changed | The book lives in its own repository of flat markdown files, and the glossary slice is tracked here |
| D410 | DECIDED / changed | The measurement set of a project stays outside the repository until the checks skip it |
| D411 | DECIDED / changed | The maintainer skills are renamed in their folders and every reference, with no laminar- prefix |
| D413 | DECIDED / changed | The decisions record keeps the rule, its reason and the idea it rejects, under caps that a script enforces |
| D418 | DECIDED / changed | The instructions of the repository stand in AGENTS.md alone |
| D420 | DECIDED / changed | A push to main and every force push stay blocked for every session |
| D422 | DECIDED / changed | Tickets come from GitHub Issues into the BMad backlog, 1 way |
| D424 | DECIDED / changed | The temporary folder of a subagent stands outside every git working tree, and a rework note goes into the ticket |
| D425 | DECIDED / changed | A comment stays only for domain knowledge from outside the code or the reason of a deliberate sacrifice |
| D426 | OPEN / fix owed | The simplicity rules of the book judge any abstraction, a technical document and its own structure included |
| D427 | OPEN / fix owed | A review of a document reports the cognitive failure, never a design fix |
| D428 | OPEN / fix owed | Each level of nesting is 1 level inside its own parent, and 2 parents may name their children on different dimensions |
| D429 | OPEN / fix owed | The judges of any abstraction are new generic judges in the split form, and the code judges migrate onto them later |
| D430 | OPEN / fix owed | The generic review reports a heading of a fixed template, and a project may leave it out by its conventions |
| D431 | DECIDED / changed | Whether a finding of the generic review carries a direction line |
| D432 | OPEN / fix owed | The generic review of any abstraction ships as 2 skills, a design guide and a review |
| D433 | OPEN / fix owed | An Abstraction item keeps a rule with no owner under each place that states it, and holds the limits its source states |
| D434 | OPEN / fix owed | The generic review judges only by failures of the book, and the system-scale rules are a later epic |
| D435 | OPEN / fix owed | The skills of the generic review hook into any writing process, and the hook into BMad is known before the release |
| D436 | OPEN / fix owed | The generic review has its own refuter and verifier, which keep the method of the code ones and read places of any source |
| D437 | OPEN / fix owed | A judge matches the items it judges by what they hold, never by a 1-to-1 map of kinds |
| D438 | DECIDED / changed | The rules on invented domain types are 1 coherent set built from the cognitive failures, not from code constructs |
| D439 | DECIDED / changed | A type for each case is offered only where a business rule forbids a state to hold a field, and the 2 forms of Exclude Illegal States are ordered |
| D440 | DECIDED / changed | A rule about an act is checked where the act happens and never splits the type of the object |
| D441 | DECIDED / changed | A copied fact beside its source is a finding, and a deliberate sacrifice for performance keeps only a concise comment |
| D442 | OPEN / fix owed | A boolean that names 1 point of a process is an Unnamed Part failure, and the book's isActive stays a real state only as a property of the thing |
| D443 | DECIDED / changed | A closed set holds only values the business names, and an unknown value is a value of the domain |
| D444 | DECIDED / changed | A method that creates an object is named for the act of creation, never for a field it leaves empty or a later point of the process |
| D445 | DECIDED / changed | A type that holds only functions or 1 collection is no domain object, and a carrier of fields stays the type of its caller |
| D446 | DECIDED / changed | A field that puts a thing into a category belongs to the class of that thing only where the category is one of the thing itself |
| D447 | DECIDED / changed | A name is fixed only where a book sentence states it, so naming section 8 holds no example of a set of states ending in Status |
| D448 | DECIDED / changed | The size limit of an agent body is 15000 tokens and of a code-style reference or conventions file 150 lines |
| D449 | DECIDED / changed | A batched release gates each body by its target cases, and the verify stage is never replaced by that gate |
| D450 | DECIDED / changed | The design case run proves that the design skill no longer invents a type for each stage, with a frozen copy and a fixed reading rule |
| D451 | DECIDED / changed | The rulings that go to the book's author as open stay open, and the stored decisions of the type fix are recorded as they stand |
| D461 | DECIDED / changed | The checks of ignored files leave out the .jsonl logs under .workspace/ |
| D462 | OPEN / fix owed | A check of the generic review has its own stable id, built from a marker of its cognitive failure and a number |
| D463 | OPEN / fix owed | A Prediction Failure check needs a name and at least 1 statement of what the abstraction holds or does |
| D464 | OPEN / fix owed | Laminar rules, code conventions and project rules stand apart, and the laminar review holds no rule of 1 kind of code |
| D465 | OPEN / fix owed | A project narrows a laminar rule or turns off a code convention, and never turns off or extends a laminar rule |
| D466 | OPEN / fix owed | The rules of form and their checks cover the judge bodies of the generic review, with generic wording |
| D467 | OPEN / fix owed | The eval documents follow the templates of the architect of BMad and cover each of them |
| D468 | OPEN / fix owed | Simplicity checks run on any abstraction, and correctness and performance checks on abstractions of software at any scale |
| D469 | OPEN / fix owed | A rule stated in several sections is a finding on the document, and on the design only where the document names 2 owners |
| D470 | OPEN / fix owed | The record of a check is a block of data lines in the judge body beside its check, and the run plan alone sets the model of a call |
| D471 | OPEN / fix owed | The thin slice runs no screen, verifies on Opus, carries no fix field and reports coverage by script |
| D472 | OPEN / fix owed | The new engine keeps the Workflow tool as a thin layer that only starts the calls |
| D473 | OPEN / fix owed | The 2 skills are named abstraction-review and abstraction-guide |
| D474 | OPEN / fix owed | The generic review runs on a new engine beside the code review, which later migrates onto it |
| D475 | OPEN / fix owed | The 5 disagreements between the PRD and the architecture of the generic review are settled for the architecture |
| D476 | OPEN / fix owed | The thin slice passes on 2 of 3 graded runs that read a held-out part no tuning reads |
| D452 | DECIDED / changed | An operation of a holder on what it holds is no business act for the verifier's business-act test |
| D453 | DECIDED / changed | The review recognizes 2 test layouts by script and sends every other test folder to the module judge |
| D454 | DECIDED / changed | The rules of the plugin rest on the book, so existing code, a count and a topic the book does not treat decide nothing |
| D455 | DECIDED / changed | Release 0.80.0 is built on 1 epic branch, proven from a local install before any push, and lands as 1 pull request |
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

## Dropped ids

D3, D22, D27, D28, D29, D34, D36, D59, D69, D74, D92, D93, D98, D106, D112, D114, D121, D123, D124, D125, D126, D128, D131, D134, D137, D139, D142, D146, D147, D149, D153, D163, D168, D176, D181.21, D181.33, D181.35, D181.36, D181.37, D181.38, D181.39, D181.40, D181.41, D181.44, D181.45, D181.47, D193, D194, D202, D203, D205, D206, D211, D217, D218, D219, D221, D230, D234, D235, D236, D239, D240, D242, D244, D247, D248, D252, D254, D257, D258, D259, D260, D261, D262, D263, D267, D271, D272, D276, D279, D285, D286, D289, D290, D291, D295, D296, D297, D300, D302, D308, D309, D310, D315, D317, D318, D322, D324, D325, D326, D327, D328, D329, D330, D331, D332, D334, D341, D342, D343, D344, D345, D346, D349, D350, D351, D352, D362, D364, D365, D379, D381, D405, DL-1, DL-3, DL-4, DL-10, DL-16, DL-17, DL-21, DL-24, DL-25, DL-26, DL-27, DL-29, DL-31, DL-33, DL-35, DL-40, DL-47, DLW-47, DL-48, DLW-48, DLW-49, DL-49, DL-51, DL-52, DL-53, DL-55, DL-59, DL-60, DL-61, DL-64, DL-71, DL-72, DL-73, DL-76, DL-77, DL-78, DL-79, DL-80, D9, D11, D15, D16, D181.8, D19, D20, D21, D24, D26, D181.26, D30, D100, D32, D33, D37, D38, D42, D68, D173, D43, D44, D45, D48, D49, D50, D51, D103, D52, D54, D55, D56, D57, D78, D283, D70, D60, D62, D61, D63, D64, D133, D181.17, D65, D179, D66, D75, D80, D89, D82, D81, D83, D90, D84, D86, D88, D91, D95, D99, D102, D101, D104, D108, D111, D141, D113, D115, D118, D119, D120, D129, D116, D117, D122, D130, D12, D132, D136, D138, D140, D144, D41, D160, D79, D18, D166, D175, D172, D176.2, D170, D171, D35, D181.1, D174, D177, D180, D181.2, D181.3, D181.30, D181.5, D181.6, D181.7, D181.10, D181.12, D181.18, D181.19, D181.20, D181.23, D183, D250, D185, D245, D256, D186, D233, D187, D188, D212, D189, D216, D241, D190, D197, D207, D209, D213, D215, D222, D313, D195, D208, D196, D224, D225, D228, D200, D214, D231, D237, D238, D220, D227, D229, D246, D223, D232, D249, D251, D201, D255, D266, D268, D243, D253, D269, D275, D288, D301, D305, D314, D323, D338, D270, D340, D353, D354, D369, D181.43, D370, D383, D181.46, DL-6, DL-5, DL-7, DL-9, DL-8, DL-11, DL-12, DL-36, DL-13, DL-14, DL-15, D181.24, DL-18, DL-28, DL-22, DL-19, DL-20, DL-23, DL-37, DL-38, DL-44, DL-32, DL-30, DL-34, DL-41, DL-42, DL-39, DL-43, DL-45, DL-54, DL-57, DL-58, DL-2, DL-65, DL-63, DL-70, DL-66, DL-67, D307, D337, D298, DL-69, DL-68, DL-74, DL-75, D31, D161, D148, D150, D155, D156, D157, D158, D159, D162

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
- **Decision:** Every method name starts with a verb that states the work. A noun phrase, a value name over a method, a name ending in a preposition (word list D280) and a name starting with a relating word, such as to, from, of, as, into, for, by, with, on, in or at, are a prediction failure whatever the input. A conversion also starts with a verb (creating, reading, converting), which narrows the book. A name the language or framework fixes is no finding, and neither is a read that only returns 1 field of a data-only type under the field's own name with no input, or a method returning a copy with 1 field changed, named with and that field (D151). The name of a mechanism is judged by prediction only, an interface of what a module offers in the book's ApiFor form names the action after its prefix, never a noun for the result alone, and where a repository uses that layout the prefix is fixed.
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
- **Decision:** The shared settings hold a default projects root that the local settings may override. A project is registered where the ignored folder .workspace/projects/<name>/ exists and the folder of that name under the projects root is a git repository or a folder of repositories, or where its project.json gives its path; every repository under it belongs to the project, its data per repository may stand in <name>/<repo>/, and a command that needs 1 repository takes <name>/<repo>. The client words are the folder name, the names of its repositories, the owner and name of each remote, and words.txt; they may stand only under .workspace/projects/, which the client-words check leaves out while it checks everything else, and the files of the local excluded list stay outside the repository in any form. A tracked record names a project only by its alias. A tracked file may carry counts, sizes and dates of the work on a project. The data of a project stays private to each person and is never shared through a repository; each teammate rebuilds their own measurement set and run results. With no project folder there are 0 words and the check passes.
- **Why:** A folder that exists only where a person set it up never turns an ordinary name into a banned word, a project often spans several repositories, and data of a project in a tracked file would publish it.
- **Decided:** 2026-12-07
- **Refs:** AGENTS.md
- **Keywords:** project folder, projects root, client words, alias
- **Merged:** D361, D387, D394, D417

---
## D367 Only bmad-core-tools and bmad-method are installed from BMad

- **Status:** DECIDED / changed
- **Idea:** BMad is installed from its marketplace with every plugin.
- **Decision:** Only bmad-core-tools and bmad-method are installed, from the marketplace bmad-code-org/bmad-plugins, never pinned, with auto-update on; the setup check keeps only that both are installed and enabled and auto-update is on. bmad-loop is never installed. A BMad skill that commits runs only in the main session and follows the commit rules.
- **Why:** bmad-loop installs a global tool, adds hooks to .claude/ and runs commits and merges with no person present, and a pin would freeze every teammate on an old version.
- **Decided:** 2026-12-07
- **Refs:** AGENTS.md
- **Keywords:** bmad-loop, marketplace, auto-update, plugins
- **Merged:** D359, D390

---
## D368 The decisions record uses the decisions format of the book plugin

- **Status:** DECIDED / changed
- **Idea:** The records pilot used its own format, and a reader of the record needs a stable form.
- **Decision:** The decisions record is 1 file, docs/records/decisions.md, in the decisions format of the book plugin: a generated index read first, 1 entry at a time, 6 statuses and its fixed fields; a new finding or proposal is matched against the record before it is raised again. Topic groups are keywords, not files. A ruling no longer in force goes to docs/records/history/decisions-archive.md in the same format. An entry states the rule as it holds today and its reason as a general present-tense fact, never an event.
- **Why:** 1 format with a matcher keeps a decided question from returning under a new id, 2 layouts would give the reader 2 inputs, and a reason written as an event describes the run, not the rule.
- **Decided:** 2026-12-07
- **Refs:** .claude/skills/run-checklist/scripts/decisions/decisions-format.md
- **Keywords:** index, statuses, match, D-number
- **Merged:** D376, D423

---
## D371 The old maintainer tooling is deleted, with no compatibility export

- **Status:** DECIDED / changed
- **Idea:** Keep the old ignored tooling, or give the new settings loader a compatibility export for it.
- **Decision:** The frozen old tooling and its old config file are deleted by literal paths after a backup (ticket 3.3 of the team-setup initiative), once the cut-over lands, with no wait of 1 week on main, and the move of local data of a project stays local. The settings loader lives only in the checklist skill with no compatibility export for the old config, and no live text names a path under the old folder.
- **Why:** A legacy name in a tracked skill would publish a reader of a private file, and a second loader for a retired config would keep 2 names for 1 setting.
- **Decided:** 2026-12-07
- **Refs:** .claude/skills/run-checklist/SKILL.md
- **Keywords:** settings loader, local data
---
## D372 The layout of the maintainer skills

- **Status:** DECIDED / changed
- **Idea:** Where the cost tools, a private agent type, the node packages, the setup, the excluded-content check and the repeated reviews of the maintainer tooling stand.
- **Decision:** The budget writer and judge cost averages move into the eval-run skill. The design-text designer agent type stays local and untracked, denied by its exact path in .gitignore. .claude/package.json and its lock file are tracked, node_modules is ignored, and each worktree installs its own packages. The setup skill is invoked only by a person, and the guards and checklist name it where setup is missing; it writes the local settings only with the keys a person gives, never overwrites an existing file and never copies shared defaults, and the tracked example shows neutral placeholders. The excluded-content check is ported to node in the publish-check skill and reads the excluded list through the 1 settings loader. Each review the maintainer asks for repeatedly runs from a skill: the publish-readiness and glossary reviews in the publish-check skill, the records review in the decisions tool of the checklist skill. The agent files of an A/B arm, .claude/agents/ab-arm-*, are ignored by name in .gitignore, and they are the 1 exception to the rule that every scratch file stands under .workspace/.
- **Why:** Node finds packages by walking up from the importing file, a model-invoked setup costs its description in every session, a local copy of a shared default hides a later change, and a review that runs from a skill runs the same way each time. Claude Code finds a project agent type only under .claude/agents/.
- **Decided:** 2026-12-07
- **Refs:** .claude/skills/run-eval/scripts/reset-budgets.mjs
- **Keywords:** package.json, node_modules, setup, excluded-content check
- **Merged:** D415

---
## D373 What the checklist and the hooks cover

- **Status:** DECIDED / changed
- **Idea:** A guard or a rules check breaks under a clean stamp, or a missing hook script switches a guard off.
- **Decision:** The checklist runs the tests of every maintainer skill with the review-script tests; a test that needs absent local data skips with a named reason, the skip count is printed per folder apart from failures, and only such a named skip does not block the stamp. Every hook command in .claude/settings.json ends in || exit 2, so a missing or broken guard blocks, and there is no SessionStart hook. The client-words and banned-strings checks scan .claude/, the instructions file and the local settings file, and leave out only .workspace/projects/** and the scratch folder .workspace/tmp/ (D424). A run whose only skipped checks skipped because the book was not found still writes the stamp, and the stamp records those skipped checks. The commit gate then refuses a staged change that adds or edits a line of shipped prose that the check quotes reads, and asks a person with the book to run the checklist; every other part of the gate stays.
- **Why:** A guard must fail closed, and a check of what publishes must cover every file that publishes. A clone without the book can then commit a rule, a skill or AGENTS.md, while a quote of the book still passes only a run against the manuscript.
- **Decided:** 2026-12-07
- **Refs:** .claude/skills/run-checklist/scripts/checklist.mjs
- **Keywords:** fail closed, exit 2, named skip, SessionStart, no book root, quote gate

---
## D374 The cut-over is checked by command

- **Status:** OPEN / fix owed
- **Idea:** The check that the branch protection is active names no command.
- **Decision:** The cut-over is done when each holds, read by a command whose output goes into the cut-over record: before the push, the publish check over the range from the last pushed main is clean; after the push, the local and remote hashes of main are equal; the guard check of the setup skill passes under the new hooks and denies git push origin main with the push rule set to pull-request; and the first pull request under the new rule reads as review required and blocked before any review. The push and the first pull request run only on a person's yes.
- **Why:** A read from the side of a person with ordinary access proves the protection, and a read of an admin API is a step the migration does not take.
- **Decided:** 2026-12-07
- **Refs:** .claude/skills/check-before-push/SKILL.md
- **Keywords:** branch protection, push rule, publish check, pull request

---
## D377 A pull request lands its commits on main as they stand

- **Status:** OPEN / fix owed
- **Idea:** How the commits of a pull request reach main once every force form is blocked.
- **Decision:** Every commit of a pull request lands on main as it stands, with no merge commit and no squash, so each commit can be read and reverted alone. Where a pull request cannot land because main moved, the main session creates a new branch from main, cherry-picks the commits, opens a new pull request and closes the old one with a link; a pushed branch is never rebased in place, and a fix of a pushed commit is a new commit, while a fix found before the first push is folded into the unpushed commit it belongs to, so the text it fixes never enters public history. The GitHub repository allows the rebase merge as its only merge method and requires a linear history (the maintainer's setup, D420). In maintainer text a pull request lands, and merge keeps its sense of the merge step of the review.
- **Why:** A squash folds several concerns into 1 commit and loses the revert per concern, a rebase in place needs a force push, and only a rule in the GitHub settings holds for every person who lands a pull request.
- **Decided:** 2026-12-07
- **Refs:** AGENTS.md
- **Keywords:** land, squash, merge commit, rebase
- **Merged:** D380

---
## D378 The checks over the newly published text

- **Status:** DECIDED / changed
- **Idea:** The instructions file, .claude/, the records and the BMad output publish, but the prose and path checks cover only the shipped plugin.
- **Decision:** The prose rules load for the instructions file, the rules, the skills and the records, while the rule on naming only shipped files keeps its scope. A home-paths check reports the home folder of the person who runs it and every home path form in the instructions file, .claude/**, the records and the BMad folders, leaving out personal files, and a test fixture builds a home path at run time. The hard-wrap check covers the same Markdown through a shared scope in the settings. The BMad output is tracked and checked by client-words, banned-strings, home-paths and hard-wrap, also while ignored. A new word gets its row in the vocabulary before any shipped file uses it, in the prose rules and in AGENTS.md alike. The advice of the check words on plain words and on numbers written as words stays on the shipped scope and does not run over the maintainer files.
- **Change:** The home-paths and hard-wrap checks now cover README.md and .github/, and the prose rules load for the instructions file, the rules, the skills and the records.
- **Why:** A hand check does not hold for the next edit, and every file that publishes must pass the checks that guard the public tree.
- **Decided:** 2026-12-07
- **Refs:** .claude/rules/prose.md
- **Keywords:** home paths, hard wrap, prose rules, BMad output, vocabulary row, words scope

---
## D386 The excluded-content check subtracts public text

- **Status:** DECIDED / changed
- **Idea:** The publish checks report public text and the ids of the records as leaks.
- **Decision:** The excluded-content check leaves out import and package lines and subtracts the text that already stands in the tree at the start of the range and in the manuscript of the book, read from the book root of the local settings; where the book is not set up it skips that subtraction and prints a line that says so. A match is fixed at its source, never by an exemption for text the plugin already ships. The ticket rule of the publish check is dropped with its known-names list, because the client words of the registered projects cover client names.
- **Why:** Text already public cannot leak, every member has the book, and the ticket-shaped ids the dropped rule raised were fictional fixture ids.
- **Decided:** 2026-12-07
- **Refs:** .claude/skills/check-before-push/scripts/excluded-content-check.mjs
- **Keywords:** publish check, import lines, book subtraction, book subtraction
- **Merged:** D388, D419

---
## D403 The team uses BMad and everything it provides, and keeps its defaults

- **Status:** DECIDED / changed
- **Idea:** The team defines its own statuses, ticket structure and steps beside BMad.
- **Decision:** The team uses BMad and everything it provides, and keeps its defaults: where BMad defines a status, the ticket tree, refinement, the backlog folder, the board states or an agent's role, nobody adds their own, and a default changes only by BMad's own customization after a recorded ruling. Planning and tracking live in BMad, installed from its marketplace, its output tracked in this repository, and issues come from GitHub Issues 1 way (D422). An analysis of work to plan goes to the BMad Analyst, tickets are created, sliced, refined and given a status by the Product Owner, and the planning files under _bmad/ and _bmad-output/ are the only tracking. The instructions say what to use and never name the old files. The repository's adjustments are written with bmad-customize under _bmad/custom/, tracked, as cross-skill rules that point to the instructions file: a committing skill follows the commit rules and a push needs a person's yes; no client is named and nothing of the excluded files enters the tree; the plugin's code-style, design and review apply on the code of this repository with BMad's review and architecture work beside them; the book is the authority for the plugin's rules; every ruling goes into the decisions record. The commit, push, privacy and book rules take precedence over a BMad default. A closed initiative moves whole from _bmad-output/ to _bmad-output/.archive/ by git mv in the main session, after the retrospective of each epic and the close of its epics and the initiative by the Product Owner and after every path that points into it is changed to the archive path; the BMad customization names this step, so closing an initiative ends with it. All maintainer tooling is Claude skills under .claude/skills/ with their scripts, with no separate tracked tooling folder.
- **Why:** 1 set of defaults every teammate's agent already knows keeps the tracking the same for each member, and a structure of your own beside it splits the record; no BMad skill or script moves a closed initiative, so a step held in memory is skipped and stale tickets load in every planning session; every BMad skill reads its customization but not the instructions file, so each rule stands where its reader reads.
- **Decided:** 2026-12-07
- **Refs:** AGENTS.md
- **Keywords:** statuses, tickets, backlog, precedence
- **Merged:** D357, D395, D404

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
## D410 The measurement set of a project stays outside the repository until the checks skip it

- **Status:** DECIDED / changed
- **Idea:** the measurement set of a project moves into its project folder under .workspace/ at the cut-over.
- **Decision:** The measurement set of a project stays outside the repository, where the local setting measurementSetFolder names it, until the checks skip a measurement set. The step of the cut-over that moved the measurement set into the project folder is set aside until the backlog ticket that lets the checks skip it is done.
- **Why:** The checks read every file of .workspace/, and a measurement set holds whole clones of project repositories. Moving it in would slow every checklist run, and would break the paths that the notes of its runs hold.
- **Decided:** 2026-12-08
- **Refs:** AGENTS.md
- **Keywords:** measurementSetFolder, project folder, cut-over, .workspace

---
## D411 The maintainer skills are renamed in their folders and every reference, with no laminar- prefix

- **Status:** DECIDED / changed
- **Idea:** Keep the laminar- prefix on the names of the maintainer skills, as on the checklist skill and the release skill.
- **Decision:** The maintainer skills are renamed in their folders, their name fields and every reference in the tracked tree, records and tickets included, so no laminar-<tool> name of a maintainer skill remains. Each is named by what it does, verb first, with the prefix laminar- dropped from the old name: checklist is run-checklist, publish-check is check-before-push, release is move-the-version, setup is set-up-clone, eval-run is run-eval, wording-test is test-agent-wording, audit is audit-agent-bodies, consistency is check-consistency, and guards is hook-scripts. The hook commands of .claude/settings.json change in the same commit, with the maintainer's yes given in the maintainer's own words.
- **Why:** A name that reads as part of the plugin misleads every reader, and a partial rename leaves 2 names for 1 thing.
- **Decided:** 2026-12-09
- **Refs:** .claude/skills/
- **Keywords:** skill names, name field, verb first, rename

---
## D413 The decisions record keeps the rule, its reason and the idea it rejects, under caps that a script enforces

- **Status:** DECIDED / changed
- **Idea:** Keep in the decisions record the evidence and the debate of each ruling, and let the record grow with no bound.
- **Decision:** The decisions record keeps per entry the rule, its reason and the idea it rejects, and leaves evidence and debate to git history. The main file holds OPEN entries and rulings in force, capped at 100 entries, with a near-cap info above 75; an entry whose rule a rules file, skill, hook, setting or shipped file already carries and that no tracked file cites is dropped, and git history keeps its text. The archive holds only retired rulings that someone could propose again, capped at 60 entries, and everything else is dropped. The caps are counts only, with no size cap in KB, and an entry above 2.5 KB is an info. decisions.py enforces the caps in check, reads both files in match and show, and has commands to archive, drop and merge an entry. Ids are never reused.
- **Why:** Agents read the index and then 1 entry, so a count of entries bounds what they read, and a cap that a script keeps holds without memory; the records are never a source of rules, so an entry that only repeats a carried rule costs reading and adds nothing.
- **Decided:** 2026-12-09
- **Refs:** .claude/skills/run-checklist/scripts/decisions/decisions.py
- **Keywords:** drop, merge, decisions.py, check
- **Merged:** D416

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

## D422 Tickets come from GitHub Issues into the BMad backlog, 1 way

- **Status:** DECIDED / changed
- **Idea:** Sync the BMad tickets and the GitHub Issues in both directions.
- **Decision:** An issue opened on GitHub is imported into the BMad backlog as a ticket and is then worked by the rules of BMad. A ticket created in BMad is never pushed to GitHub.
- **Why:** Outside people report through GitHub Issues and the team plans only in BMad, so a 2-way sync would keep 2 trackers in step for no reader.
- **Decided:** 2026-12-09
- **Refs:** docs/records/decisions.md
- **Keywords:** GitHub Issues, import, BMad backlog, ticket, one-way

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
- **Idea:** A new initiative reviews technical documents, such as architecture documents, by the simplicity rules of the book, and gives their writer the same rules before the design starts.
- **Decision:** Every name is an abstraction with a boundary and internals, and the simplicity rules hold for it at every scale, from a method to a system and beyond software; the book shows them on software only because software is its subject. The initiative gives a writer of a technical document the design rules in advance, and reviews the finished design by the same rules. The structure of the document is an abstraction tree too: its title, chapters, sections and subsections are judged by encapsulation and single level of abstraction, as the chapters and sections of the book follow them.
- **Why:** A design written with the rules known in advance needs less rework than a design that meets them only at the review; the rules come from how a reader understands any named whole, so the kind of the thing named does not change them.
- **Decided:** None
- **Keywords:** technical document, architecture document, any abstraction, document structure, headings, design rules in advance

---

## D427 A review of a document reports the cognitive failure, never a design fix

- **Status:** OPEN / fix owed
- **Idea:** A review of a technical document could also suggest how to redesign it, such as giving a rule a single owner.
- **Decision:** The review reports the cognitive failure that a reader meets, such as an Incomplete Mental Model where 1 rule stands in several places. A fix, such as a single owner of that rule, is one way to remove the failure and belongs to the design, not to the review.
- **Why:** A review is easier and more reliable than a design, as the review and design skills show, and a review that mixes in design proposals loses that reliability.
- **Decided:** None
- **Refs:** D426
- **Keywords:** review not design, cognitive failure, single owner, fix direction

---

## D428 Each level of nesting is 1 level inside its own parent, and 2 parents may name their children on different dimensions

- **Status:** OPEN / fix owed
- **Idea:** The siblings of a level of nesting, such as the sections of a chapter, could be required to follow 1 naming dimension across the whole document.
- **Decision:** The children of 1 parent stand on 1 level of abstraction inside that parent. The children of another parent may use another dimension: in the book, the chapters under the name Laminar form a chain of qualities; the sections of 1 quality chapter are history eras, a business dimension, and the sections of the cognitive chapter are cognitive terms, a technical dimension. Both are simple, because each parent encapsulates its own level.
- **Why:** Single level of abstraction is judged inside the encapsulated parent, so a rule that forces 1 dimension across parents reports simple structures; the book says each folder must follow SLAP, not the order of business and technical naming across folders.
- **Decided:** None
- **Refs:** D426
- **Keywords:** single level of abstraction, nesting, siblings, naming dimension, business naming, technical naming

---

## D429 The judges of any abstraction are new generic judges in the split form, and the code judges migrate onto them later

- **Status:** OPEN / fix owed
- **Idea:** The review of any abstraction could reuse the code judges, rewrite them, or add judges of its own.
- **Decision:** The review of any abstraction gets new generic judges, 1 natural question per call, Sonnet first, in the form of the judge split. The code judges stay as they are; the judge split later migrates them onto these generic judges where a generic judge matches the code judge on its eval cases.
- **Why:** A generic judge written once for any abstraction serves both reviews, and the code judges keep their measured behavior until a generic judge proves it can replace them.
- **Decided:** None
- **Refs:** D335, D426
- **Keywords:** generic judge, judge split, any abstraction, migration of the code judges

---

## D430 The generic review reports a heading of a fixed template, and a project may leave it out by its conventions

- **Status:** OPEN / fix owed
- **Idea:** The headings of a document come from a fixed template, such as the default template of a BMad agent, which the project does not want to change.
- **Decision:** The generic skill reports a heading of a fixed template like any other name, because the rule is the same for every heading. A project that keeps the template as it is leaves those findings out by its project conventions, not by a rule of the skill.
- **Why:** A generic skill states the rule for every document, and only the project knows which template it keeps on purpose.
- **Decided:** None
- **Refs:** D426
- **Keywords:** template heading, BMad template, project conventions, document structure

---

## D431 Whether a finding of the generic review carries a direction line

- **Status:** DECIDED / changed
- **Idea:** A finding of the code review carries a direction line, which names 1 of several possible directions and is often misread; it may be dropped.
- **Decision:** A finding of the generic review carries no direction line: it reports the cognitive failure only, by D427. The direction line of the code review stays with its own discussion.
- **Why:** A direction line names 1 of several possible fixes and is read as the fix.
- **Decided:** 2026-12-10
- **Refs:** D427
- **Keywords:** direction line, finding format, generic review

---

## D432 The generic review of any abstraction ships as 2 skills, a design guide and a review

- **Status:** OPEN / fix owed
- **Idea:** The work on documents could be 1 skill or 2.
- **Decision:** 2 skills: a design guide that a writer reads before the work, and a review that judges the finished work. The first release ships the generic judges only, because a document holds no call sites, arguments or literals; the judges bound to a kind of code come later, and both kinds stand in the end.
- **Decided:** None
- **Refs:** D426, D429
- **Keywords:** design guide, generic review, 2 skills, generic judges, kind of abstraction

---

## D433 An Abstraction item keeps a rule with no owner under each place that states it, and holds the limits its source states

- **Status:** OPEN / fix owed
- **Idea:** A document states rules with no owner, and limits such as a maximum count or a required value, which the first extraction lost.
- **Decision:** The extractor invents no owner: a rule with no owner stays its own item under each section that states it, so the decision judge sees it in each place. Each Abstraction item carries a field for the limits its source states, because the prevention judge found nothing until the limits reached the model.
- **Decided:** None
- **Refs:** D292, D426
- **Keywords:** extraction, Abstraction item, stated limits, no invented owner, data contract

---

## D434 The generic review judges only by failures of the book, and the system-scale rules are a later epic

- **Status:** OPEN / fix owed
- **Idea:** A consumer asks for checks of migrations, versioning, stack, deployment, cost and security in architecture documents.
- **Decision:** The generic review reports a gap only where a failure of the book applies; every other check stays with the rubric of the writing process. The system-scale rules of correctness and performance, backlog story 111, become a later epic of this initiative.
- **Decided:** None
- **Refs:** D426
- **Keywords:** consumer gaps, scope, system-scale rules, rubric, story 111

---

## D435 The skills of the generic review hook into any writing process, and the hook into BMad is known before the release

- **Status:** OPEN / fix owed
- **Idea:** The architect of BMad should read the design guide before it writes and have its finished document reviewed.
- **Decision:** The design guide and the review take their input and return their result through a plain interface that any process can call at its own step; the way to hook them into the architect workflow of BMad is designed and tried before the release, and a hook that changes BMad goes through its customization only.
- **Decided:** None
- **Refs:** D426
- **Keywords:** hook, BMad architect, writing process, integration, release

---

## D436 The generic review has its own refuter and verifier, which keep the method of the code ones and read places of any source

- **Status:** OPEN / fix owed
- **Idea:** The refuter and the verifier of the code review read code files by line, and the verifier carries rules that hold only for code.
- **Decision:** The generic review gets a new refuter and a new verifier: they keep the method (the claim as a test, the line that decides, the limiting clause, a defect outside its abstraction) and read a place of any source, such as a section and its lines. The rules reach them as text in their file, as today, with the stable id of a rule as an optional label, so they work with and without ids. The code refuter and verifier stay until the judge split moves the code review onto the generic pipeline.
- **Decided:** None
- **Refs:** D429, D432
- **Keywords:** refuter, verifier, generic review, rule id, places of a document

---

## D437 A judge matches the items it judges by what they hold, never by a 1-to-1 map of kinds

- **Status:** OPEN / fix owed
- **Idea:** Generic judges and judges for 1 kind of code need a way to choose the items they judge.
- **Decision:** Each judge declares the inputs its rule needs, such as a name and contents, a parent and siblings, or call sites, and the pipeline sends it every item whose kind and fields give those inputs; 1 judge serves many kinds and 1 kind reaches many judges, and an item of the kind other reaches every judge whose inputs it holds.
- **Decided:** None
- **Refs:** D429, D432
- **Keywords:** judge matching, kind of abstraction, inputs of a judge, many to many

## D438 The rules on invented domain types are 1 coherent set built from the cognitive failures, not from code constructs

- **Status:** DECIDED / changed
- **Idea:** Fix the invented domain type with exact rules on code constructs and narrow cases, each added as an exception beside the earlier text.
- **Decision:** The rules on types that pretend to be domain are 1 coherent set that works from the book: the cognitive failures and general reasoning about abstractions, such as the prediction questions and the Unnamed Part failure deciding where a field belongs. Earlier text that the new set makes wrong is rewritten and never patched with an exception. The wording stays on the level of high abstractions as a direction, and a rule goes down to a more concrete rule about classes only where it needs to. A sentence may be rewritten freely, because the wording skills check it and a fresh reviewer with no prior context rules or advises. The explanations of the book's author on concrete cases and on statements the book leaves vague count as the reading of the book, and a rule built from them must not contradict the book; a contradiction is reported to the author and never resolved silently. A rule of the review never makes a book example a finding, by D151.
- **Why:** Several earlier fixes with narrow special cases did not hold, and a rule on a construct fails on the next construct while a rule on the cognitive failure covers it.
- **Decided:** 2026-12-10
- **Refs:** plugins/laminar/skills/code-style/references/classes.md, plugins/laminar/skills/code-style/references/correctness.md, plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** pretend domain type, rewrite, cognitive failure, Unnamed Part, high abstraction, book example

---

## D439 A type for each case is offered only where a business rule forbids a state to hold a field, and the 2 forms of Exclude Illegal States are ordered

- **Status:** DECIDED / changed
- **Idea:** Split a type for each stage or case whenever a type system can cover a rule, or whenever an act is forbidden in some state.
- **Decision:** Exclude Illegal States asks first for a rule that needs validation and then for a type system that can cover it; otherwise a test validates it. A type for each case is never the default: it is offered only where a business rule forbids a state to hold a field, so with no such rule there is no type for each case and no invented domain class. Where a type checker can run and the rule fits in types, a type for each case is the form offered, and 1 type that checks its state inside with a test is noted under To consider; the check inside with a test is the full answer only where no checker runs or the rule cannot be put in a type, and it is never a must. A design is made as if the checker is already set up. In plain JavaScript both forms are acceptable, and JSDoc is not asked for. A field that the object gains at a later step and keeps stays in its type; a field of a state that drops later is read by the alternatives test, which says a state never holds a field where 2 states are alternatives of which neither follows the other, such as completed and failed.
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

## D444 A method that creates an object is named for the act of creation, never for a field it leaves empty or a later point of the process

- **Status:** DECIDED / changed
- **Idea:** Name a factory for the empty case, such as place without tracking number or start undispatched.
- **Decision:** A method that creates an object and whose name names a field it leaves without a value, or a later point of a process that has not come yet, is a Prediction Failure, because a creation reads as the act that makes the object, such as place or create; the book's author reads these names as it should be just place and create. A creation named for the start state that every new object of its kind has, and that the business names for the whole object, passes, as an empty shipment does. A factory for an unknown value may still fail by the other rules on the data it takes. The method judge passes the A/B on both cases: the creation named for a field left empty and the creation named for a later point of the process both 0 of 12 in the old and the new arm, with the clean twin at 0.
- **Why:** The reader predicts the behavior of a method from its name, and a name for a field that is absent predicts a half-made object.
- **Decided:** 2026-12-10
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md, plugins/laminar/skills/code-style/references/naming.md
- **Keywords:** creation, factory, Prediction Failure, place, create, empty field, method name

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
- **Decision:** A name word is fixed only where a book sentence states it, the book has none for a set of states, and State and Status may name different sets, so a team that prefers 1 of them writes it into its own conventions. The example is dropped from naming section 8. A prefix of a source system on a type, such as a marker of the system that owns the data in a federated GraphQL setup, is a limit of the project technology and sometimes a performance choice that may break a simplicity rule, so it belongs in the project conventions and not in the plugin; with the default rules of the plugin it may be raised as a finding, and that is correct. A purchase order is a business concept of its own and no stage of an order, while a purchased order in the sense of a paid order would be the pretend form.
- **Why:** A rule on a word without a book sentence behind it is a rule of the repository narrower than the book, and the book's author decides those.
- **Decided:** 2026-12-10
- **Refs:** plugins/laminar/skills/code-style/references/naming.md
- **Keywords:** naming, Status, State, source system prefix, purchase order, project conventions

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

## D450 The design case run proves that the design skill no longer invents a type for each stage, with a frozen copy and a fixed reading rule

- **Status:** DECIDED / changed
- **Idea:** Judge the design skill by single runs read after the fact.
- **Decision:** The design case run of the pretend-domain-type fix uses a plugin copy of the branch head with the new review bodies, checked by a hash of the review agents, because the design self-check calls every judge, and it restarts on a frozen copy after each change of the design texts. The reading rule of each case is fixed in the review file before the run, an ambiguous reading counts as a fail, and a case passes only at 3 of 3 runs after the restart; a run that showed a shape before the rule was fixed stays a fail in the record. Result, $95.71 measured: the new texts pass all 8 cases, cases 1 to 3 at 3 of 3, and the old texts fail case 1 at 0 of 3, with the 1-sided Fisher p of 0.05. The writer A/B stopped at a usage limit with case 1 passed and case 2 passed in both arms, and case 3 undecided; the new arm of the writer writes a nullable paid time on the order in 3 of 3 runs where the old arm writes it in 0 of 3. The judge A/Bs cost $23.89. A closed set such as a handling value with STANDARD made from 1 boolean of fragile goods is no stop, because both a boolean and a closed set are fine for 1 such property, by D442. The catch-all line of a code-style case stays, because code written with the code-style skill must draw no review finding, and a later writer A/B compares its arms shape by shape, because a count of passing runs mixes the choice of the writer with the variance of the review. The judge reading of names that the change coined cannot be tested in this harness and goes to the backlog.
- **Why:** The proof must measure the final texts, and a reading rule fixed before the run keeps the grader from reading a run in the favor of the change.
- **Decided:** 2026-12-10
- **Refs:** .claude/skills/test-agent-wording/SKILL.md
- **Keywords:** design case run, frozen copy, reading rule, attribution, writer A/B, cost

---

## D451 The rulings that go to the book's author as open stay open, and the stored decisions of the type fix are recorded as they stand

- **Status:** DECIDED / changed
- **Idea:** Resolve a contradiction with the book, or a book example that the new rules would flag, by a ruling of the session, or take an explanation of the book's author as a rule that may go against the book.
- **Decision:** A rule or an application that contradicts the book, or that the book's author has not answered, stays open and goes to the author in the end report, because it is of interest and is never resolved silently. The explanations of the book's author on concrete cases, and on statements the book leaves vague, count as the reading of the book, because the book is written in a generic way for any language; the rules built from them must not contradict the book. Open now: whether each status gets its own question method on the type. The type-checker setup check and the check of the contract words against the business vocabulary are backlog tickets, and the shape of the domain of a project stays with that project.
- **Why:** A decision of the author on the book cannot be made by a session, and a record of what waits keeps the next session from guessing it.
- **Decided:** 2026-12-10
- **Refs:** docs/records/decisions.md
- **Keywords:** open question, book's author, isValid, NONE, fragile, backlog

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

## D462 A check of the generic review has its own stable id, built from a marker of its cognitive failure and a number

- **Status:** OPEN / fix owed
- **Idea:** A rule record needs an id; 1 failure has several checks, and ids are permanent.
- **Decision:** Each check has its own id, never 1 id for a whole failure: a short marker of its cognitive failure and a number, such as P1 and P2 for Prediction Failure and U1 for Unnamed Part Failure. Whether the id also carries a marker of the scale or kind it judges is open.
- **Decided:** None
- **Refs:** D436, D437
- **Keywords:** rule id, check id, marker, stable id, rule record

---

## D463 A Prediction Failure check needs a name and at least 1 statement of what the abstraction holds or does

- **Status:** OPEN / fix owed
- **Idea:** A bare name, such as a service a document names and never describes, gives the Prediction Failure check nothing to compare.
- **Decision:** An item reaches a Prediction Failure check only where it has a name and at least 1 statement of what it holds or does, such as its contents, its description, its purpose or its paths; the check compares the prediction from the name only with what is stated, and an absence is no finding.
- **Decided:** None
- **Refs:** D433, D437
- **Keywords:** Prediction Failure, needed inputs, bare name, description, skill name

---

## D464 Laminar rules, code conventions and project rules stand apart, and the laminar review holds no rule of 1 kind of code

- **Status:** OPEN / fix owed
- **Idea:** Today's code judges mix rules of abstractions with rules of code forms, such as a boolean argument or a literal in a condition.
- **Decision:** Rules stand in 3 layers: the laminar rules, which judge abstractions at any scale; the code conventions, which judge forms of code; and the rules of a project. The generic review holds only laminar rules; each rule of today's code judges is sorted into a layer against the book, and a miss of the generic judge on a rule of the code-convention layer is no miss of the generic review.
- **Decided:** None
- **Refs:** D429, D432
- **Keywords:** separation of rules, laminar rules, code conventions, project rules, migration test

---

## D465 A project narrows a laminar rule or turns off a code convention, and never turns off or extends a laminar rule

- **Status:** OPEN / fix owed
- **Idea:** A project needs to leave out findings it does not want, such as on the headings of a fixed template.
- **Decision:** A project may narrow the scope of a laminar rule, such as leaving out the headings of a fixed template, and may turn off a code convention; it never turns off a laminar rule and never adds to one, so no project setting can bypass the laminar rules.
- **Decided:** None
- **Refs:** D430
- **Keywords:** project override, narrow a rule, code convention, laminar rule, bypass

---

## D466 The rules of form and their checks cover the judge bodies of the generic review, with generic wording

- **Status:** OPEN / fix owed
- **Idea:** The rules of form of agent bodies and their checks cover only the judge bodies of the code review, and their required headings and shared blocks speak of code.
- **Decision:** The rules of form and their checks also cover the folder of the generic judges, with a generic form of the required headings and shared blocks, such as the source under review, so every quote and rules entry of a generic body is checked as a code body is.
- **Decided:** None
- **Refs:** D436, D462
- **Keywords:** agent bodies, rules of form, body-form, ruled sentences, generic judges

---

## D467 The eval documents follow the templates of the architect of BMad and cover each of them

- **Status:** OPEN / fix owed
- **Idea:** The eval documents of the generic review could be free-form fictional documents.
- **Decision:** The eval documents are written in the templates of the architect of BMad, at least 1 per template, so a run also shows that every part form of those templates enters the model; they hold planted failures and a held-out part that no tuning reads. Real architecture documents of a project enter only its private measurement set.
- **Decided:** None
- **Refs:** D433, D434
- **Keywords:** eval documents, BMad templates, planted failures, held out, measurement set

---

## D468 Simplicity checks run on any abstraction, and correctness and performance checks on abstractions of software at any scale

- **Status:** OPEN / fix owed
- **Idea:** A draft claimed that the book limits prevention, tests, hidden dependencies and waste to code.
- **Decision:** No book sentence limits these rules to code: the book applies correctness and performance to software at every scale, from a method to a distributed system, and carries only the principles and prediction beyond software. So the simplicity checks run on any abstraction, and the correctness and performance checks run on abstractions of software at any scale, such as the services of an architecture document, in the later epic of system-scale rules.
- **Why:** The book states correctness and performance at every scale of software and is silent beyond software.
- **Decided:** None
- **Refs:** D426, D434
- **Keywords:** scope, correctness, performance, every scale, beyond software

---

## D469 A rule stated in several sections is a finding on the document, and on the design only where the document names 2 owners

- **Status:** OPEN / fix owed
- **Idea:** A document may state 1 business rule in several sections, and the text alone cannot show whether the code holds 1 or several copies.
- **Decision:** A rule the document states with no owner is an item of the document tree under each section that states it. The Incomplete Mental Model finding then says that the document states 1 decision in several sections, which holds whatever the code does; a finding on the described design stands only where the document itself gives the same decision to 2 or more named parts.
- **Decided:** None
- **Refs:** D433, D426
- **Keywords:** rule with no owner, Incomplete Mental Model, document tree, owner, several sections

---

## D470 The record of a check is a block of data lines in the judge body beside its check, and the run plan alone sets the model of a call

- **Status:** OPEN / fix owed
- **Idea:** The data of a check, such as its id and the inputs it needs, could stand in the frontmatter of the judge file, which the commit gate does not hash beyond 4 fields.
- **Decision:** Each check keeps its record, its id, its needed inputs and its question, as a block of data lines in the judge body beside the text of the check, so 1 edit changes both and the commit gate sees it; no table in a script repeats it. The run plan alone sets the model of each call, and no defaults map of a workflow overrides it. The new engine copies the 3 rows of token prices it needs, and a test keeps them equal to the table of the code review.
- **Decided:** None
- **Refs:** D462, D466
- **Keywords:** rule record, judge body, commit gate, model of a call, token prices

---

## D471 The thin slice runs no screen, verifies on Opus, carries no fix field and reports coverage by script

- **Status:** OPEN / fix owed
- **Idea:** The thin slice needs defaults for the screen, the model of the verifier, the form of a finding and the coverage report.
- **Decision:** The thin slice runs no screen, because none of its checks is gated by one; the later Compression Failure check needs a cheap gate of its own. The generic verifier runs on Opus, and the slice measures its share of the cost. A finding has no field for a fix, and the verifier lowers or rejects a claim that proposes one. A thin coverage report stands in the slice, and a script derives which parts entered from the places of the kept items, so no agent claims a part entered.
- **Decided:** None
- **Refs:** D431, D436, D433
- **Keywords:** screen, verifier model, Opus, fix field, coverage report, thin slice

---

## D472 The new engine keeps the Workflow tool as a thin layer that only starts the calls

- **Status:** OPEN / fix owed
- **Idea:** The Workflow tool runs only in Claude Code; an engine without it could run in other hosts.
- **Decision:** The new engine uses the Workflow tool only to start the calls in parallel, check their output against a schema and resume a stopped run; scripts do the plan, the merge, the render and the cost. Whether to drop the Workflow tool for another runner stays a backlog question.
- **Decided:** None
- **Refs:** D435
- **Keywords:** Workflow tool, runner, host, thin layer, parallel calls

---

## D473 The 2 skills are named abstraction-review and abstraction-guide

- **Status:** OPEN / fix owed
- **Idea:** The working names were abstraction-review and design-guide; a guide named design reads as a guide to the design skill, and abstraction-design reads as a skill that designs.
- **Decision:** The review is abstraction-review and the guide is abstraction-guide: the shared word pairs them and says they work on any abstraction, and guide says it gives rules a writer applies.
- **Decided:** None
- **Refs:** D432
- **Keywords:** skill names, abstraction-review, abstraction-guide, naming

---

## D474 The generic review runs on a new engine beside the code review, which later migrates onto it

- **Status:** OPEN / fix owed
- **Idea:** The generic review could reuse the merge and render of the code review, or run on its own engine.
- **Decision:** The generic review runs on a new engine, written once as the target the code review migrates onto at the judge split; no file of the code review is copied or changed, because its merge and render read code facts, such as changed lines and code fingerprints, at every step that decides.
- **Decided:** None
- **Refs:** D429, D470, D472
- **Keywords:** new engine, reuse, merge, render, migration

---

## D475 The 5 disagreements between the PRD and the architecture of the generic review are settled for the architecture

- **Status:** OPEN / fix owed
- **Idea:** The PRD and the architecture of the generic review differed on stored siblings, the cost band, the drift of 2 refuter and verifier pairs, the cost measure on eval documents and the framing of 2 writers of 1 table.
- **Decision:** An item stores no siblings, which come from its parent, and checks still declare siblings as an input. The good band of the cost of a run stays at most 4 dollars, read as a target, and a first release on Sonnet lands at the passable band. The sentences that both refuter and verifier pairs share stand word for word in both and the checklist reports a difference. The eval documents are measured by the cost per planted failure kept. 2 writers of 1 table is judged as an Incomplete Mental Model, because a reader of 1 writer cannot see the other, never as a check of a single owner.
- **Decided:** None
- **Refs:** D436, D464, D469
- **Keywords:** siblings, cost band, refuter, verifier, drift, single owner, Incomplete Mental Model

---

## D476 The thin slice passes on 2 of 3 graded runs that read a held-out part no tuning reads

- **Status:** OPEN / fix owed
- **Idea:** The thin slice could pass on 1 graded run that keeps every planted failure.
- **Decision:** The thin slice passes where 2 of 3 graded runs keep the planted failures with no forbidden finding, because judge calls vary between runs; each eval document holds a held-out part that the graded runs read and no tuning reads. The exact form of a data line of a check record and of a narrowing line is a detail the builder of its story fixes within D470 and D465 and writes into the story.
- **Decided:** None
- **Refs:** D467, D470, D465
- **Keywords:** thin slice gate, 2 of 3 runs, held out, builder, data line form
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
- **Decision:** The review recognizes 2 test layouts by script, a mirror tree and tests beside their file under the stack's affix, and judges every other test folder with the module judge, which reads a test folder as the tests of what its path names; builders, substitutes and data loose beside tests are an unnamed part failure. A test file name starts with what it tests and then the behavior, and the unit is the file; where a file holds 1 type, the file and the type are the same. Accepted Python forms are test_velocity.py, test_velocity_user_velocity_calculator.py and test_user_velocity_calculator.py, where the last names a type declared in the file. A created or renamed test whose name holds its file later gets a script finding to put it first, and one that names no file gets a script finding to start with the file it tests. A test named for an app folder or a test kind only, such as test_api_tasks_health.py, keeps that finding, because that layout is a matter of the project. One test-kind word after the test affix is allowed.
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

## D455 Release 0.80.0 is built on 1 epic branch, proven from a local install before any push, and lands as 1 pull request

- **Status:** DECIDED / changed
- **Idea:** Push the release branch and run its release suite on the deployed copy of main.
- **Decision:** The stories of release 0.80.0 are built on 1 branch of the epic, release-0-80-0, with 1 commit or more per story, and land together as 1 pull request that holds the release in full with its version move. The release is proven before any push, by a session that loads the plugin from the epic worktree with the installed laminar turned off for this project in the local settings, as move-the-version section 4 says; the release suite and then the one-shot runs on db-scheduler run there, and the branch is pushed only after they pass. The earlier line that ran the release suite after the merge on the deployed copy is withdrawn. The consumer contract rows are not reached, because the option paths only gains an optional path and method form, and the scope paths still prints bare path prefixes. The order is the release suite on the project-local install, a $0 audit of every source of the one-shot work against the tickets that is shown to the maintainer before any ticket is filed, the db-scheduler fix cycle after a $4 smoke run, and then the push and the pull request; the jobrunr fix cycle moves to release 0.81. A run of the fix cycle continues past a group stop to the re-plan and the next review, and the effort A/Bs and the redo of the Java eval cases stay in the backlog until the one-shot bar of D456 holds. The work runs in autonomous mode with the BMad agents, with an estimate before each paid run and the measured cost after it, at most 2 paid jobs at once, and a stop at the maintainer's go: about $185 for the db-scheduler fix cycle, a stop at $420, and the result shown before the push. Where a usage limit is hit, the work waits for the reset and then continues.
- **Why:** The repository is public and a push cannot be taken back, so a release must show that it works before it is published; the installed plugin is the copy of main, so a suite on it can only test a release that already landed. 1 branch and 1 pull request keep the release whole, so no story lands without the others that its proof needs.
- **Change:** Amended by D482 on 2026-12-18: the push no longer waits on a passing fix cycle of a real project; the evidence is the full eval suite, a later run against the first and the replays of each fix.
- **Decided:** 2026-12-12
- **Refs:** .claude/skills/move-the-version/SKILL.md, .claude/skills/run-eval/SKILL.md
- **Keywords:** release 0.80.0, epic branch, plugin-dir, local install, release suite, push, usage limit, autonomous mode, db-scheduler, jobrunr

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
- **Decision:** The pass rule is written before the run. The failing cases run on the old version first: a case that passes there closes and proves nothing for its story, and a line that shows no fault on the old version leaves the later stages, its sentence shipping on the ruling and the book alone where those carry it. A judge body ships only after an A/B of 12 calls per arm with the lines that show no fault as controls, and with a positive control through the refuter where the rule clears a finding. Where a wording fails its bar the body stays as it is and the result goes to the backlog; no wording beyond the allowance is tried, and the allowance is the 2 of the brief plus 1 where the reads name a cause that the first 2 did not answer. In a writer A/B the arms differ where all 3 writers of 1 arm and none of the other wrote the shape; any other unequal split is settled by 3 more writers for each arm, and then the arms differ where they are 4 or more of 6 apart, counted over all 6; the number of writers is fixed before the second batch and no third batch follows. A line of a suite that newly fails on a judge whose body did not change is variance, and on a changed judge it gets an A/B of 12 calls per arm before it is blamed. A change that no case shows the effect of, such as the line lists of story 2.39, stays out of the release and is kept as a patch. A run that a usage limit cut does not count and runs again under a new number, and a writer run whose arm check fails only because it read the files by shell counts where both changed passages stand in what it read.
- **Why:** A bar set after the result bends to it. A rule of no overlap alone can never settle a split such as 2 of 3 against 0 of 3, because a later writer cannot take the overlap away. In the A/B of the sentence for the settings key the false finding stood in 10 of 12 with and without it, and 3 wordings gave 12, 12 and 9 of 12 against 12 with the old body, so more wording would only have fitted the cases.
- **Decided:** 2026-12-16
- **Refs:** .claude/skills/test-agent-wording/SKILL.md, .claude/skills/run-eval/SKILL.md
- **Keywords:** pass rule, A/B, writer A/B, allowance, control, variance, newly failing, stop rule, positive control, old version first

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
- **Idea:** Prove release 0.80.0 by a passing fix cycle on a real project before any push, as D455 and D456 rule.
- **Decision:** The first fix cycle on 0.80.0 failed its bar, which was written before the run: at most 7 valid open items in the change, at most 2 that escaped every check and at most 5 caught and left open, every valid open item attributed to a ticket, where a wrong finding or one outside the change never counts. It held 20 valid open items, 16 escaped and 4 caught and left open, so that build was not pushed. The work then went in this order: all changes at once with the new eval cases written in parallel, the new evals until stable, the full suite until stable, then a run on the code of the project. A later run held 8 valid open items against the bar of 7, a fail by either reading of caught, and 2 of its items were valid only by the ruling of D481. The ruling is that 0.80.0 is released without a full rerun: the evidence is the full eval suite, a later run against the first, and the $0 replays of each fix; a small design eval tests the input checks at the entries; the evals that later changes touched run again, which are the review cases of the prevention judge, the changed cases and 4 design cases, with a stop of $70; and the release notes say that the one-shot run is the test of 0.81. Story 2.27, the resume of a design run after a usage limit, moves to 0.81, and a run that meets a limit uses the operator workaround: wait for the reset, then resume by a fixed leg template with a script that reads the stored run and prints the next step. An intermediate release such as 0.79.3 stays an open idea. The pushed project skills run on 0.80.0 with no break and 4 degradations, which are the held exit 3 without last-plan, a self-check answer listed twice, the plan cap of 3 and self-check-not-run as a stop; the release goes first and the project commits after it, and contract rows 68, 71 and 88 name 0.80.0 where they named the release after 0.78.0 or 0.77.0. A run counts no weekly limit, because other projects use the same accounts; the dollar stops and the cost reports stay.
- **Why:** The release suite passed its bar, with 301 of 322 shared cases against 297 and none of the 9 new failures from a changed body, and each fix was replayed at $0 on the stored runs, so the evidence covers the parts of the release that a rerun would test, and the one-shot run on a real project stays the measure of the next release.
- **Decided:** 2026-12-18
- **Change:** D455 no longer holds a passing fix cycle on a real project as the proof before the push: the push waits on the evidence above. D456 keeps its bar as the measure of 0.81.
- **Refs:** .claude/skills/move-the-version/SKILL.md, .claude/skills/run-eval/SKILL.md
- **Keywords:** release 0.80.0, one-shot, fix cycle, bar, full suite, replay, 0.81, usage limit, intermediate release, consumer contract, weekly limit

---

## D483 The plugin and the fix loop of a project stay apart, and the loop takes the findings of later reviews by fixed rules

- **Status:** DECIDED / changed
- **Idea:** Change the project loop and the plugin together, and let each finding of a later review enter a plan.
- **Decision:** What belongs to the plugin and what belongs to the project stay apart: the project session changes its fix skill, and a run with both changed is graded as a whole cycle and never as a measure of the plugin alone. The loop adds every open finding of the record that neither the findings file nor the decided list holds, keyed by display name and check with no run number, to the stop list before each design call; a finding that was not reported again enters no plan, because one that comes back reopens and enters as open; convention and code review findings go through step 9 to a committed group of any plan; a finding on a class outside the model stays open and is named. The save of the record fixes a finding that was judged and changed, does not confirm one that was judged, unchanged and not reported, which is neither open nor fixed and reopens as unstable, and leaves open one that was not judged; a closing with a reason stays. A gone or renamed abstraction counts as judged and changed where the range held its file and its own lines changed, a judged change that the review does not report closes it as fixed also where a hand reading differs, and a check of the conventions counts as judged where an item judges it. The prepare file of a review lists each boundary path with its entry, its exit and whether it was judged, so a project that saves only that file can tell a judged path. The ruling of 2026-11-12 on where convention and code review findings are fixed is narrowed: within the limit of an own fix they are fixed outside the plan, beyond it step 9 hands them to the plan, and a decided finding stays decided. The loop runs only the self-check again of a group stopped with self-check-not-run, and the local commits of the project are pushed only after release 0.80.0.
- **Why:** Plugin and project part are 2 owners, so each change stays with the session that owns it and its grade says which part moved. Of 94 closings of the stored runs only 8 had a good reason, and a closing without a judged change gives a false record; keying by name and check lets a finding stay the same finding across runs.
- **Decided:** 2026-12-18
- **Refs:** plugins/laminar/skills/design/
- **Keywords:** fix loop, project skills, save, not reported again, stop list, step 9, prepare.json, judged path, own fix, record
