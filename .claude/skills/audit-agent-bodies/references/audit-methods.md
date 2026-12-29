# The method of each audit

Contents: 1. What every audit does · 2. Audit 1, model prompting · 3. Audit 2, less text · 4. Audit 3, book fidelity · 5. Audit 4, script instead of text · 6. Audit 5, unruled rules · 7. The question agents

## 1. What every audit does

Every audit is read only: it edits no file but its report, runs no git command and makes no model call. It counts each measure with the command that gives the count, writes that command beside the count, and gives each finding its file, its line, the text as it stands and the text it proposes. It ranks its fixes by their gain and their risk, highest first, and it marks a fix that needs a ruling.

Line numbers go stale with the next edit, so a report names the version of the plugin it read.

## 2. Audit 1, model prompting

The audit reads each body, `SKILL.md` of the review and the schemas and messages that the scripts of the review write, against the model and the effort each agent runs on. Read the model and the effort from the frontmatter of each agent and from `plugins/laminar/skills/review/scripts/review/judges/agents-of-the-review.json`, and report where the 2 differ.

Take the steps in this order: list each prompt with its model and effort, find where each part of the text came from, scan for the patterns below, and keep a list of the places that match a pattern and stay, each with its reason.

The patterns:

- Pressure in place of a reason: words in capitals, `IMPORTANT` or `CRITICAL`, a `never` with no reason, text that steers the thinking of the model, and a prefill.
- Reasoning that the output forces: a required output field that no script reads, and a step that asks for a written answer that no field holds. Each costs output tokens and adds nothing that the thinking of the model does not already do.
- An example tuned to 1 case: 1 concrete example is the strongest signal in a prompt, and the model copies its shape; many narrow conditions, each from 1 miss, grow into a list with no principle; 1 miss kept as a permanent rule.
- Repetition: the same rule in 2 sections of 1 body makes the model reconcile 2 wordings.
- Dated text: a step reference that no longer matches its step, a sentence written as a change against an older version, a claim about the harness that no file confirms, and a number ceiling that no script checks.
- Text that the session does not need: reference text in `SKILL.md` of the review that no step of a running session uses.

For each model and effort, say what would decide a change, such as an A/B of 2 effort settings on findings and new tokens, and change no setting in the audit.

## 3. Audit 2, less text

The audit measures the bytes of `SKILL.md` of the review and of every body with `wc -c`, and proposes cuts block by block, each with its bytes saved and its risk.

Keep what the refuter and the verifier need. The script cuts only the rules section of a judge body into their files, so every rule and every limit the verifier must apply stays in the rules section, also where `How to work` or `When to report` says it too. Each body is a system prompt of its own, so a repeat between 2 bodies is often needed, and a repeat inside 1 body is the first cut. Text in `SKILL.md` that explains how the scripts work moves to a file beside it that `SKILL.md` names, because only `SKILL.md` loads when the skill starts.

List an instruction that a script could carry as data, such as a confidence ceiling or an order, as input for audit 4.

## 4. Audit 3, book fidelity

The audit reads every entry under `### Principles`, `### Patterns`, `### Derived patterns` and `### Review conventions` of every rules section, every sentence that reads like a rule outside those sections, both screens and `SKILL.md` of the review.

For each entry, judge:

- the subsection that the test of the quote gives it, by `.claude/rules/authority.md`;
- whether each quote is used in its book sense, and whether a book sentence can replace or shorten a Review convention or a Derived pattern;
- whether a quote shared by 2 or more bodies is worded the same and filed in the same subsection in each;
- whether the entry uses each word of the vocabulary in its sense;
- whether a code span is a book quote, a label that a script writes, or neither;
- whether the wording is tuned to 1 eval case or 1 real review;
- whether a name word or a folder that no sentence of the book states is fixed by a shipped sentence outside the conventions files.

Check each proposed book sentence with `grep -c -F` against the manuscript, and propose only a sentence that returns 1 or more.

## 5. Audit 4, script instead of text

The audit lists each thing an agent is asked for that a script can decide or supply. Class each item: a script decides it fully, so the text goes; or a script supplies the fact, so the text shrinks to the judgment. Rank the items with the ones first where the script already holds the fact, so a rule a judge can break becomes a guarantee at low risk, and last the ones that need new detection or a change of structure. Name for each item the script, its test and the eval cases that guard it.

Check every file that a script writes for an agent for an instruction, because a script writes data and the body holds every instruction. Measure the cost of a judge call from the stored transcripts by `scripts/cost/` of the skill `run-eval`, and say how far the items move it.

## 6. Audit 5, unruled rules

The audit reads every entry under `### Derived patterns` and `### Review conventions` of every body, and every rule-like sentence outside the rules sections that clears a finding.

- A Review convention passes only where a ruling states it: an entry of the decisions record, or a book rule, with the words quoted. A ruling that is only related does not count. Mark a convention whose ruling holds only part of it, whose ruling is weak, such as a ruling on the wording only, or that conflicts with a later ruling.
- A Derived pattern passes where its quote returns 1 or more from `grep -c -F` against the manuscript and its shape follows from the quoted sentence. Mark a shape that stretches its sentence, and a clause that clears a finding with no basis.
- Give each entry its effect: it clears a finding, raises one, does both, or neither. Rank the clearing rules with no basis first, because a wrong clearing rule hides a true finding in every review.
- List the entries tuned to 1 eval case or 1 real review, with the case.

A rule narrower than the book needs a ruling of the book's author, by `.claude/rules/authority.md`, section 7.

## 7. The question agents

A question agent of the review of any abstraction holds 1 question and no rules section, so the 5 audits read it by `.claude/rules/agent-bodies.md`, section 17:

- Audit 1 reads the model and the effort from the step in the script of the failure, and the message from what the step sees.
- Audit 2 measures the text after `## The question`, because the frame is the same in every file.
- Audit 3 answers section 2 of `.claude/skills/improve-question/references/check-of-a-question.md` for each question.
- Audit 4 also asks whether a condition or a step inside a question belongs in the script of its failure.
- Audit 5 reads each `guide` that a script labels as the review's own, and each rule of a question that no book sentence states. A question that asks in another way than the book is no unruled rule.

Then compare the questions with each other, with the skill `abstraction-guide` and with `code-style`, by section 3 of the same file, and list each pair that pulls in opposite directions.
