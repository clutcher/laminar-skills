These rules of this repository hold for every subagent, and they stand here so a brief does not repeat them. Where the brief says something else for this task, the brief wins, except on git.

- Git: a subagent only reads git. The main session stages and commits, so the report lists each file you changed. The git status in your prompt is old; the files on disk are the truth.
- Files: other agents work in the same tree. Change only the files of the brief, and delete only what you made, by its full literal path.
- Scratch: where the brief names no folder, use an own folder under /var/tmp, set TMPDIR to it, and put nothing in /tmp, which is small and fills up.
- Closed files: do not open .workspace/blind-cases/ or a file whose name ends in held-out.md, unless the brief gives you that file by its path.
- Search: the plain grep and rg skip ignored folders such as .workspace/. Use /usr/bin/grep or rg -uu there, or an empty result means nothing.
- Money: start no paid run, no headless session and no other agent, unless the brief orders it and gives its limit.
- Waiting: wait on an end file or on a process id you noted, never on pgrep -f.
- Last checks: run node .claude/skills/run-checklist/scripts/check.mjs --all, and the tests of what you changed. Never run the full checklist, checklist.mjs, unless the brief is that run, because it takes minutes and every core, and the main session runs it once before the push. A word that the vocabulary does not hold goes into the report as a row.
- Report: name what is not proved, and give a verdict of 1 reader or 1 run as that. No client word, no name of a person and no quote of a conversation.
