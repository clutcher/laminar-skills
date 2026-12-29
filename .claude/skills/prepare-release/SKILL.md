---
name: prepare-release
description: "Prepares a release of the plugin laminar from the first look at what changed to the moment before the push: runs the existing checks in the right order, checks that every skill can be found by its description and that README.md, the manifests and CITATION.cff are still true, states the price before each paid step, and ends with 1 page of what is done, what is open and what needs a person. Use when a person asks to prepare, check or make a release, asks whether the branch is ready to release or what is still missing for it, and before the pull request of a release. It never pushes. To move only the version number, use move-the-version."
---

# The preparation of a release

Contents: 1. The rules of the run · 2. The steps · 3. The page

This skill checks nothing that another skill checks. It calls each of them in order, and it adds only the 2 reads that no other skill does: the descriptions and the texts of the front page.

## 1. The rules of the run

- Do the steps in the order of section 2. Step 1 names the steps that have nothing to read, and the page says so for each of them.
- Before each paid step, state its price and wait for the go that `.claude/rules/session-work.md`, section 3, asks for. An agent that reads for a step is paid too.
- Where the person gives no go, or a step cannot run, go on with the other steps, and name that step on the page as not run. A step that did not run never counts as passed.
- Fix no finding on your own. A finding goes on the page with its file, its line and the text that would be right. After a fix that a person asked for, run again each step that reads the changed file, and step 7 always.

## 2. The steps

### Step 1, what changed since the last release

```bash
git fetch origin main
node .claude/skills/prepare-release/scripts/list-release-changes.mjs
```

The last release is the last commit of `origin/main` that moved the version. The script compares it with the working tree, also with files not committed. It prints the changed files by kind and by skill, each changed description, each changed agent file with no wording-test record, and 1 `STEP` line for each conditional step. Those lines decide which steps run.

### Step 2, can every skill be found

1. At $0: `node .claude/skills/run-checklist/scripts/check.mjs --all --only skill-inputs,frontmatter`. It compares each input that a skill takes with the words of its description.
2. The read of all descriptions by 1 Opus agent, by `references/read-of-the-descriptions.md`.
3. Where a description changed, the trigger eval, by the skill `run-eval`, section 11. It is paid.

### Step 3, are the texts of the front page true

1. At $0: `node .claude/skills/prepare-release/scripts/compare-release-texts.mjs`. It compares the skills, the names, the paths, the links inside the repository, the eval folders, the code named in the licence, the Node.js version against `engines` of `.claude/package.json`, the release notes and the fixed fields of `CITATION.cff`. With `--next-version <version>`, it asks for the release notes of the version that step 7 will write. It opens no link to another site.
2. The read of `README.md`, the descriptions of the manifests and `CITATION.cff` against the skills by 1 Opus agent, by `references/read-of-the-front-page.md`.

### Step 4, the agent bodies

- Where an agent body changed, the skill `audit-agent-bodies`. It is paid.
- For each `NO RECORD` line of step 1, the skill `test-agent-wording`. Its A/B is paid.

### Step 5, the texts against each other

- The skill `check-consistency`. Its script part costs $0. Its reads are paid, and each runs only where the `STEP` line of its texts says so.
- Where the design guide or an agent body changed, 2 reads of the guide. The agent AG of the skill `check-consistency`, by `.claude/skills/check-consistency/references/agent-split.md`, section 2, reads whether the guide contradicts `code-style`, `design` or `review`. The audit of the skill `improve-guide`, alone, by `.claude/skills/improve-guide/references/audit-of-the-guide.md`, reads the guide against the book and against itself.

### Step 6, the evals

- Where the code review changed since its last full suite, the full suite, by the skill `run-eval`, section 4. The last suite is the latest suite folder of your gate folder, and its measured cost gives the estimate. A change after that suite makes it older than the release, also where the suite ran on this branch.
- Where the review of a document changed, the eval documents, by `.claude/skills/run-eval/references/abstraction-review-runs.md`.

### Step 7, the version and the checklist

1. Write the release notes into `README.md`: what a user will see, what it costs, what was measured and what it still misses. A number stands there only with the run that gave it.
2. At $0: `CODE_GRAPH_ROUND_TRIP=full node --test .claude/skills/run-checklist/tests/review-scripts/code-graph-round-trip.test.mjs`. It checks for every eval case that the code graph is read back as it was written, and it takes about 2 minutes. The checklist runs this test on a sample of the cases only, so a clean checklist never stands for this step. It is clean only where its report shows 0 failed and 0 skipped.
3. Follow the skill `move-the-version`, section 3, steps 1 to 4. Step 4 holds the 1 run of the full checklist, after the commit of the version.
4. Write the text of the pull request from the release notes, with each contract row that the script of that skill lists.

### Step 8, before the push

Run the skill `check-before-push` over the commits of the branch. Where a commit after step 7 changed a file, run the full checklist again, by `AGENTS.md`, *The checklist*. Then write the page and stop. The push and the pull request belong to the person who runs the session.

## 3. The page

Write 1 page into `.workspace/prepare-release/<version>.md`, and show it. It holds 3 lists, and each step of section 2 stands in 1 or more of them:

- **Done and clean:** the step, what it read and its measured cost.
- **Open:** each finding with its file, its line and the text that would be right, and each step that did not run, with the reason and its price.
- **Needs you:** each decision, go or push that only the person can give, with what waits for it.

The first line says whether the release is ready. It is ready only where the list Open is empty, or where the person accepted each point that is left.
