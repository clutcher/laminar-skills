# The form of a row, a conflict and the report

Contents: 1. A row · 2. The actions · 3. A conflict · 4. The report · 5. A conflict of the maintainer rules

## 1. A row

A row is 1 direction of 1 source: what it asks a writer, a designer or a judge to do to 1 shape of code. Write 1 table per source, 1 row per line:

| Column | What it holds |
|---|---|
| id | the source letter and a number, such as CS12 or RV-B7 |
| shape | the shape of code, in words that fit any language, such as a private method called from 1 place, a switch over a closed set, or a name of a business act whose body sends a mail |
| action | 1 action of section 2 |
| condition | the condition under which the source asks it, in its own words, or none |
| source | the skill, body, book chapter or rules file of a project |
| file and section | the file and the section title; for the book the chapter and section titles in italics |
| words | the sentence that asks it, quoted verbatim where it stands on 1 line |

A rule that only reports a shape, such as a judge check, asks the action of its fix: a check that reports an over-extraction asks inline, a check that reports an unnamed part asks extract.

## 2. The actions

extract, inline, split, merge, rename, keep a name, make private, make public, new type, plain value, named constant, inline a constant, add a parameter, take a narrower parameter, fail fast, return a normal result, log, do not log, test, do not test. Where no action of the list fits, write a short verb phrase, and use the same phrase for the same action in every row.

## 3. A conflict

A conflict is a pair of rows that ask opposite actions, such as extract and inline or rename and keep a name, for shapes that overlap, where no condition of either row tells them apart. 2 rows whose conditions exclude each other are no conflict, and the row of the conflict says why the conditions do not exclude each other.

| Column | What it holds |
|---|---|
| id | C and a number |
| rows | the 2 row ids |
| scope | inside 1 source, or across 2 |
| shape | the shape both rows fit, in a shop domain, with a short code example |
| why no condition separates them | 1 sentence |
| churn | the churn rows of part 2 it explains, by compare and member kind only, or none |
| route | the book decides, plugin defect, project convention, recorded ruling, note for the book project, or needs a person (the skill, section 5) |
| basis | the book sentence, the ruling number or the note file |
| owner | the plugin, the project, the book project or a person |
| fix | for a plugin defect: the file, the section, the current text and the proposed text |

## 4. The report

The report opens with the counts per route and per scope beside the last baseline, then lists the conflicts fixed since the baseline, those that remain and those that are new, then the table of conflicts, then the churn rows that no conflict explains, then the questions for a person. Each question is in plain words with code in a shop domain, with the count at $0 of the places each option would change. A rule of a project stands as its kind, such as a naming rule of the project for test methods, and every code example is in a shop domain, so a conflict can leave the project folder with no client word. A report written outside a project folder holds no client word: check it with `node .claude/skills/run-checklist/scripts/check.mjs --file <report> --only client-words`, which must print `TOTAL     0 defects`.

## 5. A conflict of the maintainer rules

Part 4 writes no table of directions, because a rule of the team asks no action on a shape of code. Each finding is 1 conflict row that names its 2 places directly:

| Column | What it holds |
|---|---|
| id | M and a number |
| kind | `differ`, `stale` or `no-carrier`, by the skill, section 7 |
| act | the act, in 1 short phrase, such as who gives the go for a push, or the folder of a report |
| place 1 | the file and the line, and the words of that line, quoted |
| place 2 | the file and the line, and the words of that line, quoted; for `no-carrier`, none, with the search that found nothing |
| ruling | the ruling id that settles the pair, or none; for `stale` and `no-carrier`, the ruling the row rests on |
| route | the ruling decides, the rule needs a carrier, a decider rules, or a person decides (the skill, section 7) |
| owner | the maintainer setup, the Product Owner of BMad for a ticket, a decider, or the person that `.claude/rules/decider.md`, section 3, names |
| fix | the file, the line, the current words and the proposed words, where the ruling decides |

The report opens with the counts per kind and per route beside the last baseline, then lists the rows fixed since the baseline, those that remain and those that are new, then the table of rows, then the questions for a decider or a person. The sources of part 4 are public, so the report holds no client word; check it with `node .claude/skills/run-checklist/scripts/check.mjs --file <report> --only client-words`, which must print `TOTAL     0 defects`.
