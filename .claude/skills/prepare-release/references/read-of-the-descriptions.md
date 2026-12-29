# The read of the descriptions

Contents: 1. Why an agent reads them · 2. The prompt

## 1. Why an agent reads them

An agent of a user picks a skill by its description alone. The check `skill-inputs` compares the inputs in its table with the words of the description, so it finds a missing word. It cannot find a promise that the skill does not keep, 2 skills that claim 1 request, or a description that holds every word and still does not match what a person types. The table covers the skills of the plugin only, so this read is the only one for the maintainer skills.

## 2. The prompt

Give this to 1 Opus agent, with the output of the check:

> Read only, run no git command and make no model call. Read the frontmatter and the text of each `SKILL.md` under `plugins/laminar/skills/` and `.claude/skills/`, and each file that such a `SKILL.md` names for choosing its input, such as `document-source.md`. Below is what the check `skill-inputs` found; do not repeat it.
>
> Answer 4 questions for each skill:
>
> 1. Does the description name everything that the skill takes and does?
> 2. Does it promise something that the skill does not do, or leave out a limit that changes who should call it?
> 3. Is there a request that it and another skill both claim? Compare the skills of the plugin with each other, and the maintainer skills with each other. Name the request, and say which of the 2 must take it.
> 4. Write 3 requests as a person types them in a chat, short, with no word of ours, at least 1 for each kind of input. Would an agent that sees only the descriptions choose this skill for each?
>
> Report only what fails: the skill, the question, the request or the sentence that shows it, and the new words for the description. A description holds at most `hostSpec.descriptionCharacters` of `.claude/maintainer-settings.json`, so name also what goes out where the new words do not fit. End with the skills where nothing fails. Name each request of question 4 that `plugins/laminar/evals/abstraction-review/trigger-cases.json` does not cover yet.
