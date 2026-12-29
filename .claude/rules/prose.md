---
paths:
  - "plugins/**/*.md"
  - "README.md"
  - "AGENTS.md"
  - ".claude/rules/**/*.md"
  - ".claude/skills/**/*.md"
  - "docs/records/**/*.md"
---

# Rules for the prose of the shipped files

Contents: 1. Simplified technical English · 2. The test of 2 readings · 3. Numbers as digits · 4. 1 word for 1 thing · 5. A word with 2 compound senses · 6. Book quotes · 7. Citations by title · 8. 1 line per paragraph · 9. Counts derived, never quoted · 10. Only shipped files are named · 11. Files that every host loads

These rules hold for every shipped Markdown file, which is the agent bodies, the skills, the eval suite and the root `README.md`, and for the Markdown files that the maintainer setup publishes, which is `AGENTS.md`, the rules files, the maintainer skills and the records under `docs/records/`. Agents read these files, and so do people whose first language is not English, so a sentence with 2 meanings gives 2 different reviews. A rule that a rules check of `.claude/skills/run-checklist/scripts/check.mjs` enforces names the check, and the check message gives the detail.

## 1. Simplified technical English

Write simplified technical English, at about CEFR A2. Put 1 idea in each sentence, and keep the word that connects 2 ideas, such as because, so, but or then. Name the subject that acts, as in *the judge returns the possible finding*, because a passive sentence makes the reader guess who acts. Write what happens in plain words, and use no idiom and no metaphor of your own, because a reader whose first language is not English reads an idiom as literal; the laminar metaphor of the book is the 1 exception. Write must for a requirement and prefer for advice. Prefer the plain word: use, about, so, after, enough, start, show, find and needs. Write a verb, not a noun made from a verb: validate, not perform a validation of. Use no noun stack longer than 2 words. Write *the name of the class*, not the possessive form, where "of" reads more clearly; the name of an author keeps its possessive. A quote of the book keeps its own words, so this rule does not hold inside a quote.

The check `words` gives advice on the plain words, class `plain-word`, and on a new sentence of more than 45 words, class `long-sentence`, as a prompt to split it at a connecting word; the test of the prose stays the test of 2 readings. The check `words` reads only the shipped prose and the readmes of the eval suite, so its advice does not run over the maintainer files.

## 2. The test of 2 readings

Read each sentence before you finish, and ask: could an agent act on this in 2 different ways? Where it could, rewrite the sentence. This question is the test of the prose, and a readability score is not, because the cost of a sentence with 2 readings is 2 different reviews. Keep a small change small, and rewrite a passage that was patched twice from its idea; an agent body is rewritten only through `test-agent-wording`.

## 3. Numbers as digits

Write every number as digits, as in 4 items, unless a quote of the book spells it out. A digit is read faster, and a word for a number can hide among other words.

The check `words` gives advice on a number written as a word, class `number-as-word`.

## 4. 1 word for 1 thing

Use 1 word for each thing, and never vary a word for style, because a reader takes a second word for a second thing. The words have 2 layers. The root is the book: the glossary slice, tracked at `.claude/skills/run-checklist/data/book-glossary-slice.md` and built from the glossary of the book, holds the verbatim glossary entries of the book that this repository uses, and a word of the slice means what its entry says in every file. The second layer is the words of the review's own, 1 row each in `.claude/skills/run-checklist/data/vocabulary.md`; a row never takes a word that the glossary defines. Where this repository needs a second sense of a book word, it takes another word. A new word gets its row before any shipped file uses it, and a word a row retires stands in no shipped file outside a book quote. Use the terms of the glossary exactly, each with all its words: abstraction level, degree of detail and open construct.

The structure of an abstraction has 4 terms, each always written whole: enclosing abstraction, inner abstraction, visible part of the abstraction and internals of the abstraction. The vocabulary row of each term tags its bare word `whole <compound>`, and tags the old word that the term replaces, such as `parent` or `child`, `in whole scopes`. `words.wholeScopes` of `.claude/maintainer-settings.json` holds every file of the plugin and of the maintainer setup that uses the 4 terms, and `words.wholeScopesLeftOut` lists the files among them that must name the old words, such as the vocabulary itself, or that copy the source under review, such as the eval fixtures. A word of a language or a tool, such as a parent commit or a child workflow, stays, and its row lists it as an allowed sense.

The check `words` reports a retired word, class `retired-word`, and the glossary forms, classes `bare-level`, `level-of-detail`, `bare-construct`, `glossary-retired-wording` and `mechanism-spelling`. In the files of `words.wholeScopes`, it also reports a bare word of the 4 terms, class `bare-whole-word`, and an old word that the 4 terms replace, class `retired-word-in-whole-scope`. The check `book-slice` compares the slice with the book, and the check `vocabulary-consistency` compares the rows with the slice.

## 5. A word with 2 compound senses

A word that holds 2 compound senses is written as its compound at its first use in a file. A later use of the bare word stands only in a file that holds exactly 1 of the 2 compounds, and a file that holds both writes the compound at every use. The reader then always knows which sense a bare use has. The vocabulary row of the word holds the 2 compounds as data; today the only such pair is design direction and fixed direction.

The check `words` reports a bare use against this rule, class `bare-compound-word`.

## 6. Book quotes

Quote the book verbatim, and only a span that stands on 1 line of the manuscript. Every quote must return 1 or more from `grep -c -F` against the manuscript, because a quote that the book does not hold puts words in the mouth of the book. Never read a manuscript line through `cut` or `head`, because a line can run past 1000 characters, and a cut line once made a real sentence look invented. Read the paragraph around a quote, and use the quote for what the book uses it for. Where a word check reports a phrase inside a true quote, quote the half of the sentence without that phrase.

The check `quotes` reports a quote that the manuscript does not hold, class `book-quote-not-in-manuscript`.

## 7. Citations by title

Name a chapter and a section of the book by their titles, in italics, and never by a number or a line anchor. A reader who holds the published book can find a title, and a number resolves only against the manuscript and goes wrong when a chapter above it changes. A rule names the book, never a path to it. A finding names the idea, and never the structure of the book in any form, because a title is a location in the same way as a number.

The check `citations` reports a number, class `numbered-book-citation`.

## 8. 1 line per paragraph

Write each paragraph, each list item and each table row on 1 line, with no hard wrap. A quote that crosses a wrap returns 0 from `grep -c -F`, so a wrap hides a true quote from the quote check.

The check `hard-wrap` reports a wrap, classes `hard-wrapped-paragraph` and `wrapped-list-item`.

## 9. Counts derived, never quoted

Where a text needs a count, such as the number of judges, rules or cases, write the command that gives it, and not the number. A quoted count goes stale on the day a file changes, and no check sees it go stale.

## 10. Only shipped files are named

A shipped file names only files that ship beside it. This section holds only for the files of the plugin, so a file of the maintainer setup may name another file of the repository. A person who installs the plugin does not have the maintainer files, so a pointer to one cannot be followed, and a command that cannot run reads as a command that ran. The list of names that may not stand in a shipped file is `forbiddenReferences` in `.claude/maintainer-settings.json`, and the local settings add the names of private folders and tools in their own `forbiddenReferences`.

The check `forbidden-references` reports such a name, class `forbidden-reference`.

## 11. Files that every host loads

A host is the program that loads and runs the plugin, such as Claude Code or GitHub Copilot CLI. GitHub Copilot CLI follows the Agent Skills spec, and it drops a skill with no message where the frontmatter breaks the spec, so a skill that loads in Claude Code can be missing in another host. Write the frontmatter of every skill and every agent file so that a strict YAML parser reads it, and put a value that holds ": " in quotes. The `name` of a skill is the name of its folder, in lowercase letters, digits and single hyphens, with at most 64 characters. The `description` of a skill holds 1 to 1024 characters, and its `compatibility` field, where it has 1, holds at most 500. The limits stand under `hostSpec` in `.claude/maintainer-settings.json`.

An agent picks a skill by its description alone, so the description of a skill of the plugin names each input that the skill takes, in the words of a user. The table `skillInputs` in `.claude/maintainer-settings.json` holds 1 row for each input: the words that the description must hold, or the reason why it leaves the input out. The check `skill-inputs` reports an option of a skill text with no row, class `skill-input-with-no-row`, a missing word, class `skill-input-not-in-description`, a row whose input no text of the skill names, class `skill-input-row-stale`, and a skill with no rows, class `skill-with-no-input-row`.

The check `frontmatter` reports a file with no frontmatter, class `frontmatter-missing`, a frontmatter that a strict YAML parser rejects, class `frontmatter-does-not-parse`, and a description that is not 1 string, class `description-not-a-string`. For a skill, it reports a name that differs from the folder, class `skill-name-differs-from-folder`, a name outside the pattern, class `skill-name-out-of-pattern`, a name that is too long, class `skill-name-too-long`, an empty description, class `skill-description-empty`, a description that is too long, class `skill-description-too-long`, and a compatibility field that is too long, class `skill-compatibility-too-long`. It gives advice on a skill description over 900 characters, class `skill-description-near-the-limit`.

A skill file names each action in plain words first. A construct that only Claude Code runs, such as a tool name or an argument variable, stands in parentheses after the action, as in: ask the user to choose the scope (`AskUserQuestion`). Another host can then do the action in its own way. A skill whose `SKILL.md` has a `compatibility` field names the host it needs, and its files may use these constructs outside parentheses. The list of constructs is `hostConstructs` in `.claude/maintainer-settings.json`: the group `defect` holds the constructs that another host does not run, and the group `advisory` holds the constructs whose support in another host is not known yet. A construct moves between the groups by a change of the config alone. GitHub Copilot CLI never expands `${CLAUDE_SKILL_DIR}` and `${CLAUDE_PLUGIN_ROOT}`, so both stand in the group `defect`, and the list `replacedAtRelease` names them: the release replaces each with a path relative to the skill folder, and a file writes that relative path.

The check `host-constructs` reports a line that holds a construct of the group `defect`, class `host-only-construct`, and gives advice on a line that holds a construct of the group `advisory`, class `host-construct-unconfirmed`. A line passes where each use of the construct stands inside round parentheses that close after it and that open after at least 1 word outside a code span. The check `host-constructs` also gives advice, class `host-construct-unconfirmed`, on a Claude Code tool name of the group `advisory`, each an entry `toolName`, which are Read, Write, Edit, Grep, Glob, Bash, WebFetch, WebSearch and Agent, where the name stands outside parentheses as a whole word before the word tool, as in "with the Grep tool" and "with the Write or Edit tool", or alone in a code span, so a plain "read" or "write" of a sentence passes.

GitHub Copilot CLI loads a skill of the plugin by the name of its folder alone, so a name with the prefix of the plugin, such as `laminar:code-style`, names no skill there. Shipped prose names a skill without the prefix and gives the plugin as its holder, as in: the skill `code-style` of the plugin laminar. A command example keeps the form of Claude Code and adds a note that GitHub Copilot CLI loads the skill by the name without the prefix. The check `host-constructs` reports a line of a shipped prose file, the set `shipped.prose` in `.claude/maintainer-settings.json`, that writes the prefix before the name of a skill folder, class `host-skill-prefix`. A line passes where it, or its section from the heading before it to the next heading, names Claude Code or shows the name both with the prefix and, in a code span, without it. The prefix stands in `skillPrefix` of `hostConstructs` and the words that let a line pass in `prefixExemptWhen`. A `compatibility` field of the skill does not let a line pass, because the prefix is wrong in GitHub Copilot CLI also for a skill that needs Claude Code.
