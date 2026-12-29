---
name: improve-guide
description: Reviews, audits, changes and measures the text of the design guide, the skill abstraction-guide of the plugin laminar, from a fault to the text that is ready to land. It takes a verdict of a person on a design that was written with the guide, a ruling on a topic of the guide, a finding of an audit, or a sentence to change. Use when somebody says that a design made with the guide looks wrong, when a ruling must go into the guide, before you add, change or cut a sentence of the guide, when a person asks for a review or an audit of the guide, its prompts or its docs, and before a release that ships a changed guide.
---

# Improving the design guide

Contents: 1. Which steps you need · 2. The steps of a change · 3. The small path · 4. What stops for a person

The guide teaches a writer to design, so a design proves it, and no count of hits does. `.claude/rules/abstraction-guide-text.md` holds the rules of its text. This skill holds the order of the work, and points to the skill or the rule that owns each shared part.

## 1. Which steps you need

| What you have | Start |
|---|---|
| A verdict of a person on a design | step 1 |
| A ruling that the guide must teach | step 1; its question is given, and step 2 looks for what it touches |
| A finding of an audit or of a blind reader | step 2 |
| A sentence that must read better and lead to the same design | the small path, section 3 |
| The wish to know how good the guide is, or a release | only `references/audit-of-the-guide.md` |

## 2. The steps of a change

1. **Put the verdict of the person first.** The maintainer sees faults in a real design that blind readers and scripts miss. Write down the words of the verdict and the part of the design. Then write the general question behind it, with no word of that design, and read it on 3 unlike cases, by section 1 of the rules of the text. Where you cannot say it in general, ask the person what is wrong with the part, and add no sentence for it. A ruling with no design gives the question itself: write down 1 design that it asks for and 1 that it turns away.
2. **Read what is decided before you ask.** Search the 6 places of `references/what-is-decided.md`, because a question that was ruled already costs the person the same talk again. Go on where they settle the question, and stop by section 4 where they do not.
3. **Find the sentence that led to the fault.** Read the reasons that the writer gave in the design and in its log, and find the words of the guide in them. For a ruling with no design, search the guide for the words of step 2, and list each sentence that says otherwise. Name the sentence, or name the step of the guide where the question is missing. A new sentence beside the cause leaves 2 sentences that pull against each other. Where the designs with no guide show the same fault, it is a habit of the model and no sentence led to it: then taking a sentence out changes nothing, and the guide needs a plain sentence against the habit.
4. **Write the eval line before the new text.** Add the general question as a line, by `references/old-against-new.md`, section 2, and count at $0 how often the stored designs show the fault. A line written after the text only repeats the text. Where no stored design shows the fault, that section says what to do.
5. **Write the new text in a copy.** Repair the cause, by the rules of the text. Prefer 1 more general sentence to 2 exact ones, and cut before you add: a rule that needs 3 exceptions is not general yet. Take no word and no example from an eval case or from the design. Keep a list of the changes, each with the old text, the new text, the reason and the sentence of the book.
6. **Let an agent that did not write the text audit it**, by `references/audit-of-the-guide.md`. Repair each finding that leads to a wrong design, and let a fresh agent read each repaired sentence again, first alone and then against all files of the guide, by question 8 of the audit, because a repair often goes too far or contradicts another place. Where the new text holds the writer back from something, let that agent also look for what is then missing in the design.
7. **Measure the old text against the new one**, by `references/old-against-new.md`, sections 3 to 5. Read the answers themselves beside the table, and look for what the new text pushes too far.
8. **Show the person 1 real design at a time.** Let the architect design 1 feature with the new text, by `references/old-against-new.md`, section 6, and wait for the verdict of the maintainer. A fault goes back to step 1. After each fix, design every earlier feature again, and take the next feature only where all of them pass, because a fix for one can break another.
9. **Run the held-out cases 1 time**, by `references/old-against-new.md`, section 7, when no change is open. A change after that needs new held-out cases.
10. **Bring it in.** Copy the text into the shipped skill in a worktree of the track, by the skill `run-parallel-track`. Record the ruling, by `.claude/rules/decider.md`, section 4; one that waits in a file already stays there, and you name the file. Run part 1 of the skill `check-consistency` for the guide and then the last checks of a subagent, by `AGENTS.md`, *The checklist*. Give the main session the list of changes, the results with their cost, each change that no run measured, and what stays open.

Tell every agent that reviews the guide or a design the rule for a verdict of `.claude/skills/run-eval/references/blind-judge.md`, section 3, step 2 of the brief: that it is only a name or only structure is no reason to drop a finding. Without this sentence, reviewers call such findings unimportant and leave them out.

## 3. The small path

Take it only where a writer who follows the old sentence and a writer who follows the new one make the same design, such as a clearer word, a repeat that goes, or an example that is replaced. Every other change takes section 2, also where it is 1 sentence, because 1 sentence can move every design.

1. Do step 2 of section 2 for the topic of the sentence.
2. Change the sentence, and read the file from start to end, so you see what it now says beside its neighbors.
3. Run `node .claude/skills/run-checklist/scripts/check.mjs --file <file>`.
4. Give the new text of the file, and nothing on the change, to 1 fresh Opus subagent with questions 1 to 3 of `references/audit-of-the-guide.md`, and let it then read the other files of the guide with question 8. Where its designs show that the sentence now leads somewhere else, or where question 8 finds a conflict, take section 2.
5. Finish with step 10.

## 4. What stops for a person

Finish the work that the question does not touch, and then stop. Bring the design or the code for both answers, by `.claude/rules/session-work.md`, section 5.

- **The book's author** decides a rule that the book does not settle or that is narrower than the book, and 2 rulings that contradict each other.
- **The maintainer** gives the verdict on each real design and on an eval line that rests on no ruling and no sentence of the book, and lands the change.
- **The person who runs the session** gives the go for a run above the limits, by `.claude/rules/session-work.md`, section 3, with the estimate before it.
