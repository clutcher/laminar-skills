---
name: audit-agent-bodies
description: Audits the agent bodies of the code review, the question agents of the review of any abstraction, the review SKILL.md and the scripts that write for agents against the rules of the repository and the book, after a pass of wording changes or before a release. Use when a person asks for an audit of the bodies, a rerun of the 5 audits, or a check of the wording rules beyond what check.mjs decides.
---

# The audit of the agent bodies

Contents: 1. First the rules checks · 2. The 5 audits and the rules of judgment · 3. The baseline · 4. The prompt · 5. What the audit writes

An audit reads what a script cannot decide: whether a rule is tuned to 1 case, whether a rule goes against the book, whether a sentence has 2 readings. Every rule that a script decides is left to the script, so the agents of the audit spend their reading on judgment only.

## 1. First the rules checks

Run the rules checks from the repository root before any agent starts:

```bash
node .claude/skills/run-checklist/scripts/check.mjs --all
```

Give the agents the list of what the command reported, and tell them not to repeat its checks: the quotes against the manuscript, the citations, the hard wraps, the forbidden references, the size of each body, the headings and subsections of a body, the code spans of a rules entry, the Words of each body against the vocabulary, the ruled sentences and the retired words. A defect of these checks is fixed before the audit or listed beside it, never audited again by hand.

## 2. The 5 audits and the rules of judgment

The audits are:

1. Model prompting: how each body reads for the model and the effort it runs on.
2. Less text: what can be cut, and the bodies near the size limit.
3. Book fidelity: each rules entry stands in the subsection the test of the quote gives it, each quote is used in its book sense, shared quotes read the same in every body, no wording is tuned to 1 case, and no shipped sentence outside the conventions files fixes a name word or a folder that no sentence of the book states.
4. Script instead of text: text a script could carry as a label, a fact or a ceiling, and no instruction in a file a script writes for an agent.
5. Unruled rules: every Review convention and every Derived pattern has its ruling in the decisions record or its book rule, and none conflicts with a later ruling. A rule narrower than the book needs a ruling of the book's author, by `.claude/rules/authority.md`, section 7.

Beside them, check the rules of judgment in `.claude/rules/agent-bodies.md`, `prose.md` and `authority.md` against the bodies, at least these: every limit stands inside the rules entry it limits; every condition that decides whether a finding exists stands in the rules section; a rules entry names its check where the check is not plain; a body uses a defined word only in its sense; no word is tied to 1 language or framework where a neutral word exists; no client word and no project named in any form; nothing goes against a sentence of the book; every sentence has 1 reading.

Read the check messages of the design and review scripts against the same rules of `authority.md`, because a message states a rule to the user as a body does. These are the defect texts of the design checks under `plugins/laminar/skills/design/scripts/check/`, such as `StoredNames.mjs`, the check words and texts under `plugins/laminar/skills/review/scripts/checks/`, such as `CheckWords.mjs`, and every other finding text that a script of the review writes. A message that states a rule the book does not state, or that tells the user what a convention of the project decides, is a defect of the audit, by `authority.md`, sections 7 and 13.

Audit each record of the folders of the skill `test-agent-wording`, `.claude/skills/test-agent-wording/records/` and the older local `.workspace/wording-tests/`, for its quality too: its arms ran the harness of the skill `test-agent-wording`, its controls are every expected and forbidden line of the judge type, and its reading follows from its counts. The commit gate checks only that the record exists and that its hashes match.

The question agents under `plugins/laminar/agents/abstraction-review/` are part of all 5 audits and of the rules of judgment, with the scripts of their failures. `references/audit-methods.md`, section 7, says what each audit reads there. The skill `improve-question` checks a new or changed question before its first paid call, and this audit reads all of them together.

## 3. The baseline

Compare every count with the last baseline, and list what is fixed, what remains and what is new. Count the question agents apart from the bodies of the code review, because an older baseline does not hold them. The baseline is the last rerun of each audit under `.workspace/reports/`, the latest date of that audit in the list of `ls .workspace/reports/*-audit-[1-5]* .workspace/reports/*-audits-1-2-4*`: the first pattern finds the reports of section 5, and the second finds an older report that held audits 1, 2 and 4 together. A report whose name gives a range of versions in place of an audit number is no rerun. These reports are local. The method of each audit stands in `references/audit-methods.md`. Where your clone holds no baseline, say so in the report, and the run is the first baseline of that clone.

## 4. The prompt

Give `references/audit-prompt.md` to 2 Opus agents in parallel: agent 1 runs audits 3 and 5 and the rules of judgment, and agent 2 runs audits 1, 2 and 4, each on the bodies and on the question agents. Replace `<date>` with the date of the run and `<version>` with the installed version.

## 5. What the audit writes

Each agent writes `.workspace/reports/<date>-audit-<n>-rerun.md` for each audit it runs, and nothing else. Each report opens with its counts beside the last baseline, then lists the items fixed, the items that remain and the items that are new, and ends with a ranked list of fixes, each with its file, line, current text and proposed text. A fix that needs a ruling is marked `needs a ruling` and gives a code example, from an eval case or a book listing where one exists, the output a run gave on it, and the options, because a person rules only on code, by `.claude/rules/session-work.md`, section 5. A fix that changes a body goes through the skill `test-agent-wording` before it ships.
