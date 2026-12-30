# Laminar Skills

A Claude Code plugin that reviews code, or a design in text such as an architecture document, against the book [*Laminar Software Design*](https://clutcher.dev/book/laminar-software-design/). The book defines [laminar code](https://clutcher.dev/post/laminar/laminar_and_turbulent_code/) as code that is simple to understand and change, correct in behavior, and fast enough for its purpose, which are the 3 qualities of high-quality code. The review checks each scale on its own, from methods and classes to modules and distributed systems, because laminar software requires laminar structure and the 3 qualities at every scale.

Simplicity is judged from how people read code: each Simplicity and Design finding names the cognitive failure behind it and what it costs the next reader. Correctness is judged as prevention, the design decisions that exclude errors, and as detection, the tests that verify behavior. Performance is judged as waste: extra data movement that a known alternative avoids, such as I/O in a loop. The 2 principles of the book, encapsulation and single level of abstraction, give the fixed direction of a simplicity fix, and they are not the measure the review judges by.

It is a design review. It does not hunt logic bugs, so run a bug-focused review beside it where you need one.

## What a report looks like

The review writes `review.md` for a person to read. This short example comes from a fictional ferry and climbing gym, in the shape of 2 cases of the eval suite:

```markdown
**Run** · repository mode, the tree holds every path of the change · 3 file(s), 9 abstraction(s) · ...

The change created class `Crossing` and method `BelaySupervision#supervisorsNeeded`. It changed class `Climber`, in 3 files.

## Simplicity

### Production code

1. Method `BelaySupervision#supervisorsNeeded`
   - Incomplete Mental Model: supervisorsNeeded decides who counts as a beginner from the flags isBeginner and isAdvanced, and two other places decide the same from the same flags.
   - Direction: Encapsulate: move the repeated decision into one method every place calls, or drop it where not needed.
   - Also in `LeadCourseBooking#book`; `RouteAdvisor#highestSuggestedGrade`.
   - Confidence: Moderate. To confirm: Confirm that the 3 places must give the same answer for the same climber.

## Correctness · Prevention

### Production code

2. Class `Crossing`
   - Exclude Illegal States: Crossing holds its status as free text compared with BOARDING, DEPARTED and ARRIVED, so a caller can store any other value.
   - Direction: Encapsulate: use 1 closed set of values; a type for each case only where a business rule forbids a field.
   - Also in `Crossing#isOpenForBoarding`; `Crossing#hasLeftPort`.

## Limits

The review judges 3 qualities of the code: simplicity, from how people read the code; correctness, by the errors its design prevents and the paths its tests run; and performance, by the work it wastes.
The review does not find logic errors. ...
The review does not judge speed. ...
The review does not report what a compiler, a linter or a type checker reports ...
```

Each finding names the abstraction, the check, what the review found, a short fixed direction for that check, which the script prints with the principle that leads it and no agent writes, and, where it is not high, its confidence with what would confirm it. A question the code cannot settle goes under `## To consider` and is not a finding. Beside `review.md` the review writes `review-evidence.md`, with the file and the line of every finding, and `review.sarif` for a tool. [`reference.md`](plugins/laminar/skills/review/reference.md) explains every section of the 3 files, every track and every check.

## Requirements

- Claude Code with the Workflow tool available in your session. The review starts its agents through 1 workflow of this plugin, which runs once for each stage of the review. A session that runs a plan of the skill `design` starts its writers through the writer workflow of this plugin.
- Access to the Haiku, Sonnet and Opus models. By default the screens, the judges, the answer finder and the refuter run on Sonnet, and the verifier runs on Opus. The review by failure asks its questions on Haiku. The skill `design` runs its change forecaster, its answer check and its writers on the models that their agent files name.
- git 2.31 or later on the PATH, because the script reads the git folder with `git rev-parse --path-format=absolute`.
- Node.js 22 or later on the PATH. The scripts need no package and no install step.

## Install

```
/plugin marketplace add clutcher/laminar-skills
/plugin install laminar@laminar-skills
```

To update the plugin, run:

```
claude plugin update laminar@laminar-skills
```

## Install in GitHub Copilot CLI

GitHub Copilot CLI installs the plugin from the same marketplace, `clutcher/laminar-skills`:

```
copilot plugin marketplace add clutcher/laminar-skills
copilot plugin install laminar@laminar-skills
```

A project can instead declare the marketplace in its `.claude/settings.json` under `extraKnownMarketplaces`, and enable `laminar@laminar-skills` under `enabledPlugins` of the same file.

To update the plugin, run:

```
copilot plugin update laminar@laminar-skills
```

GitHub Copilot CLI loads the skills under their names without the prefix of the plugin, such as `code-style`. A check on GitHub Copilot CLI 1.0.105 covered 3 skills: `code-style` and `check-conventions` run there, but `review` does not. The review needs the Workflow tool and the agents of the plugin, so the review, its agents and the hooks of the plugin run in Claude Code only. `design` and `abstraction-guide` are newer than that check, and nobody has checked them on GitHub Copilot CLI yet.

## Use

Ask Claude Code for a review of a pull request, a branch, a commit, files, a folder or a module, for example `Review my branch against main` or `Run a Laminar Code Review of src/orders`. You can also ask whether code is simple, well named, well structured, well bounded or well tested.

The review also takes a design in text. Name a Markdown document, such as an architecture, an API design or a decision record, or a folder of such documents, for example `Review docs/architecture.md`. Or paste a text, such as a name with what stands behind it, and ask whether the name is good or whether its parts belong together. A review of code and a review of a document are 2 runs. The section *The modes* says what a review of a document reads and what it leaves out.

A review of code needs only git and Node, and finds the remote and the default branch with git alone. The remote is the only remote, else `upstream`, else the remote your branch tracks, else `origin`. The default branch is the branch that remote names as its head, else `main` or `master`. Where none is found, the review asks you. A pull request number is read from the pull request refs the host publishes, and on a host that publishes none the review asks for the branch.

When you name no range, the review fetches the default branch from the remote and reads `<remote>/<default>...HEAD`, for example `origin/main...HEAD`, so a local default branch that is weeks old does not bring changes that are already merged; without a remote, or offline, it uses the local default branch and says so. That range holds only commits, so changes you have not committed are not reviewed. To review them too, ask for the changes in your working tree: the review then compares `<remote>/<default>` with your checkout. The convention check uses the same base. A new file that git does not track yet is still left out, so add it with `git add` first.

Where you name files of a range, such as the files of a commit that moved, renamed or removed code, you can ask the review to judge those files whole. The review then judges each named file at the module and class scales, and the design checks start from each of its methods. A file that the range renamed to another stem is judged at every scale, as a created file is. A finding on a file judged whole can be `unchanged`, because old code under a new name is not new code. The cost plan and the scope line of `review.md` name the files judged whole.

## What a review costs and how long it takes

Cost grows with the number of agent calls. There is about 1 judge call for each abstraction the change touched and each judge type that applies to it, 1 refuter call for each possible finding, and 1 verifier call for each item a refuter showed wrong. Where a judge leaves a question to the author, an answer finder call takes all such questions on 1 document, or at most 8 of them on 1 file of code. A cheap screen first removes the checks whose shape is not in the code, and an abstraction the screen empties starts no judge.

Before any agent runs, the first step prints a cost plan: the judge calls, refuter calls, verifier calls and answer finder calls it expects, the new tokens, the price in dollars, and the wall time. Where the plan passes 750 calls or 2 million new tokens, the review stops and asks you what to run: all of it, only the application, module and class scales, only some judge types or folders, or nothing. A run of some scales reports only the findings at those scales, and its report says how many it left out at each other scale.

The repository holds measured costs only for its eval cases, which are small changes of 1 to a few files that each run only the judges they grade. Many of the review cases state their allowed cost in a `budget.json`, at 1.5 times what 1 run measured, at list prices with Sonnet judges and an Opus verifier. A real pull request touches more abstractions and runs every judge type, so it costs more; read the cost plan line for your own change.

A workflow runs at most 16 agent calls at once, and fewer on a machine with few CPUs. The setting `CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS` raises that limit, up to 256, and a large review then runs faster until your account's rate limits slow it down.

## Languages

The script reads code with patterns, not with a full parser or a compiler. It is fast and needs no install, but it can miss an abstraction or read one wrong, most often in code with unusual formatting.

It finds declarations in Ada, Bash, C and C++, C#, Dart, Elixir, Erlang, Fortran, Go, GraphQL, Java, JavaScript and TypeScript, Kotlin, Lua, Objective-C, Pascal, Perl, PHP, Python, Ruby, Rust, Scala, Scheme, SQL and Swift. It knows the roles of common frameworks, such as Spring, Jakarta, NestJS, Flask and FastAPI, and the test libraries of Java, Kotlin, C#, Python, Go and JavaScript, such as JUnit, Mockito, xUnit, NUnit, pytest, Jest and Vitest.

The eval suite is mostly Java and TypeScript, with some Python, Kotlin, PHP, GraphQL, Go and C#, so those languages are the best measured.

## What the review leaves on your machine

- **A worktree for each reviewed head.** A review of a range with 2 ends checks out the head in its own worktree, `<repo>/.claude/worktrees/laminar-review-<name>`, and never touches your checkout. A later review of the same branch uses the same worktree again. A review worktree that no review used for 14 days is removed at the start of a later review in the same repository. To remove one at once, run `git worktree remove --force <folder>`.
- **A line in `.git/info/exclude`.** Where `.claude/worktrees/` is not ignored yet, the review adds the line `/.claude/worktrees/` to `.git/info/exclude`, so git does not show the worktrees as new files.
- **`git worktree prune`.** The review runs it when it creates or removes a worktree. It removes git's record of every worktree whose folder is missing at that moment, so it also removes the record of a worktree of your own whose folder is missing, such as one on a drive that is not mounted.
- **A cache.** The review keeps a search index of the source files of each reviewed repository, which can hold parts of their code, and the I/O rules it wrote, under `laminar-review/` in your user cache folder: `~/.cache/` on Linux, or `$XDG_CACHE_HOME` where it is set, `~/Library/Caches/` on macOS, and `%LOCALAPPDATA%` on Windows. It keeps the newest 64 indexes and the newest 64 rule files, and a rule file for 30 days. You can delete the folder at any time.
- **The run folder.** Every file of a review, the reports among them, is written to a new folder outside the reviewed tree. Claude Code tells you where it is. A review by failure uses the scratch folder of the session or a folder that you added to the session, and where the session has neither, it asks you to add one with `/add-dir`.

## How the review runs

The review runs in 3 steps: 2 script commands that plan it, the stages of small agent calls, and a command that writes the report.

A script first extracts every abstraction the change touches, at the scales variable, method, class and module, and finds each application the change touches. A key of a YAML or properties file is read as a class or as a named value. For each one it reads what kind of change it carries, whether its boundary moved, whether it is a test or production code, where its name and its literals appear elsewhere, and the measures the judges read. Nothing here costs a model anything.

A second script then prepares the judges' work: it plans the book's checks, cuts the slices and writes one file of the code under review per abstraction and judge type. An abstraction the change created, or whose boundary it moved, is judged at its own scale; where only the internals of the abstraction changed, the script goes down to what changed inside it; a trivial hunk plans nothing at all. The script also raises a few findings itself, with no judge, such as a Prediction Failure on a method name that starts or ends in a relating word, such as `fromRequest` or `pricesFor`, where no language or framework fixes that name; such a finding gets no second read. A project convention can take the place of the rule behind such a finding, and the review then files no such finding, as the section *Convention check* says. The test plan is planned once for each application the change touched, except an application whose build files declare no test runner and which holds no test file: the script reports it with 1 Integration Test Needed finding instead.

The planned work is then judged on 5 tracks. Simplicity reads the abstraction against the internals of the abstraction. Design reads 2 or more abstractions together, a group of chains of called methods, a parameter type with every operation that takes it, a core operation with its neighbors, a class with the groups its private members form, or the types of 1 folder whose names differ only by a variant word, and reads 1 method alone where it is an in or out operation that decides or a method that rebuilds a value it takes, for over-extraction, for scoped parameters, for leaked details, for a missing boundary and for a type per variant; each of its findings leads with the cognitive failure, such as Working Memory Overload (Over-Extraction). Correctness · Prevention reads the same abstraction with its callers, and reads Validate at the Boundary on a boundary path: a changed abstraction with the entry methods that reach it and the calls between them. Correctness · Detection reads a test with the code under test, and reads the tests of each application the change touched as one test plan: the main paths no test runs from entry to exit, the branches no test takes, the unit tests the integration tests already make needless, and the tests that stop short of the path they claim. Performance reads the changed code with what it calls, and every loop that reaches an I/O call. A cheap screen answers presence questions first, so a prevention or a Performance check runs only where the shape it judges is there.

**Judging is one small judge call per abstraction**, all of them at once. There is a Simplicity judge for each of the scales variable, method, class and module, a second one for each class and each folder, which asks what each public method and field, or each file, is for, one for a test method, which answers its Simplicity and its detection checks together, one for the test plan of an application, one for prevention, one for a boundary path, one for the waste inside an abstraction and one for the loops that reach an I/O call, one for the comments of production code, one for each Design check, one for the entry boundaries across applications, and one for the decision an abstraction repeats, which asks whether the decision being changed lives in any other place and carries the code toward a single owner. Each judge reads only 1 file the script wrote, and returns possible findings only: a planned check it answers with nothing found is a pass, and no pass is ever written.

Every line a judge names is then read back against the code in script, and a possible finding whose line is not there is dropped before anyone sees it. Each possible finding that survives then gets a second read. A refuter, a separate refuter call for each possible finding, tries to show it wrong by naming a line and a rule. A possible finding it does not refute is kept as the judge wrote it. A refuted one goes to the verifier, which keeps it, lowers its confidence, combines it with another check of the same item, or rejects it by naming a fact in the code. The verifier never raises a confidence.

The 3 report files are rendered in code from the fields the agents filled, so no model rewrites a finding on its way to the reader.

There is no severity, no ranking and no cap. Every finding is a must, or it is not a finding. A finding carries a confidence instead, and it says what would confirm the cost where the confidence is not high. What the code cannot settle, such as a copy of a decision in another application, which only the author knows to be kept on purpose or not, is a question to the author. Before the refuter runs, the answer finder looks for the answer in everything the review was given, which is the repository, the pieces of a patch, the document or the folder of documents. Lines that show that nothing is wrong take the question out of the report, and `review-evidence.md` keeps it with those lines. A line that shows the defect turns the question into a finding where no case of the question stays open, and that finding then gets its second read. A question with an open case, and a question on a copy in another application, stays under `To consider`, and it is no finding.

## The modes

Against a repository the review reads callers, folders, tests and the build configuration. Against a bare patch it cannot, and the report says so: the mode is stated in the first line, the test checks read only the tests the patch carries, a finding that a test is needed has low confidence, and a check the patch cannot complete says in its own confidence what would confirm it.

A review of a document reads no code. It takes 1 source: a Markdown document, a folder of Markdown documents, a text in the request with or without its name, or a JSON file of abstractions. For 1 document and for a text, the review asks the small questions of the section *The skill `abstraction-guide` and the review by failure*. For a folder of documents and a JSON file of abstractions it asks the judges, and it asks them of 1 document or a text where you say so, for example `Review docs/architecture.md by the judges`. The rest of this section tells what the judges do. They read each heading with a text of its own as 1 section, and in a folder of documents also each folder that holds 2 or more documents or folders. They ask whether the name predicts what stands under it, whether a part has no name, and which cases and states the text allows. For a text with no name, they ask only the last question. No other judge runs, because each needs code. The review of a document is new, and it was measured on few documents only.

The judges do not ask whether several places of a document hold the same decision, whether a described flow sends 1 request for each item of a list, or whether a description shows a caller details that belong inside. The review by failure asks these 3. It does not ask which cases and states the text allows, so ask for the judges where you want to know that.

## The skill `abstraction-guide` and the review by failure

`laminar:abstraction-guide` (`abstraction-guide` in GitHub Copilot CLI) holds questions for a document, a design or a plan that is written or changed, each with the reason of the book, such as what a boundary hides and which 1 place owns a decision. A writer asks them of the own draft. It is not a review and reports nothing.

The review by failure is the way in which the skill `review` reviews 1 Markdown document or a text in the request, for example `Review docs/architecture.md`. It splits the review into many small questions, and scripts decide from the answers. It reviews code only where you say so, for example `Review this branch by failure`. It shows its price and asks before its paid questions on the checks. For a document, it first asks small paid questions about what the text says, and it names their price without asking.

The review by failure writes other files than the review by the judges. `report.md` is for a person, `findings.json` is for a tool, and for a document or a text `found.md` shows what the review read in it. A finding names the failure, the place and the lines, and it gives no fix. No second agent checks the findings, so read each one as a hint and decide yourself. A report with no finding is no approval of the document.

A project that plans with BMad can let its architect read the guide before it writes an architecture document, and can start the review after the document closes. The section [*The review and the guide in a project that plans with BMad*](plugins/laminar/skills/review/by-failure-reference.md#the-review-and-the-guide-in-a-project-that-plans-with-bmad) holds the 2 entries to paste. The 2 entries were tried together in 1 trial, on 1 invented design on 2026-12-29: the architect read the guide, and the review started when the document closed. The notes of release 0.80.3 say what the trial found.

## The skill `code-style`

The plugin also holds `laminar:code-style` (`code-style` in GitHub Copilot CLI), the same book's design directions for code that is written or changed: a new feature, a bug fix, a pull request comment or the fix of a review finding. Each design direction gives its reason, the cognitive failure it prevents or its correctness or performance reason, so the code an agent writes is code the review accepts. It loads when Claude Code writes code, and you can ask for it by name. It keeps a change to what was asked: it moves an existing abstraction only where the new code needs it, as its own step with no change of behavior, asks before a move that other modules or tests depend on, and fixes a small problem only inside a method the change already edits.

Its core is short and holds the order of work, the qualities, the cognitive failures, the 2 principles, the rules for when 2 design directions pull against each other and the common pitfalls. Reference files per area, such as names, methods, classes, modules, tests and performance, hold the full design directions with the book's sentences. A few rules of the author are narrower than the book, such as a verb at the start of every method name, and the skill marks each of them. Files under `conventions/` hold the rules of 1 language or framework, or of documentation and instruction files, and a project's own conventions win on those matters.

It is not a review: it reports nothing, and the review stays the check of the result.

## Convention check

`laminar:check-conventions` (`check-conventions` in GitHub Copilot CLI) checks a change, a pull request, a branch or your working tree, against the rules a writer can miss: the common pitfalls and the rules of `laminar:code-style` that are narrower than the book, its conventions files for the languages of the change, and your project's own conventions. Ask for a convention check, or a check against your team's conventions before a merge. Every finding names the rule it rests on and is input to a discussion, not a gate on the merge; the book's design directions stay with the review. A finding names only a name that stands in the checked code or in the rule it cites. Where the fix needs a new name, the finding says what that name must name and leaves the word to you. Every finding also names its scale, in the words of the review: application, module, class, method or variable. Add `scales:` with a list in the review's form, such as `/laminar:check-conventions current scales: application,module,class`, to report only those scales; the report then says how many findings it left out at each other scale.

A project writes its conventions as `.md` files under `.claude/rules/conventions/`, each with its `paths:` and numbered rules, and Claude Code loads a file when it reads or writes a file that matches. A project convention wins over the skill's conventions files, its rules narrower than the book and each clause of a common pitfall that is marked narrower than the book. It never wins over a design direction of the book, also where the book names it among the common pitfalls: the check reports such a contradiction on the convention file. A project rule that takes the place of a rule of `laminar:code-style` marked narrower than the book names that rule in 1 bullet, `- Overrides: code-style <file> §<n>`, such as `- Overrides: code-style tests.md §9`. The review reads this bullet from the reviewed tree. It then files no finding that rests on that rule in the files that the `paths:` of the project file match, or in every file where the project file has no `paths:`. A local, a field or a parameter of a method named by a single letter is an abbreviated name, a design direction of the book, so no project rule takes the place of that rule. The convention check reports a project rule that differs from a rule marked narrower than the book and holds no such bullet. A review of a bare patch reads no project convention. Hooks of the plugin remind Claude Code once per session to load `laminar:code-style` before its first write or shell command, and add the conventions file of a language when it first writes a file in that language with the Write or Edit tool; set `LAMINAR_CONVENTION_HINTS=off` in the `env` of your settings to turn both off.

## Design

`laminar:design` (`design` in GitHub Copilot CLI) designs a change before anyone writes its code. Its aim is a review of the written code that finds nothing on the change. Give it a described change, such as a feature, a ticket, a plan file or a folder structure in free text. Or give it the run folder of a review with `base: <commit>`, the base commit of the reviewed change. The skill must close each finding of that run at the application, module and class scales, or leave it on purpose with 1 reason class. It gives each finding at the method and variable scales 1 finding step in the migration, or 1 line under *Findings with no step* that says why it gets none: the calling session decided it, it is an item to consider, a finished group of the plan before fixed it, no item of its scale in `review.md` shows it, or the design removes its abstraction. It writes 1 design model, a JSON file that holds every public name at every scale and every named private part, with the decisions each boundary carries: 1 owner for each business decision, the depth of each choice, the check of outside data at each entry, the failure line of each I/O execution and the tests of each entry. A choice gets a boundary that hides it only where it has 2 or more answers in the system today, or where your input names a second answer. The designer reads the conventions files of your project that apply to the change, as the convention check finds them, and it records each clash of a project rule with a rule of the skill `code-style` in the design model. A project rule wins only over a rule of `code-style` marked narrower than the book. The design check reports a record that lets a project rule win over any other rule of `code-style`, because a project convention never overrides a design direction of the book.

Scripts check the model and render it as `design.md`. They also write the migration, which lists the steps of each migration group in the order of the group numbers. Beside it they write `migration.workflow.js`, the file that the writer workflow reads. They write all of it into the results folder: the folder you name as `results: <path>`, or a new temporary folder outside the repository. For a run folder they also write `findings.json`, with each finding of the run and what the plan does with it. The skill asks you each question that the code does not answer. You approve `design.md` and the migration before the plan ends. Add `mode: autonomous` to run the skill with no question. Each question then takes the answer that the design model states for it. `design.md` prints each answer that no user gave. In autonomous mode, only 2 things stay a question: a change of an existing output that a program outside the application reads, and an open item of the answer check. Before a plan is ready, the answer check runs: 1 agent that did not write the design judges each answer that the design gave itself, and compares the old and the new code of each changed body. A false answer opens its case again, and a lost behavior goes back into the design. 1 plan takes at most 3 such checks. An item to consider of the run claims no defect, so it does not stop the plan. Where the tree does not answer such an item, `design.md` lists it under *To consider*.

The skill ends at the plan: it starts no writer and runs no review. The last line of its report is the plan line, `plan <n> ready|question|stop <results>`. The skill also writes the same plan outcome into `plans/<n>/outcome.json` of the results folder, with the open questions, the items to consider and the stop. A calling session reads that file. `ready` means that the writers can start. `question` means that a question waits for an answer. `stop` means that the plan ended early, such as on a run folder with no base in autonomous mode. For a later plan, call the skill again with the same `results: <path>`. The later plan starts from the model of the plan before. Its migration plans only the migration groups of the classes that the designer changed, of the finding steps and of the stopped writers, each under its own group number. `decided: <file>` names the findings of the run folder that the calling session already decided, each with its reason class. The skill carries each such finding as it is. The start command takes the decided list of the input and records which list it was. The skill never writes, extends or copies a decided list, so a ruling that the list lacks becomes a question. The finish command and the design check stop with `decided-list-not-the-input` where they get a list other than the list of the input. `stop: <file>` names the stops of the writers of the plan before. Each stop holds its migration group and the files that the writer left uncommitted. Each stop sends its abstraction back to the designer, and the migration of the new plan plans the stopped group again whole. A second stop on 1 abstraction becomes a question for you. In autonomous mode, it ends the plan with the outcome `stop`.

The session that runs the plan starts the writer workflow of the plugin, `laminar:laminar-design-writers`. The writer workflow starts 1 writer per migration group. It starts each group after the earlier groups that the group touches, and it starts the other groups side by side. Each writer writes the steps of its group, builds the code and runs the tests. It returns its files and a commit message, or 1 stop with a stop reason, and it commits nothing. On a plan from a run folder, the writer workflow first runs the kept behavior check on each finished group, before its self-check and also where `selfCheck: false` turns the self-check off. A group whose code loses a log text, a failure text or a filter of the production code that it changes, where the design did not decide that loss, stops with the reason `behavior-the-design-did-not-decide`, so the designer decides that behavior in the next plan. After a group finished with a build that passed or no build step, and with tests that passed, the writer workflow runs a self-check on the files of that group, also on the new files that git does not track yet. The self-check is a review with the decision, method, variable and test-method judges, because the shape check already judged the tree and the bodies that the model holds, and these judges read the bodies, the locals and the tests that the writer adds. The writer then answers each kept finding once. It fixes the finding inside the bodies or the tests of its group, or it records the finding with a reason, such as `changes-the-model`. The migration shows the cost of the self-check of each group before the writers run, and `selfCheck: false` in the arguments of the writer workflow turns it off for a run. The session writes the self-check of each group into `plans/<n>/self-check.json`. The session that runs the plan commits each finished group whose build and tests did not fail. It commits no group whose build failed, or whose tests failed, and it passes that group to the next plan as a stop with the reason `build-failed` or `tests-failed`. 2 groups that share a file finish in 1 call of the writer workflow. So a session that commits group by group calls the writer workflow once per group, in the order of the group numbers. In a host with no Workflow tool, the session starts each writer in the order of the migration.

Where no other skill called the skill `design`, the session runs the plan itself in rounds. In each round, the session starts the writers and commits each finished group. It then runs the review from the base commit to the head. It then calls the skill `design` again with the new run folder, the same results folder, the same `base:` and the stops of the writers. The round script records each round under `rounds/<n>/` of the results folder. The loop ends where no finding is open. The loop stops in each of these cases:

- A finding that a fix or an answer closed comes back.
- The round script sent the findings of a display name back to the designer, and that display name is open again in the next round.
- More than 50 percent of the findings that appeared in a round stand on files that the fixes created.
- The open count does not fall.
- The rounds reach a ceiling. Only your input sets such a ceiling.

This version does not yet do the following:

- Run a judge in the shape check other than the Simplicity judges of the module, class, method and variable scales, the decision judge, the prevention judge and the performance judge. So no Design judge and no correctness judge other than the prevention judge reads the planned tree.
- Show the decision judge the value of a constant that the planned tree creates, because the design model holds no value of a constant.
- Check the data flow and the exits of a body in a language other than Java, JavaScript and TypeScript, such as Kotlin.
- Give an API schema in GraphQL a form in the design model.
- Give the files that wire a framework, such as bean definitions in XML, a form in the design model. So the migration writes only a step to edit such a file by hand.
- Give a test a substitute for an outside interface that the repository does not hold.
- Run the shape runs and the rounds as scripts of the Workflow tool that the plugin holds.
- Take the code of a folder or a module as its input.
- Judge the depth of each choice with a judge of its own.

An earlier version of the skill was measured on 6 past changes of real code from the private evaluation set: R2 to R4 come from recent pull requests, and H1 to H2b from the history of older work. For each case the designer ran in autonomous mode with a ceiling of 3 shape runs, and no writer ran. Each grade compares the tree of the designer with the end state of the change, abstraction by abstraction. The grades are proposals, and no ruling has confirmed them yet. The 6 cases cost about $70 in all.

| Case | Grade, proposed | Findings kept by the last shape run |
|---|---|---|
| R2 | partial | 3, and 1 to consider |
| R3 | partial | 3 |
| R4 | pass | 5 |
| H1 | partial | 38, and 4 to consider |
| H2a | partial | 5, and 1 to consider |
| H2b | pass | 2 |

Another measurement ran earlier versions of the skill on a fictional feature in Kotlin, in a repository that builds. It came before the skill ended at the plan, so the skill still ran the writers and the rounds itself. In the first run, the design passed the shape check after 3 shape runs. The code of the writers built, and its tests passed, after every group. The review after the writers kept 18 findings, and 7 of them were open by the pass rule. A round of fixes left 8 findings open. The loop then stopped, because the open count did not fall. That run cost $20.76. Fixes then closed the gaps of the first run. A second run then ended in round 1 with 0 findings at the application, module and class scales. It cost $6.59 by the count of the designer. That count leaves out the change forecaster and the tokens of the designer itself. A review of the same change at the method and variable scales kept 5 findings. The skill then made 1 plan in autonomous mode from the run folder of a review of that change at every scale. The plan ended with the plan line `plan 2 ready` and cost $3.01. This plan showed 6 gaps, and version 0.73.0 fixed them. No writer ran on that plan, so it shows the plan and not the code that follows. The goal of this skill is 0 findings at every scale in round 1. 1 sample reached 0 findings at the application, module and class scales in round 1. No sample has reached 0 findings at every scale yet. Later versions run more judges in a shape run and judge fewer paths after the first shape run of a plan, so these costs and grades do not measure the current version.

It is not a review, and the designer writes no production code itself. In Claude Code, it checks the planned tree with the shape check, a mode of the review in which the review's own judges read the planned folders, classes and signatures before the code exists. The first shape run of a plan judges the whole tree. Each later shape run of the plan judges only the paths that the last change of the tree touched, so it costs less. A finding that a later shape run keeps on code that an earlier whole shape run judged as it stands and kept nothing on goes under the items to consider, and it does not hold the plan open. So an item on a line that a later shape run did not judge can first show in the review of the written code, which judges the whole change. In a host where the shape check cannot run, such as GitHub Copilot CLI, it asks the detection questions of the book about each folder, class and signature itself and marks each answer as not checked by the review. In both hosts, the review of the written code stays the check of the result.

## Release notes

### 0.80.4

**What you will see.** The review of a document or of a text reports fewer wrong findings. 7 fixes in its scripts leave out findings that nobody could act on, such as one on a name that is only an id, like `R-12`. A decision that only 1 sentence gives to 2 abstractions is now a question to the writer and no finding. The review of code by the judges is unchanged.

On the same stored answers for the 25 eval documents, the fixes find 77 of 113 planted failures and 75 without them, report 7 forbidden results and 9 without them, and lose no planted failure. The gain is small, and the fixes were chosen on these same documents. Most findings on a document are still wrong, so read each one as a hint.

### 0.80.3

**What you will see.** The review now also takes a design in text: a Markdown document, a folder of documents, or a text in your request, such as a name with what stands behind it. For 1 document or a text, it asks many small questions. They look for names that mislead, parts with no name, decisions in several places, details that belong inside, failures told as success, and requests for each item of a list. It writes `report.md` with the failure and the lines, and it gives no fix. For a folder, or where you say `by the judges`, the judges of the code review read the text.

The review of documents is weak. Take each finding as a hint, and never take a report with no finding as an approval.

The skill `abstraction-guide` is new. It holds the questions of the book for a document, a design or a plan, and a writer asks them of the own draft before the review reads it. In a project that plans with BMad, the architect can read the guide before it writes, and the review can start when the document closes. The [reference of the review by failure](plugins/laminar/skills/review/by-failure-reference.md#the-review-and-the-guide-in-a-project-that-plans-with-bmad) holds the 2 entries to paste into the project.

In a review of code, a new agent looks for the answer to each question to the author before you see the question. A question that the code answers leaves the report or becomes a finding. A question with an open case, or on a copy in another application, stays a question. After a usage limit you can ask only the calls that are left, and every answer is kept.

The skill `design` plans a moved file together with the files that need its new import. The skill `code-style` says more on schemas, on a source that does not answer and on batch operations.

**What you must change.**

- Use Node.js 22 or later for the review.
- Start a review again, with a new run folder, where an earlier version started it. The skill `design` still reads the finished run folder of an earlier version.
- Change a script of yours that calls `runReview.mjs`: its commands are now `extract`, `plan`, `next` and `results`. The 2 workflows of the review are now 1.
- Rename the key `children` of a folder to `innerAbstractions` in a shape model or a design model that you saved. The scripts refuse the old key and name the new one.
- Change a script of yours that reads the files of a run folder: `run-facts.json`, `abstractions.json` and `enrichments.json` replace `prepare.json`, `review-abstractions.json`, `prepare-return.json` and `merge.json`.
- Change a script of yours that reads the output of the design check: `inner-abstraction-file-not-in-tree`, `inner-abstraction-under-removed-folder` and `group-on-modelled-inner-abstraction` replace the 3 codes with `child` in their name.

**What it costs.** A review of code adds 1 call of the answer finder for up to 8 questions on 1 file, and the cost plan counts these calls. A review of a document shows its price and asks you before the questions of the checks. It names the price of the small questions that read the text, and does not ask for them. The 25 eval documents cost $3.43 together in 1 run, about $0.14 for each. On the longer document of the BMad trial, the calls of the review cost $0.83, and its cost check had named $5.41 as the most. The session that runs the review came on top there.

**What was measured.** Each number comes from 1 run on 2026-12-29, so a single case can end in another way in the next run.

- Code: the full suite passed 438 of its 476 cases. The review raised 389 of 410 expected results, and 20 of 610 forbidden ones. The last suite with the engine before also passed 438 cases, so the new engine is about as good on code and not better. A suite on the new engine earlier that day passed 434. Between these 2 suites the judges got equal messages, and still 10 cases failed newly and 14 passed newly.
- Documents: on the 25 eval documents, the review found 75 of 113 planted failures and reported 13 more with other details than the case names. It also reported 12 results that a case forbids, and 136 that no case names. Nobody judged these 136, so how many of its findings are right is not known.
- BMad: in 1 trial on 1 invented design, the whole chain worked, from the guide to the fixes, for $5.81 with the writing of the design. By 1 reader, 6 of the 23 findings were right, 5 arguable and 12 wrong. The architect changed the document for 19 of them, and 3 changes made it worse. Of 18 questions, 1 or 2 were worth an answer. Neither the guide nor the review found the most serious gap of the design. No run without the guide exists, so its effect is not measured.
- The start of the skills: of 38 plain requests, 5 do not start the skill `review` in any of 3 runs. 4 other requests failed in this run, a changed description repaired them, and only these 4 ran again after the change.

**What it still misses.**

- Documents: a finding on a part with no name can carry a second line that is noise. A group of details that only 1 of the questions names can stay unreported. A table whose column of names is misread is not checked. No second agent checks the findings. The small questions do not ask which states a text allows, and they take 1 document at a time.
- Code: 38 cases fail, and the [readme of the eval suite](plugins/laminar/evals/README.md#known-gaps) names each one. 20 of them miss an expected result, and 18 raise a forbidden one. Most are on a part with no name or on a name.
- BMad: a place that you decide to keep is not recorded, so it can come back in the next review. To stop this, write it into a file of decided findings and ask for `--decided` with that file. The review did not start a second time in the trial, but the text of the entry allows it when the fixes close the document again.
- The start of the skill `review`: these requests do not start it: `Review this pull request.`, a check of a branch for names that mislead, whether the classes of a folder are well named, a review of all documents of a folder, and whether 1 document allows an invalid state. The first 3 fail with 0.80.2 too. Call the skill by its name, for example `/laminar:review`, or say `with the skill laminar:review` (`review` in GitHub Copilot CLI).
- The guide and the judges disagree in 4 places, so a design that follows the guide can still get a finding there. They are a schema field named for what comes back, a schema type that holds its states as values, a value that a type copies because its use needs it, and single requests to a system of somebody else that offers no batch operation.
- 1 rule on a single boolean is stricter than the book's author ruled: the class judge can report the boolean also where no second value of its category is in sight.

### 0.80.2

**What you will see.** The design skill now confirms an unchanged function that has type parameters, such as `function f<T>(x: T)` or `<T extends Record<string, unknown>>`. Before, it wrongly reported such a function as changed, and it stopped the plan or copied the body of the function into the plan. 3 forms are still not read: type parameters with more than 3 pairs of brackets one inside the other within their outer brackets, type parameters that hold a semicolon, and the type parameters of Go, which stand in square brackets. Thanks to mkiselyow for the report and the fix, in [issue 4](https://github.com/clutcher/laminar-skills/issues/4) and [pull request 5](https://github.com/clutcher/laminar-skills/pull/5).

### 0.80.1

**What you will see.** The review finds more parts that no name holds. In a folder, it finds files that together are 1 thing with no folder of its own, such as a cart and a voucher that lie loose beside the checkout service. It also finds files that another file takes as 1 thing, such as the ways to send a reminder beside the file that chooses 1 of them. A second judge now reads each folder and each class that these checks judge: it asks whether each file, or each public method and field, belongs to what the name describes. Where both judges find the same missing part, `review.md` shows 1 finding, and `review-evidence.md` adds the line `Also found by the other judge of this abstraction`. `--judges` takes 2 new names, `simplicity-module-inner-abstractions` and `simplicity-class-inner-abstractions`. The skill `code-style` now says where an interface and its implementations stand, puts a TypeScript test in the mirrored test folder, and accepts impl as the name of a folder.

**What it costs.** By the averages and prices of the cost plan, a judged folder costs about $0.04 more and a judged class about $0.02 more, without the refuter and verifier calls on the added findings. The cost plan counts the new calls.

**What was measured.** On 5 folders of the eval suite, the folder judge names the right details in 59 of 60 calls. The judge of 0.80.0 reported each of these folders in all 60 calls, but named the right details in only 11. The method judge was not checked for the same gap. On 5 clean classes, the class judge reports 0 of 42 calls, where it did 7 of 60. The first suite ran the 275 review cases that name a folder judge or a class judge, and 247 passed. Then 3 texts changed. The folder judge now takes a word that only developers know as a sign that the folder is split by the kind of code. The second folder judge names the file that takes the others as 1 thing. 1 sentence left the rules of the 2 class judges, because the refuter used it against a true finding. The last suite ran 198 of the cases on the final texts, which are all cases with a folder judge and those where the class judge had reported a missing part, and passed 188. The other 77 cases ran only in the first suite, where 12 of them failed. By the latest run of each case, 253 of the 275 pass and 22 fail. The other review cases did not run for this release.

**What it still misses.** The names are eval cases or their classes.

- Folders: a seat choice beside the ticket sale, the files of a hive beside a folder for 1 kind of hive, a folder of remote services beside the service folder, a voucher command among the commands of a shop, and a remote insurance check beside the service that creates a rental. The crew and hull checks beside a course check are missed at times. The cart and the voucher are found, but the refuter and the verifier drop them in 2 of 12 calls.
- Classes: a join beside the lookups of `LessonService`, the pickup on `Shipment`, the approval on `Vessel`, and the loose retry fields of a polling state. A shipping rule on `Product` is found in 5 of 12 calls.
- 6 class cases, the pickup among them, fail with the class judge of 0.80.0 too, so this release did not cause them.
- 1 clean folder is still reported in 5 of 12 calls. 2 clean classes are reported at times.

**How to start an independent review.** Claude Code can copy messages of your session into the agents of a review, so a review from a long conversation can know what you said. In the stored runs, 327 of 1,749 agents of interactive sessions held such messages, and 0 of 836 agents of headless sessions did. For an independent review, start a new headless session in the repository, with the range and the scales in the message and the tools of the review allowed: `claude -p "Review my branch against origin/main with the skill laminar:review, at every scale" --allowedTools "Skill" "Workflow" "Agent" "Read" "Write" "Glob" "Grep" "Bash"`. The scales stand in the message because the cost check of a large review asks what to run, such as which scales, and a headless session cannot answer that question. The command was tried on a small change only, so on a very large one the review can still stop at that question. The report does not say yet whether a review was independent.

The one-shot goal, a design that a next review finds nothing in, is still not proven. Release 0.81 tests it.

### 0.80.0

The review finds more in the shapes of a domain. It asks for a second type where a type stands for a thing the code already has, and it judges a method that builds a technical object for a hidden effect. It judges a domain type by the parts that the type holds directly. It asks for a type per state only where a business rule forbids the field. `prepare.json` now lists each boundary path and whether it was judged.

The design ends a plan ready only on a whole run. It checks the designer's answers and the behavior the code keeps before a plan is ready, and it asks which thing 2 types stand for where a change adds 1 fact to both. It lists the things of a change before their types, places a shared helper by the dependency rules of its callers, and holds the late answers of committed groups. A chain of plans is capped at 3 plans in a row, and the argument `checkOnly` runs only the self-check of a written group.

The skill `code-style` places a member that serves another thing outside the class, places a validator of the input where the entry may call it and never behind the api, and keeps the wording of a record inside the step that writes it.

The one-shot goal, a design that a next review finds nothing in, is not proven yet. It is the test of 0.81.

## What this review is not

It does not find logic errors. A wrong tax formula is written exactly like a correct one, so reading the code cannot tell them apart. Only running the code reaches such an error.

It does not judge speed. The source is not what runs on the hardware. The one performance question it can answer is whether the code moves data a known alternative avoids.

It does not report what a compiler, a linter or a type checker reports.

The report says these limits where they apply, because silence must never read as a pass.

## The book

The skill is built from *Laminar Software Design: Foundations of High-Quality Code*, written and self-published by its author, Igor Zarvanskyi.

Find the book on [clutcher.dev](https://clutcher.dev/book/laminar-software-design/), [Amazon](https://www.amazon.com/dp/8409859289) and [Google Play Books](https://play.google.com/store/books/details?id=sacHEgAAQBAJ).

Every check is built on a rule of the book, and the vocabulary the review uses is the vocabulary the book defines. Where the book leaves a question open, the review adds a small number of review conventions of its own, and it takes no side between anemic and rich types, between inheritance and composition, or between test-first and design-first.

A Simplicity or Design finding leads with one of the 6 cognitive failures of the book. The damage column is the book's own:

| Failure | What it means | Damage, in the book's words |
|---|---|---|
| Incomplete Mental Model | The same decision lives in more than 1 place, so a reader who changes 1 place does not know about the others. | Causes wrong changes with high confidence |
| Prediction Failure | The name or the signature makes the reader expect what the body does not do. | Forces model revision after reading |
| Working Memory Overload | Too many visible items to hold in mind at once. | Slows comprehension and blocks reasoning |
| Compression Failure | The lines share no shape and no purpose the reader can name, so each stays a separate item. | Keeps operations as separate items |
| Unnamed Part Failure | A detail sits among the parts, and the part it belongs to has no name. | Drops compression to the slow path |
| Open Construct Overload | Constructs nest so deep that the reader must hold several open at once. | Takes memory slots that cannot be freed |

## The eval suite

The evaluation cases are published under [`plugins/laminar/evals/`](plugins/laminar/evals/README.md): the cases of the review under `review/`, each as the diff a review is given, the findings the review is expected to raise and the ones it may not, written in the shape of the review's own reader file, and the cost the run is allowed, with `grade.mjs` beside them to build a case and grade a run on both, the cases of the skill `code-style` under `code-style/`, the cases of the convention check under `check-conventions/`, the cases of the skill `design` under `design/`, and the cases of the review by failure under `abstraction-review/`, each a document with the lines a run must find and must not find, which `grade-document.mjs` grades. Beside the cases of the skill `design`, `grade-design.mjs` grades the design model of a run, and `grade-one-shot.mjs` grades what stays open on the change after 1 design, 1 pass of the writers and 1 review. The checks that audit the text of the skills are published with the maintainer setup, by the section *Working on the plugin*. The measurement sets on private projects and their run results stay private.

## Working on the plugin

This repository also holds the setup that the team uses to maintain the plugin. A person who only installs the plugin needs none of it.

- `AGENTS.md` holds the rules of every session in this repository: how a change reaches `main`, what publishes and what stays local, and where the first steps in a clone stand.
- `.claude/` holds the rules files, the maintainer skills with their scripts and tests, the hooks that guard git and the commit, and the maintainer settings.
- `_bmad/` holds the configuration of BMad, which plans and tracks the work, and `_bmad-output/` holds its planning files and tickets.
- `docs/records/` holds the records, such as the decisions record with the reason of each ruling.
- `docs/CODEOWNERS` names the maintainer as the owner of every file, so a pull request lands on `main` only with the maintainer's approval.

To start, clone this repository, open it in Claude Code and follow `.claude/skills/set-up-clone/SKILL.md`, section 2. The checks that read the text of the book need a clone of the book repository, which is private; every other check runs without it.

## Licence

Copyright (c) 2026 Igor Zarvanskyi, except the files of BMad named below.

The code is licensed under the MIT License, in [`LICENSE`](LICENSE). The code is the scripts under `plugins/laminar/skills/review/scripts/`, `plugins/laminar/skills/design/scripts/` and `plugins/laminar/skills/review/analyse-abstractions/`, the workflows under `plugins/laminar/workflows/`, the hook under `plugins/laminar/hooks/`, the eval scripts `plugins/laminar/evals/*.mjs`, the code in the diffs of the eval cases, and the scripts, tests and settings files under `.claude/`.

The text is licensed under the Creative Commons Attribution 4.0 International License, in [`LICENSE-CC-BY-4.0`](LICENSE-CC-BY-4.0), with the summary at <https://creativecommons.org/licenses/by/4.0/>. The text is the agent bodies under `plugins/laminar/agents/`, the skill text under `plugins/laminar/skills/` other than the scripts named above, the README files, the `expected.md` files of the eval cases, the Markdown files under `plugins/laminar/evals/abstraction-review/`, `AGENTS.md`, the Markdown files under `.claude/`, the planning files under `_bmad-output/` and the records under `docs/records/`. You may share and adapt it, including commercially, if you give appropriate credit, link to the licence, and say whether you changed anything.

The scripts under `_bmad/` come from BMad and keep the MIT License of BMad Code, LLC, in [`_bmad/LICENSE`](_bmad/LICENSE). The configuration files under `_bmad/` belong to this repository and fall under the MIT License above.

**Attribution.** Please credit the text as:

> Laminar Skills, by Igor Zarvanskyi, from the book *Laminar Software Design*. Licensed under CC BY 4.0 <https://creativecommons.org/licenses/by/4.0/>. Source: <https://github.com/clutcher/laminar-skills>.

Everything is provided as is, with no warranties.
