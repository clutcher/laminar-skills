# The read of the front page

Contents: 1. Why an agent reads it · 2. The prompt

## 1. Why an agent reads it

`README.md`, the descriptions of the manifests and `CITATION.cff` say what the plugin is to a person who has not installed it. The script of step 3 finds a skill with no line and a path that does not exist. It cannot find a sentence that was true in an earlier version, and such a sentence stays until somebody reads it against the skills.

## 2. The prompt

Give this to 1 Opus agent, with the outputs of steps 1 and 3:

> Read only, run no git command except the reading ones, and make no model call. Read `README.md`, the `description` of `plugins/laminar/.claude-plugin/plugin.json`, `plugins/laminar/plugin.json` and `.claude-plugin/marketplace.json`, and `CITATION.cff`. Below is what changed since the last release and what the script found; do not repeat the script.
>
> For each statement about what the plugin does, takes, needs, costs, writes or leaves out, find the file that proves it: the `SKILL.md` and `reference.md` of the skill, the workflows, the frontmatter of the agents or the constant in a script. Start with the statements about what changed. A section of the release notes of an earlier version tells what was true then, so leave it out.
>
> Report each statement that is wrong or no longer whole: its file and line, the statement, the file and line that show it, and the text that would be true. Say wrong where a reader acts on something false, and not whole where something is missing. List apart each statement that you could not prove, such as a measured number whose run is not in the repository.
