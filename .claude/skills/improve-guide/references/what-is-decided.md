# What is decided already

Contents: 1. The words to search · 2. The 6 places · 3. The result

## 1. The words to search

Take at least 3 words: 1 for the fault, 1 for its repair, and 1 for the idea behind both, such as boolean, enum and category. A ruling is often filed under the repair, so 1 word alone misses it. Search the text of the places also with `rg -uu -i`, because a search that skips ignored files leaves out `.workspace/`.

## 2. The 6 places

1. **The rulings.** Run `python3 .claude/skills/run-checklist/scripts/decisions/decisions.py match "<word>"` for each word, and `show <id>` for each entry that fits. Read also the rulings that wait for their merge, in `.workspace/rulings-pending/` of the main worktree. A newer ruling there wins over the record.
2. **The book**, under `book.root` of the local settings: each sentence on the topic with the paragraph around it.
3. **The other skills for a writer**: `plugins/laminar/skills/code-style/` with its references, and `design`. The guide must not pull against them.
4. **What the review does**: the judge bodies under `plugins/laminar/agents/review/`, the questions under `plugins/laminar/agents/abstraction-review/`, and the expected and forbidden lines under `plugins/laminar/evals/`.
5. **What the person said before.** Where the person says that a topic was discussed, search the stored conversations of this repository for the messages that the person typed. A preference there is no ruling, by `.claude/rules/decider.md`, section 5: show it to the person as their words, and ask whether it holds.
6. **Texts that have not landed**: `.workspace/briefs/guide-evals/variants/*/changes.md` of the main worktree, and the guide in the other worktrees that `git worktree list` names. Where one covers the topic, go on with that text, because 2 new texts on 1 topic cannot both land.

## 3. The result

Write 1 line for each place: what it says, and whether it speaks of a design or of a review. The 2 can differ with no contradiction: a review may pass a form that a writer of a new design should avoid, because a change of a design costs nothing yet, and a change of stored data does.

- **Settled:** follow it, name it in the list of changes, and ask nothing. Follow also the ids under *Refs* of a ruling, because they hold rulings that the words miss.
- **Settled for another case:** say why it holds here too, or ask.
- **Not settled, or 2 rulings against each other:** ask 1 question, with what you found and with a design for each answer.
