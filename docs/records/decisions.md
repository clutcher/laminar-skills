# Decisions

Every decision of this repository, decided or still open, so that no review or session raises a decided item again. Read the index with `python3 .claude/skills/run-checklist/scripts/decisions/decisions.py index`, open an entry with `show ID`, and find the entries a finding may repeat with `match TEXT`. The format is described in `.claude/skills/run-checklist/scripts/decisions/decisions-format.md`. `decisions.py check --fix` rebuilds the index.

## Index

| Id | Status | Title |
|---|---|---|
| D9 | DECIDED / changed | The review states 2 limits: no speed claims and no logic errors |
| D10 | DECIDED / changed | A finding reasons from a cognitive failure, never from a pattern |
| D11 | DECIDED / changed | A decision tested in 2 or more places is 1 decision in many places, also inside 1 type |
| D14 | DECIDED / changed | A finding on a boundary never stops the checks inside it |
| D15 | DECIDED / changed | A name is judged with its outer name, and a value name fits only a read of the object's own data |
| D16 | DECIDED / changed | A name of a value carries its purpose and its kind, and a key alone never suffices |
| D19 | DECIDED / changed | A work marker in production code is a finding unless it carries a ticket reference |
| D20 | DECIDED / changed | A missing blank line is a finding only where every line is already a part |
| D21 | DECIDED / changed | The review carries no count that the book does not grade |
| D23 | OPEN / fix owed | A deployable that reads the table of another deployable is a finding; parallel collections are not |
| D24 | DECIDED / changed | An untyped bag is a finding by default, and an unchecked cast out of it is a correctness finding |
| D26 | DECIDED / changed | An abstraction with 1 implementation is never reported |
| D30 | DECIDED / changed | A test written in the Given-When-Then shape is read block by block against its name |
| D32 | DECIDED / changed | The class-scale split patterns are a direction, not a detector |
| D33 | DECIDED / changed | Confidence has 3 levels, and the quoted fact is a gate |
| D37 | DECIDED / changed | The belonging walk of a method or a class stops at the first operation that does not belong |
| D38 | DECIDED / changed | A nested class used by its name alone is flagged, and the judge decides |
| D39 | DECIDED / changed | Name length is no rule |
| D40 | DECIDED / no change | A test finding caused by a bad name outside the change is not forbidden |
| D42 | DECIDED / changed | A literal whose line does not state its meaning is the finding, and the fix has 2 equal forms |
| D43 | DECIDED / changed | 4 prevention rules come back to the review, and 1 stays out |
| D44 | DECIDED / changed | Patch mode reads classes, moves, fields and the uses of a constant as repository mode does |
| D45 | DECIDED / changed | Open Construct Overload is judged from a nesting count, and Working Memory Overload is not judged |
| D46 | DECIDED / changed | A field is a variable item only where its name says more than its type, and the changed fields of 1 class are 1 item |
| D47 | DECIDED / changed | The same finding on the same data at several boundaries stays several findings |
| D48 | DECIDED / changed | The place list of the decision judge carries the fields the changed decision reads, with a cap |
| D49 | DECIDED / changed | A missing result that every caller replaces with the default is an edge case |
| D50 | DECIDED / changed | The correctness tracks are Prevention and Detection, and the Design track judges relations |
| D51 | DECIDED / changed | A presence check joined with a rule in 1 expression is an unnamed part failure |
| D52 | DECIDED / changed | An item is 1 construct, and each check on it is its own result with its own verdict |
| D53 | DECIDED / no change | An intermediate variable that repeats the call it holds, and a boolean local, are no finding |
| D54 | DECIDED / changed | Leaked Details: a core operation that takes back the core's own output, found by imports |
| D55 | DECIDED / changed | A value that holds a found entry names the entry, never the fact it reports |
| D56 | DECIDED / changed | A module item shows what the change shows where the folder cannot be read, and an item with nothing to show is not scheduled |
| D57 | DECIDED / changed | A folder of mixed kinds that the change added is judged, and a folder name that passes settles only the name |
| D58 | DECIDED / changed | A result holds its item only where its quotes lie in its own lines, and the method judge compares only what a name claims |
| D60 | DECIDED / changed | A read through a named repository call is no prediction failure, and rulings on single eval lines stay with their cases |
| D61 | DECIDED / changed | Names are judged against what they hold, and 1 decision across an entry boundary is found |
| D63 | DECIDED / changed | A returned value takes the context of its name from the method |
| D64 | DECIDED / changed | Copies of a decision in other applications group into 1 item to consider |
| D65 | DECIDED / changed | A filter or a condition whose purpose needs more specific words than the name is a detail |
| D66 | DECIDED / changed | An operation that serves a neighbouring area of the business is an unnamed part |
| D67 | DECIDED / changed | A schema is judged from the schema change alone |
| D71 | DECIDED / changed | The verifier keeps, lowers, combines or rejects |
| D72 | DECIDED / changed | The rule sections of every body, and a type a platform forces into each service |
| D75 | DECIDED / changed | A class gets no decision call from the names of other classes |
| D80 | DECIDED / changed | A widened type that 2 or more operations take gets a parameter relation, with what its added members are carried into |
| D81 | DECIDED / changed | A test name whose condition the Given shows only through a bare code is a prediction failure |
| D83 | DECIDED / changed | The code under review of a test or prevention item shows the bodies of the methods it calls |
| D84 | DECIDED / changed | The lead line of a Design finding names the cognitive failure first |
| D86 | DECIDED / changed | Protect the State on a value holds only where the repository shows a rule |
| D87 | DECIDED / changed | The decision judge asks first whether the changed code decides or only reads the answer |
| D88 | DECIDED / changed | A missing input given the normal answer to its own question is no Fail Fast or Remove Edge Cases finding |
| D91 | DECIDED / changed | The class judge runs at high effort |
| D95 | DECIDED / changed | A boundary judge owns Validate at the Boundary, read on a path from the entry boundary |
| D99 | DECIDED / changed | The module boundary: exposed domain types, adapters, needed ports and 1 implementation |
| D101 | DECIDED / changed | Folder names never decide a module boundary, and a channel folder names its channel |
| D104 | DECIDED / changed | A state field beside fields of some states is excluded illegal states, also without the state type in view |
| D105 | DECIDED / changed | A typed read from an untyped store is no Fail Fast, and the status code of another application is its answer |
| D107 | DECIDED / changed | Every method name starts with a verb, and a name that relates instead of acting is a prediction failure |
| D108 | DECIDED / changed | Infrastructure called inside the domain is a Prediction Failure wherever the repository stands |
| D110 | DECIDED / changed | The steps of a builder are named by their field, by a verb, or by with or from |
| D111 | DECIDED / changed | A defended comment must be short, direct and compressed |
| D113 | DECIDED / changed | Work on a value that lives in a service is a leaked detail of the value |
| D115 | DECIDED / changed | Belonging at the folder, prediction at the file |
| D116 | DECIDED / changed | Each step of a chained call is a part of the method |
| D117 | DECIDED / changed | A call nested as the argument of another step mixes abstraction levels |
| D122 | DECIDED / changed | Findings and things to consider are 2 sections |
| D130 | DECIDED / changed | A piece of the data of a sibling is a detail of that sibling |
| D132 | DECIDED / changed | A type that shares only a few members with another is no copy |
| D135 | DECIDED / no change | The verifier stays on Opus |
| D136 | DECIDED / changed | Words in the judge bodies, and a silent return under a conditional action |
| D138 | DECIDED / changed | A name of data and the home of work on a value force no style |
| D140 | DECIDED / changed | Copies decided again inside 1 application, and covered paths go to the refuter |
| D144 | DECIDED / changed | Exclude Illegal States needs evidence in the code, and a category held in booleans is a simplicity finding |
| D151 | DECIDED / changed | A rule that flags a book example, and the builder step of the book |
| D152 | DECIDED / changed | When a parameter is too broad |
| D154 | OPEN / fix owed | The summary of a finding is 1 short sentence |
| D160 | DECIDED / changed | A method name passes where it equals or encloses the whole its body makes |
| D164 | DECIDED / changed | A finding rests on the cognitive failure, and a type a module exposes is no copy of its domain type |
| D165 | DECIDED / changed | Edge classes may aggregate, and a field that is no part of its record is a belonging question |
| D166 | DECIDED / changed | A missing boundary inside a class is judged from its private members |
| D169 | DECIDED / no change | No module-scale over-extraction check |
| D170 | DECIDED / changed | A constant that holds the single shared object of its own type is no general-word name |
| D171 | DECIDED / changed | Fixed book directions, mapped by the script, replace a fix written by the judge |
| D174 | DECIDED / changed | A conversion that leaves out input it could not read is a prediction failure for the drop |
| D177 | DECIDED / changed | A key matched in several places is 1 decision in many places, and a map inside 1 method is no finding |
| D178 | DECIDED / no change | Types that copy concepts the calling module already has need no new rule |
| D180 | DECIDED / changed | Configuration files are judged as data classes |
| D181.2 | DECIDED / changed | The core of the code-style skill stays small, and the order of work has no test-first exception |
| D181.5 | DECIDED / changed | The conventions file of a language loads by default, and a framework file only where the code uses it |
| D181.7 | DECIDED / changed | The scope of a change is strict, plus the moves the new code needs |
| D181.10 | DECIDED / changed | A subfolder named for a type holds the type too |
| D181.11 | DECIDED / changed | The current time and a random identifier get no narrow rule |
| D181.12 | DECIDED / changed | Test files are named for what they test, in 2 known layouts |
| D181.18 | DECIDED / changed | Each abstraction carries a change kind, and a moved part is judged by what changed |
| D181.19 | DECIDED / changed | Fail Fast is a finding only where someone acts on a wrong result, and the edge is lenient |
| D181.23 | DECIDED / changed | An id of 1 registered entity is an open set, and a code for a kind stays a category |
| D183 | DECIDED / changed | 1 skill `design` replaces the fix-plan skill |
| D184 | OPEN / fix owed | The inputs of the design skill |
| D185 | DECIDED / changed | Each I/O execution states its own failure handling |
| D186 | DECIDED / changed | The scope of the design model is every public name and every named private part |
| D187 | DECIDED / changed | 1 JSON design model; the designer reads named code-style files and the project conventions |
| D188 | DECIDED / changed | A change forecaster agent: domain knowledge first, churn only as support |
| D189 | DECIDED / changed | The loop has no cap by default; a design passes with 0 findings in the change |
| D190 | DECIDED / changed | The cycle check is a script, and the zone order is its direction model |
| D191 | DECIDED / changed | The review judges run on the model; the design judges come from the book |
| D192 | DECIDED / no change | No rule for the lowest level that has all its inputs, and none for an interface that states what belongs in it |
| D195 | DECIDED / changed | The designer is the session, in 2 passes, with a render script |
| D196 | DECIDED / changed | A data-flow check where the model holds the wiring; the writer stops with a named reason |
| D198 | OPEN / fix owed | A depth judge of the design skill, framed by cognitive failures |
| D200 | DECIDED / changed | The loop stops on a finding open 2 rounds in a row; autonomous dispositions are checked by script |
| D210 | DECIDED / changed | The session commits each migration group; a writer never commits |
| D214 | DECIDED / changed | Autonomous answers take the recommendation; a new output is a design decision |
| D220 | DECIDED / changed | The migration script orders the steps and reports an order that cannot build |
| D229 | DECIDED / changed | A modified class is listed whole; its existing defects are fixed in a group of their own or left with a reason |
| D232 | DECIDED / changed | Depth only for 2 answers today or a second answer the roadmap names |
| D249 | DECIDED / changed | The commit gate no longer asks on a new tracked path |
| D251 | DECIDED / changed | The round script records each round and prints when the loop stops |
| D265 | DECIDED / changed | The judge Type per Variant ships as it is |
| D266 | DECIDED / changed | The pinned forecaster and writer agents ship |
| D268 | DECIDED / changed | The design skill ends at the plan |
| D269 | DECIDED / changed | A changed public member updates its readers in the group of the change |
| D273 | DECIDED / changed | The review and fix loop: a finding key by script, a decided input, and conditions |
| D277 | DECIDED / changed | A method name that ends in a preposition is a prediction failure, also where it starts with a verb |
| D280 | DECIDED / changed | 1 list of end words serves the method judge, the script and the code-style skill |
| D281 | DECIDED / changed | A rename that only appends the noun of the parameter adds no meaning |
| D282 | OPEN / fix owed | 4 forms of a test and a log write that the book does not decide |
| D284 | DECIDED / changed | A wording with no measured effect may ship where it makes the skill more coherent with the book |
| D288 | DECIDED / changed | The class judge judges an interface as the class it is split from |
| D292 | DECIDED / changed | Findings name only names that stand in the code or the rule |
| D293 | OPEN / fix owed | Rulings on renames, libraries, work-class words, collection holders, name pairs, schema names, shared folders and test injection |
| D299 | DECIDED / changed | Every judge runs on Sonnet |
| D301 | DECIDED / changed | An owner may carry its values as its body; 2 design checks recheck an owner without its values and a repeated table |
| D304 | DECIDED / no change | No build wrapper binary in the public tree |
| D305 | DECIDED / changed | The class key of a removed test stays and stays required |
| D311 | OPEN / fix owed | The writers build after the last group by default, and that build only compiles where it would run every test |
| D312 | DECIDED / changed | What makes a type a domain object |
| D314 | DECIDED / changed | A module finding is on the change by what the change touched in its place |
| D319 | DECIDED / changed | Judges join shape runs one at a time; a partial rename and a class left with no caller are recheck cases; a writer keeps an honest business act name |
| D320 | DECIDED / no change | A check of 1 status value beside a closed switch stands until a second value of its kind exists |
| D321 | DECIDED / changed | A consistency check keeps the book, the skills and the rules of a project from pulling code in opposite directions |
| D323 | DECIDED / changed | A check at the entry and a check of the stored object are 2 owners, and a project convention can take the place of a narrow rule |
| D335 | OPEN / fix owed | The review judges move to a split by natural question, Sonnet first |
| D338 | DECIDED / changed | An item that the code itself answers is never a question to the author |
| D339 | DECIDED / changed | A check that several domain objects need is owned by a validator that takes the domain object |
| D340 | DECIDED / changed | A shape item on unchanged code in a later plan is checked and finished, never blocking |
| D348 | DECIDED / changed | The main session may delete any branch except main |
| D354 | DECIDED / changed | The team setup lives in this public repository, with no companion repository |
| D355 | DECIDED / changed | The maintainer settings are JSON files |
| D360 | DECIDED / changed | Project folders under .workspace/projects/ register a project |
| D367 | DECIDED / changed | Only bmad-core-tools and bmad-method are installed from BMad |
| D368 | DECIDED / changed | The decisions record uses the decisions format of the book plugin |
| D369 | DECIDED / changed | A decider rules on each day-to-day question, and every ruling is logged in the same turn |
| D370 | DECIDED / changed | The reader of the decisions format is copied into the laminar tooling |
| D371 | DECIDED / changed | The old maintainer tooling stays frozen locally until the cut-over lands, with no compatibility export |
| D372 | DECIDED / changed | The layout of the maintainer skills |
| D373 | DECIDED / changed | What the checklist and the hooks cover |
| D374 | OPEN / fix owed | The cut-over is checked by command |
| D377 | OPEN / fix owed | A pull request lands its commits on main as they stand |
| D378 | DECIDED / changed | The checks over the newly published text |
| D383 | DECIDED / changed | A real change keeps its code, and only the words of the project's word list are replaced |
| D386 | DECIDED / changed | The excluded-content check subtracts public text |
| DL-6 | DECIDED / changed | The kind of a new type: domain object, carrier, work or support, in that order |
| DL-8 | DECIDED / changed | A decided finding whose lines changed since the decision is shown apart |
| DL-11 | DECIDED / changed | The answer of 1 call is a carrier named after that call, with no fixed ending word |
| DL-13 | DECIDED / changed | The design starts with the abstractions; variants and value words |
| DL-14 | DECIDED / changed | A part of a domain object stands with its whole, and Facade is a word of the industry |
| DL-15 | DECIDED / changed | A name word comes from the industry, the language and the framework, and a project fixes its own |
| DL-18 | DECIDED / changed | A class that holds a collection and looks 1 up is work, not a domain object |
| DL-22 | DECIDED / changed | A domain object holds the checks of its own state, and a rule about 2 domain objects has 2 homes |
| DL-32 | DECIDED / changed | A boundary takes the known form of the framework, then of the language, then of the Gang of Four |
| DL-41 | DECIDED / changed | A type for 1 value is made only where it hides a decision about that value |
| DL-42 | DECIDED / changed | A named empty case on a type is fine, and a found-or-missing type as the answer of an operation is not |
| DL-43 | DECIDED / changed | A set of strategies is collected by the framework and run by the class of work |
| DL-45 | DECIDED / changed | A domain object does not build another stored domain object |
| DL-54 | DECIDED / changed | Test substitutes, names of keyed collections, names that join actions, and no default ceiling |
| DL-56 | DECIDED / changed | Totals is no accepted plural type name |
| DL-57 | DECIDED / changed | A converter with a convert method and a mapper both pass |
| DL-58 | DECIDED / changed | A decider rules in the maintainer's place, and a test class may take its beans by field injection |
| DL-62 | DECIDED / no change | A bare flag of a side effect beside a whole object in a result type stays a class finding |
| DL-65 | DECIDED / changed | The goal of the one-shot work and the release minimum |
| DL-66 | DECIDED / changed | A fault that stood before the change stays outside the change |
| DL-69 | DECIDED / changed | The name of a business act need not list the effects that everyone expects of it |
| DL-75 | DECIDED / changed | No static import in production code, and a test may import its assertions statically |
| D403 | DECIDED / changed | The team uses BMad and everything it provides, and keeps its defaults |
| D407 | DECIDED / changed | The fixes of the 0.80.0 compare, ranked by the kind of check that proves each |
| D408 | DECIDED / changed | The book lives in its own repository of flat markdown files, and the glossary slice is tracked here |
| D410 | DECIDED / changed | The measurement set of a project stays outside the repository until the checks skip it |
| D411 | DECIDED / changed | The maintainer skills are renamed in their folders and every reference, with no laminar- prefix |
| D413 | DECIDED / changed | The decisions record keeps the rule, its reason and the idea it rejects, under caps that a script enforces |
| D414 | DECIDED / changed | AGENTS.md keeps only what every session needs and no hook enforces |
| D418 | DECIDED / changed | The instructions of the repository stand in AGENTS.md alone |
| D419 | DECIDED / changed | A match of the excluded-content check is fixed at its source |
| D420 | DECIDED / changed | A push to main and every force push stay blocked for every session |
| D421 | DECIDED / changed | A code owner file names the maintainer as the required reviewer of every file |
| D422 | DECIDED / changed | Tickets come from GitHub Issues into the BMad backlog, 1 way |
| D423 | DECIDED / changed | The published record is the decisions record and its archive |
| D424 | DECIDED / changed | The temporary folder of a subagent stands outside every git working tree, and a rework note goes into the ticket |
| D425 | DECIDED / changed | A comment stays only for domain knowledge from outside the code or the reason of a deliberate sacrifice |

## Dropped ids

D3, D22, D27, D28, D29, D34, D36, D59, D69, D74, D92, D93, D98, D106, D112, D114, D121, D123, D124, D125, D126, D128, D131, D134, D137, D139, D142, D146, D147, D149, D153, D163, D168, D176, D181.21, D181.33, D181.35, D181.36, D181.37, D181.38, D181.39, D181.40, D181.41, D181.44, D181.45, D181.47, D193, D194, D202, D203, D205, D206, D211, D217, D218, D219, D221, D230, D234, D235, D236, D239, D240, D242, D244, D247, D248, D252, D254, D257, D258, D259, D260, D261, D262, D263, D267, D271, D272, D276, D279, D285, D286, D289, D290, D291, D295, D296, D297, D300, D302, D308, D309, D310, D315, D317, D318, D322, D324, D325, D326, D327, D328, D329, D330, D331, D332, D334, D341, D342, D343, D344, D345, D346, D349, D350, D351, D352, D362, D364, D365, D379, D381, D405, DL-1, DL-3, DL-4, DL-10, DL-16, DL-17, DL-21, DL-24, DL-25, DL-26, DL-27, DL-29, DL-31, DL-33, DL-35, DL-40, DL-47, DLW-47, DL-48, DLW-48, DLW-49, DL-49, DL-51, DL-52, DL-53, DL-55, DL-59, DL-60, DL-61, DL-64, DL-71, DL-72, DL-73, DL-76, DL-77, DL-78, DL-79, DL-80

## Details

## D9 The review states 2 limits: no speed claims and no logic errors

- **Status:** DECIDED / changed
- **Idea:** A review silent on slow code or a wrong formula reads as a pass.
- **Decision:** The review says it judges waste, not speed, and finds no logic errors. A performance finding names only data movement that a known alternative avoids, never an algorithm that looks slow.
- **Why:** The book rules out judging speed from the source, and a wrong formula reads like a right one; silence must not read as a pass.
- **Decided:** 2026-09-10
- **Refs:** plugins/laminar/skills/review/SKILL.md
- **Keywords:** review: methods and classes, logic error, waste, limits of the review

---
## D10 A finding reasons from a cognitive failure, never from a pattern

- **Status:** DECIDED / changed
- **Idea:** Flag a method that appends to its caller's collection, same-shaped siblings as a missing strategy split, or a breach of a named pattern.
- **Decision:** A finding names the cognitive failure at a quoted line and says what is wrong, why, and the fixed direction in the words of the book; a pattern name may stand only as the name of the fix. A method named for its append that writes into a collection its caller holds is no finding. Same-shaped siblings under 1 name are parts, and a split into a contract with implementations is neither reported nor asked; a routing value each sibling tests again is 1 decision in many places (D11).
- **Why:** A check framed by a principle reports shapes that cost the reader nothing, and a strategy split rests on change the code does not show.
- **Decided:** 2026-09-10
- **Refs:** plugins/laminar/skills/review/reference.md
- **Keywords:** review pipeline and output, principle, output parameter, siblings

---
## D11 A decision tested in 2 or more places is 1 decision in many places, also inside 1 type

- **Status:** DECIDED / changed
- **Idea:** The same routing on 1 value in 2 places of 1 type, or a rule several siblings each check again, is not a copy.
- **Decision:** The same routing on 1 value in 2 conditionals, or a limit that several siblings each check again on the same value, is 1 decision in many places, also inside 1 type or file; 2 places are enough, and siblings that only share a shape are no finding. Before reporting, the judge states in 1 sentence what every place decides; with no such sentence the places only look alike. The direction names 1 home and does not choose among valid homes, and each direction names every way out (D171). An existing place that decides the same business rule is a second owner whether or not anything calls it.
- **Why:** A developer who changes 1 conditional has no signal that the other place exists.
- **Decided:** 2026-09-10
- **Refs:** plugins/laminar/agents/review/simplicity/judge-decision.md
- **Keywords:** review: decisions and copies, incomplete mental model, routing, siblings

---
## D14 A finding on a boundary never stops the checks inside it

- **Status:** DECIDED / changed
- **Idea:** Where an abstraction is wrong as a whole, skip the checks of what sits inside it.
- **Decision:** A finding on an abstraction never stops the review: every check of every abstraction inside it still runs, and nothing inside is dropped or ranked because of the outer finding.
- **Why:** A mechanical split keeps every inner defect, and the questions that find the first failure also find any new failure of the fix.
- **Decided:** 2026-09-10
- **Refs:** plugins/laminar/skills/review/SKILL.md
- **Keywords:** review: methods and classes, stage, inner defects, mechanical split

---
## D15 A name is judged with its outer name, and a value name fits only a read of the object's own data

- **Status:** DECIDED / changed
- **Idea:** Judge a method name alone, and let a value name pass over a method that reaches outside its object.
- **Decision:** A method name is judged with the name of the class or variable it is called on. A value name fits only a method that returns 1 field of a data-only type with no input; every other method starts with a verb (D107). A calculation over the fields of a type that only names a collection it holds is a belonging question, and the direction is a home whose name predicts it, a service or a richer type, without requiring either.
- **Why:** Whether a name predicts behavior depends on the combination, and a value name predicts a field.
- **Decided:** 2026-09-10
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review: correctness and tests, review: names and values, pair, action name

---
## D16 A name of a value carries its purpose and its kind, and a key alone never suffices

- **Status:** DECIDED / changed
- **Idea:** A value named by its key alone, or by a bare plural of its kind.
- **Decision:** Every named value, from a loop parameter to a configuration key, names its purpose first and ends with its kind; the outer name, type, method or parent key may supply the purpose, and the judge quotes it. A keyed collection names what the values are, then the key, and ends in map, also where a method returns it; a list may be a plural or end in list. The key may be left out only where a framework injects the values by it (D107, D181.10).
- **Why:** Without the kind the reader cannot tell a count from a threshold, or a key from the value it finds, and a key-only name predicts the index, not the values.
- **Decided:** 2026-09-10
- **Refs:** plugins/laminar/agents/review/simplicity/judge-variable.md
- **Keywords:** review: names and values, review: decisions and copies, keyed value, map
- **Merged:** D181.8

---
## D19 A work marker in production code is a finding unless it carries a ticket reference

- **Status:** DECIDED / changed
- **Idea:** A TODO or FIXME comment is noise, or a finding in every case.
- **Decision:** A TODO, a FIXME or any note of work left undone in production code is a finding, with the direction to move the work into the tracking system; a note with a ticket reference is no finding. A comment that records the reason for a deviation is a reason, whatever word it starts with.
- **Why:** Incomplete work belongs in a tracker, and a recorded reason for a sacrifice is knowledge that no name or structure can express.
- **Decided:** 2026-09-10
- **Refs:** plugins/laminar/agents/review/simplicity/judge-comment.md
- **Keywords:** review pipeline and output, TODO, FIXME, comment

---
## D20 A missing blank line is a finding only where every line is already a part

- **Status:** DECIDED / changed
- **Idea:** A body whose groups of lines run together needs blank lines.
- **Decision:** The unnamed part question runs first: where a group of lines is a detail of a part the name never states, the fix is extraction and no blank-line finding stands beside it. Only where every line is already a part and the groups run together is the missing separation a compression failure.
- **Why:** Visual separation helps once every line is a part; before that the fix is a named boundary.
- **Decided:** 2026-09-10
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review pipeline and output, visual separation, compression failure, unnamed part failure

---
## D21 The review carries no count that the book does not grade

- **Status:** DECIDED / changed
- **Idea:** A count of files, folders or items could be the reason for a finding.
- **Decision:** The review uses only the counts the book states, such as more than 12 files at a flat root, and these stand only as a fact beside a child that does not belong. A count is a place to start reading, never the reason for a finding; the count a shape needs to exist, such as 2 places for a repetition, may stand in a condition. Judging a small folder against the layout of its sibling modules is withdrawn (D57).
- **Why:** A number the book does not grade is the taste of its writer, and a differing layout can be a migration or on purpose.
- **Decided:** 2026-09-10
- **Refs:** plugins/laminar/agents/review/simplicity/judge-module.md
- **Keywords:** review: modules and boundaries, flat root, novel folders, sibling layout

---
## D23 A deployable that reads the table of another deployable is a finding; parallel collections are not

- **Status:** OPEN / fix owed
- **Idea:** Parallel collections read by 1 index, and a deployable that reads the table another deployable owns, as findings.
- **Decision:** Parallel collections read by 1 index are no finding of their own. A deployable that reads a table another deployable owns is an Incomplete Mental Model at system scale; the finding says whether the repository holds an enforcement, such as an architecture test, and its direction names the owner's contract and that enforcement; a table declared a shared contract is no finding. Owed: no shipped judge reads such a table.
- **Why:** A table another deployable owns is the hidden implementation of a service, so a change to it gives the other deployable no signal.
- **Decided:** 2026-09-10
- **Keywords:** review: modules and boundaries, shared database, enforcement, system scale

---
## D24 An untyped bag is a finding by default, and an unchecked cast out of it is a correctness finding

- **Status:** DECIDED / changed
- **Idea:** A parameter typed as an untyped map or bag, and a cast of a value read from it.
- **Decision:** A parameter typed as an untyped map or bag is a prediction failure, because the caller cannot predict the keys; the exception is a value that cannot be typed, such as a generic contract or a store, which the finding quotes. A cast of a value read from such a store with no check is a Remove Edge Cases or Fail Fast finding whose direction is 1 owner that checks the type and gives callers a normal result. A keyed collection read by its key is a typed value, and D16 governs its name. The unchecked cast is 1 finding, the missing decision on a missing or wrong-typed value, which the verifier may combine with its other check.
- **Why:** The signature hides what the method needs, and code that crashes on a wrong-typed value breaks a shared expectation.
- **Decided:** 2026-09-10
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review pipeline and output, untyped map, attribute bag, session store

---
## D26 An abstraction with 1 implementation is never reported

- **Status:** DECIDED / changed
- **Idea:** Report a contract, factory or extension point with 1 implementation as needless depth, or ask whether variation is expected.
- **Decision:** The review never reports an interface, factory or extension point for having 1 implementation, product or case, asks no question about expected variation, and does not judge an event bus. 1 abstract base for the variants of 1 shape is fine where it extends no other project class, every subclass is final and none overrides a concrete method; a base whose subclasses override concrete methods, or a chain of 2 or more bases, stays under the rule. Weighing expected change belongs to the design skill.
- **Why:** The book's module layout gives each offered or needed thing 1 interface and 1 implementation, and a roadmap is not in the code; a flat base with final variants causes none of the failures of deep hierarchies.
- **Decided:** 2026-09-10
- **Refs:** plugins/laminar/agents/review/simplicity/judge-module.md
- **Keywords:** review: modules and boundaries, factory, extension point, event bus
- **Merged:** D181.26

---
## D30 A test written in the Given-When-Then shape is read block by block against its name

- **Status:** DECIDED / changed
- **Idea:** A test gets the same checks as any method, or must always follow Given-When-Then.
- **Decision:** A test whose phases are named given, when and then, by comments or step calls, is judged block by block: each phase is the reference of its block, every line is a part of it, and the test name predicts each block; blank lines or arrange, act and assert do not count. Any other test is judged by single level of abstraction with its name as the reference, so the shape is never forced. A missing or broken phase is a compression failure, and those of 1 test class fold into 1 entry. A setup that grows with each test points at the production code, not at the test.
- **Why:** A test that drifts from its schema loses it, and a schema forced on a test that does not use it reports a style.
- **Decided:** 2026-09-17
- **Refs:** plugins/laminar/agents/review/correctness/judge-simplicity-test-method.md
- **Keywords:** review: correctness and tests, test method, phase comment, compression failure
- **Merged:** D100

---
## D32 The class-scale split patterns are a direction, not a detector

- **Status:** DECIDED / changed
- **Idea:** Split a class whose name and public members pass by the 3 grouping patterns.
- **Decision:** The 3 patterns, methods that change together, methods that share parameters the others never use, and methods that use a different set of objects, run only after a class fails prediction or belonging, to say how it splits and which group goes behind which new name. A class whose name and public members pass is never regrouped by them, and no count runs at class scale (D45).
- **Why:** The patterns tell where a boundary goes once the name fails, and a class that predicts its members holds no failure.
- **Decided:** 2026-09-21
- **Refs:** plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** review pipeline and output, member groups, change together, belonging

---
## D33 Confidence has 3 levels, and the quoted fact is a gate

- **Status:** DECIDED / changed
- **Idea:** 1 PLAUSIBLE verdict serves a fact that could not be read and a cost that could not be shown.
- **Decision:** A possible finding that cannot quote every place it names is dropped; the quoted fact is a gate and never a level. Confidence grades only the claimed cost: high where every place is quoted and the path is visible, moderate where 1 part of the path sits in unopened code, low where the cost holds only under a state the repository does not hold, and a level below high names what confirms it. SARIF carries the word at a fixed rank of 0.9, 0.6 and 0.3; there is no severity and no score. The verifier never raises a confidence (D71).
- **Why:** A number stated by a model is no measurement, and a reader needs to know how sure the review is and what would confirm it.
- **Decided:** 2026-09-21
- **Refs:** plugins/laminar/skills/review/reference.md
- **Keywords:** review pipeline and output, high, moderate, low

---
## D37 The belonging walk of a method or a class stops at the first operation that does not belong

- **Status:** DECIDED / changed
- **Idea:** Write a belonging answer for every operation of a body, also after the first detail.
- **Decision:** The method judge and the class judge read the operations in running order, write 1 answer each and stop at the first one that does not belong, and the direction names the missing part it is a detail of; a body whose every operation belongs is read whole. The module judge answers every child and does not stop, because its deliverable is the full list.
- **Why:** 1 named part is the whole fix of 1 call, so every later answer is paid for and never read.
- **Decided:** 2026-09-23
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review: methods and classes, stop at first detail, operations, belongingAnswers

---
## D38 A nested class used by its name alone is flagged, and the judge decides

- **Status:** DECIDED / changed
- **Idea:** The class judge raises a nested class used by its name alone in some runs and skips it in others.
- **Decision:** The extract step sets the fact nestedUsedBare, with the outer name, on a class declared inside another type and used by its name alone from outside; the class judge starts from it and asks whether the name alone says the kind of thing the outer name gives. The fact is never a finding by itself, and qualified uses and uses inside the outer type set none.
- **Why:** The outer name gives context to the inner one, and a judge that never asks decides by chance.
- **Decided:** 2026-09-23
- **Refs:** plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** review pipeline and output, nestedUsedBare, outer name, prediction failure

---
## D39 Name length is no rule

- **Status:** DECIDED / changed
- **Idea:** A count of letters or words in a name as a finding.
- **Decision:** Name length is no rule of the review, and the variable judge says nothing about it.
- **Why:** The book has no sentence on name length, and the prediction rule gives a length complaint no standard.
- **Decided:** 2026-09-24
- **Refs:** plugins/laminar/agents/review/simplicity/judge-variable.md
- **Keywords:** review: names and values, variable judge

---
## D40 A test finding caused by a bad name outside the change is not forbidden

- **Status:** DECIDED / no change
- **Idea:** Forbid a prediction failure on a test whose real cause is a bad name in base code outside the change.
- **Decision:** Such a finding is allowed: it is a real symptom, seen where the judge can see it. A builder method named after its field stays under the builder rule (D110) and gets no extra convention.
- **Why:** Base code outside the change is never judged, so the changed test is the only place the failure can show.
- **Decided:** 2026-09-24
- **Keywords:** review: correctness and tests, symptom

---
## D42 A literal whose line does not state its meaning is the finding, and the fix has 2 equal forms

- **Status:** DECIDED / changed
- **Idea:** A constant used in 1 business rule is noise, or every literal needs a constant.
- **Decision:** The finding is a literal whose line does not state what it is measured against, raised at the line that uses it; 2 fixes are equal, a name for the value it is compared with, or a named constant, and neither the count of uses nor an existing constant decides. A literal is no finding where its line names the quantity with its unit and, for a count from a moment, the event it counts from, which is what happened to a thing (created, paid), never the thing. Where the same literal stands in a second place as the same rule it is 1 decision in 2 places; otherwise a constant whose name says no more than its literal is noise, unless the name states the business purpose and ends with its kind (D323). The same input check on a frontend and a backend is a copy kept on purpose, a question to the author (D64); a frontend that decides a business rule its backend owns is a leaked detail raised by the entry boundary judge.
- **Why:** A bare number tells the reader nothing about what it controls, and only the author knows whether 2 applications must agree.
- **Decided:** 2026-09-25
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review pipeline and output, constant, magic number, measured against
- **Merged:** D68, D173

---
## D43 4 prevention rules come back to the review, and 1 stays out

- **Status:** DECIDED / changed
- **Idea:** 5 rules on the design of types that the review had dropped.
- **Decision:** 4 rules stand in the prevention judge. A case added to a closed set that reaches a site naming 2 or more other cases through a fallback giving it the behavior of 1 of them is Exclude Illegal States; a fallback that rejects the case, or is right for every case, is no finding. A state held as a string or number is Exclude Illegal States where the repository shows the fixed values. An object with rules for its state that hands out a mutable field is Protect the State. An unchecked cast of a value from an untyped store is Remove Edge Cases (D24). The 5th stays out: a caller using a value as present behind a contract that allows absence is a logic error at the call site.
- **Why:** Each of the 4 rests on a sentence of the book or the shared expectation that code does not crash on bad input; the 5th names a logic error.
- **Decided:** 2026-09-25
- **Refs:** plugins/laminar/agents/review/correctness/judge-prevention.md
- **Keywords:** review: methods and classes, fallback, new case, state as string

---
## D44 Patch mode reads classes, moves, fields and the uses of a constant as repository mode does

- **Status:** DECIDED / changed
- **Idea:** A review of a patch gives other items than a review of the same change in a repository.
- **Decision:** In patch mode the class of a changed line is the one the hunk heads or a class header show, else the file name; a patch with no rename follows git, a removed and a created file sharing at least half the bytes of the larger are a move. A field, constant, property or record component that the change adds or whose declaring line it alters is a variable item (D46 decides which), and a constant over a literal carries the lines that use it, the changed ones first, at most 12.
- **Why:** The same change must give the same items in any form, and the naming rules reach a field only where it is an item.
- **Decided:** 2026-09-25
- **Refs:** plugins/laminar/skills/review/scripts/code/inputs/change/MovedFiles.mjs
- **Keywords:** review pipeline and output, move, rename, field item

---
## D45 Open Construct Overload is judged from a nesting count, and Working Memory Overload is not judged

- **Status:** DECIDED / changed
- **Idea:** Which counts the review may use to decide a finding.
- **Decision:** The method judge answers Open Construct Overload on a production method whose nesting passes 3 open constructs; the 4th is the failure, and the finding names the constructs held at the deepest line, never the number. Only this nesting count may decide that a check runs. Memory items, parameters and dependencies are never counted, and Working Memory Overload is not judged; a body with too many items is an unnamed part failure where its items group into parts the name never names.
- **Why:** Whether a reader can hold the items depends on how the reader compresses them, so no count computes it, while nested open constructs are held open by every reader.
- **Decided:** 2026-09-25
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review pipeline and output, S6, S3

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
- **Decision:** Where a change carries the same data across layers, a finding on it at each boundary is a finding of its own; the merge joins possible findings by abstraction and by the rules of D52, never by the name of the data.
- **Why:** Each boundary is its own abstraction with its own fix, and 1 grouped finding hides the places a fix must reach.
- **Decided:** 2026-09-25
- **Refs:** plugins/laminar/skills/review/scripts/review/merge/draft/FixGroup.mjs
- **Keywords:** review pipeline and output, merge, grouping, boundary

---
## D48 The place list of the decision judge carries the fields the changed decision reads, with a cap

- **Status:** DECIDED / changed
- **Idea:** A second decision on the same field in another file or language never reaches the decision judge when places are found only by name stems, literals and windows.
- **Decision:** The values that the changed decision lines read enter the place list under the head Identifier, 1 group per value: the lines outside test code, in any language family, that read the same value after a dot in a condition or comparison. Each value has a line cap, the groups a total cap, and a value that very many places decide on is left out as too common; these groups schedule the decision judge on their own. The searches by stems, literals and windows have a cap per abstraction, closest names first.
- **Why:** A field name is the 1 key that crosses a language boundary unchanged, and without a cap the place lists grow with the square of the files until a reader fails.
- **Decided:** 2026-09-25
- **Refs:** plugins/laminar/skills/review/scripts/review/prepare/abstractions/walks/decisions/SameDecisionWalk.mjs
- **Keywords:** review: decisions and copies, Identifier group, field read, language boundary

---
## D49 A missing result that every caller replaces with the default is an edge case

- **Status:** DECIDED / changed
- **Idea:** A missing result that every caller replaces with the normal answer is no edge case.
- **Decision:** An operation that reports a missing result, where every caller replaces it with a default equal to what its normal path builds from the same input, is a Remove Edge Cases finding. The merge reads a check id followed by its name as the id, files a finding again under the check its decision names where its call answered that check, and drops only a finding for a check its call did not answer.
- **Why:** The book says a default removes the exception, and a finding is lost when a judge names the right failure under a wrong id.
- **Decided:** 2026-09-28
- **Refs:** plugins/laminar/agents/review/correctness/judge-prevention.md
- **Keywords:** review: correctness and tests, Remove Edge Cases, check id, filing

---
## D50 The correctness tracks are Prevention and Detection, and the Design track judges relations

- **Status:** DECIDED / changed
- **Idea:** Where checks that read 2 or more abstractions together belong.
- **Decision:** The prevention checks are Correctness · Prevention (CP1, CP3 to CP7), the test checks Correctness · Detection (CD2, CD4 to CD7). The Design track, prefix D, judges relations of 2 or more abstractions, never 1: a chain group of called methods, a parameter type with the operations that take it, a core operation with its neighbours. A chain is judged only where a called method has every caller inside it, and stops at an outside caller or 3 steps down. A Design finding proposes a merge or a split only where the code shows the parts, never chooses the form, and asks the author where the reason is not in the code. Relations are built in repository mode only.
- **Why:** A relation is a unit of its own in the book that a judge of 1 abstraction cannot see, and the form of a merge or a split rests on reasons the code often does not show.
- **Decided:** 2026-09-29
- **Refs:** plugins/laminar/skills/review/reference.md
- **Keywords:** review pipeline and output, relation, check ids, chain group

---
## D51 A presence check joined with a rule in 1 expression is an unnamed part failure

- **Status:** DECIDED / changed
- **Idea:** A check that a value is present, joined with the rule the name describes in 1 expression, passes as part of that rule.
- **Decision:** A presence check joined in 1 expression with the rule the name describes is a detail of the data being complete, not part of that rule: an unnamed part failure. The judge counts each condition of a joined expression as its own operation. A guard at the start of a method that returns early and holds presence checks alone is no item; an item resting only on a presence check joined to a rule in such a guard is a question to the author, and a joined expression a method returns is no guard. The direction is a guard for each check, or each data read and check behind a small name.
- **Why:** The book asks what each check is for, and a presence check is for complete data, not for the rule the name describes.
- **Decided:** 2026-09-29
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review: correctness and tests, guard, joined condition
- **Merged:** D103

---
## D52 An item is 1 construct, and each check on it is its own result with its own verdict

- **Status:** DECIDED / changed
- **Idea:** A second check on the same method hides behind the first in the report.
- **Decision:** An item is 1 construct on 1 track, and each check on it is its own result with its own summary, direction, confidence, places and verdict of the second read; an item with 2 or more checks prints every lead line first, then the sub-points per check. A verdict is keyed by item and check, a doubt about 1 check never carries to another, and the item stays while any check is kept or lowered. The same check found on 2 constructs joins as 1 result with the other place under Also in.
- **Why:** A found failure must stay visible beside another failure of the same construct, and 1 verdict per item would drop a good check with a bad one.
- **Decided:** 2026-09-29
- **Refs:** plugins/laminar/skills/review/scripts/review/merge/draft/FixGroup.mjs
- **Keywords:** review pipeline and output, join, Also in, report

---
## D53 An intermediate variable that repeats the call it holds, and a boolean local, are no finding

- **Status:** DECIDED / no change
- **Idea:** Inline a local whose name repeats its getter, or demand one of the 2 names for a boolean local.
- **Decision:** A local whose name repeats the getter it is read from is no finding, because its name predicts what it holds; it is named only in the direction of another finding whose fix leaves it no reason to exist, and a convention on it would need its own eval case. A boolean local named for its condition or for its use, both forms stand, and a rule demanding one over the other is wrong.
- **Why:** The only rule of the book at variable scale is that the name predicts what the variable holds, and a rule may judge what a name predicts, never which style the writer chose.
- **Decided:** 2026-09-29
- **Keywords:** review pipeline and output, local, getter, inline
- **Merged:** D336

---
## D54 Leaked Details: a core operation that takes back the core's own output, found by imports

- **Status:** DECIDED / changed
- **Idea:** A core operation that takes back, in pieces a caller made, the output the core produced holds the caller's mechanism.
- **Decision:** Such an operation is the Design check Leaked Details, with the core found from the imports and never from folder names. The unit is a core operation that the change created or changed and that code outside the core calls, read with up to 3 neighbours of the same core. The name alone never decides, because an aggregation of data the core fetches is business logic.
- **Why:** The reader of the core must know a mechanism of its caller, so the core operation's name hides a detail of another abstraction.
- **Decided:** 2026-09-29
- **Refs:** plugins/laminar/skills/review/reference.md
- **Keywords:** review pipeline and output, caller mechanism, Design track, D3

---
## D55 A value that holds a found entry names the entry, never the fact it reports

- **Status:** DECIDED / changed
- **Idea:** Name a value that holds a found entry after the fact the entry reports.
- **Decision:** A value that holds an element found among other elements, or the answer whether one is present, names the kind of that element and its type, never only the fact it reports. This is a convention of the variable judge, derived from the book rule that a name states purpose first and ends with the kind.
- **Why:** The element only says that something happened, so a name built on the fact predicts a state the code does not hold.
- **Decided:** 2026-09-29
- **Refs:** plugins/laminar/agents/review/simplicity/judge-variable.md
- **Keywords:** review: methods and classes, boolean name, element kind, naming

---
## D56 A module item shows what the change shows where the folder cannot be read, and an item with nothing to show is not scheduled

- **Status:** DECIDED / changed
- **Idea:** Where a folder cannot be read, a module item holds nothing and the module judge has nothing to judge.
- **Decision:** Where the listing of a folder cannot be read, the file list of the module item holds the children the change shows after it is applied, labelled file list: from the change only, and the module judge never says a child the list does not show is missing. Where the slice of an abstraction holds nothing to show, no judge that reads only the slice is scheduled, and the review lists it as not scheduled with its reason.
- **Why:** A judge with no input cannot judge, and a judge with partial input must know it, or it reports a missing child as a defect.
- **Decided:** 2026-09-30
- **Refs:** plugins/laminar/agents/review/simplicity/judge-module.md
- **Keywords:** review: modules and boundaries, file list, patch mode, from the change only

---
## D57 A folder of mixed kinds that the change added is judged, and a folder name that passes settles only the name

- **Status:** DECIDED / changed
- **Idea:** Files of 2 or more parts can sit as peers in 1 folder, and a folder name that passes could clear its contents.
- **Decision:** Files of code from 2 or more of the 3 parts every application has, what uses it, the work and what it needs, or business logic beside the domain objects it works on, that stand as peers in 1 folder with no subfolder or name saying which part each is, are an Unnamed Part Failure, only where the change added those files and never for a folder of 1 kind. A folder name that passes settles only the name; the files are still judged, and a layout that differs from sibling modules is no finding on that ground. A finding on a folder whose contents stop being parts of its name sits on that folder, never on the new child. A subfolder the change created whose name names a narrower part of what the parent describes is that part named, and its answer is yes; it is a finding only as another place, a part beside or above what the parent describes, or a detail of a part a sibling subfolder already names.
- **Why:** The book's own internal folder mixes transport, business and persistence code with nothing naming each file's part, and every folder introduces a new abstraction level hidden behind its name.
- **Decided:** 2026-09-30
- **Refs:** plugins/laminar/agents/review/simplicity/judge-module.md
- **Keywords:** review: modules and boundaries, 3 parts, peers, schema
- **Merged:** D78, D283, D70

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
## D60 A read through a named repository call is no prediction failure, and rulings on single eval lines stay with their cases

- **Status:** DECIDED / changed
- **Idea:** A method whose name does not say it reads a repository is a prediction failure.
- **Decision:** Under a verb name, a read of the inputs of the result through a named call to a repository, service or store is no prediction failure, because a name predicts what a method does, not that it is pure; a changed state or hidden effect stays one. The same holds for value names, except on a class that only carries data, where a getter is expected to do nothing but return its field. A finding that only restates another expected finding of the same construct is neither expected nor forbidden. Rulings on single lines of an eval case stand in the expected and forbidden lines of that case and are no general rule.
- **Why:** Prediction does not mean a method uses nothing outside itself, and a rule built from 1 eval line tunes the review to that case.
- **Decided:** 2026-09-30
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** eval method and measurement policy, pure function, eval case, expected line
- **Merged:** D62

---
## D61 Names are judged against what they hold, and 1 decision across an entry boundary is found

- **Status:** DECIDED / changed
- **Idea:** A judge skips a name when its schema asks for a prediction only inside a finding, and a decision a calling application takes again is never seen.
- **Decision:** The variable judge writes 1 prediction per value whether or not it finds anything. An abbreviated name, or one built on a general word, is a Prediction Failure on its own, unless it is the usual word of the domain (id, URL), i or j as a loop index, or a word naming 1 particular part of what the outer name names. The class judge answers belonging from what a field holds, never by restating its name. A judge reads the entry boundaries a change creates or changes, such as a schema field or endpoint, with their callers in other applications of the repository, and raises Incomplete Mental Model where a caller decides again what the producer decides, and Exclude Illegal States where a caller compares free text with fixed values; the direction is 1 owner on the producing side. A word that the declared type or the filling call names is no general word in a variable name.
- **Why:** A check that writes no prediction never runs, and a rule decided again across an entry boundary has 2 homes that give no signal of each other.
- **Decided:** 2026-09-30
- **Refs:** plugins/laminar/agents/review/simplicity/judge-variable.md
- **Keywords:** review: methods and classes, abbreviated name, general word, loop index

---
## D63 A returned value takes the context of its name from the method

- **Status:** DECIDED / changed
- **Idea:** Report a returned value for a name shorter than the method name.
- **Decision:** A value a method returns, directly or after the steps that build it, has the method name as its outer name, so a name that states that result in fewer words is no finding. An abbreviated name, general word, placeholder, or a map with no kind word stays a finding even where returned; a local beside the type that names it is accepted with or without the full name.
- **Why:** The book says the outer name gives context to the inner one.
- **Decided:** 2026-09-30
- **Refs:** plugins/laminar/agents/review/simplicity/judge-variable.md
- **Keywords:** review: names and values, outer name, local name, general word

---
## D64 Copies of a decision in other applications group into 1 item to consider

- **Status:** DECIDED / changed
- **Idea:** A module copied into several separately deployed applications gives 1 possible finding per abstraction and copy, all of 1 concern.
- **Decision:** A copy of a decision is reported wherever it sits. Possible findings whose every place outside their own code is in another application and that name the same files group into 1 item with the other holders under Also in; a finding with a place inside its own application is never grouped, and inside 1 application a copy across modules stays a finding. A deliberate copy in another application is a question to the author, never a defect, and is never dropped; a case added to 1 of 2 closed sets that 2 applications each declare is reported in the same way, and no search for same-named closed sets is built.
- **Why:** Separate applications may keep their own copies on purpose, and only the author knows whether they must agree.
- **Decided:** 2026-09-30
- **Refs:** plugins/laminar/skills/review/scripts/review/merge/draft/FixGroup.mjs
- **Keywords:** review: decisions and copies, copy in another application, Also in, deployable application
- **Merged:** D133, D181.17

---
## D65 A filter or a condition whose purpose needs more specific words than the name is a detail

- **Status:** DECIDED / changed
- **Idea:** The method judge passes a filter inside a method as an immediate part of its name; a filter name needs a rule of its own.
- **Decision:** A call to a named step can be an immediate yes in the belonging test, but a condition, filter, sort, loop or object construction is one only where the name itself says what it does; where its purpose needs more specific words, such as selecting items by a rule, it is a detail of that more specific part. A name with update predicts the save through a repository. A filter name gets no rule of its own: the prediction rule already catches a predicate whose name claims a purpose its body does not check.
- **Why:** A selection by a rule is a part with a name of its own, which the reader must otherwise work out.
- **Decided:** 2026-09-30
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review pipeline and output, unnamed part failure, belonging, immediate yes
- **Merged:** D179

---
## D66 An operation that serves a neighbouring area of the business is an unnamed part

- **Status:** DECIDED / changed
- **Idea:** File a method that serves a neighbouring area of the business as a Prediction Failure of the class name.
- **Decision:** An operation of a class that serves a neighbouring area of the business is a detail that does not belong, an Unnamed Part Failure, not a Prediction Failure of scope. The entry boundary judge also gets the fill of a field and constant imported from another file; the variable and class judges do not on a schema item (D67).
- **Why:** The fix is to move the method to its own area, which is the direction of the unnamed part, not a rename.
- **Decided:** 2026-09-30
- **Refs:** plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** review: methods and classes, broad class name, Unnamed Part Failure, fill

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
## D75 A class gets no decision call from the names of other classes

- **Status:** DECIDED / changed
- **Idea:** The name stems of a class find other classes of the same layer, which hold no decision of that class.
- **Decision:** At class scale the places found only by name stems are left out, so a class whose other groups (Literal, Window of, Identifier) are empty gets no decision call. A method keeps its stems, and a constructor carries the class name, so its call still searches them.
- **Why:** A declaration line holds no decision, and the decisions of a class live in its members.
- **Decided:** 2026-10-01
- **Refs:** plugins/laminar/skills/review/scripts/review/prepare/selection/TrackSelection.mjs
- **Keywords:** review: decisions and copies, class scale, name stems, track selection

---
## D80 A widened type that 2 or more operations take gets a parameter relation, with what its added members are carried into

- **Status:** DECIDED / changed
- **Idea:** A widened type is judged under Scoped Parameters only where 1 operation is known never to read an added member, so a type passed whole into a constructor is never judged.
- **Decision:** A parameter relation is also built where the change widened an existing type and 2 or more operations take it. Where a read of an added member fills a construction of another type, the relation names that type, the member and what its operations read, under Carried into, Carried and Read after carrying; the judge body explains each label. Copying a member into another type does not use it. An operation that reads some members is no finding by that fact alone; Scoped Parameters holds only where the unread or copied values belong to the concept of another operation (D321).
- **Why:** A member passed on is read only in form, and a signature advertising values its body only passes on creates a false dependency.
- **Decided:** 2026-10-01
- **Refs:** plugins/laminar/agents/review/design/judge-scoped-parameters.md
- **Keywords:** review: methods and classes, Scoped Parameters
- **Merged:** D89, D82

---
## D81 A test name whose condition the Given shows only through a bare code is a prediction failure

- **Status:** DECIDED / changed
- **Idea:** A test name states a condition while the Given sets it up only through a code no name explains.
- **Decision:** Where the test name states a condition and the Given sets it up only through a bare code or literal that no name says is that condition, it is a prediction failure, and the direction names the value. A name that states no condition, a literal a name already explains, one that sets up no stated condition, and the expected value of the Then are never a finding.
- **Why:** The name decides whether readers predict what a value is for or must trace the code.
- **Decided:** 2026-10-01
- **Refs:** plugins/laminar/agents/review/correctness/judge-simplicity-test-method.md
- **Keywords:** review: correctness and tests, literal

---
## D83 The code under review of a test or prevention item shows the bodies of the methods it calls

- **Status:** DECIDED / changed
- **Idea:** A judge sees only the heads of the production methods a test calls and guesses.
- **Decision:** The slice of a test method holds calledBodies: a few methods of the class under test that the test calls, in order of first call, each cut to a line limit, with each constant of the class they read where it fits. The test-method judge reads it on any check; the prevention judge gets it only where Protect the State is scheduled, and the screen batches leave it out.
- **Why:** A judge that cannot see the body a test checks can only guess, and the guess flips between runs.
- **Decided:** 2026-10-01
- **Refs:** plugins/laminar/skills/review/scripts/review/prepare/abstractions/slices/CodeSlice.mjs
- **Keywords:** review: correctness and tests, calledBodies, Protect the State, slice
- **Merged:** D90

---
## D84 The lead line of a Design finding names the cognitive failure first

- **Status:** DECIDED / changed
- **Idea:** A Design finding leads with a pattern name, which the reader must know to understand it.
- **Decision:** Every Design finding leads with the cognitive failure, and its check name follows in brackets, as Prediction Failure / Incomplete Mental Model (Scoped Parameters). Leaked Details is the name of the shape once called caller work in the core. Performance keeps the 4 anti-pattern names of the book, Prevention the decision names of the book, and SARIF the check ids.
- **Why:** A reader needs the cognitive questions, never the pattern names, to act on a finding.
- **Decided:** 2026-10-01
- **Refs:** plugins/laminar/skills/review/reference.md
- **Keywords:** review pipeline and output, Leaked Details, Over-Extraction, Scoped Parameters

---
## D86 Protect the State on a value holds only where the repository shows a rule

- **Status:** DECIDED / changed
- **Idea:** Judges invent a rule for a value, such as no negative price, and judge the start state on a class with no transition.
- **Decision:** A field with no rule for its values or transitions has nothing to protect, so a plain write is no finding; where the repository shows a rule, the judge asks whether anything refuses a value the rule forbids, never whether the rule is right. The start state is judged on the constructor or the final build step, an abstraction of its own, so a class with no transition of its own gives no Protect the State finding.
- **Why:** A rule the code does not show is the judge's invention, and the constructor builds the start state.
- **Decided:** 2026-10-01
- **Refs:** plugins/laminar/agents/review/correctness/judge-prevention.md
- **Keywords:** review: correctness and tests, rule shown by the repository

---
## D87 The decision judge asks first whether the changed code decides or only reads the answer

- **Status:** DECIDED / changed
- **Idea:** A method that reads the answer of another application, or calls the method that decides, is filed as a copy of the decision.
- **Decision:** Before reading any place, the judge applies the rule on a use to the changed lines: where they only read an answer or call the method that decides, they hold no decision and there is no finding, even where the called method holds a copy; a finding names only the abstraction whose own lines decide. Comparing the status code another application returns with the literal it returns for that answer is reading its answer (D105).
- **Why:** A place that reads an answer another abstraction already gave is a use of the decision, not a second home.
- **Decided:** 2026-10-01
- **Refs:** plugins/laminar/agents/review/simplicity/judge-decision.md
- **Keywords:** review: decisions and copies, use of a decision, status code, decision judge step 2

---
## D88 A missing input given the normal answer to its own question is no Fail Fast or Remove Edge Cases finding

- **Status:** DECIDED / changed
- **Idea:** An operation that answers a missing input with the normal answer, such as no discount where nothing qualifies, is reported.
- **Decision:** An operation that gives a missing input the normal answer to its own question has removed the edge case, unless the repository shows that the missing value is a broken state.
- **Why:** The book defines the operation so that the edge case becomes normal behavior.
- **Decided:** 2026-10-01
- **Refs:** plugins/laminar/agents/review/correctness/judge-prevention.md
- **Keywords:** review: correctness and tests

---
## D91 The class judge runs at high effort

- **Status:** DECIDED / changed
- **Idea:** The class judge misses an unnamed part failure at medium effort that it finds at high.
- **Decision:** The class judge runs at high effort, set in its agent file, in DEFAULT_EFFORT of the judge workflow and in the review SKILL.md.
- **Why:** A miss that more effort fixes on the same input moves the default.
- **Decided:** 2026-10-01
- **Refs:** plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** review pipeline and output, DEFAULT_EFFORT

---
## D95 A boundary judge owns Validate at the Boundary, read on a path from the entry boundary

- **Status:** DECIDED / changed
- **Idea:** A judge that sees only the entry, or only the inner code, cannot know that a check is needed and that a value is outside data.
- **Decision:** A judge of its own owns Validate at the Boundary whole and reads a path built by scripts: an inner method the change created or changed that takes a value, with the entry methods found by walking callers up, or a changed entry method with the methods it passes values to, each with the I/O end calls below. The prevention judge keeps its other checks on 1 abstraction, Remove Edge Cases included. A validator is the check itself and the finding lands on the operation that runs it; a check at the entry covers only the rule it states.
- **Why:** The check needs a relation between entry and inner code, which only a script can build.
- **Decided:** 2026-10-05
- **Refs:** plugins/laminar/agents/review/correctness/judge-validate-at-the-boundary.md
- **Keywords:** review: correctness and tests, validator

---
## D99 The module boundary: exposed domain types, adapters, needed ports and 1 implementation

- **Status:** DECIDED / changed
- **Idea:** 4 questions on the hexagonal shape inside a module.
- **Decision:** A module's own in and out code may use its domain types; only a domain type exposed to other modules is a finding, 1 Prediction Failure on the exposed thing, also where a declaration makes the exposure legal for the module's own tools. A module root that exposes a class is no finding. An interface with 1 implementation is no finding (D26). An edge class that holds a business rule is a finding, while a system check of the input, such as a supported language tag, is translation. A needed port whose implementation sits inside the app is a Prediction Failure; a file of the app that imports the in or out code of its own module, and any such implementation, are read by the script and handed to the module judge as listed facts, also where another implementation exists that the code graph cannot see.
- **Why:** The book puts what a module needs as an interface in its needed ports and the implementation at the edge, and lets the edges translate but never decide; the imports and type graph are facts a script reads the same every run.
- **Decided:** 2026-10-08
- **Refs:** plugins/laminar/agents/review/simplicity/judge-module.md
- **Keywords:** review: modules and boundaries, exposed domain type, adapter, business rule at the edge
- **Merged:** D102

---
## D101 Folder names never decide a module boundary, and a channel folder names its channel

- **Status:** DECIDED / changed
- **Idea:** Read a module boundary from the names of folders.
- **Decision:** A module boundary is drawn by the language or framework, never by folder names: with no module construct and no declaring framework every folder is a module with everything inside open; with a language module system its construct is the boundary; with a framework declaration it says what each module opens. A folder name only shows the hexagonal shape inside a module, and a folder inside an in or out folder that names its channel predicts what it holds and is a part of that folder.
- **Why:** A folder name is a convention nothing enforces, while a language or framework boundary breaks a reference past it.
- **Decided:** 2026-10-08
- **Refs:** plugins/laminar/agents/review/simplicity/judge-module.md
- **Keywords:** review: modules and boundaries, module system, in and out

---
## D104 A state field beside fields of some states is excluded illegal states, also without the state type in view

- **Status:** DECIDED / changed
- **Idea:** A class with a state field beside fields only some states use is reported only where the values of the state type are seen.
- **Decision:** A type that holds a field naming its state beside fields only some of its states use, each able to be empty, is 1 Exclude Illegal States finding on the type, also where the state type is not in the code under review or is no enumeration; the direction is a type per state carrying only its own fields. A returned expression joining presence checks with a rule may draw an unnamed part failure (D51).
- **Why:** The shape lets a caller read a field the state should not have, as in the book's transaction id of a failed payment.
- **Decided:** 2026-10-08
- **Refs:** plugins/laminar/agents/review/correctness/judge-prevention.md
- **Keywords:** review: names and values, review: correctness and tests, Exclude Illegal States, type per state

---
## D105 A typed read from an untyped store is no Fail Fast, and the status code of another application is its answer

- **Status:** DECIDED / changed
- **Idea:** A read from an untyped store that gives the missing answer on a type mismatch is Fail Fast, and a literal compared with another application's status is a copied decision.
- **Decision:** A read from an untyped store that checks the type and gives the normal missing answer on a mismatch is no Fail Fast finding, whether or not writes of the key are controlled. Comparing the status code another application returns with the literal it returns is reading its answer, so the literal on both sides is no finding; where 1 application decides again a rule another owns, the copy is the defect and the reason comes from the owner (D87).
- **Why:** A store of any type gives no promise a typed read can break, and another application's status is its answer, not a second home of its rule.
- **Decided:** 2026-10-08
- **Refs:** plugins/laminar/agents/review/correctness/judge-prevention.md
- **Keywords:** review: correctness and tests, reads the answer

---
## D107 Every method name starts with a verb, and a name that relates instead of acting is a prediction failure

- **Status:** DECIDED / changed
- **Idea:** A noun phrase, a value name over a method, or a name starting or ending with a relating word does not say what a method does.
- **Decision:** Every method name starts with a verb that states the work. A noun phrase, a value name over a method, a name ending in a preposition (D277, word list D280) and a name starting with a relating word, such as to, from, of, as, into, for, by, with, on, in or at, are a prediction failure whatever the input. A conversion also starts with a verb (creating, reading, converting), which narrows the book. A name the language or framework fixes is no finding, and neither is a read that only returns 1 field of a data-only type under the field's own name with no input, or a method returning a copy with 1 field changed, named with and that field (D110). The name of a mechanism is judged by prediction only, an interface of what a module offers in the book's ApiFor form names the action after its prefix, never a noun for the result alone, and where a repository uses that layout the prefix is fixed.
- **Why:** The receiver that would make a relating word predict is often missing where the name is read, as in a method reference, so only a verb tells the reader what the method does.
- **Decided:** 2026-10-08
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review: names and values, review: decisions and copies, verb rule, conversion name
- **Merged:** D109, D17

---
## D108 Infrastructure called inside the domain is a Prediction Failure wherever the repository stands

- **Status:** DECIDED / changed
- **Idea:** A domain class that calls a database, remote service or queue is a finding only where an interface for that call already exists.
- **Decision:** In code laid out as a domain and its edges, a domain class that calls infrastructure itself is a Prediction Failure, whether or not the repository already has an interface for the call.
- **Why:** The book says no domain class calls a database, an HTTP service or a queue itself, and a precedent never clears a form that goes against the book.
- **Decided:** 2026-10-08
- **Refs:** plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** review: modules and boundaries, infrastructure in domain, database call, precedent

---
## D110 The steps of a builder are named by their field, by a verb, or by with or from

- **Status:** DECIDED / changed
- **Idea:** The verb rule reports builder steps, whose names the book writes as the parts they set.
- **Decision:** A builder step, where each call changes the builder and returns it, also one written by hand, may be named by the bare field it sets, by a verb, by with, of or from and the field, or by the whole several fields make, and is no finding by its name; a step doing more than set 1 field is named for what it does, and a step named for an effect outside the object, such as sending or saving, stays a finding. What a step does inside is judged by other rules. A method on the built type with no input that returns a new builder of that type, or returns a copy with 1 field changed, named with and the field, is no finding. The final step keeps a verb, such as build. A library-generated builder keeps its default steps. The rule is narrower than the book, so a project convention may narrow it, and the exemptions stand in the rules entry that the refuter and the verifier read.
- **Why:** A builder exists only to assemble 1 object and each call announces 1 assembly step, so the name predicts what happens.
- **Decided:** 2026-10-08
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review: names and values, builder step, verb rule, bare field
- **Merged:** D181.22

---
## D111 A defended comment must be short, direct and compressed

- **Status:** DECIDED / changed
- **Idea:** A comment that passes as an exception could be left unjudged.
- **Decision:** A comment that passes as an exception is still judged on its form: short, direct, compressed, never repeating the code; one that runs longer than its knowledge, narrates, or repeats the code is a finding, and a comment that tells the steps its code takes is an unnamed part failure, never a why comment. The script hands the judge the line and word counts as data with no hard limit. How a system the code calls behaves is never knowledge only a comment can carry, so a comment explaining it inside the domain is a finding, with the direction to translate it at the edge.
- **Why:** A comment longer than its knowledge costs the reader the attention of code, and the edge that talks to a system can express its behavior in domain terms.
- **Decided:** 2026-10-08
- **Refs:** plugins/laminar/agents/review/simplicity/judge-comment.md
- **Keywords:** review: methods and classes, comment length, outside system behavior, edge translation
- **Merged:** D141

---
## D113 Work on a value that lives in a service is a leaked detail of the value

- **Status:** DECIDED / changed
- **Idea:** A service method that takes a value, adds to it and returns it rebuilt does work that belongs to the value.
- **Decision:** A method that takes a value of a type declared in the repository, returns that type and reads no field of its own class is judged by Leaked Details, whatever its visibility. A sibling of the same shape is evidence inside the finding, never a finding. The direction names both homes, code the value controls and a named step or abstraction outside whose name predicts the work, and never ranks them (D138).
- **Why:** A rich model keeps construction on the value, and only the author knows which home fits.
- **Decided:** 2026-10-08
- **Refs:** plugins/laminar/agents/review/design/judge-leaked-details.md
- **Keywords:** review: names and values, rebuilt value, leaked details, home of work

---
## D115 Belonging at the folder, prediction at the file

- **Status:** DECIDED / changed
- **Idea:** Compare a file's name with its contents in the module judge, or let a file several places use pass as a part on its own.
- **Decision:** A folder's children are judged only by belonging: each file and each subfolder directly inside is read against the whole path of the folder, by its name, and a child that is no part of what the path describes is an Unnamed Part Failure on the folder, such as a cart under order, or a service in a utility folder. Whether a file name predicts what its functions do is a separate Prediction Failure judged at class scale. Every folder level is judged 1 level down, like a recursion, with a part meaning a direct part of the whole; the module judge asks each child what it is for, and a more specific answer makes a file a detail of that thing. The folders a build or tool fixes, such as source roots, are stripped by the script. Usage from several places, a shared name word, and a fixed list of a sibling's pieces are no belonging test; a convention that clears a finding with neither a ruling nor a book basis is removed. The goal is simplicity for the reader, never adherence to a pattern: a pattern word in a name is an ordinary prediction, and no rule asks a method to pass a pattern rule except where a name mispredicts.
- **Why:** Belonging and prediction are 2 questions at 2 scales, every folder at any depth hides its contents behind its name, and a pattern is an example of the book, not a target.
- **Decided:** 2026-10-08
- **Refs:** plugins/laminar/agents/review/simplicity/judge-module.md
- **Keywords:** review: modules and boundaries, file name, used from several places, review convention basis
- **Merged:** D118, D119, D120, D129

---
## D116 Each step of a chained call is a part of the method

- **Status:** DECIDED / changed
- **Idea:** A long chain of calls that take functions is read as 1 operation.
- **Decision:** Each step of a chained call that takes a function is 1 operation of the method, read with its function. A step whose function does more than name 1 part, such as building an object from a call into another object, branching, joining conditions or changing state, is an Unnamed Part Failure however short the chain; a function inside a step's function is 1 more open construct.
- **Why:** Each step is a part the reader holds, and a function that does more holds the details of an unnamed part.
- **Decided:** 2026-10-07
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review: methods and classes, pipeline step, stream, lambda

---
## D117 A call nested as the argument of another step mixes abstraction levels

- **Status:** DECIDED / changed
- **Idea:** A line that hands an outside call straight in as the argument of the step that completes the answer reads as 1 step.
- **Decision:** A call passed as an argument of another call is 1 operation of its own, so a line nesting an outside call inside the step that completes the answer mixes abstraction levels, an Unnamed Part Failure; the method should read as named steps at 1 level.
- **Why:** The nested call is a detail of a part the method never names, and the reader must open it to see what the outer step receives.
- **Decided:** 2026-10-08
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review: methods and classes, abstraction level, Unnamed Part Failure

---
## D122 Findings and things to consider are 2 sections

- **Status:** DECIDED / changed
- **Idea:** A question the code cannot settle is printed as a finding with a confidence.
- **Decision:** The report splits findings, each a defect by the book with a confidence that says only how sure the review is, from things to consider, each a question for a person that the code cannot settle, with no confidence, in ## To consider and as a SARIF note.
- **Why:** A question printed as a defect asks the author to fix what may be a choice.
- **Decided:** 2026-10-09
- **Refs:** plugins/laminar/skills/review/reference.md
- **Keywords:** review pipeline and output, consideration, finding, SARIF note

---
## D130 A piece of the data of a sibling is a detail of that sibling

- **Status:** DECIDED / changed
- **Idea:** A type that serves 1 child of a folder, and not what the whole path describes, passes because it sits beside that child.
- **Decision:** A child holding data that is a piece of the data 1 other child of the folder holds in a field is a detail of that child, even beside it, unless the folder holds no other part; in the module judge a type that is a detail of 1 domain object counts as part of that object's data. Order lines and an order status beside an order are details of the order, and an order service beside them is another part, so the folder holds 2 unnamed parts. The fix makes the detail a part of its owner in the language's own form, such as a nested type, an export of the same file or a subpackage; a finding states the direction and never prescribes the form, and never proposes sharing 1 such type across 2 parents. The confidence grows with the size of the folder. This reverses D128.
- **Why:** The book defines a detail as what belongs to 1 part rather than the whole, and 2 parents using a type of the same name hold 2 different things.
- **Decided:** 2026-10-09
- **Refs:** plugins/laminar/agents/review/simplicity/judge-module.md
- **Keywords:** review: modules and boundaries, nested type, inner type, folder of small files
- **Merged:** D12

---
## D132 A type that shares only a few members with another is no copy

- **Status:** DECIDED / changed
- **Idea:** The near-twin exemption of the decision judge, read literally, exempts every twin the script lists.
- **Decision:** 2 types of the change that stand for the same thing and hold most of the same members hold 1 fact in 2 places; a type that shares only a few members with another is no copy.
- **Why:** The script lists a pair only where it shares most members, so a wider exemption would exempt every listed pair.
- **Decided:** 2026-10-11
- **Refs:** plugins/laminar/agents/review/simplicity/judge-decision.md
- **Keywords:** review: names and values, near twin, shared members, decision judge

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
## D136 Words in the judge bodies, and a silent return under a conditional action

- **Status:** DECIDED / changed
- **Idea:** Definitions are mixed into the rules of a body, and a body that acts only where its checks hold reads as a prediction failure.
- **Decision:** Definitions leave the rules and stand first in a ### Words subsection built only of book sentences; part and detail are the full glossary sentences with the book's examples. A body that does its action only where its checks hold and otherwise returns with no signal is no prediction failure, because the name and the found sentence agree; whether it should signal is a correctness question.
- **Why:** A definition read as a rule changes what a judge reports, and a conditional action read as a narrower scope files a finding the name does not support.
- **Decided:** 2026-10-12
- **Refs:** .claude/rules/agent-bodies.md
- **Keywords:** review pipeline and output, definitions, glossary, part

---
## D138 A name of data and the home of work on a value force no style

- **Status:** DECIDED / changed
- **Idea:** A class named for data that works on that data is reported, which forces an anemic model.
- **Decision:** A class or file whose name names data is a prediction failure only where it declares no field or type holding that data while its operations work on it; constants describing the data are no such field. A class whose fields hold the data its name names passes with or without operations, so a rich and an anemic model both pass. Naming forms by kind of object are a convention of a language or team, and the skill adds no list of pattern names. On a rebuilt value the direction names both homes (D113).
- **Why:** The book accepts both a rich and an anemic design, and a rule that judges the style reports good code.
- **Decided:** 2026-10-12
- **Refs:** plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** review: names and values, rich model, anemic model, no single style

---
## D140 Copies decided again inside 1 application, and covered paths go to the refuter

- **Status:** DECIDED / changed
- **Idea:** With no entry boundary and no build files the review cannot tell whether 2 places are 1 application, and a covered path a judge claims is never challenged.
- **Decision:** With no entry boundary and no build files everything is 1 application, so a decision decided again outside the change is an Incomplete Mental Model finding; with 2 build files the copy is a question to the author (D64). A covered path, a judge's claim that a test already runs a main path, goes to the refuter with its quoted test lines and, if refuted, to the verifier, which keeps or rejects it; a refuted and rejected covered path becomes the script-built finding that the path needs an integration test.
- **Why:** A wrong covered path hides a missing test, so it needs the same challenge as a finding.
- **Decided:** 2026-10-12
- **Refs:** plugins/laminar/agents/review/refuter.md
- **Keywords:** review: methods and classes, covered path, verifier, integration test needed

---
## D144 Exclude Illegal States needs evidence in the code, and a category held in booleans is a simplicity finding

- **Status:** DECIDED / changed
- **Idea:** A category guessed from a name, such as 2 enum fields or a string category, is reported as Exclude Illegal States.
- **Decision:** A field whose name names 1 value of a category that its owner can hold several values of, even with no other boolean beside it, is a category held as a boolean: an unnamed part failure by the class judge on every class-scale item, a schema type included, and an incomplete mental model by the decision judge where the conditionals reading the flags are in sight; the merge prints both in 1 item, and the direction is 1 named set of values. A boolean that holds a real state of the object, such as active or valid, is no finding, and the rule never rests on a forecast that a category stays at 2 values. The class judge reads the added or altered members first. Exclude Illegal States stays a prevention check, raised only on evidence in the code: a state beside fields only some states use, a fixed set of values beside a type that lets any value in, or a case that falls into the branch of another; a category guessed from names is no finding. An entity id is an open set, a kind code a category (D181.23).
- **Why:** A string category can be data that people add, only the code shows which values the domain fixes, and each enum compresses 1 classification dimension into 1 item.
- **Decided:** 2026-10-13
- **Refs:** plugins/laminar/agents/review/correctness/judge-prevention.md
- **Keywords:** review: correctness and tests, boolean flags, enum
- **Merged:** D41

---
## D151 A rule that flags a book example, and the builder step of the book

- **Status:** DECIDED / changed
- **Idea:** A rule flags an example the book shows as good code, or a builder step is defined more narrowly than the book.
- **Decision:** A review rule may flag a book example only by a ruling that names the example, and the eval case built on that listing then allows the finding at low confidence or as a question and never requires it. A builder step is defined by the book's sentence, each call mutates the builder and returns it, with no condition on what or how much it sets.
- **Why:** A rule that contradicts the book makes the review report what the book calls good code.
- **Decided:** 2026-10-13
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review: methods and classes, ruling against the book, narrower than the book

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

- **Status:** OPEN / fix owed
- **Idea:** 6 simplicity bodies ask for a summary under 25 words, the other bodies for 1 short sentence.
- **Decision:** Every body asks for a summary of 1 short sentence. Owed: the 6 simplicity bodies (method, class, variable, module, comment, decision) still say "1 sentence under 25 words".
- **Why:** The number does not bind the judges, and 1 form in every body keeps equal things equal.
- **Decided:** 2026-10-13
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review: methods and classes, summary length, 25 words, output field

---
## D160 A method name passes where it equals or encloses the whole its body makes

- **Status:** DECIDED / changed
- **Idea:** A name such as calculateDiscount fails because it does not list every rule its body decides.
- **Decision:** A method name passes where it equals the whole its body makes, or is broader and still predicts its parts, however many rules those parts hold. It fails where it predicts no part, as a general verb such as resolve, handle or process does (the direction names the rule the body decides), where it is narrower than the whole, or where it names another thing. A general verb on a contract is judged by 2 tests that both must pass: the class and method names together predict the work, and the operation is a part of what the class name describes; it passes where it names a part of the type's work, such as map on a mapper, and is an unnamed part failure where the type names a thing and not that action. A rule inside 1 part, and where an input comes from, are judged by belonging. The eval case on the book's discount method forbids a Prediction Failure and requires the Unnamed Part Failure.
- **Why:** A name predicts the parts of what it describes, not the details below, and a vague name predicts nothing.
- **Decided:** 2026-10-13
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review: methods and classes, broader name, general verb, resolve handle process
- **Merged:** D79, D18

---
## D164 A finding rests on the cognitive failure, and a type a module exposes is no copy of its domain type

- **Status:** DECIDED / changed
- **Idea:** A review follows a pattern such as command-query separation for its own sake, and reports an exposed type as a copy of its domain type.
- **Decision:** A finding is judged by the cognitive failure a reader meets, never by adherence to a pattern, so a cache that only remembers the answer of a query is no prediction failure for its caller. A type that 1 module exposes and maps to and from its own domain type, and a type that carries the data of a call across the edge of the application beside its domain object, are no copy of that type. The verb rule of D107 stays.
- **Why:** A boundary type mapped to the domain type is the price of the boundary, not a second home of a fact.
- **Decided:** 2026-10-15
- **Refs:** plugins/laminar/agents/review/simplicity/judge-decision.md
- **Keywords:** review: names and values, pattern adherence, command-query separation, boundary type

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
## D166 A missing boundary inside a class is judged from its private members

- **Status:** DECIDED / changed
- **Idea:** The book's limit that a class name predicts what it exposes could keep private members out of every boundary check.
- **Decision:** Missing Boundary, a Design check, reports a class whose private methods and fields form groups the class never names, on the cost to the reader who changes it, guarded by the book's test that no honest name covers the class; it is the counterpart of Over-Extraction. A private method that heads a group names the part where its name says a step of the whole. A group that stores the results of another group and looks them up again is judged like any group, even with no shared field, and one that computes nothing and only runs another group's work, such as cutting it into requests, running them side by side, retrying or remembering answers, is a Missing Boundary even where the exposed method calls both as steps; steps that each compute a piece stay 1 level. The direction keeps both moves, above as a coordinator or below as a detail.
- **Why:** The limit on what a name predicts concerns single level of abstraction, not where boundaries are drawn; running the work and doing it are 2 levels, and a cache is a different set of objects behind its own boundary.
- **Decided:** 2026-10-15
- **Refs:** plugins/laminar/agents/review/design/judge-missing-boundary.md
- **Keywords:** review: modules and boundaries, member groups, honest name, Design check
- **Merged:** D175, D172, D176.2

---
## D169 No module-scale over-extraction check

- **Status:** DECIDED / no change
- **Idea:** A module with few callers is reported as over-extracted.
- **Decision:** The review has no over-extraction check at module scale; a module is judged by whether it hides a design decision of its own, and its number of callers decides nothing.
- **Why:** Whether to keep or fold a module rests on reasons the code does not show, such as who else will use it.
- **Decided:** 2026-10-15
- **Refs:** plugins/laminar/agents/review/design/judge-over-extraction.md
- **Keywords:** review: modules and boundaries, callers count, fold a module

---
## D170 A constant that holds the single shared object of its own type is no general-word name

- **Status:** DECIDED / changed
- **Idea:** A constant named instance, holding the 1 shared object of its type, is reported as a general word.
- **Decision:** A constant a type declares to hold the 1 shared object of that same type, read by every line outside the type through the type name, is no finding.
- **Why:** The reader always sees the name with its type, which supplies the purpose.
- **Decided:** 2026-10-15
- **Refs:** plugins/laminar/agents/review/simplicity/judge-variable.md
- **Keywords:** review: names and values, singleton, outer name

---
## D171 Fixed book directions, mapped by the script, replace a fix written by the judge

- **Status:** DECIDED / changed
- **Idea:** Each judge and the verifier write a fix of their own for each finding.
- **Decision:** Judges and the verifier write no fix. The report prints 1 fixed direction per check from a map in the scripts, built from the book's text with every move the book allows, such as above as a coordinator or below as a detail, led by the principle in a short line of the review's own words, naming the thing in code to change in plain code words, with no book pattern heading; every direction on a comment offers dropping it. Where the right fix rests on a reason the code does not show, the judge writes a question to confirm. A matching-key finding asks whether the input itself can serve as the key (D177). Designing a fix beyond the direction is the work of the design skill.
- **Why:** The direction is the same mechanical addition for every finding of a check, so a judge that writes it pays for text that can be wrong, and only the book's words keep every move it allows.
- **Decided:** 2026-10-15
- **Refs:** plugins/laminar/skills/review/scripts/checks/CheckWords.mjs
- **Keywords:** review: methods and classes, fixed direction, possible fix, direction map
- **Merged:** D35, D181.1

---
## D174 A conversion that leaves out input it could not read is a prediction failure for the drop

- **Status:** DECIDED / changed
- **Idea:** A conversion name predicts that every item becomes an entry, while unreadable items vanish.
- **Decision:** A method whose name promises a result converted from its input, and whose body leaves out the items it could not read or convert, is a prediction failure, logged or not, unless its name says what it keeps or drops; the finding names the drop. Returning nothing for the 1 value asked for is no prediction failure. The code-style skill tells a writer to name such a partial result.
- **Why:** The name creates an expectation that every item is converted, and the reality contradicts it.
- **Decided:** 2026-10-15
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review: names and values, dropped input, partial result

---
## D177 A key matched in several places is 1 decision in many places, and a map inside 1 method is no finding

- **Status:** DECIDED / changed
- **Idea:** A made-up key matching results to inputs across an operation is held in several places that each read as complete.
- **Decision:** A key that 1 place makes up only to match answers to inputs, such as a list position, size or counter, carried through an operation and read back in another place, is 1 decision held in several places, and the operation that takes the request holds the finding; the scripts list the places under Matching key with the roles made, carried, matched. Across modules the finding is capped at moderate and asks whether the input itself can serve as the key (D171). A key with a meaning of its own, a map that 1 method builds and reads itself, and a position that 1 method gives items for an outside call and reads back (a question to the author) are no such finding.
- **Why:** Each place reads as complete alone, so a change to how 1 place makes or matches the key breaks the others with no signal.
- **Decided:** 2026-10-16
- **Refs:** plugins/laminar/agents/review/simplicity/judge-decision.md
- **Keywords:** review: decisions and copies, matching key, correlation key, list position

---
## D178 Types that copy concepts the calling module already has need no new rule

- **Status:** DECIDED / no change
- **Idea:** A new rule for types made for a module that copy concepts its caller already holds.
- **Decision:** No new rule: the signals the code shows are covered by the copy search of the decision judge and the matching-key rule (D177); the rest rests on the module-scale judgment of D169 or on domain knowledge.
- **Why:** A rule that rests on domain knowledge the code does not show cannot be judged from the code.
- **Decided:** 2026-10-16
- **Keywords:** review pipeline and output, copied concept, remodelled types, decision copy

---
## D180 Configuration files are judged as data classes

- **Status:** DECIDED / changed
- **Idea:** Leave configuration files out of the review, or read them only as text.
- **Decision:** YAML and properties files are read as key trees: a key with children is a class-like abstraction, its child keys are its fields, a leaf key is a named value whose outer name is its parent key. The class judge asks whether each child belongs to what the parent key names, the variable judge reads each leaf against its parent, and the report lists the files no language reader reads. A framework marker that does nothing when the logic runs may stay on a domain object.
- **Why:** A configuration file is a properties file in another form, with the same abstraction-level and naming failures.
- **Decided:** 2026-10-16
- **Refs:** plugins/laminar/agents/review/simplicity/judge-variable.md
- **Keywords:** review: modules and boundaries, configuration file, yaml, properties

---
## D181.2 The core of the code-style skill stays small, and the order of work has no test-first exception

- **Status:** DECIDED / changed
- **Idea:** A skill that loads in every session grows, or allows test-first and orchestration rules of its own.
- **Decision:** The core stays small and detail stands in reference files, each opened by a contents line; the core and references hold the book and the skill's rules for every language, each marked narrower than the book, and a conventions file holds the rules of 1 language or framework. The order of work has no test-first exception: abstractions and boundaries, then all production code, then all tests, then build and tests run. The plugin holds only what the book states; when to review and how many fix rounds belong to the project's skills. The directions of the book the review does not judge yet stand on an explicit list in check-conventions, applied with no project override, and the list shrinks as the review comes to judge them.
- **Why:** A skill that loads everywhere costs context everywhere, the book puts design before code and code before tests, and a book direction is no rule a project may override.
- **Decided:** 2026-10-15
- **Refs:** plugins/laminar/skills/code-style/SKILL.md
- **Keywords:** skill size, contents line, references, conventions files
- **Merged:** D181.3, D181.30

---
## D181.5 The conventions file of a language loads by default, and a framework file only where the code uses it

- **Status:** DECIDED / changed
- **Idea:** Conventions files of a language or framework could be opt-in or always on.
- **Decision:** The conventions file of the language being written is read by default, a framework file only where the code already uses the framework; a project's own conventions override the skill only on rules marked narrower than the book. The skill does not run the convention check, which is judged by a model as well. The Java file says: no Optional, a find that can miss returns null with a nullable marker (marked narrower than the book), and a stream stands only where clearly easier to understand than the plain loop, usually for work on map entries or a collection into a map.
- **Why:** The rules of a language hold only where it is in use, and a find may return no item while only a name such as require predicts a failure.
- **Decided:** 2026-10-15
- **Refs:** plugins/laminar/skills/code-style/SKILL.md
- **Keywords:** project override, check-conventions
- **Merged:** D181.6

---
## D181.7 The scope of a change is strict, plus the moves the new code needs

- **Status:** DECIDED / changed
- **Idea:** A writer changes only what was asked, or also tidies what it passes.
- **Decision:** A change is strict by default. Where the new code needs an existing abstraction in the wrong place, the writer moves it first as its own step that changes no behavior, and names the move; small fixes such as a name stay inside a method the change already edits. Before a move of code another module calls, or after which tests change more than their imports, the writer asks, and with nobody to ask leaves the code and names the move. A moved file is reviewed by its changed lines (D181.18).
- **Why:** Using an abstraction in the wrong place copies a decision or calls in the wrong direction, while a wider tidy-up mixes concerns.
- **Decided:** 2026-10-16
- **Refs:** plugins/laminar/skills/code-style/SKILL.md
- **Keywords:** move, refactor step

---
## D181.10 A subfolder named for a type holds the type too

- **Status:** DECIDED / changed
- **Idea:** A subfolder named for a type, beside that type, holds only pieces of the type.
- **Decision:** A subfolder named for a type holds only a piece of it, so the type goes into that subfolder too. Data-only types stand apart from the classes that do work. The interfaces a module offers follow the same rule: the class the folder exists for stays at its root, with the data types beside it, or in 1 subfolder named for what they are once the folder grows.
- **Why:** A folder named for a type that does not hold the type splits 1 thing over 2 places.
- **Decided:** 2026-10-17
- **Refs:** plugins/laminar/skills/code-style/references/modules.md
- **Keywords:** type folder, module layout

---
## D181.11 The current time and a random identifier get no narrow rule

- **Status:** DECIDED / changed
- **Idea:** The current time or a new random identifier must come from a source the class receives.
- **Decision:** Neither the code-style skill nor the review holds such a clause; Remove Hidden Dependencies keeps only the book's sentence that the signature cannot show the link.
- **Why:** The book holds nothing on it, and whether to inject depends on use and on how the code is tested.
- **Decided:** 2026-10-17
- **Refs:** plugins/laminar/skills/code-style/references/correctness.md
- **Keywords:** hidden dependency, clock

---
## D181.12 Test files are named for what they test, in 2 known layouts

- **Status:** DECIDED / changed
- **Idea:** A test folder or file named for a kind of test or a folder of the application.
- **Decision:** The review recognizes 2 layouts by script, a mirror tree and tests beside their file under the affix of the stack, and judges every other test folder with the module judge as the tests of what its path names. A test file name starts with what it tests, then the behavior; 1 test-kind word after the affix is allowed; a name only for a folder or a kind of test keeps its finding.
- **Why:** Each name still starts with the class, so a reader finds the tests of a file by its name.
- **Decided:** 2026-10-17
- **Refs:** plugins/laminar/skills/code-style/references/tests.md
- **Keywords:** test layout, test file name, mirror tree

---
## D181.18 Each abstraction carries a change kind, and a moved part is judged by what changed

- **Status:** DECIDED / changed
- **Idea:** A moved or renamed file is reviewed as new code.
- **Decision:** Each abstraction carries 1 of 4 change kinds against a base: unchanged, moved, modified or created. A move changes the holder, not the moved part, so a moved method with an unchanged body gets no method-scale checks, while the receiving class and the folder it left are modified; a moved file is reviewed by its changed lines. SARIF carries the change kind of each finding.
- **Why:** A pure move adds no new decision for the reader, so it should cost little review.
- **Decided:** 2026-10-28
- **Refs:** plugins/laminar/skills/review/scripts/review/render/reports/SarifReport.mjs
- **Keywords:** moved code, renamed file, SARIF

---
## D181.19 Fail Fast is a finding only where someone acts on a wrong result, and the edge is lenient

- **Status:** DECIDED / changed
- **Idea:** Every silent guard or partial result is reported under Fail Fast.
- **Decision:** A guard that returns in silence is a finding only where the caller or user then acts on the work as done, such as a customer told an order is placed while nothing was charged. A degrade that serves its reader, a result leaving out only the data of 1 failed source with a log line naming it, is no finding; a made-up value in place of lost data is. Moving the check to the entry boundary is a valid fix; where domain weight decides, the refuter and verifier settle it. A response from another service is outside data and its mapper is the entry: a value no case of the closed type names maps to the named unknown case for that field only, with a log line naming the value and source, and the types past the mapper stay strict; an exception stays for a state the code itself must never build.
- **Why:** Only a result someone acts on as done is wrong while looking right, and 1 value the code does not control must not stop the data around it.
- **Decided:** 2026-10-22
- **Refs:** plugins/laminar/agents/review/correctness/judge-prevention.md
- **Keywords:** review: correctness and tests, silent guard, degrade, partial result
- **Merged:** D181.20

---
## D181.23 An id of 1 registered entity is an open set, and a code for a kind stays a category

- **Status:** DECIDED / changed
- **Idea:** Any value stored as data, such as a code from a table, is an open set for Exclude Illegal States.
- **Decision:** An id that names 1 entity registered as data, such as 1 store or warehouse in a table, is an open set and no Exclude Illegal States finding; a code for a kind many things share, such as a delivery state or payment method, stays a category and a finding even if stored as data or from another system. The entry boundary judge asks whether the value names 1 entity or a kind.
- **Why:** A set that admins grow at run time is no closed set, while a kind code is 1 classification dimension whether or not stored.
- **Decided:** 2026-10-23
- **Refs:** plugins/laminar/agents/review/correctness/judge-prevention.md
- **Keywords:** review: correctness and tests, Exclude Illegal States

---
## D183 1 skill `design` replaces the fix-plan skill

- **Status:** DECIDED / changed
- **Idea:** A skill that plans the fixes of a review run and a skill that designs a change stand side by side.
- **Decision:** There is 1 skill, design: the fix-plan skill was renamed and rewritten, its useful parts moved in, and its eval cases became design cases that grade the design model at no agent cost.
- **Why:** 2 skills that plan the shape of 1 change give 2 answers to 1 question, and the user cannot tell which to call.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/design/SKILL.md
- **Keywords:** plan-fixes, one skill, rename
- **Merged:** D250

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
## D185 Each I/O execution states its own failure handling

- **Status:** DECIDED / changed
- **Idea:** 1 failure policy per boundary covers every I/O execution of it.
- **Decision:** Each I/O execution, each exit and each parse of outside data, states its own failure handling on its failure line, and 2 executions of 1 boundary may differ. The first choice is Remove Edge Cases: absent, empty or not found is a normal result the signature names. Where an input is wrong and no definition makes it normal, validate once at the entry boundary and nothing inside repeats it. Where the execution itself fails, the code fails fast there and the handler at the entry turns the failure into a response once, and never reads it as absent. A compensation has its own failure line stating what the caller sees when it fails too; the first failure is what the caller sees unless the design says otherwise and why. The 3 choices are the book's; the statement per execution and the compensation line are formats of the skill.
- **Why:** A read and a write of 1 boundary fail differently, a failed read taken as absent makes the caller act on data that exists, and a compensation that fails without its own line replaces the first failure.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/design/references/designing.md
- **Keywords:** design skill, failure line, exit, Remove Edge Cases
- **Merged:** D245, D256

---
## D186 The scope of the design model is every public name and every named private part

- **Status:** DECIDED / changed
- **Idea:** The model holds only the public names, or every member of every class.
- **Decision:** The model holds every public name at every scale and every private method that is a named part of a public method, with its signature and visibility; the uses line of each public method names its parts. A private method the model names keeps its name; one the writer adds below a named part is a detail and needs no stop. A private part carries no body, because the design decides its name, signature and users and the body is the writer's.
- **Why:** A class name promises nothing about a private method, and the book asks that every part is named before any detail is written.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/design/references/design-model.md
- **Keywords:** design skill, uses
- **Merged:** D233

---
## D187 1 JSON design model; the designer reads named code-style files and the project conventions

- **Status:** DECIDED / changed
- **Idea:** Keep the design in prose, and let the designer load the whole code-style skill.
- **Decision:** The design model is 1 JSON file: the shape model of the review with 1 more top-level key, decisions, which the review's prepare command ignores. The designer does not load code-style; the design SKILL.md names the reference and language conventions files it reads, and it records each under decisions. The writer loads code-style whole. Project conventions reach the designer by the path of check-conventions (each file under .claude/rules/conventions/ whose paths match the scope, and each with no paths), are recorded in the model, and the design check reports one the model does not list. A project convention may set the zones and their order, the naming grammar, the folder layout and the test file suffixes; it overrides a rule marked narrower than the book, never a format of the skill or a design direction of the book.
- **Why:** 1 file that scripts read lets the checks, render and migration work at no agent cost, a designer reading only files that rule a shape keeps its context for the design, and a project convention must never clear a book direction.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/design/SKILL.md
- **Keywords:** design skill, decisions key, referencesRead, conventions-file-unlisted

---
## D188 A change forecaster agent: domain knowledge first, churn only as support

- **Status:** DECIDED / changed
- **Idea:** The depth of a choice is read from the code or from the git history.
- **Decision:** Depth is the 1 design decision the code does not show, so a forecaster agent finds it and the designer decides. Its evidence in order is domain knowledge, the roadmap words of the input, and measured git churn of existing code last, as support only. It runs after the owners are listed and before depth is decided, once per draft of pass 1, and again only on owners a later shape run adds. Per owner it gives the change at 6 months, 1 year and 3 years as low, medium or high, never a number, with the kind of change, the evidence class and 1 sentence naming the domain fact; a line with no domain fact and no roadmap word is a guess. It never proposes a shape, and design.md prints its lines as an expectation, not evidence. What a forecast may trigger is D232.
- **Why:** The history of 1 repository says what happened to 1 team's code, not what the domain does; the book's order is domain experience first, then the stakeholders' roadmap.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/agents/design/design-forecaster.md
- **Keywords:** design skill, forecast, depth, roadmap
- **Merged:** D212

---
## D189 The loop has no cap by default; a design passes with 0 findings in the change

- **Status:** DECIDED / changed
- **Idea:** A cap on shape runs and rounds could stop a long loop.
- **Decision:** A design passes only where the review of the written code at application, module and class scales holds 0 open findings in the change; a finding with a reason class from the closed set counts as 0, and method and variable findings count only on the boundary classes, entries and exits. No count of runs or rounds ends the loop by default. A ceiling stands only where the input states it, counts runs or rounds and never dollars, and limits runs, never judging: a change after the ceiling gets 1 shape check of the changed items alone or stays open with its intended change. The first review after the writers is full on the change and each later one runs on the last round's changes. A finding on a body or test goes to the writer; on a name, folder, signature, entry or exit to the designer. The skill reports measured cost per run and round, never a plan as a cost. The stop conditions are D200 and D251.
- **Why:** A design that does not pass with 0 findings misses its aim, a cap in dollars stops a loop for a reason that is no fault of the design, and a change after the ceiling that no run judges is unjudged.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/design/SKILL.md
- **Keywords:** design skill, ceiling, pass rule, rounds
- **Merged:** D216, D241

---
## D190 The cycle check is a script, and the zone order is its direction model

- **Status:** DECIDED / changed
- **Idea:** The designer reasons about every edge of the model for cycles and direction.
- **Decision:** A script reads the field types, calls, implements and extends of the model against the zone order and reports each edge against the order and each cycle as its path. The zones and their order are words of the skill, not the book; project conventions may set the order, else the book's layout order applies only where a folder of the scope carries a zone name. Where no order applies the check reports cycles only, and its first line says what it read, so silence is never read as a pass. An implements relation also allows calls and field types into the zone it implements, printed as a recheck case. The check also reports each cycle between folders, built from class edges and the parameter and return types of public members, as a recheck case; a type named only as a parameter or return type is no zone-order relation. The designer reasons only about the reported cases.
- **Why:** A script finds every edge at no cost, and 2 folders that need each other are 1 part in 2 folders or miss a boundary.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/design/references/design-checks.md
- **Keywords:** design skill, calls, implements, folder-cycle
- **Merged:** D197, D207, D209, D213, D215, D222, D313

---
## D191 The review judges run on the model; the design judges come from the book

- **Status:** DECIDED / changed
- **Idea:** Judge the design with new judges for each habit of 1 stack.
- **Decision:** The existing review judges run on the design model through the prepare command where the model holds what they read: in a shape run folders allow the module judge, classes the class, variable, performance and prevention judges, and a body the method, variable, decision and performance judges. The decision and prevention judges joined shape runs by D319, and another joins only where a real stop shows it would have caught the defect. Design judges are generic and come from the book, never from the habits of 1 stack. The design check holds 3 script checks: the cycle check (D190), a computation whose calls reach an exit, and an exit reached from 2 classes in 2 zones. Not written: the command half of command-query separation, a naming grammar judge (a project convention) and a placement judge. The depth judge is D198.
- **Why:** The same failures hold for a planned structure as for existing code, and a judge built from the habits of 1 stack misfires on every other stack.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/review/shape-model.md
- **Keywords:** design skill, shape run, exit checks, computation reaches exit

---
## D192 No rule for the lowest level that has all its inputs, and none for an interface that states what belongs in it

- **Status:** DECIDED / no change
- **Idea:** Place a rule at the lowest level that has all its inputs, and judge whether an interface states what belongs in it.
- **Decision:** Neither rule is written. The first waits for an eval on real code that shows it. A generic name such as a product service promises any work with products, so its members are judged by coherence inside, which the class judge already checks, and the fix is a narrower name beside the generic one.
- **Why:** A rule that sounds right but that no design was measured against is taste, and the class judge already covers the generic interface.
- **Decided:** 2026-11-04
- **Keywords:** design skill, rule placement, generic name, class judge

---
## D195 The designer is the session, in 2 passes, with a render script

- **Status:** DECIDED / changed
- **Idea:** The designer is a subagent, or writes the model and design.md by hand in 1 pass.
- **Decision:** The designer is the session that runs the skill, because it must ask the user and a subagent cannot; the forecaster and writer are subagents. Pass 1 is the tree, owners, forecast, depth and exits, because the failure line of an I/O execution decides its return type; the design check runs on it before the first shape check, and the shape check runs until every kept item is closed. Pass 2 is conventions, owner placement, entries, tests and questions, on the tree that passed. A depth change after a passed shape check sends only that part back. A render script writes design.md from the model. With a user the designer asks; in autonomous mode it asks nothing and answers follow D214.
- **Why:** A tree the shape check sends back orphans every decision written on it, and the design check finds at no agent cost defects that would cost a shape run.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/design/SKILL.md
- **Keywords:** design skill, pass 1, pass 2, design.md
- **Merged:** D208

---
## D196 A data-flow check where the model holds the wiring; the writer stops with a named reason

- **Status:** DECIDED / changed
- **Idea:** The designer writes the argument wiring of every method, or leaves every gap to the writer.
- **Decision:** The design check reads the data flow only where the model holds the wiring, each method with a body and each entry's path to its exits: every value a called member takes is a parameter of the caller, a field of the class or the result of an earlier call of the same body, and a part whose input nothing provides is reported for the designer to recheck. The designer writes no wiring for any other method; there the writer's stop is the net: it stops with 1 reason of a closed list (such as input nothing provides, a signature the stack cannot carry, a test that cannot reach its branch, behavior the design did not decide, a migration order that cannot build), a row of design.md the designer reads as data. A writer fills a getter or a failure text itself and lists it, and stops only on a gap of a type, a placement or a response.
- **Why:** Wiring the model does not hold cannot be checked, and a stop with a named reason lets the designer read the gap as data.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/design/references/design-checks.md
- **Keywords:** design skill, root name, writer stop, stop reasons
- **Merged:** D224, D225, D228

---
## D198 A depth judge of the design skill, framed by cognitive failures

- **Status:** OPEN / fix owed
- **Idea:** A review judge could judge depth, but no review judge reads the forecast.
- **Decision:** The depth judge is an agent of the design skill, run by the designer and never by the review workflow: 1 call per level that hides a choice, with the level, its implementations, the forecast line and the callers of the owner. Its 2 findings take the book's frame: a level with 1 answer and no forecast is a boundary that hides no decision, the over-extraction failure; a choice copied into the methods of 1 class is a decision in many places. The forecast line is evidence that decides between them, never the check.
- **Why:** The prepare command ignores decisions, so a review judge cannot read the forecast, and a check framed by a cognitive failure reports only shapes that cost the reader.
- **Decided:** 2026-11-04
- **Keywords:** forecast, over-extraction, Depth Is a Design Decision, Open-Closed Principle

---
## D200 The loop stops on a finding open 2 rounds in a row; autonomous dispositions are checked by script

- **Status:** DECIDED / changed
- **Idea:** In autonomous mode, enough dispositions bring every loop to 0.
- **Decision:** A display name with an open finding in 2 rounds in a row goes back to the designer once, with both findings as 1 design problem; open in the next round, the loop stops. In autonomous mode only dispositions a script checks stand: outside the change, where git shows the cause lines untouched, and project convention, where a conventions file covers a rule marked narrower than the book, which clears no check today; also a reason of the decided list with decidedBy, and question to the author on an item to consider (D338). Every other reason goes to a person: fix apart, every output another system reads, and exempt by the book, which needs the manuscript. Autonomous mode ends in a pass, a stop with a named reason or a question, never a silent 0.
- **Why:** An abstraction that stays open after 1 change by the designer is a design problem more rounds do not solve, and an agent that may clear any finding turns the pass rule into a count of its own choices.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/design/references/design-rounds.md
- **Keywords:** design skill, stop condition, open-after-designer, send line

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
## D214 Autonomous answers take the recommendation; a new output is a design decision

- **Status:** DECIDED / changed
- **Idea:** In autonomous mode every question stops the plan, and the writer chooses the form of a new response.
- **Decision:** Autonomous default takes the recommendation of every kind of question, printed in design.md as taken by default; for a failure policy it is the first choice of the failure line. Stop stands only for a change of an existing output that a program outside the application reads. The form of a new output, such as the status code of a new failure or the fields of a new response, is no question but a design decision the designer writes: each entry lists its responses per outcome with status and type, and every created or modified value type lists every field with a type that says its unit or form. An exit names the type it throws or returns on failure and the handler that takes it; the framework is never the type of a response, and an exit the framework's default response writes is listed as such. The writer fills a getter and a message text where the model names the field and type.
- **Why:** An output another system reads never changes without a person, but the form of a new output has 1 answer the designer can give, and a field with no unit lets 2 writers read 1 value in 2 units.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/design/SKILL.md
- **Keywords:** design skill, autonomous mode, responses, field-without-type
- **Merged:** D231, D237, D238

---
## D220 The migration script orders the steps and reports an order that cannot build

- **Status:** DECIDED / changed
- **Idea:** The writer finds the order of work by itself.
- **Decision:** The migration script writes the steps per migration group in group-number order, and in each group in 7 stages: folders, moves and renames, created classes, changed members, bodies, removals and tests. A created folder never stands under the created classes; a created class carries its bodies, because a file of signatures alone does not compile; a move or rename lists the files that import the moved class; a class with no group is in group 1. The script reports an order where a step of group n names a class or file that a later group creates, and it reorders nothing.
- **Why:** The stages are an order of work each writer can build, and a script that reorders groups would undo the designer's boundaries.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/design/references/design-checks.md
- **Keywords:** design skill, migration group, stages, group-order-broken
- **Merged:** D227

---
## D229 A modified class is listed whole; its existing defects are fixed in a group of their own or left with a reason

- **Status:** DECIDED / changed
- **Idea:** A modified class lists only the new members, and its existing defects pass as outside the change.
- **Decision:** The model lists a modified class whole: every field with its type and every public member, the untouched methods marked unchanged with no body; the design check verifies the mark against the current tree and reports an unlisted field or a method marked unchanged but changed. An existing defect the design fixes goes under existing defects with its fix and a group number no class takes, and the migration writes that group; one not fixed carries the reason instead, never both and never neither. An entry the change touches lists every exit on its path, existing ones included. A finding on an existing field or member of a modified class that the change neither renames, retypes nor rewrites takes outside the change, verified against the base commit (D298).
- **Why:** The review judges an edited class whole, so the shape check must see what the review will see, and an existing gap on a changed path that no line names is a gap the user never sees.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/design/references/design-model.md
- **Keywords:** design skill, existingDefects, field-unlisted, exit-unlisted
- **Merged:** D246, D223

---
## D232 Depth only for 2 answers today or a second answer the roadmap names

- **Status:** DECIDED / changed
- **Idea:** A high forecast of change adds a boundary that hides a choice.
- **Decision:** A boundary that hides a choice stands only where 2 or more answers exist in the system today, or where the roadmap names a second answer (a forecast line with roadmap evidence and a new variant or replaced technology). Every other forecast adds no depth whatever its band: the minimum fix stands, and design.md records the forecast beside its owner for the next design. A line with no evidence counts only for the record. With a user, a high forecast from the domain on 1 answer is still a question with the minimum fix as recommendation. The forecaster file states what the user can expect: the part that changes on young code, and no reliable signal on mature code.
- **Why:** A forecast names which owner may change but not reliably the kind of change, a new rule or caller changes a body or callers which no boundary helps, and where a rule is unsure the book's default, the minimum fix, wins.
- **Decided:** 2026-11-04
- **Refs:** plugins/laminar/skills/design/references/designing.md
- **Keywords:** design skill, forecast, new variant, replaced technology

---
## D249 The commit gate no longer asks on a new tracked path

- **Status:** DECIDED / changed
- **Idea:** The commit gate asks before every commit that tracks a new path.
- **Decision:** The commit gate does not ask when a commit tracks a new path. Every refusal stays: a defect in a staged file (a private file, an excluded file name, a client word), a skipped check that guards the public tree, and a missing or stale checklist stamp. The staged-private check still lists a new path as informational, and the push hook still asks, so a new path is seen before it goes public.
- **Why:** A question on every new file asks about the normal case and trains a yes; the refusals and the push question guard what can go public.
- **Decided:** 2026-11-05
- **Refs:** .claude/skills/hook-scripts/scripts/commitGate.mjs
- **Keywords:** maintainer hooks, staged-private, push hook, hooks

---
## D251 The round script records each round and prints when the loop stops

- **Status:** DECIDED / changed
- **Idea:** The session reads the loop of rounds from the reviews alone.
- **Decision:** A round script records each round and prints the counts per finding, the comparison per finding key, the disposition defects, the send lines and the loop line. The finding key is the display name and the check, the judged keys come from the prepare file, and the text of a finding is never matched. A vanished finding is closed by a fix where the round before sent it to the designer or a writer, else it vanished with no fix step, and both are counted. A key no round judged stays open; it closes by the model only where the model removes or renames its abstraction. The loop line takes the first matching rule: pass, closed finding returned, ceiling reached, open after designer, new findings on fix-created code (more than 50 percent of appeared findings), no lower count, else continue. A closed key that returns is followed across a rename or move by oldName and the model of the round before.
- **Why:** Judge variance makes a finding vanish with no fix, a key no review judged cannot close, and a rename must not make a returned finding look new.
- **Decided:** 2026-11-05
- **Refs:** plugins/laminar/skills/design/references/design-rounds.md
- **Keywords:** design skill, recordRound, loop line, finding key
- **Merged:** D201, D255

---
## D265 The judge Type per Variant ships as it is

- **Status:** DECIDED / changed
- **Idea:** A judge raise that the verifier always rejects is a defect of the judge body.
- **Decision:** The judge Type per Variant ships with no body change. The ship rule of a judge is the grade after the verify stage. The body is revisited where a real run keeps a control of its class, such as a sealed type with its own data per case, or where its raise rate on its case rises above 2 of 3 runs.
- **Why:** The review is judge, refuter and verifier by design, so a raise the verifier rejects is the pipeline working, not a defect of the body.
- **Decided:** 2026-11-05
- **Refs:** plugins/laminar/agents/review/design/judge-type-per-variant.md
- **Keywords:** design skill, ship rule, verifier, raise rate

---
## D266 The pinned forecaster and writer agents ship

- **Status:** DECIDED / changed
- **Idea:** The forecaster and the writer stay as prompts the session builds.
- **Decision:** The forecaster and the writer ship as pinned agent types, each with its model, effort and tools in its file. An arm of a wording test is worse on a measure only where its runs fall outside the spread of the runs of the other arm. A writer body that keeps a class of finding its test named comes back as a wording change with its own A/B.
- **Why:** A pinned agent runs the same body, model and tools in every session, so its wording test measures what ships.
- **Decided:** 2026-11-05
- **Refs:** plugins/laminar/agents/design/design-forecaster.md
- **Keywords:** design skill, pinned agent, design-forecaster, design-writer

---
## D268 The design skill ends at the plan

- **Status:** DECIDED / changed
- **Idea:** The design skill starts the writers and runs the review itself.
- **Decision:** The skill ends at the plan. A start command begins each plan: it fixes the base commit and the plan commit, whose tree the design check and migration read as the current tree, numbers the plan and carries the earlier model onto it, so no script reads a working tree with a writer's files in it. A finish command runs the design check, render and migration in order, stops at the first that fails, and writes the findings, the cut migration, the dispositions and a machine-read outcome with a plan line ready, question or stop. A calling session reads the outcome, never the prose. Every method or variable finding gets a finding step or a no-step line; the decided list names a finding by number or display name with its check, and a reason outside the closed list refuses the whole list. A writer stop is stored with its plan, and a second stop on the same place is a question with a user and ends the plan in autonomous mode.
- **Why:** A calling session that runs its own writers and reviews needs a plan with a machine-read outcome, and a plan that reads a fixed commit is not changed by files a writer left.
- **Decided:** 2026-11-05
- **Refs:** plugins/laminar/skills/design/SKILL.md
- **Keywords:** plan only, outcome.json, plan commit, base commit
- **Merged:** D243, D253

---
## D269 A changed public member updates its readers in the group of the change

- **Status:** DECIDED / changed
- **Idea:** The readers of a changed member are left to the group that owns them.
- **Decision:** A changed public member, a rename of a class, method or field, a removed name or a changed signature, has its reader files updated in the migration group of the change, so that group builds alone. A signature compares the parameter count, parameter types by position and return type; a parameter name or package alone is no change. Where a reader is a changed class of a later group, the step names it as change only the lines the new signature breaks, its test substitutes get the same line, and the later group's step says the earlier group changed those lines. No class moves and no group is reordered; a nested class takes its whole dotted oldName; a cut plan keeps the test steps of the changed classes.
- **Why:** A group that does not build alone stops its writer, and moving or merging groups would undo the designer's boundaries.
- **Decided:** 2026-11-05
- **Refs:** plugins/laminar/skills/design/references/design-checks.md
- **Keywords:** design skill, migration, reader files, changed signature
- **Merged:** D275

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
## D277 A method name that ends in a preposition is a prediction failure, also where it starts with a verb

- **Status:** DECIDED / changed
- **Idea:** The rule on a name that ends in a preposition holds only for names that do not start with a verb.
- **Decision:** The rule holds also for a name that starts with a verb: a boolean question ending in a preposition and a verb with its object and a preposition are both prediction failures; a verb with its particle, such as a sign-in name, takes a synonym. The script settles the last word against the closed list of D280; a word at the start, with, stays with the method judge, because its copy exemption needs the body; a name written as 1 word is never split. Names a language or framework fixes stay exempt. The code-style naming section holds the same reach.
- **Why:** A name ending in a preposition leaves its object outside the name, and a script form gives the same verdict on every run.
- **Decided:** 2026-11-10
- **Refs:** plugins/laminar/agents/review/simplicity/judge-method.md
- **Keywords:** review: names and values, end word, verb with particle, script finding
- **Merged:** D278

---
## D280 1 list of end words serves the method judge, the script and the code-style skill

- **Status:** DECIDED / changed
- **Idea:** The judge, the script and the code-style skill each read a different list of end words.
- **Decision:** The rule stays ends in a preposition, open in the text of the judge and the code-style skill. The script holds 1 closed list in the vocabulary: the 11 words of the rule plus a wider set of prepositions. A word outside the list stays with the judge and joins the list in its own change, with 1 line on why it holds across stacks. Names a language or framework fixes stay exempt.
- **Why:** 1 list gives 1 verdict, and a closed list lets a script settle a name the same way every run while the open text keeps the judge free for a new word.
- **Decided:** 2026-11-12
- **Refs:** .claude/skills/run-checklist/data/vocabulary.md
- **Keywords:** review: names and values, end word list, preposition, vocabulary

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
## D288 The class judge judges an interface as the class it is split from

- **Status:** DECIDED / changed
- **Idea:** An interface with only operations and no field passes the class judge although it is named for data.
- **Decision:** An interface is judged as the class it is split from: where its operations store and fetch the things its name names, it does the work of a repository, and a name for data is a prediction failure while a name for that work passes. An interface holds no field, but its language can declare the data as a type, so the rule on a name that names data applies.
- **Why:** Callers read an interface as the class behind it, so its name must predict the same work.
- **Decided:** 2026-11-12
- **Refs:** plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** review pipeline and output, repository, name names data, prediction failure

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
## D299 Every judge runs on Sonnet

- **Status:** DECIDED / changed
- **Idea:** Move judge roles to Haiku at low effort to save cost.
- **Decision:** Every judge runs on Sonnet, in its agent file and in DEFAULT_MODELS of the judge workflow; a check moves to Haiku only after it matches Sonnet on items it was not tuned on (D335).
- **Why:** The saving is a small share of a review, and Haiku misses expected findings Sonnet keeps and leaves optional fields out of its return.
- **Decided:** 2026-11-13
- **Refs:** plugins/laminar/workflows/review-judge.js
- **Keywords:** review pipeline and output, model, Haiku, DEFAULT_MODELS

---
## D301 An owner may carry its values as its body; 2 design checks recheck an owner without its values and a repeated table

- **Status:** DECIDED / changed
- **Idea:** An owner of a decision carries no body, so the writer may copy the table of the decision into another class.
- **Decision:** An owner of the model may carry a body that holds only its values: the literal table, set or constant of the decision and its return, with no branch, call or computation. The design check prints 2 recheck cases, never defects: an owner method with at least 1 parameter that holds no values, and a table that another body or named file of the tree holds again.
- **Why:** A decision whose values stand in no line of the model has no owner a writer can see, so the writer copies the values where it needs them.
- **Decided:** 2026-11-12
- **Refs:** plugins/laminar/skills/design/references/design-model.md
- **Keywords:** design skill, decision table

---
## D304 No build wrapper binary in the public tree

- **Status:** DECIDED / no change
- **Idea:** A Java fixture needs a build tool, and a wrapper jar in a base diff would provide it.
- **Decision:** No wrapper jar enters the public tree; the harness puts a cached build tool on the PATH.
- **Why:** A binary in a published tree cannot be read or reviewed, and the harness can supply the tool outside it.
- **Decided:** 2026-11-16
- **Keywords:** eval method and measurement policy, one-shot measure, wrapper jar

---
## D305 The class key of a removed test stays and stays required

- **Status:** DECIDED / changed
- **Idea:** The class key of a removed test repeats what file already says.
- **Decision:** The key stays and stays required, because file is the test file and class is the class whose code removes the check: 2 facts, and the migration cannot find the group of the step from file alone. The design check reports a class the change neither creates, moves, modifies nor removes, and a test path with no class is a defect, never a silent fall to group 1.
- **Why:** 2 fields that hold 2 facts are both needed, and a silent default group hides a gap of the model.
- **Decided:** 2026-11-16
- **Refs:** plugins/laminar/skills/design/references/design-checks.md
- **Keywords:** design skill, tests.removed, test-without-group, migration group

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
## D312 What makes a type a domain object

- **Status:** DECIDED / changed
- **Idea:** The design and code-style texts push the designer to create types, so a type can look like a domain object while it is not.
- **Decision:** A domain object is built around the domain and may hold functions or only data. A type that is no thing of the domain must not be named, formed or placed as one: an aggregate of values or parameters that travel together belongs to the service that needs it, and a holder of functions, rules or constants is a utility or service class, not a record. Directions that create types, such as moving fields into a type of their own or keeping data apart from work, are options beside simpler fixes, never the only fix; a plain list or map is preferred to a type that only wraps a collection. The designer asks first whether an abstraction is a domain object or an operation on one.
- **Why:** A type that looks like a domain object makes the reader expect a thing of the domain and its rules, and a wrapper with no rule adds a name and hides nothing.
- **Decided:** 2026-11-16
- **Refs:** plugins/laminar/skills/design/references/designing.md
- **Keywords:** review: methods and classes, identity, wrapper type, parameters travel together

---
## D314 A module finding is on the change by what the change touched in its place

- **Status:** DECIDED / changed
- **Idea:** At module scale, the kind of folder and the judge's own mark decide whether a finding is on the change.
- **Decision:** The test is whether the defect would be there without the change's lines, which are what arrived, left or was created as well as written. A module finding is on the change where a file its evidence names was added or moved in or has a changed evidence line, or where a belonging answer that is not yes names a file or folder the change created, added, moved in or out, or removed.
- **Why:** A folder finding is often caused by what the change moved in or out, not by a line it wrote.
- **Decided:** 2026-11-16
- **Refs:** plugins/laminar/skills/review/scripts/code/inputs/change/PublicChangeKinds.mjs
- **Keywords:** design skill, removedPaths, pathsMovedAway, belongingAnswer

---
## D319 Judges join shape runs one at a time; a partial rename and a class left with no caller are recheck cases; a writer keeps an honest business act name

- **Status:** DECIDED / changed
- **Idea:** Every review judge runs in a shape run to cut writer stops, and the design skill misses renames, unused classes and false name findings.
- **Decision:** (1) Review judges join shape runs one at a time: the decision judge with a slice showing shared constants and the called bodies of its class, then the prevention judge on the signatures, field types and bodies the model holds, and any other only where a real stop shows it would have caught the defect; in a shape run the variable judge judges 1 item per class of a created or modified file for its fields and 1 per variable of a modeled body, test files and moved classes give none, and prepare names every test body it leaves out, so no drop is silent. (2) 2 names for 1 value inside 1 module are an incomplete mental model, so a rename reaches every place of that module, locals and parameters included; across an application, system or module boundary 2 names may stand; the design check reports a name that still holds a replaced word as a recheck case. (3) A finding asking the name of a business act to list an effect its body already calls as a named part is false (D DL-69). (4) A class the change's own steps leave with no caller is a defect of the change: the design check reports it as a recheck case and the designer marks its file removed or says why it stays.
- **Why:** Each judge in a shape run adds cost and variance to every run, a reader who changes 1 of 2 names of 1 value builds no model that holds the other, and a name fixed after the code is written costs more than a judge call on the shape.
- **Decided:** 2026-12-01
- **Refs:** plugins/laminar/skills/review/scripts/review/prepare/selection/ReviewFilter.mjs
- **Keywords:** design skill, shape run, decision judge, prevention judge
- **Merged:** D287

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
## D323 A check at the entry and a check of the stored object are 2 owners, and a project convention can take the place of a narrow rule

- **Status:** DECIDED / changed
- **Idea:** A check of the same value at the entry and in the domain object that stores it is a repeat, and a project cannot set aside a rule of the skill narrower than the book.
- **Decision:** The check at the entry and the check of the object that stores the value are 2 owners of 2 rules, so neither repeats the other, and the rule against a check inside holds only for a rule no object stores. The review reads the project's conventions folder and files no finding whose only ground is a code-style rule narrower than the book that a project convention overrides. The variable judge calls a constant noise only where its name says nothing more than its literal says on its line; a constant named for its business purpose, purpose first and kind word last, is never asked to be inlined whatever its count of uses.
- **Why:** An entry and a domain object that check the same value hold 2 rules that can drift apart, and a narrow rule is a convention a project may set differently.
- **Decided:** 2026-12-02
- **Refs:** plugins/laminar/agents/review/correctness/judge-validate-at-the-boundary.md
- **Keywords:** review pipeline and output, Validate at the Boundary, invariant, domain object

---
## D335 The review judges move to a split by natural question, Sonnet first

- **Status:** OPEN / fix owed
- **Idea:** 1 judge body of many rules works worse and varies more than 1 call per question.
- **Decision:** The judges move to a split by natural question boundaries, 1 question per call, on Sonnet as the base model; a check moves to Haiku only after it matches Sonnet on items it was not tuned on, and effort is not a lever. The migration ends with a run of the existing evals on a fresh held-out set, judged against today's whole body.
- **Why:** A failure stays local to 1 check so each can be fixed and tested alone, while a body of many rules hits the size limit and varies between runs.
- **Decided:** 2026-12-03
- **Keywords:** review pipeline and output, micro-check, Haiku, judge body

---
## D338 An item that the code itself answers is never a question to the author

- **Status:** DECIDED / changed
- **Idea:** The designer passes a kept item of the review to the author as a question although the tree answers it.
- **Decision:** Where the tree answers the confirming condition of an item, or the item restates an option the design already decided, the designer settles it from the code in autonomous mode and records the evidence as the reason class shown by the code; a question to the author is only for what the code cannot show. An item to consider is no question: it stays in the findings marked to consider with no step, the outcome lists it as a consideration and stays ready where these are the only open items, design.md holds it under To consider, and its disposition is question to the author with no decidedBy, which autonomous mode allows. In autonomous mode any other designer reason outside outside the change and project convention is reported as not autonomous. A finding a finished group of an earlier plan fixed is carried as fixed by that plan, and stopped groups and the groups that depend on them are planned again.
- **Why:** A judge reads only the code of its own call, so it can keep an item the rest of the tree answers, and items to consider stand on most changes, so a question for each would end most autonomous plans.
- **Decided:** 2026-12-03
- **Refs:** plugins/laminar/skills/design/references/design-findings.md
- **Keywords:** review pipeline and output, shown by the code, designer, autonomous mode
- **Merged:** D270

---
## D339 A check that several domain objects need is owned by a validator that takes the domain object

- **Status:** DECIDED / changed
- **Idea:** A check that 2 domain objects call, such as the fit of values to a storage column, lives on an id type, in a class of static functions, or in a value type made only to host it.
- **Decision:** Such a check is owned by a regular validator class that takes the domain object itself, not by the id type and not by a value type invented only to host the rule; for a storage column constraint the framework's declarative constraints are the likely form. A rule of what 1 object holds stays owned by that object.
- **Why:** A type invented only to host a rule looks like a thing of the domain while it is not (D312), and an id type that checks another field holds a decision that is not its own.
- **Decided:** 2026-12-03
- **Refs:** plugins/laminar/skills/design/references/design-decisions.md
- **Keywords:** review: methods and classes, owner of a check, storage column, invented value type

---
## D340 A shape item on unchanged code in a later plan is checked and finished, never blocking

- **Status:** DECIDED / changed
- **Idea:** A later shape run that raises a new item on code nobody changed holds the plan open.
- **Decision:** Such an item is judge variance: the designer settles it from the code with the reason class shown by the code, and the plan finishes. A later shape run judges only what changed, its callers and the open items; code an earlier whole shape run judged unchanged with no kept result is listed as judged unchanged, so a kept result on it moves to the items to consider. A fault the change did not add stays outside the change, also where it moved that code: the merge reads a line that only points the same calls at another object, equal to an adjacent removed line once receivers and qualifiers are taken out, as unchanged for the in-the-change mark, while the judges still read it as changed; lines with super before a call, a lambda parameter or new in a chain, quoted text, several lines or past 1000 characters stay changed.
- **Why:** An item on code that did not change and that an earlier run judged clean is variance of the judge, and such a line's whole cause stood in the base.
- **Decided:** 2026-12-03
- **Refs:** plugins/laminar/skills/design/SKILL.md
- **Keywords:** design skill, shape run, judge variance, shown by the code
- **Merged:** D353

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
## D354 The team setup lives in this public repository, with no companion repository

- **Status:** DECIDED / changed
- **Idea:** A private setup of 1 person is made available so that any team member can continue the work with their own Claude.
- **Decision:** There is no companion repository: the development setup, rules, skills, hooks, tools, settings and records, is published in this repository. The book stays a private repository the team can read, and its path is a field of the local settings.
- **Why:** 1 repository is 1 clone and 1 history for a teammate, and a setup kept apart from the code it governs drifts from it.
- **Decided:** 2026-12-07
- **Refs:** AGENTS.md
- **Keywords:** book root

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
- **Decision:** The shared settings hold a default projects root that the local settings may override. A project is registered where the ignored folder .workspace/projects/<name>/ exists and the folder of that name under the projects root is a git repository or a folder of repositories, or where its project.json gives its path; every repository under it belongs to the project, its data per repository may stand in <name>/<repo>/, and a command that needs 1 repository takes <name>/<repo>. The client words are the folder name, the names of its repositories, the owner and name of each remote, and words.txt; they may stand only under .workspace/projects/, which the client-words check leaves out while it checks everything else, and the files of the local excluded list stay outside the repository in any form. A tracked record names a project only by its alias. A tracked file may carry counts, sizes and dates of the work on a project (D417). The data of a project stays private to each person and is never shared through a repository; each teammate rebuilds their own measurement set and run results. With no project folder there are 0 words and the check passes.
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
- **Merged:** D376

---
## D369 A decider rules on each day-to-day question, and every ruling is logged in the same turn

- **Status:** DECIDED / changed
- **Idea:** Who rules on the day-to-day questions of a track.
- **Decision:** A decider, an Opus subagent or a decider session, rules on each day-to-day question in the place of the maintainer, also on open questions and word senses, after an independent Opus critic, or brings it to the maintainer where it cannot or should not rule. Every ruling is logged in the same turn, before the work it governs starts, and the main session writes the line of a ruling itself, as it writes a new row of the vocabulary that a subagent reports; every other change of a file goes to a subagent. The push, the book, the GitHub setup and a change of the settings of Claude Code, in .claude/settings.json or in the profile of a person, stay with a person, and a change of the settings needs the own yes of that person.
- **Why:** A person asked only where a person must decide is interrupted less, and a ruling that lives only in a conversation is lost when the context is compacted.
- **Decided:** 2026-12-07
- **Refs:** .claude/rules/decider.md
- **Keywords:** Opus critic, delegation, coordination
- **Merged:** D181.43

---
## D370 The reader of the decisions format is copied into the laminar tooling

- **Status:** DECIDED / changed
- **Idea:** The reader of the decisions format is used as a dependency on the book plugin, or copied.
- **Decision:** decisions.py and decisions-format.md are copied into the checklist skill, with 1 line at the head of each naming the source repository, path and commit of the copied content; the helpers it imports are copied or replaced, and a later format change is copied by hand with a new source line.
- **Why:** A teammate who clones this repository needs no second repository to read the records, and a copy pinned to a named commit does not change under them.
- **Decided:** 2026-12-07
- **Refs:** .claude/skills/run-checklist/scripts/decisions/decisions.py
- **Keywords:** copy, dependency, book plugin, source line

---
## D371 The old maintainer tooling stays frozen locally until the cut-over lands, with no compatibility export

- **Status:** DECIDED / changed
- **Idea:** Delete the old ignored tooling at the cut-over, or give the new settings loader a compatibility export for it.
- **Decision:** The old ignored tooling and its config stay frozen and untouched in a local tree that still holds them until the cut-over lands, then are deleted by literal paths after a backup; the delete is a published ticket of the team-setup initiative, which does not wait on the end of the one-shot work, and the move of local data stays local. The team-setup initiative closes first, and the 0.80.0 release work waits on that close (D407). The settings loader lives only in the checklist skill with no compatibility export for the old config, and no live text names a path under the frozen folder. The local data of a project moves into its project folder only after the one-shot work has ended and the cut-over landed: copy, point the local settings at the copy, check at $0, then delete the old folders.
- **Why:** A legacy name in a tracked skill would publish a reader of a private file, and deleting the old tooling before the cut-over breaks unfinished work that calls it by path. A delete that waits on the one-shot work, while the one-shot work waits on the close of the team setup, leaves both waiting.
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
## D383 A real change keeps its code, and only the words of the project's word list are replaced

- **Status:** DECIDED / changed
- **Idea:** A case from a real change of a project is rewritten more than its private words need.
- **Decision:** A real change of a project enters only the measurement set in its project folder, and its code stays as it is; only the client words are replaced (the folder name, the owner and name of its git remote, the words of its word file), and every other word of the real code stays, package, class and domain names and comments included. Where a case leaves the project folder every listed word is replaced, and a case-insensitive grep of its folder for each listed word, given on the command line only, returns nothing before it is written. A case of the published suite is written fresh in a fictional domain, or taken from the book.
- **Why:** Each other edit changes what the case measures, while a client word may stand only in the project folder.
- **Decided:** 2026-12-07
- **Refs:** AGENTS.md
- **Keywords:** fixture, measurement set, private evaluation set, client word
- **Merged:** D181.46

---
## D386 The excluded-content check subtracts public text

- **Status:** DECIDED / changed
- **Idea:** The publish checks report public text and the ids of the records as leaks.
- **Decision:** The excluded-content check leaves out import and package lines and subtracts the text that already stands in the tree at the start of the range and in the manuscript of the book, read from the book root of the local settings; where the book is not set up it skips that subtraction and prints a line that says so. A match is fixed at its source, never by an exemption for text the plugin already ships (D419). The ticket rule of the publish check is dropped with its known-names list, because the client words of the registered projects cover client names.
- **Why:** Text already public cannot leak, every member has the book, and the ticket-shaped ids the dropped rule raised were fictional fixture ids.
- **Decided:** 2026-12-07
- **Refs:** .claude/skills/check-before-push/scripts/excluded-content-check.mjs
- **Keywords:** publish check, import lines, book subtraction, book subtraction
- **Merged:** D388

---
## DL-6 The kind of a new type: domain object, carrier, work or support, in that order

- **Status:** DECIDED / changed
- **Idea:** A new type is designed by a fixed sequence that starts from the operation, and not by rechecks of 1 form after another.
- **Decision:** Before a type is added, the designer writes in 1 sentence what the operation does and which existing abstractions it uses, and work an existing abstraction owns becomes a method there. Each remaining need takes the first kind that fits, in this order: domain object, carrier, work, support. The designer judges a domain object from its own knowledge of the domain and writes the kind and 1 sentence on what the thing is in the business, with no quote or glossary asked as proof. A support that needs a type may nest in the class that needs it or stand beside it; it stays out of the domain model and its name claims no business thing. The design check decides only what the model shows, the kind against the fields and the zone.
- **Why:** A type of the wrong kind makes its name promise what its fields do not hold, and a sequence that starts from the operation asks the same questions of every type, while a list of forms catches only the forms it names.
- **Decided:** 2026-11-17
- **Refs:** plugins/laminar/skills/code-style/references/modules.md
- **Keywords:** design skill, kind sequence, represents, prediction failure
- **Merged:** DL-5, DL-7, DL-9

---
## DL-8 A decided finding whose lines changed since the decision is shown apart

- **Status:** DECIDED / changed
- **Idea:** A decided finding matches again after its method changed, so a decision on old lines hides a finding on new lines.
- **Decision:** The match of a decided finding stays. Where the lines of the abstraction changed since the decision, the finding is shown as decided but changed since, counted apart from open and decided findings; the change is read from a fingerprint of the lines the decision was made on, and a decision with no fingerprint stays decided. Rejected: keep every match as decided, and reopen every decided finding on any change.
- **Why:** A decision holds for the lines it was made on, and a script compares a fingerprint at no cost, so a person reads again only the decisions whose lines changed.
- **Decided:** 2026-11-17
- **Refs:** plugins/laminar/skills/review/scripts/review/render/RenderStep.mjs
- **Keywords:** review pipeline, decided but changed since, lines fingerprint, carried decision

---
## DL-11 The answer of 1 call is a carrier named after that call, with no fixed ending word

- **Status:** DECIDED / changed
- **Idea:** A type that only 1 call returns is designed as a domain object and named for the act.
- **Decision:** A type that only 1 call returns and nothing stores or reads again is a carrier, also where a person who uses the application has a word for it, and is named after that call; a type among the domain objects named for the act is wrong, and so is the domain object itself as the answer where the call answers more than that object. The skill fixes no ending word such as Result; a project convention may. The design check reports this form as a defect naming 2 ways out, add to the model what stores or reads the type again, or mark it carrier and name it after the call, and it reads a carrier nested in a changed file.
- **Why:** A type 1 call returns and nothing keeps holds the answer of that call, a domain noun on it makes the reader expect a thing the business keeps, and an ending word 1 project chose would make the review report the good code of every other project.
- **Decided:** 2026-11-17
- **Refs:** plugins/laminar/skills/code-style/references/modules.md
- **Keywords:** design skill, result type, name after the call, fixed name word
- **Merged:** DL-12, DL-36

---
## DL-13 The design starts with the abstractions; variants and value words

- **Status:** DECIDED / changed
- **Idea:** The designer places owners and parts before it knows which abstractions the use case has, and treats every variant word as a type.
- **Decision:** (1) Every design goes through abstraction design first: for each abstraction decide whether it is a domain object or an operation on one, then what its boundary hides from its caller, then what belongs inside, asking the same questions of each part, because abstraction levels nest inside abstractions. (2) For 2 variants of 1 thing a closed set in a field and a hierarchy of 2 types both pass, and the choice rests on a real difference in data or rules; a word that only says which value 1 property has stays in a field and out of the type name, also where every instance has the same value. (3) Where the request and result types of an api stand is the project's choice; the design check asks only that a new one stands with the other request and result types of its module.
- **Why:** A design that starts from the suggested implementation keeps that shape even where the abstractions are wrong, and a value word in a type name promises a difference the data does not hold.
- **Decided:** 2026-11-17
- **Refs:** plugins/laminar/skills/design/references/designing.md
- **Keywords:** design skill, abstraction design, domain object or operation, closed set

---
## DL-14 A part of a domain object stands with its whole, and Facade is a word of the industry

- **Status:** DECIDED / changed
- **Idea:** A part of a domain object, such as the lines of an order, stands loose beside the domain objects in their folder.
- **Decision:** A type that holds a piece of the data of 1 domain object is nested in it or stands in a subfolder named for it, never loose beside it; where the parts grow, the subfolder gets its own folders. Facade is a known pattern, so its word is a word of the industry like Repository.
- **Why:** A part loose beside its whole leaves the reader to find which whole it belongs to, the unnamed part failure.
- **Decided:** 2026-11-17
- **Refs:** plugins/laminar/skills/code-style/references/modules.md
- **Keywords:** design skill, partOf, nested type, subfolder

---
## DL-15 A name word comes from the industry, the language and the framework, and a project fixes its own

- **Status:** DECIDED / changed
- **Idea:** The skill fixes name words of its own, such as an ending word for a result type or an Enum suffix for a closed set.
- **Decision:** A shipped rule fixes no name word and no folder the book does not state. It asks for the word the industry and the language or framework commonly give that work, such as Repository, or Dao where that is the common word, or such as Status for a closed set of values, where such a word exists, and gives words only as open examples. A general word such as Utils names no data and passes, a domain object takes no role word, and a class or closed set a change neither adds nor renames keeps its name. A project conventions file fixes a word for its project and wins; the plugin asks no Enum suffix. The rule is narrower than the book.
- **Why:** A reader who knows the common word knows what a class does before opening it, and a word 1 project chose makes the review report the good code of every other project.
- **Decided:** 2026-11-17
- **Refs:** plugins/laminar/skills/code-style/references/naming.md
- **Keywords:** code-style, name words, project convention, Enum suffix
- **Merged:** D181.24

---
## DL-18 A class that holds a collection and looks 1 up is work, not a domain object

- **Status:** DECIDED / changed
- **Idea:** A class that holds a list of elements and finds 1 of them is designed as a domain object or a record among the domain objects.
- **Decision:** A class that holds only 1 collection of another class of the model and looks 1 up is work, a service, never a domain object, record or type in the folder of the domain objects; marked work or support it raises nothing. There is no default between a field of the class that uses the lookup and a class of its own. A class of its own that only picks 1 implementation for an input says what it picks and ends in Resolver or Service, because a registry is a place other code adds to and that word predicts an add the class lacks. The implementations come as a list or a map.
- **Why:** A type that holds only another type's collection holds no data of its own thing, so a domain object's name on it promises fields it does not hold.
- **Decided:** 2026-11-17
- **Refs:** plugins/laminar/skills/code-style/references/modules.md
- **Keywords:** design skill, holder, lookup, collection holder
- **Merged:** DL-28

---
## DL-22 A domain object holds the checks of its own state, and a rule about 2 domain objects has 2 homes

- **Status:** DECIDED / changed
- **Idea:** A domain object with behavior means every rule that reads the object moves onto it, the common confusion between rich and thin models.
- **Decision:** A domain object holds the checks of its own state over its own data; having methods does not mean each rule that reads it goes onto it. Its method reads only its own data and the values it takes, which are a plain value, a value of its own type or a type it holds as data; a value carrying the data of another thing goes with its rule to a class of work. A rule between 2 values of 1 type stays on that type, such as money added to money. A rule about 2 domain objects stays on 1 of them where it takes the other's data as plain values, or goes to a class of work that takes both; both pass and every caller calls the 1 chosen. A parameter whose type is another domain object the object holds in no field is the form to avoid. No judge reports a rich or thin model as a defect, because the book takes no side.
- **Why:** A rule that weighs 2 domain objects is the natural work of neither, and on 1 of them it ties that object to the other's data.
- **Decided:** 2026-11-17
- **Refs:** plugins/laminar/skills/code-style/references/classes.md
- **Keywords:** design skill, code-style, rich domain model, anemic
- **Merged:** DL-19, DL-20, DL-23, DL-37, DL-38, DL-44

---
## DL-32 A boundary takes the known form of the framework, then of the language, then of the Gang of Four

- **Status:** DECIDED / changed
- **Idea:** The designer invents its own shape for a boundary where a well-known pattern exists, or adds a pattern where none is needed.
- **Decision:** Where a case of the depth rule adds a boundary, the designer takes the known form the framework in use gives for that choice, else the language's, else one of Design Patterns by the Gang of Four. A known form that goes against a design direction of the book or a format of the skill is never used, and a known form is never by itself a reason to add a boundary. No Gang of Four pattern goes against the book as a catalog, and a misuse such as a factory where nothing varies is limited by the other directions. The order is a rule of the skill, narrower than the book.
- **Why:** A reader who knows a known form reads its shape at once, and the framework's form fits the code around it best.
- **Decided:** 2026-11-17
- **Refs:** plugins/laminar/skills/design/references/designing.md
- **Keywords:** design skill, design patterns, framework pattern, depth
- **Merged:** DL-30, DL-34

---
## DL-41 A type for 1 value is made only where it hides a decision about that value

- **Status:** DECIDED / changed
- **Idea:** The design wraps a primitive value in a type of its own with no rule, or a rule bans every type of 1 value.
- **Decision:** There is no ban. A type that holds 1 value is right where it hides a decision about that value, such as refusing an invalid value before it stores it or a conversion; a type that only gives a primitive another name hides nothing and is not made. A domain object may take a value type with a rule of its own where it holds that type as data. The design model reference gives a type to a value only where it has a rule of its own or fields that appear together.
- **Why:** A type earns its place by what it hides.
- **Decided:** 2026-11-17
- **Refs:** plugins/laminar/skills/code-style/references/modules.md
- **Keywords:** code-style, primitive wrapper, depth that hides nothing, invariant

---
## DL-42 A named empty case on a type is fine, and a found-or-missing type as the answer of an operation is not

- **Status:** DECIDED / changed
- **Idea:** A lookup answers with a new type that holds a found item or a missing case, with named factories for both.
- **Decision:** A named value for the empty case and a factory on the type are fine on a type that has an unknown, empty or missing case, and the type answers whether a value is in that case. That shape does not fit the answer of an operation such as a lookup: no new type that only holds 1 found item or a missing case is made, and where every caller only asks whether the item is there, a method named for that question replaces the find.
- **Why:** A found-or-missing wrapper around the answer of 1 call hides no decision, while a missing case of a type that holds state is a part of that type.
- **Decided:** 2026-11-17
- **Refs:** plugins/laminar/skills/code-style/SKILL.md
- **Keywords:** code-style, lookup answer, factory, named value
- **Merged:** DL-39

---
## DL-43 A set of strategies is collected by the framework and run by the class of work

- **Status:** DECIDED / changed
- **Idea:** A set of implementations of 1 contract is wired and run by hand, or named with a word that predicts nothing.
- **Decision:** Where implementations of 1 contract each do a part of 1 work, the framework collects them, and the class of work that runs or picks them takes them as a list, or as a map its bean method or a configuration class builds. Each implementation is named for its work with a word of the industry, such as Strategy; a class of work is not named Rule or Rules, which predicts nothing here.
- **Why:** A new implementation is then new code only, and the class that runs them keeps no list of names in step with them.
- **Decided:** 2026-11-17
- **Refs:** plugins/laminar/skills/code-style/conventions/spring.md
- **Keywords:** code-style, strategy list, map of strategies, framework collection

---
## DL-45 A domain object does not build another stored domain object

- **Status:** DECIDED / changed
- **Idea:** A domain object makes another domain object that is stored, such as a repair job that makes its invoice.
- **Decision:** A domain object owns no rule that builds another stored domain object, or a part only such an object holds; that rule goes to 1 class named for that work, which builds the object and its parts together and may call another class for plain values such as amounts. A type other classes hold too, such as money, is no such object, so an order still adds up its own total, and a value type may make a new value of its own type. The rule is narrower than the book.
- **Why:** A stored thing that an act makes is a decision of that act, and 1 class of work gives it 1 home.
- **Decided:** 2026-11-17
- **Refs:** plugins/laminar/skills/code-style/references/modules.md
- **Keywords:** code-style, design skill, builds another object, class of work

---
## DL-54 Test substitutes, names of keyed collections, names that join actions, and no default ceiling

- **Status:** DECIDED / changed
- **Idea:** A test checks a call of a substitute, a keyed collection is named for its key alone, a method name joins 2 actions, and the design skill stops at a fixed number of rounds.
- **Decision:** (1) A test reads back what a substitute received: a hand-written substitute that keeps the message and a test-library substitute set up to capture the argument are both fine; where the test states a message is never sent it uses the hand-written one, because a library substitute shows that only by a check of the call. This holds for every language. (2) A collection held by a key is named for the values, a joining word such as by, the key, and ends in map. (3) A method name joining 2 action verbs with and marks a wrong abstraction, so the design check raises a recheck. (4) The design skill has no default ceiling of rounds: a loop ends on an item proven not to close or on a ceiling the input states.
- **Why:** A check of a call ties the test to how the code calls, not to what it sends; a name stating only the key predicts the index; 2 actions in 1 name are 2 abstractions in 1 method; and a ceiling no one set ends a design on an item that could still close.
- **Decided:** 2026-11-19
- **Refs:** plugins/laminar/skills/code-style/references/tests.md
- **Keywords:** code-style, design skill, test substitute, captor

---
## DL-56 Totals is no accepted plural type name

- **Status:** DECIDED / changed
- **Idea:** A plural type name such as Totals is accepted beside Utils as an exception.
- **Decision:** Totals is dropped as an accepted plural type name and Utils stays the 1 exception. A case written new names such a type in the singular; a case taken from the book as printed keeps its names. A note to the book project proposes the same change in the book.
- **Why:** A plural type name predicts a collection, while such a type holds 1 set of values.
- **Decided:** 2026-11-19
- **Refs:** .claude/rules/authority.md
- **Keywords:** code-style, Utils, book note

---
## DL-57 A converter with a convert method and a mapper both pass

- **Status:** DECIDED / changed
- **Idea:** A converter class with a convert method, or a generated mapper, is a finding.
- **Decision:** A converter with a convert method and a MapStruct mapper both pass and neither is a finding; an eval case keeps the form it has unless another reason asks for a change.
- **Why:** Both are known forms of the industry for the same work, and the book prefers neither.
- **Decided:** 2026-11-19
- **Refs:** plugins/laminar/skills/code-style/conventions/spring.md
- **Keywords:** code-style, MapStruct, conversion

---
## DL-58 A decider rules in the maintainer's place, and a test class may take its beans by field injection

- **Status:** DECIDED / changed
- **Idea:** Every session asks the author each question, and every rule of production code holds in tests as well.
- **Decision:** (1) Sessions work in autonomous mode and use a decider in the maintainer's place, also for critical review, analysis and negotiation, and may run subagents side by side; what stays with a person is in D369 and the decider rules. (2) Tests are an exception to constructor injection: a test class takes its beans by field injection or through its constructor.
- **Why:** A second confirmation of each question costs the person an interruption and adds nothing the log does not show, and only the framework builds a test class, so constructor injection gains nothing there.
- **Decided:** 2026-11-19
- **Refs:** .claude/rules/decider.md
- **Keywords:** autonomous mode, consistency review
- **Merged:** DL-2

---
## DL-62 A bare flag of a side effect beside a whole object in a result type stays a class finding

- **Status:** DECIDED / no change
- **Idea:** A clause should let a result type that holds a whole domain object and a bare flag of whether a mail was sent pass the class judge.
- **Decision:** The class judge stays as it is and no clause is added. Both forms are correct code; the better form leaves the whole object out of the answer or names the side effects in a set, so the caller reads whether the sent mails contain the cancel mail. The task of an eval case fixes what the caller must learn and the behavior, never a field of the answer by name or type.
- **Why:** A bare flag beside a whole object makes the answer promise less than it holds, and a judge clause for 1 case would pull other reviews.
- **Decided:** 2026-11-19
- **Refs:** plugins/laminar/agents/review/simplicity/judge-class.md
- **Keywords:** review, class judge, mail sent, sent mails

---
## DL-65 The goal of the one-shot work and the release minimum

- **Status:** DECIDED / changed
- **Idea:** 2 rounds of design and writing with a stable 0 after them is the goal of the one-shot work.
- **Decision:** The goal is 0 kept findings after round 1 of design and writing, and it does not change. The release minimum is at most 10 method or value findings after round 1, all fixed in round 2, then a stable 0, meaning 2 closing reviews of the same final tree at 0 caused by the run, or 4 of 5 where more run. Every report gives the goal first, with the kept findings after round 1 by cause and scale, then the release minimum, and never calls the 2-round result one-shot.
- **Why:** The release minimum lets real users get improvements while the work goes on, and a name that calls it the goal would move the direction of the work.
- **Decided:** 2026-11-19
- **Refs:** .claude/skills/run-eval/SKILL.md
- **Keywords:** eval method, stable 0, round 1, round 2
- **Merged:** DL-63, DL-70

---
## DL-66 A fault that stood before the change stays outside the change

- **Status:** DECIDED / changed
- **Idea:** A refactoring fixes each old fault it brings to light, so its scope grows.
- **Decision:** A finding on what the change added or wrote is fixed in the change. A fault that stood before the change is outside it, also where the run moved that code or the fault now shows at class scale: it is shown beside the count with its evidence and does not charge the run, a fault of the same kind the run wrote anew is its own, and a finding on untouched lines never reopens the loop. The test is whether the defect would be there without the change's lines (D314), and the reason class outside the change is checked by a script against git. A bug that the code before the change already held, found by the group check, is recorded outside the change and does not stop the plan, which only the designer decides. A finding on an existing field or member of a modified file's class that the change neither renames, retypes nor rewrites may take outside the change, also in autonomous mode, verified against the base commit; the designer may fix it and never has to, in the user mode it is a question; a field or member the change renames, retypes or rewrites stays inside the change, and a file whose fields the check cannot read is reported, so nothing passes unread.
- **Why:** A loop that fixes existing code outside the change never ends, the change is not the cause of such a finding, and the review judges a changed class whole while the change owns only what it touches.
- **Decided:** 2026-11-19
- **Refs:** .claude/skills/run-eval/SKILL.md
- **Keywords:** eval method, design skill, old fault, refactoring scope
- **Merged:** DL-67, D307, D337, D298

---
## DL-69 The name of a business act need not list the effects that everyone expects of it

- **Status:** DECIDED / changed
- **Idea:** A name such as cancel order is a prediction failure where the body also sends a mail, writes a log or publishes an event.
- **Decision:** The name of a business act, such as cancel order or place order, predicts that the act stores its result and tells who must know; a write to storage, a message, a notification, an event or a log the act brings is a part of the act and no prediction failure, and a finding that asks the name to list them is false. A finding stays where the name states a kind of act that excludes such effects, such as a read, a check or a calculation, or where a part serves another business area. Where the body is long the fix is a method of named parts, never a longer name. For a well-known business act, the book's sentence on a name with no surprises reads as a name that mentions what everyone expects of that act.
- **Why:** A reader of a well-known business act expects its usual effects, so naming them adds words and no prediction.
- **Decided:** 2026-11-19
- **Refs:** plugins/laminar/skills/code-style/references/naming.md
- **Keywords:** review, code-style, side effect, notification
- **Merged:** DL-68, DL-74

---
## DL-75 No static import in production code, and a test may import its assertions statically

- **Status:** DECIDED / changed
- **Idea:** The ban on a static import of the Java conventions holds in tests too.
- **Decision:** The ban on a static import holds for production code only; a test may import the assertions and request builders of its test library statically. The ban on a wildcard import holds everywhere.
- **Why:** The assertions and request builders of a test library read as the words of the test itself and hide no source the reader needs.
- **Decided:** 2026-11-27
- **Refs:** plugins/laminar/skills/code-style/conventions/java.md
- **Keywords:** code-style, Java, wildcard import, tests

---
## D403 The team uses BMad and everything it provides, and keeps its defaults

- **Status:** DECIDED / changed
- **Idea:** The team defines its own statuses, ticket structure and steps beside BMad.
- **Decision:** The team uses BMad and everything it provides, and keeps its defaults: where BMad defines a status, the ticket tree, refinement, the backlog folder, the board states or an agent's role, nobody adds their own, and a default changes only by BMad's own customization after a recorded ruling. Planning and tracking live in BMad, installed from its marketplace, its output tracked in this repository, and issues come from GitHub Issues 1 way (D422). An analysis of work to plan goes to the BMad Analyst, tickets are created, sliced, refined and given a status by the Product Owner, and the planning files under _bmad/ and _bmad-output/ are the only tracking. The instructions say what to use and never name the old files. The repository's adjustments are written with bmad-customize under _bmad/custom/, tracked, as cross-skill rules that point to the instructions file: a committing skill follows the commit rules and a push needs a person's yes; no client is named and nothing of the excluded files enters the tree; the plugin's code-style, design and review apply on the code of this repository with BMad's review and architecture work beside them; the book is the authority for the plugin's rules; every ruling goes into the decisions record. The commit, push, privacy and book rules take precedence over a BMad default. All maintainer tooling is Claude skills under .claude/skills/ with their scripts, with no separate tracked tooling folder.
- **Why:** 1 set of defaults every teammate's agent already knows keeps the tracking the same for each member, and a structure of your own beside it splits the record; every BMad skill reads its customization but not the instructions file, so each rule stands where its reader reads.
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
- **Decision:** The decisions record keeps per entry the rule, its reason and the idea it rejects, and leaves evidence and debate to git history. The main file holds OPEN entries and rulings in force, capped at 200 entries. The archive holds only retired rulings that someone could propose again, capped at 60 entries, and everything else is dropped. The caps are counts only, with no size cap in KB, and an entry above 2.5 KB is an info. decisions.py enforces the caps in check, reads both files in match and show, and has commands to archive, drop and merge an entry. Ids are never reused.
- **Why:** Agents read the index and then 1 entry, so a count of entries bounds what they read, and a cap that a script keeps holds without memory.
- **Decided:** 2026-12-09
- **Refs:** .claude/skills/run-checklist/scripts/decisions/decisions.py
- **Keywords:** drop, merge, decisions.py, check
- **Merged:** D416

---
## D414 AGENTS.md keeps only what every session needs and no hook enforces

- **Status:** DECIDED / changed
- **Idea:** Keep every rule of the repository in CLAUDE.md and in the 2 always-loaded rules files.
- **Decision:** AGENTS.md keeps only what every session needs and no hook enforces. The rest moves into path-scoped rules files, the skills or hooks, and the push hook runs the publish check itself.
- **Why:** CLAUDE.md and the 2 always-loaded rules files cost about 10,500 tokens in every session, and every hook claim of CLAUDE.md was verified against the code.
- **Decided:** 2026-12-09
- **Refs:** AGENTS.md
- **Keywords:** always-loaded rules, tokens, path-scoped rules, push hook

---
## D418 The instructions of the repository stand in AGENTS.md alone

- **Status:** DECIDED / changed
- **Idea:** Keep a CLAUDE.md beside AGENTS.md, or point one to the other.
- **Decision:** The instructions of the repository stand in AGENTS.md alone, with no CLAUDE.md, written and refreshed with the BMad skill bmad-project-context; Claude Code 2.1.277 or later reads AGENTS.md by default where no CLAUDE.md exists, and the setup checks that version.
- **Why:** AGENTS.md is the file every agent tool reads, a second file would only point to it, and BMad keeps it lean.
- **Decided:** 2026-12-09
- **Refs:** AGENTS.md
- **Keywords:** AGENTS.md, CLAUDE.md, bmad-project-context, setup, Claude Code version

---
## D419 A match of the excluded-content check is fixed at its source

- **Status:** DECIDED / changed
- **Idea:** Exempt from the excluded-content check the text that the plugin already ships, and keep a copy of the 6 prevention decision names in the verifier-rules test.
- **Decision:** A match of the excluded-content check is fixed at its source, never by an exemption for text the plugin already ships; the test of the verifier rules reads the 6 prevention decision names from the shipped file instead of a copy.
- **Why:** Shipped text may itself be withdrawn later, so it is no proof that a match is harmless, and the copied list was a duplicate.
- **Decided:** 2026-12-09
- **Refs:** .claude/skills/run-checklist/tests/review-scripts/verifier-rules.test.mjs
- **Keywords:** exemption, shipped text, verifier rules test, prevention decision names

---
## D420 A push to main and every force push stay blocked for every session

- **Status:** DECIDED / changed
- **Idea:** Let the push hook allow the maintainer a push to main.
- **Decision:** A push to main and every force push stay blocked by the hook for every session, the maintainer's included, and every change reaches main by a pull request. GitHub lets the maintainer bypass the ruleset, so an exception is a push the maintainer runs in a terminal or with the ! prefix, after saying so in their own words.
- **Why:** A default that holds for everyone keeps a public history safe, and an exception stays a deliberate act of 1 person. The ruleset of main is active: no deletion, no force push, linear history, a pull request with 1 approving review, rebase merge only; the repository allows only rebase merges and deletes a branch after its merge.
- **Decided:** 2026-12-09
- **Refs:** AGENTS.md
- **Keywords:** hook, ruleset, bypass, pull request

---

## D421 A code owner file names the maintainer as the required reviewer of every file

- **Status:** DECIDED / changed
- **Idea:** A sentence in the README tells contributors that the maintainer reviews every pull request.
- **Decision:** docs/CODEOWNERS names the maintainer as the owner of every file, and the ruleset of main requires the review of the code owner, so a pull request of another person lands only with the maintainer's approval. The maintainer's own pull requests land by the admin bypass, because GitHub never lets an author approve their own pull request.
- **Why:** A README sentence binds nothing, and CODEOWNERS is the only way a personal repository names 1 required reviewer.
- **Decided:** 2026-12-09
- **Refs:** docs/CODEOWNERS
- **Keywords:** CODEOWNERS, code owner, ruleset, review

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

## D423 The published record is the decisions record and its archive

- **Status:** DECIDED / changed
- **Idea:** Publish the session history, a digest of the decider log and a map of old commit hashes beside the decisions record.
- **Decision:** Only the decisions record and its archive are published. The session history, a digest of the decider log and a map of old commit hashes are not published: git history is the history, the decider log stays local, and the local commits were rebuilt before the first push, so no old hash exists publicly.
- **Why:** Each would publish private detail or describe hashes that no reader can see.
- **Decided:** 2026-12-09
- **Refs:** docs/records/decisions.md
- **Keywords:** published record, decider log, hash map, history, archive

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
