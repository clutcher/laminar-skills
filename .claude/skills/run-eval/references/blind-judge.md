# The blind judge of unlisted results

Contents: 1. When a judge is needed · 2. The sheet · 3. The brief · 4. The counts

A run reports results that no expected line and no forbidden line of its case names. The grader can only count them, so a run with many of them says nothing on its quality until somebody judges them. The author of a form must not be that judge alone, because an author reads the results of the own form as right.

## 1. When a judge is needed

Judge the unlisted results before you call a form or a version good, and before you compare the precision of 2 forms. The results come from an eval document, a review case or a document outside the suite. On a document with no case, every result is unlisted.

## 2. The sheet

- Take the unlisted results of every run and every form that you compare, and join the results that are equal in check, abstraction and cited details.
- Mix them inside each document, and give each a neutral number. Write no form, no run, no count of runs and no view of your own on the sheet.
- Leave out by script each result that touches a held-out line, and give only the count of them.
- Keep the key, which says which runs and forms gave each number, in another folder that the brief does not name.

Let the script do these 4 points, and do not write a script of your own for a sheet:

```bash
node .claude/skills/run-eval/scripts/write-blind-sheet.mjs --results <json> --sheet <folder of the judge>/sheet.md --key <other folder>/key.json
```

The file of `--results` is 1 list of results, each with `form`, `run`, `document`, `check`, `abstraction`, `lines` and `text`, and with `touchesHeldOutLine` set to true where it touches a held-out line. The script never writes over a sheet or a key that exists.

## 3. The brief

Start 1 fresh Opus subagent, the kind `review` of `.claude/rules/session-work.md`, section 1, with this text and nothing on the goal of the round:

```text
Judge the results of a review by the book Laminar Software Design. You do not know who or what wrote them, and you do not look for it.
Documents: <paths of the documents, with the held-out lines cut out>
Sheet: <path>
Book: <path of the manuscript>, the chapters on the failures that the checks name.
Verdicts file: <path>
1. Read each document first, and write into the verdicts file the problems that a careful reader meets in it, before you open the sheet.
2. Give every number of the sheet 1 verdict: right, where the book calls it a failure and the document shows it; arguable, where 2 careful readers could differ; wrong, where the document or the book speaks against it. That the software works, that it is only a name or only structure, or that an author would leave it is no reason for a verdict. Judge a question to the writer as right where its answer could change the document.
3. Write beside each verdict the lines of the document, the reason in 1 sentence, and for a wrong one the cause.
4. Judge every number before you count anything, and change no verdict after a count.
Open no expected.md, no held-out.md, no file under judges/, no other report and no other file of the folder of the sheet.
Report the path of the verdicts file, and the problems of step 1 that no result names.
```

## 4. The counts

- Open the key only after the last verdict, and count for each form and each run the right, arguable and wrong results. The precision is the planted failures found and the right results, divided by these, the wrong results and the clean lines hit. Arguable results stand beside it and never in it.
- Before you report a count or rule from it, show the person 3 wrong verdicts and 1 right verdict of each check, with the lines of the document. Where the person disagrees with 1, write down how that case is read, and let a fresh judge read the results of that check again.
- Say in the report that the verdicts are those of 1 reader. Put an arguable result that decides between 2 forms before a person.
- A right result is a candidate for a new expected line, and a wrong one for a forbidden line. A person gives the verdict of the line before it enters a case.
