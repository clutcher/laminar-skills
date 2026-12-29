---
name: move-the-version
description: Moves the version of the plugin laminar and deploys it, by the version rule of the repository, with the rows of the consumer contract that the release touches. The skill prepare-release checks a release and calls this one for its version. Use when only the version is left to move before a pull request that releases a change to a shipped file, before a restart that deploys it, before an eval suite or a run that must test edited agent bodies, and when you decide whether a change is a patch or a minor version.
---

# The release of the plugin

Contents: 1. The version rule · 2. The consumer contract · 3. The deploy · 4. The proof before the push · 5. The script

A version names something that was deployed and tested, so the version moves with the deploy and never with an edit. The version is named only by the 3 manifests, and the git log of the manifests shows each move of it, so no git tag is ever created. The version names the plugin as installed, so it moves for a change to the skill set and not for a change to the eval suite alone.

## 1. The version rule

The version is `0.MINOR.PATCH`, because the skill is in initial development, where semantic versioning lets anything change at any time. The major number moves to 1, as `1.0.0`, only on the explicit word of the maintainer that this is the first full release, and never by this rule.

The public surface is what a user or another tool reads: the report files `review.md`, `review-evidence.md` and `review.sarif`, and the way the skill is invoked. The contracts between the parts of the plugin, such as the files of a run folder, the answers of the judges and the answer of the verifier, are internal.

- A patch: the structure of the report and the way it is invoked stay the same, and only what the report finds changes, because a judge, a setting or a script was corrected.
- A minor version: every other change to the skill set, such as a new section, a new check or a renamed word that a reader or a tool sees, or an invocation, a report file or a field that a tool reads that stops working or changes its meaning. A minor version sets the patch number to 0.

After `1.0.0` the full rule of semantic versioning applies again: a change that breaks an invocation, a report file or a field moves the major number. A version from 1.0.0 to 4.3.6 in a record dated before 2026-10-13 belongs to an older numbering, which this rule does not continue.

## 2. The consumer contract

`data/consumer-contract.md` lists every field and line form that a downstream reader parses. It names a reader only by that role, and never describes the tools, the steps or the version of a reader, because the file publishes and 1 such detail can tell which project reads the output. A change to a row is a minor version, the plan of that release names the row, and before the deploy the reader is told the new version. A change to a field that is stored and printed and never matched, as the contract marks it, is a patch as long as the field stays. A new reader of a format moves its row into the contract first.

## 3. The deploy

The installed plugin is the marketplace copy of the pushed `main`, so a release reaches a session only after its pull request reaches `main`. The skill `prepare-release` checks everything before the version moves, such as the descriptions, the README and the evals, and it calls steps 1 to 4 below as its step 7. Before a pull request that releases a change to a shipped file:

1. Run the rules checks, `node .claude/skills/run-checklist/scripts/check.mjs --all`, and read their defects.
2. Run `node .claude/skills/move-the-version/scripts/release.mjs --patch` or `--minor`, read the proposed version and the contract rows it lists, and run it again with `--write`. It moves the version in the 3 manifests, `plugins/laminar/.claude-plugin/plugin.json`, the `laminar` entry of `.claude-plugin/marketplace.json` and `plugins/laminar/plugin.json`, and validates the marketplace and the plugin with `claude plugin validate`. The Copilot install reads the version from the Copilot manifest `plugins/laminar/plugin.json`. Where `scopes.manifests.copilotPlugin.required` of `.claude/maintainer-settings.json` is true, the script stops when that manifest does not exist, and the check `manifest-versions` reports it as `manifest-missing`.
3. Where the script lists a contract row, name it in the plan of the release, and tell its reader the new version before the deploy.
4. Commit the version move as its own commit by the rules of `AGENTS.md`, *Commits and pull requests*: stage in 1 call, and commit in the next. Then run the full checklist by `AGENTS.md`, *The checklist*, because the git guard denies the push without a clean run on the content with the new version.
5. Run the publish check of the skill `check-before-push` over the commits of the branch, push the branch, which the git guard checks again, and open its pull request, by `AGENTS.md`, *Commits and pull requests*. The pull request names each contract row of step 3.
6. After it reaches `main`, by the approving review of the code owner or by the admin bypass on a pull request of the maintainer, update the install, because it keeps its own record of the version: `claude plugin marketplace update laminar-skills`, then `claude plugin update laminar@laminar-skills`.
7. Ask the person who runs the session to restart Claude Code.
8. Make 1 run that tests the deployed version. The version is not finished until that run.

The fake runtime and the rules check `manifest-versions` report 2 of the 3 manifests with different versions. Nothing mechanical sees a version that was not moved at all, so this rule is the only guard for that case.

## 4. The proof before the push

Prove a release from a local install before the branch is pushed and before its pull request opens, because the repository is public and a push cannot be taken back. The deploy of section 3 installs the marketplace copy of `main`, so it can only test a release that already landed, and a release is never published to `main` to test it.

Install the branch for this project only:

1. Copy the plugin of the worktree into a folder and make that folder a directory marketplace with its own name, such as `laminar-local`. Never add a directory marketplace that is named like the published marketplace, because that re-points the user-level registry for every project. A symlink in place of the copy is refused by the installer.
2. Install `laminar@laminar-local` with scope `local`, and set `laminar@<published marketplace>` to false in the `.claude/settings.local.json` of this project, so only 1 copy of the plugin loads. Keep a backup of that file before the change.
3. A headless launch that runs from another folder adds `--plugin-dir <worktree>/plugins/laminar`.
4. After a change of the plugin, copy it again into the marketplace folder and restart Claude Code, because a session reads the plugin once at its start.
5. Run the release suite and the one-shot runs on that install, and push only after they pass.
6. After the release lands, undo it: uninstall `laminar@laminar-local` with scope `local`, remove the directory marketplace, and set the published plugin back to true.

The change of the local settings needs the yes of the person who runs the session, by `.claude/rules/decider.md`, section 3.

## 5. The script

`scripts/release.mjs` reads git and never writes to it: it never commits, never tags and never pushes. Run it from the repository root.

- `--patch` or `--minor`: the kind of the release. It proposes the next version, and it stops where 2 of the 3 manifests name different versions.
- `--write`: write the proposed version into the 3 manifests. Where `plugins/laminar/plugin.json` does not exist, it writes the other 2 and creates no file.
- `--no-validate`: leave out `claude plugin validate .` and `claude plugin validate plugins/laminar`.
- `--root <folder>` and `--contract <file>`: the repository and the consumer contract, for a test.

The rows it lists are the rows whose own source files, as the column `Source` of the contract names them, changed since the last commit that moved the version of `plugins/laminar/.claude-plugin/plugin.json`. Read each listed row, and decide whether the change reaches it.

Test the script with `node --test .claude/skills/move-the-version/tests/release.test.mjs`; the test builds its own repository in a temporary folder, and the checklist runs it.
