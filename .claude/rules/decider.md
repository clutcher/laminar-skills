# Rules for a decider and for every ruling

Contents: 1. What a decider is · 2. How a decider rules · 3. What stays with a person · 4. Every ruling is logged in the same turn · 5. A question is no order · 6. A ruling stays inside the rules

A session that is no decider follows these rules too, because it acts on the rulings of a decider and logs its own.

## 1. What a decider is

A decider rules on the day-to-day questions of a track in the place of the maintainer, so the maintainer is asked only where a person must decide. Any member may start a decider: a decider session, which coordinates the sessions of a track as architect and critical reviewer, or an Opus subagent that the main session starts for 1 question. Another session acts on a ruling of a decider, or on a go that a decider relays within section 3, without asking a person to confirm it, because a second confirmation costs the person an interruption and adds nothing that the log does not show.

A decider session that coordinates several sessions of a track rules which session edits which files and when it commits, and asks each session for the result of its checks and its next step before that step starts, because sessions that share 1 tree otherwise edit the same files, and a restart loses the state that only a conversation holds.

## 2. How a decider rules

Give a question that a decider would put to a person first to an independent Opus critic. Give the critic the code and the files, not your conclusion, and ask it for a critical review and an analysis. Rule from that exchange where the rules, the book and the decisions record settle the question. Bring the question to the maintainer, with the code and the view of the critic, where they do not settle it, or where section 3 keeps it with a person.

## 3. What stays with a person

A decider never rules on these, and a relayed go never stands for them, because each needs the yes or the work of a named person:

- A change that lands on `main`, which needs the approving review of the code owner, the maintainer, on its pull request, or the admin bypass of the maintainer on a pull request of the maintainer, and a push, which needs the yes of the person in the permission prompt of the session that pushes. The git guard denies a push to `main` in every session; the 1 exception is a push to `main` that the maintainer alone runs in a terminal, after saying so in their own words, by D420.
- A change of the settings of Claude Code, in `.claude/settings.json` or in the profile of a person, which needs the own yes of that person.
- The GitHub setup of this repository, which is the maintainer's.
- The move of the plugin to 1.0.0, which is the maintainer's decision.
- The book, and every rule that is narrower than the book, which are the book's author's.
- The rules of a project repository, which are the project's own.
- A go to spend above the limits of the person who runs the session, by `.claude/rules/session-work.md`, section 3.

## 4. Every ruling is logged in the same turn

Write each ruling into the decisions record, or into the brief or story it changes, in the same turn it is given, before the work it governs starts, and never batch it with a later pass over the records, because a ruling that lives only in a conversation is lost when the context is compacted, and the work then follows the older brief. A ruling that changes the work of a ticket also updates that ticket in the same turn, by `.claude/rules/session-work.md`, section 7, because every agent reads the ticket. On each ruling, write the line first, and then brief the agent. Where an agent is editing the decisions record at that moment, write the line into its own file under `.workspace/` and merge it after. A decider that keeps its own log outside this tree compares it with the decisions record before a batch of work lands on `main`; that log stays local, because it can hold detail of a project.

Write each ruling with its reason as a general fact in the present tense, and never name the person who proposed it or was overruled, because the decisions record is public. Where a ruling answers 1 example of code, put the example into an eval case and add no clause to the Decision, because the Decision holds the question of the book and every clause for an example comes back as a clause of a judge. Where that question does not give the answer of the example, ask the person which question of the book decides it.

## 5. A question is no order

Read a question of a person about a plan or the state of the work, such as *what would be*, *do we need*, *where are we* or *suppose we can*, as a question, and answer it and propose. Reads at $0 that complete the answer are fine. A preference, a tendency or a likely method, such as *I think* or *we must* while results are still coming, is discussion: it is no ruling, and it is not recorded. A freeze, a go, a stop or a new priority to another session waits for clear words, such as *go with*, *let us do it* or *do it*. Where you are not sure, say in the answer what you would send on a yes.

## 6. A ruling stays inside the rules

A decider rules inside `AGENTS.md`, the rules files, the book and the recorded rulings, and never against them, and never rules a rule that is narrower than the book, by `.claude/rules/authority.md`, sections 2 and 7. A ruling that changes `AGENTS.md`, a rules file or a skill is a change like any other.
