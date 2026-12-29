# The audit of the guide

Contents: 1. Run it · 2. The 8 questions · 3. The prompt · 4. The report and a clean result

The audit reads the guide as its reader does, a writer who follows each sentence word for word and has no other source. It runs alone, with no other step of this skill: before a release, after a change, or when a person asks for it. It costs no headless run, only the tokens of 1 subagent.

## 1. Run it

1. Run `node .claude/skills/run-checklist/scripts/check.mjs --all` from the repository root, and keep its output, so the agent spends its reading on judgment. For a text that stands in a copy, put the copy into a worktree first, because the checks read the guide only at its place in the repository.
2. Give section 3 to 1 fresh Opus subagent that wrote no sentence of the guide, the kind `review` of `.claude/rules/session-work.md`, section 1. Tell it no fault that is known or suspected, and not what was changed, because it then finds that fault and stops. A writer reads the own sentence in the meaning it was written with, so a text that its writer calls finished can still hold many findings.
3. Compare its report afterwards with the last report and with the known faults. The agent itself compares it with the rulings, by section 3, after its findings are written. A known fault that it missed says that an audit replaces neither the eval cases nor the verdict of a person.
4. Give each finding 1 verdict by the book, right, arguable or wrong, by `.claude/skills/run-eval/references/blind-judge.md`, section 3, step 2 of the brief. Repair a right one, bring an arguable one to a person where it changes a design, and write the reason beside a wrong one.

## 2. The 8 questions

Read the chapters of the book that the guide quotes before the guide, and then answer:

1. **Can a sentence be read in a second and wrong way?** Take each word that decides an answer, such as the verb of a question. Write its other everyday meanings, and for each one the design of a writer who takes it. Where that writer answers the question with a yes and the design is wrong, the sentence is a defect, also where another file has the right meaning.
2. **Does each rule hold for 3 unlike cases?** Take a thing with no software, a class and an API, and write for each the design that the rule gives. Then change 1 thing of the case at a time, which is who asks, how many things there are, and the moment, and apply the rule again. A rule that holds for the case of its own example only is a defect, and so is a rule with a limit that the text does not say.
3. **Which good design does it forbid?** Take designs that the book shows after its fix, and designs that a good practitioner of the field would defend, and look for the sentence that turns each of them away. Look also for a sentence that asks for more than the case needs, such as 1 more type or 1 more request.
4. **Does it go against the book, or past it with no label?** Read the paragraph around each quote, and hold each sentence with no quote and no label against the book.
5. **Does it repeat another place?** List each rule that stands 2 times, with the place that stays. A place that says which other place it stands in for is no defect.
6. **Does it make names or structure sound minor?** Read each sentence that ranks, limits or excuses a failure as a writer who looks for a reason to leave a name as it is.
7. **Does it still teach what it should?** For each step of the order of work, open only the files that the guide names for it, and make that step for 1 of the 3 cases. List each question of `SKILL.md`, section 3, that the step needs and that the file neither asks nor points to. For each repair that the text offers, ask also whether it removes the cause or only makes a faulty form safe, and whether the text asks for the cause first.
8. **Do 2 sentences lead to different designs for the same case?** Look for each pair, in 1 file or in 2, where no condition tells the 2 sentences apart. Such a pair is a conflict as the skill `check-consistency` defines it, in its section 4 for a conflict inside 1 source and in `.claude/skills/check-consistency/references/row-format.md`, section 3. Read a table row, an example and a quote as a sentence too. Name both places, the 2 designs and the missing condition.

## 3. The prompt

Replace `<date>`, `<guide folder>` and `<checker output>`. The guide folder is `plugins/laminar/skills/abstraction-guide/` or the copy under test.

```text
Audit the design guide in <guide folder>, read only. Write .workspace/reports/<date>-guide-audit.md, or the same name with -2, -3 and so on where it exists, and no other file.
Run no git command. Edit nothing under plugins/ and nothing in the book repository. Start no model call. Open no held-out file and no folder held-back/.
Read first: AGENTS.md, .claude/rules/abstraction-guide-text.md, authority.md and prose.md, .claude/skills/improve-guide/references/audit-of-the-guide.md, sections 2 and 4, .claude/skills/check-consistency/SKILL.md, section 4, .claude/skills/check-consistency/references/row-format.md, section 3, and the book under book.root of the local settings. Then read every file of the guide.
Read no earlier report under .workspace/reports/, no eval case of the guide and no list of its changes.
The rules checks already ran, and their output is below. Do not repeat them: the quotes against the manuscript, the citations, the hard wraps, the client words, the retired words and the records of the checks in checks-of-the-review.md.
<checker output>
Never read a manuscript line through cut or head, because a line can run past 1000 characters.
Answer the 8 questions of section 2. That it is only a name or only structure is no reason to drop or to lower a finding.
Write every finding into the report before you open a ruling. Then compare each finding with the recorded rulings and with the rulings that wait, by .claude/skills/improve-guide/references/what-is-decided.md, section 2, place 1. Mark each finding that a ruling already decides, and drop none.
Write the report by section 4, with 1 line per paragraph, in simplified technical English.
Return the counts, the findings that lead to a wrong design, and the findings that need a ruling.
```

## 4. The report and a clean result

The report stands at `.workspace/reports/<date>-guide-audit.md`. It holds, in this order:

- the count of findings for each of the 8 questions, and the size of what a whole design and a small change load, by the command of `.claude/rules/abstraction-guide-text.md`, section 6;
- the designs that questions 1, 2, 7 and 8 gave, 2 or 3 lines each, because a person judges a sentence by the design that follows from it;
- each finding with its file, its section, the words, the design it leads to, the sentence of the book that decides and the smallest change, marked `needs a ruling` where it needs one, or `decided by <ruling>` where a ruling already decides it, with 1 sentence that says whether the ruling keeps the text or asks for the change;
- the findings in the order of repair, first those that lead a writer to a wrong design.

A change that adds a rule goes into the general file of its topic, by section 2 of the rules of the text.

**The audit is clean** where the check `check.mjs --all` reports 0 defects on the guide, and no finding with the verdict right leads to a wrong design. A finding that waits for a ruling keeps the audit from clean only where the guide goes against the book today. A finding that a ruling decides against, so that the text stays, does not keep the audit from clean, and it is listed with its ruling. Where the ruling asks for the change, the finding is open until the text follows it. List every other open finding beside the result. A person who gets the word clean with no list takes it for a guide with no findings. The last report is the latest by date of `ls .workspace/reports/*-guide-audit*`.
