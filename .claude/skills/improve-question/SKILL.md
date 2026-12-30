---
name: improve-question
description: Runs 1 round of work on the questions of a failure and the script that joins their answers in the review of any abstraction, or on a judge of the code review, from the cause in the stored answers to the recorded ruling. Use when a question, a flow or a judge misses an expected result, reports a wrong one or changes its answer between runs, before you write a new wording, split a question, change a join or raise an effort for such a miss, and before the first paid call of a new or changed question, also where the person only says that a check finds too little or too much.
---

# Improving a flow or a judge

Contents: 1. The rules of a round · 2. The steps of a round · 3. The joins · 4. The small questions and the judges

The questions of 1 failure and the script that joins their answers are 1 flow. A round changes the flow, so that it finds more of its failure with fewer wrong results. 1 question alone may report wrongly or miss, because the script decides from several answers. The skill `run-eval` runs, grades and prices every run, and `test-agent-wording` gives the arms and the record. `.claude/rules/agent-bodies.md`, section 17, gives the form of a question and what measures showed on its text, and `.claude/rules/authority.md` says where a rule may come from.

## 1. The rules of a round

- A question is generic: it asks about abstractions, in the words of the book or in words that a reader knows at once, and reads right for a section, a folder, a class and a table. It may ask in another way than the book, also about a principle, because the book measures the result of the flow. Never write a question for 1 form of a source, because a script reads the form. A question of 1 scale may stand beside the generic ones, and the key `scale` of its step names the scale.
- Take no example and no clause from a case, because the question then finds that case and hides the miss in every other one.
- 1 run can stop a form and never choose one, because no later run may reach a lucky one.
- A case line that a person judged changes only by a sentence of the book or by that person. A line that a ruling calls borderline counts neither way.
- Read no held-out line, also not in a report or a grade. Name a line seen by accident in the report, and count its result as tuned.
- Change no file of the repository before the ruling, except the evidence file.
- After each run and each ruling, the architect of BMad (`bmad-method:bmad-agent-architect`) updates the evidence file, `_bmad-output/.archive/initiative-review-any-abstraction/analysis-evidence-of-the-questions.md`, 1 row for each question.

## 2. The steps of a round

1. **Find the cause at $0.** Read the evidence file first, so no question is asked again. Then name from the stored answers, for each miss, wrong result and changed answer, the first step that goes wrong: the reading of the source, a script, a question, the join or the case. Repair the reading or the script first, because no wording repairs an input.
2. **Write the goal, the stop and the joins before the first paid call.** The goal names what the flow finds, reports wrongly and changes between runs. For a release, a check finds at least 60 percent of the planted failures of unread documents, and on real documents at least half of its findings are right or arguable by the book and at most 2 for each document are wrong; changed answers are reported and block nothing. The stop names the dollars and the result that ends the round. The estimate holds every step below. Section 3 gives the joins.
3. **Split the cases before you read an answer to a new form.** The tuning half shapes the flow, and the confirming half is read once. An agent that sees no form writes unread documents or small lists for each round, half with a failure and half clean, with their verdicts.
4. **Write the forms.** Try first more and smaller questions, each from another side of the failure, then new words, and a higher effort last. Repeat 1 question as a vote only by a ruling. Every edit that changes a call goes in now, because a later one makes the paid answers useless. A change of the join alone changes no call, so count it on the stored answers.
5. **Let another agent check the flow.** An Opus subagent that wrote no form, the kind `book` of `.claude/rules/session-work.md`, section 1, checks every new or changed question with its script by `references/check-of-a-question.md`.
6. **Run a smoke.** It is 1 run of the new flow on about 12 lists or 1 document of the tuning half, failing and clean ones together, chosen before any answer exists. Write its stop first, such as half of the clean lists reported or no failing one found.
7. **Measure on the tuning half.** Ask every question of the flow on every list, with no exit and no condition, 3 times, in a frozen copy whose script allows it, and store each answer. Ask a changed question in both forms, because an old answer counts only where its call hash is equal. Count every order, exit and join on these answers at $0, and compare line by line, beside the spread of the runs. A question that changes after this goes back to step 5.
8. **Confirm the chosen flow unchanged.** Write down the choice, then run it and the present flow 3 times on the confirming half and on the unread documents. The result says yes or no and chooses nothing, and a flow that changes later needs new unread lists.
9. **Judge the unlisted results blind**, by `.claude/skills/run-eval/references/blind-judge.md`, before you say anything on the quality of a flow.
10. **Get the ruling**, by `.claude/rules/decider.md`, with the goal, the runs, the blind verdicts, the cost and the limits. Record it also for a form that stays out, with what opens it again.
11. **Build it in.** Change the agent files and the script of the failure or the judge body, then every copy: the manifest, the tests, the fake run, the guide, the rule quotes of the cases and the vocabulary. Another agent, which shapes no question, updates the held-out files. Write the wording records by `test-agent-wording`, section 7.

After 2 rounds with no gain, stop the work on the flow, and bring the person the other causes: the input, the case or the model.

## 3. The joins

- Write down at most 5 joins and 1 score before the first answer, such as the share found less 2 times the share of clean lists reported. A sixth join waits for new lists, because the best of many joins fits the lists and not the failure.
- Beside each best number, print the honest one: choose the join on 1 part of the tuning half, count it on the other part, and repeat this over many random splits.
- Judge a question by what the flow loses without it. It leaves only where the flow without it is no worse, so a question that finds little alone can stay.
- Never ask a question to confirm a group that is already named, because the model takes the name as true. Let a second question that has not seen the first answer name the same entry.
- A guess, counted only on lists that shaped the questions: a second voice that is loud alone, which means that it reports many clean lists, brings wrong reports into the flow.

## 4. The small questions and the judges

| | Review of any abstraction | Code review |
|---|---|---|
| What changes | the questions and the script of a failure | a judge body, so section 3 does not hold |
| How a form runs | `.claude/skills/test-agent-wording/references/question-agents.md` | `test-agent-wording`, section 3 |
| The check of step 5 | `references/check-of-a-question.md` | the rules of judgment of `audit-agent-bodies`, section 2, on the changed body |
| The smoke of step 6 | 1 run of the frozen copy | 1 call on each of a few expected and forbidden lines of the judge |
| The gate | the 3 runs of steps 7 and 8 | the calls per arm of `test-agent-wording`, section 4, after the choice of a form |
| Smaller questions | 1 more step in the script of the failure | none inside 1 judge, so change its question or the order of its answer |
