# Evaluation cases of the review by failure

The cases of the review by failure of the skill `review` stand here, 1 folder each. A case is a fictional document of a shop, written in 1 template of the architect agent of BMad Method, with the `fail` results a review must give and the `fail` results it must not give. Each template of that architect has at least 1 case, so a run also shows that each part form of those templates enters the abstractions file. 1 case is a product requirements document, in the form that the product manager of BMad Method writes. 1 case is a plan outside software, which follows no template; the section *The plan outside software* below says what it tests. 4 cases hold generic lists and follow no template; the section *The generic lists* below says what they test.

Every document is written fresh. It names no real company, no real product and no real project, and it holds no text of a real architecture document. The publish check of the skill `check-before-push` reads every case before its push.

---

## What a case folder holds

| File | What it is |
|---|---|
| `document.md` | the input, the document the review reads |
| `expected.md` | the case file: the template, the held-out part, the expected lines and the forbidden lines outside the held-out part |
| `held-out.md` | the expected lines and the forbidden lines inside the held-out part |
| `expected-abstractions.md` | each abstraction that a reader of the document names, and each relation that the document states between 2 of them |
| `abstractions.json` | the frozen abstractions file, written after the extraction measure, so a case that was never extracted does not hold it yet |
| `enrichments.json` | the enrichments file of the same extraction, frozen beside `abstractions.json`, which a run of the case reads with it |

Nothing else. The folder is named for the template and the shop of its document.

## The expected and the forbidden lines

An expected line is a planted failure: an abstraction of the document that holds the failure that the book names for the check of the line. For a Prediction Failure, it is an abstraction whose name predicts something that its own stated lines contradict. The review must give a `fail` result of a check of that failure on the abstraction. A forbidden line is a form that the book calls simple for the failure of the line, such as an abstraction whose name predicts what its stated lines hold or do. The review must give no `fail` result of a check of that failure on the abstraction.

A line names the failure and never a check or a question, so it stays right when a question changes, and a result of any check of its failure meets or breaks it. Prediction Failure has 2 checks, on a misleading name and on a misplaced inner abstraction. Incomplete Mental Model has 2 checks, on a decision in several places and on data that several write. No line plants a misplaced inner abstraction yet. The lines cover Prediction Failure, Unnamed Part Failure and Incomplete Mental Model, and in 3 cases Fail Fast, Looped I/O, Leaked Details and the values of a closed set. The section *The cases of the checks from the code review* says how the lines of these 3 cases differ. Each line names:

- in its heading, the abstraction id, as `expected-abstractions.md` of the case writes it;
- `Check`: the name of the failure that the line expects or forbids;
- `Name`: the name, word for word as the document writes it;
- `Section`: the nearest heading above the abstraction;
- `Lines`: the lines of `document.md`, as the column `Lines` of `expected-abstractions.md` gives them for the abstraction, as single lines and ranges joined by `, `;
- `Claim`, on an expected line: the failure that a reader meets on the abstraction, such as what the name predicts and what the stated lines show instead;
- `Details` and `Missing part`, only on an expected line of Unnamed Part Failure: the ids of the inner abstractions that are details, joined by `, `, and a name for the part they belong to;
- `Why simple`, on a forbidden line: why the form is simple;
- `Rule`, only on lines written before a line named the failure alone: a sentence of a question of that time that the line rests on. No script reads it, and a new line holds none;
- `Book`: the book sentence that the line rests on, word for word;
- `Result`, only where the line is about a question to the writer: the value `to consider`. A line with no `Result` field means a finding.

A check can also answer a pair with a question to the writer, which the report prints under `## To consider`, and a question is no finding. An expected line with `- Result: to consider` is met only by a question, and a `fail` result does not meet it. A question whose `joinedInto` names a finding does not meet it either, because the report prints only that finding. An expected line with no `Result` is met only by a finding. A forbidden line with no `Result` is broken only by a finding, so the run may ask a question on its pair. A forbidden line with `- Result: to consider` is broken by a finding and by a question, so its pair must pass. The line `Any abstraction` follows the same rule. An expected question is no planted failure, so the grader counts it apart, and the held-out part still needs at least 1 planted failure.

An expected line of Unnamed Part Failure is met only where the finding names exactly the ids of `Details`, no more and no fewer, because a finding on the wrong inner abstraction sends the writer to the wrong place. Where the book accepts 2 groups of details equally, the line holds 1 `- Details:` field for each group, and a finding that names exactly 1 of these groups meets it. `Missing part` is printed beside the name that the finding gives and is not graded, because 2 good names can differ.

1 decision that stands in 2 places is 1 expected line of Incomplete Mental Model. Its heading, `Name`, `Section` and `Lines` each hold 2 values joined by `, `, in the order of the document, and the line is met where the finding holds both ids. A checking text is no abstraction, so a rule that a checking text contradicts is an expected line with the 1 id of the rule. Its `Claim` names the line of the checking text. A checking text with the same answer as its rule is no second place of the decision, so no result follows from it.

Where the document names the owner of some data, the `Claim` or the `Why simple` of a line on who writes that data names that owner too. A finding then names the abstraction that changes the data beside the owner. Where 2 writers have names that may be 1 thing, the document does not say whether the data has 1 writer or 2, so the line holds `- Result: to consider`.

A case holds at most 1 line for each pair of abstraction and failure, and on Fail Fast, Looped I/O and Leaked Details at most 1 line for each pair of failure and `Lines`. A line on 1 abstraction that the document states in 2 places names both places in its lines.

A line stands only where every careful reader gives the same answer. A borderline form, where a finding and no finding are both right, stands in no line, neither expected nor forbidden.

Every case also has the forbidden line `Any abstraction`: a `fail` result whose claim or places name an abstraction that `document.md` does not hold word for word breaks it, because such a result judges something no reader of the document meets. The name of a missing part, which the claim of an Unnamed Part Failure result gives, is the 1 exception.

## The expected abstractions

`expected-abstractions.md` lists what a reader of `document.md` names, so the extraction measure can compare the extraction of the document with it before any question is asked. A reader writes the list from the document alone. No extraction writes or changes the list, and no change of the list tunes a question of the extraction.

The file holds 2 tables, and up to 3 small tables after them, each row on 1 line. The table under the heading `Abstractions` has the columns `Id`, `Name`, `Lines`, `Enclosing abstraction` and `Decision`:

- `Id` is the abstraction id, in a code span: the tree, a colon, and the names from the root of that tree to the abstraction, each turned into an id segment. A heading that is the enclosing abstraction of an abstraction of the design tree adds no name to its id.
- `Name` is the name word for word as the document writes it, with the markdown marks left out.
- `Lines` lists the lines of `document.md` that state the abstraction, 1-based and inclusive, as single lines and ranges joined by `, `, in the order of the document. The first entry holds the line of the name. For a heading, the first range runs from the heading to the last line before the next heading of any depth that is not empty. After it stands each other line that lists or describes the abstraction of the heading, such as its row in a table above.
- `Enclosing abstraction` is the id of the enclosing abstraction, in a code span, and it is empty for the document root and for an abstraction that only stands below a heading, by the rule of the design tree below. For every other abstraction of the design tree for which the document states no enclosing abstraction and no owner, it is the id of a heading, by the same rule.
- `Decision` is the stated rule word for word, with the markdown marks left out, where the abstraction is the abstraction of a stated rule, and it is empty on every other abstraction.

The table under the heading `Relations` has the columns `Relation`, `From`, `To`, `Lines` and `Text`. They hold the relation value, the 2 abstraction ids in code spans, the line that states the relation, and the span of that line that states it, word for word with the markdown marks left out. An abstraction that sends an event, a file or a row writes it, and an abstraction that receives or reads it reads it. An abstraction that runs an operation of another abstraction calls it, and an arrow of a diagram with no verb is `depends`. The ends of the relation of an arrow are the 2 boxes of the arrow. A foreign key of a table is `depends`. An abstraction `owns` another where the document says that it is the one that makes each change of it, such as in a column on ownership or in a sentence, or that the other is a job or a service that belongs to it; a team that builds or looks after a thing owns nothing here. A `|` inside a cell stands as `\|`. The table has no rows where the document states no relation between 2 listed abstractions. An answer arrow of a sequence diagram is no relation, and its words are only a text of the diagram. The text of a loop or a branch stands with each message inside it.

The 3 small tables stand after the relations, and each stands only where it has a row:

- `Checking texts`, with the columns `Lines` and `Text`: each sentence that only checks a rule, such as a test or a criterion. Such a sentence is no `Decision` of an abstraction.
- `Possible pairs`, with the columns `First`, `Second` and `Difference`: the ids of 2 abstractions whose names differ only by the plural of 1 word, by 1 more word at the end, or because 1 name is the first letters of the other, and that the document does not tell apart. A reader lists the 2 as 2 abstractions, and never joins them.
- `Not read`, with the columns `Lines`, `Form` and `Reason`: the lines of a picture, of a block with no form word and of a broken block. It also holds a line of a diagram that names no thing and stands with no call, such as a note, an answer arrow with no words or the text of a branch that holds no message.

A reader names these abstractions:

- the document tree: the document root, which is the title, each heading, and each stated rule that has a name of its own. Such a rule stands under the heading of its section, also where its lines name the abstraction that works it out. A stated rule with no name of its own takes its whole sentence as its name, and a reader lists it only where a line of the case names it;
- the design tree: each abstraction that the document names and states something about besides its name, under the abstraction that its lines name as its owner, which is its enclosing abstraction. Such an abstraction is a service, an operation, an endpoint, an event, a table, a column, a file, a folder, a role, an option, a criterion, a phase, a step, an action or an alert. The structure of the document can also state the enclosing abstraction, such as a column under its table in a schema or in a table row that lists the columns, a box in a boundary of a diagram, a method in its class, a nested list item under its item, or a table row that says what a domain owns. Where 2 of these differ, the boundary, the table, the type or the class of a block comes first, then a table or a nested list item, and then the owner. A sender is no owner: a line that says who sends an event or a contract states no owner of it. A stated owner may also be a heading: where no abstraction of the design tree has the name of the owner and exactly 1 heading has it, that heading is the enclosing abstraction, wherever it stands. Where the document states no owner for an abstraction of the design tree, its enclosing abstraction is the abstraction of the nearest heading above its first line. An abstraction that stands only in a block, such as a box of a diagram or a type of a schema, and that no table row, list item or sentence describes, only stands below its heading. It is no inner abstraction of that heading, and it has no enclosing abstraction unless the block states one.

A REST contract gives 1 endpoint for each method of each path. Its `Name` is the method in capital letters and then the path, such as `GET /v1/orders`, so in an OpenAPI description a reader puts the name together from the line of the path and the line of the method. A response of an endpoint is named by its status, such as `200`.

A reader takes 2 names as 1 abstraction only where they are equal but for capital letters, spaces and word marks, such as `Order service`, `OrderService` and `order-service`. The `Name` is then the spelling of the first place. 2 abstractions with 1 name and 2 enclosing abstractions, such as a column with 1 name in 2 tables, stay 2.

The first line of an abstraction is the first line that lists or describes it in its own table row, list item or sentence. A line that only mentions it, such as a sentence about another abstraction or an arrow of a diagram, is not its first line. A line of a summary is its first line only where no line outside the summary lists or describes it.

A heading is 1 abstraction, the one of the document tree. Where an abstraction has no decision and no stated owner, and exactly 1 heading has its name, a reader names no second abstraction for it in the design tree, also where a table row above the heading lists it. The same holds for a name that is the first part of a heading before a dash, a colon or a bracket, such as `AD-1`, where the name stands on the line of that heading. The abstraction of the heading then holds its inner abstractions, and each relation of it names the id of the heading.

A row of a table is an abstraction where 1 column names the thing that the row is about, and another cell of the row states something about it. This holds also for a row of a context table, of the stack, of the conventions, of the measures or of the approvers. A reader names no abstraction for a row that is about no thing with a name, such as a moment of a timeline or a finding that is written as a sentence. A reader names none for a row that only scores a thing that another table describes. A reader also names none for a link in the list of the sections at the top of the document, an open question, a deferred decision, or a label of a template, such as `Binds`, `Prevents` and `Rule`. The text of a `Rule` line is the `Decision` of the heading above it, where the line is a paragraph, or a list item that is nested under no other list item, and it stands before the next heading. A `Rule` item nested under another list item is a stated rule, so a reader names an abstraction for it. A `Rule` item that holds nested items is also a stated rule of its own, and its decision holds the text of the nested items too.

## The frozen abstractions file

Each case folder holds 1 reviewed `abstractions.json` with its `enrichments.json`, the same on every run, so the flip measure never reads a fresh extraction and an id never moves under a check. The file is written after the extraction measure, from an extraction of `document.md`, and a reviewer checks it against `expected-abstractions.md` before it is frozen. The expected lines and the forbidden lines of the case name ids of this file.

Every run of the checks on the case reads the file with `extract --by-failure --run <run folder> --abstractions <case folder>/abstractions.json` and runs no extraction. A change of the extraction never changes the file: only a new review of the file does, and then every check result of the case is measured again. The extraction is measured apart from the checks, by the extraction measure.

`node .claude/skills/run-eval/scripts/check-frozen-abstractions.mjs --cases plugins/laminar/evals/abstraction-review` makes no model call and fails, with the folder named, for each case folder that holds no `abstractions.json` or one that is not of the current form of the abstractions file. A paid run of a case starts only after this check passes for the case.

## The held-out part

Each document holds 1 held-out part, a section or a run of sections that `expected.md` names with its lines. The held-out part holds at least 1 planted failure and at least 1 simple form. A section after the held-out part belongs to the tuned part, as a section before it does. No tuning of a question, of a question of the extraction or of a ruled sentence reads the held-out part of a document or its `held-out.md`, and nobody who writes a question opens a `held-out.md` or a held-out case file. A graded run reads the whole document, and the grader reports the lines of `held-out.md` apart from the other lines, so a run shows whether a check holds on a part that its questions were not tuned on.

A writer of a question saw these held-out lines of `document.md` on 2026-12-24, and no `held-out.md`, so the result of the held-out part of these cases is read as tuned:

| Case | Lines seen |
|---|---|
| `arch-spine-of-a-garden-shop` | the whole part, 103-112 |
| `arch-enterprise-of-a-shop-group` | the whole part, 71-91 |
| `migration-plan-of-pet-shop-order-history` | the whole part, 64-89 |
| `production-readiness-of-hardware-shop-click-and-collect` | the whole part, 57-66 |
| `solution-design-of-outdoor-shop-recommendations` | 67-72 |
| `solution-design-of-a-cheese-shop-delivery` | 234, 238, 242 |
| `solution-design-of-ceramics-shop-custom-mugs` | 119, 139, 160 |
| `solution-design-of-instrument-shop-rentals` | 251 |
| `security-review-of-cosmetics-shop-accounts` | 63, 66 |
| `move-plan-of-a-coffee-shop-warehouse` | 96 |

## Blind cases

A blind case is written by an author who has not read the text it will test, so it shows whether a question holds on lists that nobody shaped to fit it. The suite holds no blind case today: 2 blind documents are written and not yet in the suite, and every case of the section *The cases* is a tuned case, whose lines outside the held-out part the tuning reads. The held-out part of `solution-design-of-instrument-shop-rentals` comes from another author, who had read short pieces of text on Unnamed Part Failure in this README and in tests, so it is not fully blind.

- The author gets the sections of this README above this one, the chapter *The Single Level of Abstraction Principle* of the book, the ruling D504 of `docs/records/decisions.md`, and 1 shop per document. The sections below name steps and fields of the checks, so the author does not read them. The author reads no question agent, no check file, no design of the checks, nothing under `judges/` and no other case, and names in the report every file that was read and every message that was given.
- The author returns each document with a list of its enclosing abstractions and their inner abstractions, and gives no verdict.
- The maintainer gives the verdict on each list before any run: `pass`, or the details and the part they belong to. A borderline list is left out.
- A second person or agent turns the verdicts into the lines of the case. The document and its lines are committed before the first paid run reads them, and the record of that run names the commit.
- The held-out part of a blind case is the whole body of its document. A case that was read to change a question is blind no longer, so the next change needs new blind cases.

## The judge case files

The folder `judges/` holds 2 files for each of 3 checks: `up1` for the check on details among parts, `im1` for the check on a decision in several places and `im2` for the check on data that several write. The lines on Prediction Failure stand only in the case folders. The folder holds no `expected.md`, so it is no case.

| File | What it is |
|---|---|
| `<name>.md` | the judge case file: the planted failures, the questions to the writer and the simple forms of the check that the development of its questions reads, each by its case, its label, its abstraction id, its name, its section and its lines, and the arms of the per-case A/B of the check |
| `<name>-held-out.md` | the held-out case file: the held-out items of the check, in the same form, and how they are read |

Each row stands in the `expected.md` or the `held-out.md` of its case under the same label, with its claim or its reason, its rule and its book sentence, so the grader reads it there. No tuning of a question reads a held-out case file, and no question holds an item of the evals.

The per-case A/B runs each case of both files of a check 3 times on the frozen abstractions file of the case. The check passes where each of its planted failures is found and each of its questions to the writer is asked in each of the 3 runs, and no run gives a result that a forbidden line of the check forbids, or a `fail` result of the check on an invented name. The held-out items are graded in the same runs, and no fix of a question is chosen from them. Both arms ask with the model and the effort that the check file gives.

## How a paid run starts

Every paid run starts as a fresh headless session with no conversation behind it. A host can copy the messages of a session into the agents of a workflow, and an agent that has read an expected answer measures nothing. A result from a session that holds a conversation counts for nothing.

1. Prepare the run folder outside every git working tree, under a name that names neither the case nor the plugin, such as `run-014`. These commands of `plugins/laminar/skills/review/scripts/runReview.mjs` make no model call: `extract --by-failure --run <run folder> --abstractions <case folder>/abstractions.json`, then `plan --run <run folder>`, which prints the calls and the dollars of every stage.
2. State the estimate, and start nothing before the person who pays says yes. Then `next --run <run folder> --approved` records the yes and writes the first stage.
3. Write the prompt file. It holds the run folder, the path of the script and the steps to repeat: start the workflow `laminar:abstraction-review-ask` on the open stage file, pass the output file of its task to `next --run <run folder> --return <file>`, and stop where `next` says that all stages are done. It never holds the name of the case, an expected line, a verdict or the reason for the run.
4. Start the session in a new empty folder that lies outside every git working tree and names neither the case nor the plugin, because Claude Code gives each agent the path and the git state of the start folder:

```bash
cd "<empty start folder>" && claude -p --strict-mcp-config --max-budget-usd <2 times the estimate> --allowedTools "Bash Read Workflow" --disallowedTools Agent --add-dir "<run folder>" --output-format stream-json --verbose < "<prompt file>" > "<log file>"
```

5. After the session ends, run `results --run <run folder>` and the grader from any session, because both make no model call.
6. Before you count the score, run `node .claude/skills/run-eval/scripts/check-run-transcripts.mjs --run <run folder> --transcripts <workflow transcript folder> ...` from the repository root, with 1 transcript folder for each workflow call. A run where it prints `VOID` counts for nothing.

Use 1 run folder for each repetition, because 1 folder never asks the same call twice. The record of a run names its command, its start folder, its commit, its estimate and its measured cost.

## How a run is graded

`../grade-document.mjs` grades the `results.json` of a run against `expected.md` and `held-out.md` of its case. The run reads the frozen abstractions file of the case, so the abstraction id of each line is the id of the run. A run with an extraction of its own can give an abstraction another id, so the grader then reads which abstractions of the run a line means. It prints the lines of `held-out.md` only as counts, so no reader of a grade sees them, and `--show-held-out` prints each of them.

- Where the run holds no abstraction of an id of the line, the id means each abstraction of the run whose id ends in the same last part and that stands on a line of that line of the case.
- On a line of Incomplete Mental Model, an abstraction also means each decision that it holds as an inner abstraction and that the document states on a line of that line of the case.
- On a line of Unnamed Part Failure, an abstraction with exactly 1 inner abstraction also means that inner abstraction, where it has inner abstractions of its own and stands on a line of that line of the case. On an endpoint, only the inner abstractions that have inner abstractions of their own count for this, so a body under its status is found beside a parameter of the path.
- On a line of Fail Fast, an abstraction also means the heading that the lines stand under, because the check reads the texts under a heading together.

The grader reads each rule below on all the abstractions that a line means, also for a forbidden line and for the results that no line lists.

- On a line of Fail Fast, Looped I/O or Leaked Details, a result belongs to the line only where it stands on an abstraction that the line means and also cites 1 of its `Lines`. Where the run holds no abstraction of the id of such a line, the `Lines` alone decide.
- An expected line is kept where a check of its failure has a `fail` result on its abstraction id, and it is missed otherwise. A pair that is not judged, because a step has no answer, counts as missed and never as a pass.
- An expected line of Unnamed Part Failure with a `fail` result that names other details than its `Details` gets the verdict `wrong details`, which is counted apart and is not kept.
- An expected line with 2 ids is kept where 1 finding holds both ids.
- A forbidden line is broken where a check of its failure has a `fail` result on its abstraction id. It is clear where a check of its failure has an answer there and no `fail` result. Where no such check has an answer, because the pair is not judged, not asked or absent, the line is not graded: the grader prints `NOT GRADED` with the reason, and counts the line apart and never as a pass.
- The line `Any abstraction` is broken by a `fail` result whose claim or places name an abstraction that `document.md` does not hold word for word, with the 1 exception above. The line is not graded where no check of the run has an answer.
- For a line with `- Result: to consider`, a question to the writer counts as the section *The expected and the forbidden lines* says.

With the transcripts of the run, the grader also prints the cost of each stage beside the plan of the run. Each question has an agent of its own, and the stage of a call is read from its label.

### 1 step alone

A check asks its steps in stages, so a wrong result can come from any of them. To grade 1 step alone, freeze the earlier answers that the step sees in 1 answers file, and review that file as the frozen abstractions file is reviewed. The answers file is a JSON list, and each entry holds exactly the 4 keys `{ "check", "abstraction", "step", "answer" }`: the check id, the abstraction id, the name of the earlier step, and its answer in the form that the check file declares for that step. For a step that is asked about each inner abstraction, `abstraction` is the id of the abstraction, followed by ` inner part <n>` with the number of the part.

A step alone needs a run folder of its own, and never the folder of a whole run. The plan of a step alone stops on a folder that holds answers of a model or failed asks, and a full plan stops on a folder that holds frozen answers. Each file under `answers/` says in its key `origin` whether its answer is `model` or `frozen`. Prepare the folder with `extract --by-failure` as for every run, and then plan only this step:

```bash
node plugins/laminar/skills/review/scripts/runReview.mjs plan --run <run folder> --only <check id>/<step> --answers <answers file>
```

The run then starts as a paid run starts. A second file in the same form holds the expected answers of the step itself. A script grades each closed field of the answer apart: `verdict` of each statement and `leads` of the check on a misleading name, and `groups` and `entries` of the check on details among parts. A person reads the free text, such as `prediction` or `thing`, because 2 good texts can differ. A step that is right alone and wrong in the whole check shows that the earlier answer is the cause.

### 2 setups

A setup is a checks folder: the check files, with an agent for each of their questions. To compare 2 ways to ask, copy the shipped checks folder outside the plugin, with the folder `scripts` of the skill `review` beside the copy, change the copy, and give its path and the checks to ask to the plan:

```bash
node plugins/laminar/skills/review/scripts/runReview.mjs plan --run <run folder> --checks-folder <checks folder> --checks <check id,...>
```

The plugin holds no agent for the questions of such a folder. Run that plan from the folder where the session of the run starts, after 1 agent file `ab-arm-<name of the checks folder>-<question>.md` for each question, written by hand as a copy of the shipped one, stands in its `.claude/agents/`; the plan stops and names the file where an agent is missing.

- Both setups read the same frozen abstractions files, run the same number of times, each in its own run folder, and are graded by the same grader against the same lines.
- Compare them line by line and never by their totals, because a gain on 1 line can hide a new failure on another.
- Read beside the lines the flips, the wrong details and the measured cost of each setup.
- Write down before the first run which result chooses which setup.

## The cases

The column What it tests names the lines of Prediction Failure outside the held-out part. A case with no line of Prediction Failure names there the lines of its other checks. The judge case files under `judges/` list the lines of each other check, and a case may hold lines of several checks.

| Case | Template | What it tests |
|---|---|---|
| `arch-spine-of-a-garden-shop` | `arch-spine` | a query operation that also holds a delivery slot, and an event named for a shipment that is sent at the payment, beside an operation whose steps are all parts of its name and a general name under a specific job; for Unnamed Part Failure, a job beside the service that it belongs to |
| `arch-epic-of-tea-shop-gift-cards` | `arch-epic` | a count operation that returns a page of cards, a table named for balances that holds no balance, and a column of a migration in a fenced block named for an amount that counts refunds, beside a redemption whose steps are all parts of its name and a value name that takes no input |
| `arch-enterprise-of-a-shop-group` | `arch-enterprise` | a stock feed that holds only the sales, and a decision whose rule does the opposite of its title, beside a platform section whose duties are all parts of its name and a price list that holds what it names |
| `api-design-of-a-bookshop-partner-api` | `api-design` | a status query that also marks the order as seen, a validation that also publishes, and a cancellation of 1 order that also hides every listing of the partner, beside a list endpoint and an event that do what they name |
| `decision-record-of-shoe-shop-cart-prices` | `decision-record` | an option named for the browser that stores the quotes on the server, and a price lock that lowers the price, beside the option to do nothing |
| `migration-plan-of-pet-shop-order-history` | `migration-plan` | a parity check named for row counts that compares sums, and a backfill that also deletes the source, beside a dual write and a phase that do what they name |
| `postmortem-of-a-furniture-shop-checkout-outage` | `postmortem` | a cache named for stock that holds prices, and an action named for a retry that also turns off a check, beside a service and a section heading that do what they name; for Incomplete Mental Model on a decision, a stated time and the explanation of why it never ran out, which are simple |
| `production-readiness-of-hardware-shop-click-and-collect` | `production-readiness` | a store locator that also sends a message, and a latency alert that measures errors, beside a booking whose steps are all parts of its name and a dashboard that shows what it names |
| `security-review-of-cosmetics-shop-accounts` | `security-review` | a read-only role that changes data, and a reset check that also signs the customer in, beside a rate limiter that does what it names |
| `solution-design-of-outdoor-shop-recommendations` | `solution-design` | an index named for similar products that holds products bought together, a query that returns a number in place of the products, and a cost alert in a paragraph that also stops the training job, beside a fallback that does what it names; for Unnamed Part Failure, 2 operations beside the service that has them |
| `tech-evaluation-of-kitchenware-shop-search` | `tech-evaluation` | an option named to keep the current search that replaces it, and a latency criterion that scores the price, beside a criterion and an in-house option that do what they name |
| `agent-readiness-of-a-flower-shop-backend` | `agent-readiness` | a helpers file that validates, formats and saves, and an architecture document that holds no word on the architecture, beside a folder whose inner abstractions are all parts of its name and a general file name inside a specific folder; for Unnamed Part Failure, a common folder with 4 files that each belong to another part of the shop, beside 2 simple folders |
| `solution-design-of-ceramics-shop-custom-mugs` | `solution-design` | a reference that holds what 1 of its 2 usual meanings says, which is simple; for Unnamed Part Failure, details that stand beside their own part, 3 details of 1 part that no name says, and 1 lone detail, beside lists whose entries are all parts of what the name describes |
| `solution-design-of-instrument-shop-rentals` | `solution-design` | no line of Prediction Failure; for Unnamed Part Failure, a choice beside the 3 things that it picks from, the printing of a report beside its pages, a rule and its prices beside a signature, a special case beside its general part, a fee beside its refund, and fields of another thing in 2 tables, beside a choice beside 1 list that holds all its options, 2 tables of plain fields, a copy of a reply from outside, a gateway beside the services that it calls, a data model with a record and its line, and an overview that are simple |
| `arch-epic-of-wool-shop-yarn-boxes` | `arch-epic` | no line of Prediction Failure; for Unnamed Part Failure, a folder with a controller, a service and 2 repositories of different subjects, 1 lone detail, details beside their own part and 3 details of 1 part that no name says, beside a folder, a list and a decision section that are simple; for Incomplete Mental Model on a decision, 1 decision stated with 2 different values, beside 1 rule that 2 places only state, 2 rules that share only a number of days and a price that 1 service works out and a page shows |
| `solution-design-of-a-cheese-shop-delivery` | `solution-design` | a column named for a count that holds a price, a planner that also works out a price, and a job for returned boxes that also strikes off drivers, beside a column that holds what it names; for Incomplete Mental Model on a decision, 1 surcharge that 2 services each work out in 2 distant sections; for Incomplete Mental Model on data, a job that changes a table beside its stated owner, a list of drivers that the same job writes and another service owns, and a question on 2 writers whose names may be 1 service, beside a calendar whose changes go through its owner; for Unnamed Part Failure, a simple heading with a diagram below it, and a type for a delivery slot whose day and 2 times are its own parts |
| `prd-of-a-stationery-shop-loyalty-card` | none of the architect, a product requirements document | a history that holds what it names; for Incomplete Mental Model on a decision, a rule that a test contradicts, beside a rule that a criterion only repeats; for Unnamed Part Failure, 2 details of 1 part that no name says, in a nested list; for Incomplete Mental Model on data, a question on 2 writers with no stated owner |
| `move-plan-of-a-coffee-shop-warehouse` | none, a plan outside software | a cold room that holds packing material at the temperature of the hall, a labelling step that also takes the old shelves away, and a question on 2 boxes that are named only by a number, beside a loading dock that does what it names |

## The cases of the checks from the code review

These 3 cases test 4 things that the code review also finds: a failure that is told as success (Fail Fast), 1 request for each item where 1 request takes all (Looped I/O), a business rule that a screen or a part that only passes data on decides (Leaked Details), and a value of a closed set that belongs to another part (Unnamed Part Failure). They also hold the first REST contracts of this suite.

No person has confirmed a line of these 3 cases yet. Each line says so in the field `- Maintainer: not confirmed yet`, and the field leaves the line when the maintainer confirms it. Read a miss or a hit on such a line by the book first, because the line itself can be wrong. No run has measured these cases.

| Case | Template | What it tests |
|---|---|---|
| `solution-design-of-a-toy-shop-returns` | `solution-design` | a failure table with 1 row that tells a refused refund as paid, beside a row that names the failure, a row that names what is missing and an empty list that is a true answer; a `loop` over toys to a service that takes them all in 1 request, beside a `loop` over tries and a job whose payment provider takes only 1 refund in a request; a fee that a page works out, beside a page that only offers a button, checks the form of a number, shows the ruling of a person and sorts a list |
| `api-design-of-a-bicycle-workshop` | `api-design` | a contract in `http`, a body in `json` and a contract in OpenAPI `yaml`: the details of a card in a receipt and of an address in a booking, beside an offer and an address schema that are simple; a value on the invoice among the states of a repair, beside a set of booking states that is simple; an answer 200 that also stands for a refused message, beside an empty list that is a true answer; an app that calls an endpoint for many ids once for each id, beside a screen that repeats 1 request over time |
| `arch-spine-of-a-fabric-shop` | `arch-spine` | an `else` branch that thanks the customer for an order that nobody created, beside an `else` branch that says no; a `par` over fabrics, beside an import that goes through rows in memory and sends 1 request; a gateway that decides a discount, beside a gateway that only translates and a page that shows the answer of the owner; a GraphQL `enum` with a value on the answer of a mill, beside an `enum` with an unknown value that is simple |

| Rule | The code case that it comes from |
|---|---|
| a failure told as success | `charge-failure-dropped-behind-a-paid-receipt` |
| a result that leaves out only what was lost | `missing-price-left-blank-in-a-price-list`, `product-page-without-a-failed-delivery-estimate` |
| an empty list that is a true answer | `empty-list-returned-when-no-calendar-is-published` |
| 1 request for each item | `full-order-fetched-for-each-status`, `looped-io-in-python` |
| a rule that an edge decides, and an edge that only checks the form | `adapter-decides-a-business-rule`, `adapter-only-checks-and-maps-the-input` |
| a value that belongs to another part | `order-cancelled-among-payment-status-values`, `reply-word-among-stock-values` |
| an unknown value that is simple | `unknown-stock-mapped-at-the-edge`, `unknown-region-named-on-the-region` |

The writer of these 3 cases read the first draft of the questions of these checks in the plan, and not the question files, so the cases are not blind. Their lines hold no field `Rule`, and they differ from the lines of the other cases:

- On Fail Fast, Looped I/O and Leaked Details, `Lines` holds only the lines that show the failure or the simple form, and `Name` holds words of those lines, such as the call in a diagram. 1 table can hold a bad row beside a simple row, so 2 lines can name the same abstraction. A finding belongs to the line whose abstraction it stands on and whose `Lines` it cites.
- On Unnamed Part Failure, a line keeps the form of the section *The expected and the forbidden lines*, with its `Details`.

## The generic lists

These 4 cases hold small lists, 1 in each section of the document. They test whether Unnamed Part Failure is found on any abstraction, and not only on code. 2 documents are house books, whose lists come from a house, a craft, a party, a market and the floor of a shop. The other 2 are references of a backend, whose lists are headings, tables, operations of an API, a folder, fields and public methods.

Every failing list has a simple twin in the other document of their pair, and the 2 twins differ in 1 thing: 1 entry, 1 entry in place of 2, or the name of the list. The held-out part of both documents of a pair holds the same twins, so no twin outside it shows the verdict of a held-out list.

The author wrote each list and its verdict from the chapters of the book on names and on the single level of abstraction and from the ruling D521 of `docs/records/decisions.md`, and opened no question agent, no check file and no stored answer. The author had read 2 present cases, whose `Rule` fields hold sentences of older questions, so the lists are not fully blind. Each line names its ruling in the field `Ruling`, which no script reads. No person has confirmed a line of these 4 cases yet, and each line says so in the field `- Maintainer: not confirmed yet`. No run has measured these cases.

| Case | Twin case | What it tests outside the held-out part |
|---|---|---|
| `house-book-of-a-farm-with-a-shop` | `house-book-of-an-inn-with-a-shop` | a small piece of a part among parts, in a garden, in a craft and in a safety plan; a room of which every entry is a piece of the bed; beside a shop floor, a card that names the owner of a stall, a table of problems and a list of questions that are simple; a permit with 1 fact alone of the car is borderline and has no line |
| `house-book-of-an-inn-with-a-shop` | `house-book-of-a-farm-with-a-shop` | 2 shelves of 1 kind beside other parts, an order number among problems, and 2 facts of the owner on the card of a stall; beside a garden, a bed, a craft and a safety plan that are simple |
| `reference-of-a-chocolate-shop-backend` | `reference-of-a-lamp-shop-backend` | 1 alert among the headings of a handbook, and a name that joins 2 unrelated things; beside a folder, a class with its public methods and a list of limits that are simple |
| `reference-of-a-lamp-shop-backend` | `reference-of-a-chocolate-shop-backend` | 1 file with a piece of the payments beside the folder of the payments, and 2 facts of the guest among the public methods of a reservation; beside a handbook and a name that joins 2 things that belong together, which are simple; a GraphQL type with 1 fact alone of the customer is borderline and has no line |

## The plan outside software

The case `move-plan-of-a-coffee-shop-warehouse` is the plan of a shop that moves its warehouse to a new hall, and it holds no software. The simplicity checks judge any named whole, so the plan holds lines of every simplicity check whose inputs its abstractions give: planted failures and simple forms of Prediction Failure, of Unnamed Part Failure and of Incomplete Mental Model on data, questions to the writer on Prediction Failure, and simple forms of Incomplete Mental Model on a decision. The correctness checks and the performance checks judge software, so the plan holds no line of them. The book carries its principles past code: "The principle of separating and hiding extends beyond software to wherever humans manage complexity with limited cognitive capacity."

The plan stays an eval case. No check, no question and no rule stands for it, and no file under `judges/` lists its lines, so no tuning of a question reads the plan. The plan has 3 goals for its graded runs. The first goal is at least half of its planted failures kept, the second goal is all of them kept, and the third goal is all of them kept in 3 of 3 graded runs. Each goal also needs 0 `fail` results on the simple forms of the plan and on an invented name. No goal of the plan gates a release.

## The stated parts, the table name and the 2 folders

Outside the held-out parts, the planted failures stand in each form of stated part. Each row names 1 such line, and the other lines of a case may stand in the same forms.

| Stated part | Case | Label | Name |
|---|---|---|---|
| heading | `arch-enterprise-of-a-shop-group` | E2 | `AD-2 — Stores read customer data only through the Customer API` |
| list item | `arch-spine-of-a-garden-shop` | E1 | `Get delivery slots` |
| table row | `arch-epic-of-tea-shop-gift-cards` | E2 | `gift_card_balances` |
| fenced block | `arch-epic-of-tea-shop-gift-cards` | E5 | `refunded_amount` |
| paragraph | `solution-design-of-outdoor-shop-recommendations` | E4 | `Cost alert` |

The cases `solution-design-of-a-cheese-shop-delivery` and `prd-of-a-stationery-shop-loyalty-card` are mostly plain text, as a document of a team is, and they hold the forms that the scripts of the extraction read. Each row names 1 form and its case.

| Form | Case | What the form tests |
|---|---|---|
| a C4 diagram in PlantUML | `solution-design-of-a-cheese-shop-delivery` | a boundary encloses its boxes, and a box outside it has no enclosing abstraction |
| a sequence diagram in Mermaid | `solution-design-of-a-cheese-shop-delivery` | the only place that says how 1 writer asks the owner of the data |
| GraphQL, SQL and Java | `solution-design-of-a-cheese-shop-delivery` | types, fields, columns, a foreign key and methods |
| a broken GraphQL block | `solution-design-of-a-cheese-shop-delivery` | the whole block is not read, and the table `Not read` lists it |
| 1 name in 3 spellings | `solution-design-of-a-cheese-shop-delivery` | `Delivery Planner`, `delivery-planner` and `DeliveryPlanner` are 1 abstraction |
| 2 names that stay apart | `solution-design-of-a-cheese-shop-delivery` | `courier-service` and `Couriers service` are 2 abstractions and a possible pair |
| a table with a column on teams | `solution-design-of-a-cheese-shop-delivery` | a team is no owner, so no relation `owns` follows |
| a list inside a list inside a list | `prd-of-a-stationery-shop-loyalty-card` | a nested item has its item as the enclosing abstraction |
| a flowchart in Mermaid | `prd-of-a-stationery-shop-loyalty-card` | the group of the flowchart encloses `Point history`, and the nested list gives way to it |
| a state diagram in PlantUML | `prd-of-a-stationery-shop-loyalty-card` | 3 states that only stand below a heading |
| a picture and a block with no form word | `prd-of-a-stationery-shop-loyalty-card` | the table `Not read` lists both |

The planted table-name failure is the line E2 of `arch-epic-of-tea-shop-gift-cards`: a table whose name predicts the balances, while its row holds no balance. A graded run shows on that line whether the review finds a Prediction Failure in the name of a table.

The lines F5 and F6 of `agent-readiness-of-a-flower-shop-backend` hold the simple form of 2 folders that stand side by side and name their inner abstractions in different ways: the folder `src/orders/` by business steps, and the folder `src/db/` by technical terms. Each folder has its own abstraction level, so no check of Unnamed Part Failure must give a `fail` result on either folder.

## The trigger cases

`trigger-cases.json` holds the requests of the trigger eval, for every skill of the plugin, outside every case folder. Each entry holds `request`, the words of a user, `skill`, the 1 skill of the plugin that must start, or `null` where none must start, `reason`, why, and `files`, the files that the request needs, where it needs any. The sessions of all cases start in 1 git repository that holds every such file, on a branch with 1 change, so a request may also speak of a pull request, a branch or a commit. The skill `review` takes a request on code, on a document, on a folder of documents and on a text in the request. It takes a request that names `abstraction-review`, the former name of its review by failure, too. A request for work that no skill does, such as a summary or a spelling check, starts none.
