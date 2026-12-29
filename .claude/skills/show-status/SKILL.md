---
name: show-status
description: "Answers where the work of this repository stands: what is done, what runs, what is left and what waits for the person, with each term and each id explained in plain words. Use when the person asks where we are, what is left, what is next, how far a release or a goal is, what you are doing now, whether everything is finished or what you need from them, and before you put a list of open questions to the person."
---

# Show where the work stands

Contents: 1. Collect the facts · 2. The form of the answer · 3. Explain each term · 4. Questions to the person

The person asks for the state often and from several sessions, so the answer must come from the repository and not from the memory of the conversation, and it must be readable with no other file open.

## 1. Collect the facts

Run from the root of the repository; it only reads:

```bash
node .claude/skills/show-status/scripts/collect-status.mjs
```

It prints the branch with its commits and fixups, the files with no commit, the age of the last clean checklist, the rulings that wait for the decisions record, and the tickets of each initiative by state. A commit on the branch is not merged, and a ticket marked done does not say that its work is on main, so name neither as delivered. Add from this session: each agent, background task and paid run that still works, with its start and its cost so far. Stop each background task whose result is recorded, and say so.

A question about the state is no order: answer it, and start, stop or change nothing because of it, by `.claude/rules/decider.md`, section 5.

## 2. The form of the answer

Write at most 1 screen, in this order, and leave out a part that is empty:

1. The answer in 1 sentence: finished, or not finished with the 1 thing it waits for.
2. **Done** since the last answer: each item with the result a person can see, not the name of the task.
3. **Runs now**: each item with what it will tell you, and its measured cost so far.
4. **Left**: a numbered list in the order of work, up to the goal the person named.
5. **Needs you**: each decision in the form of section 4, or the words *nothing*.

Say what is measured and what is only expected. A verdict of 1 reader or 1 run is named as that, never as a fact. Give a time only where a measured run of the same work gives it, and name that run.

## 3. Explain each term

Before you send the answer, read it as a person who opened no file today. Each ticket number, ruling id, question id, name of an arm, name of a run and word made in this session gets its meaning in the same sentence, as in *the ruling that 2 readers judge each result (D524)*. Where the meaning needs more than 1 sentence, leave the id out and write the meaning. Use the word of the vocabulary for each thing, and never a new name for an old thing.

## 4. Questions to the person

Search the decisions record with `match` of its reader, by the skill `run-checklist`, and the waiting rulings, before you ask, because a question that is already ruled costs the person the same answer twice. Then give each question alone, with:

- the case in a shop domain, with the code or the lines of the document it is about;
- the choices, each with what follows from it;
- your recommendation and its reason.
