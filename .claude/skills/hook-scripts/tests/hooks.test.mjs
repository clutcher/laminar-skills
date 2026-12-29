import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { BANNED_PROGRAM_SIZE, FixtureRepository } from "../../run-checklist/tests/rules/support/FixtureRepository.mjs";

const hooksFolder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../scripts");
const repositoryRoot = path.resolve(hooksFolder, "../../../..");
const BASH_GUARD = path.join(hooksFolder, "bashCommandGuard.mjs");
const WRITE_GUARD = path.join(hooksFolder, "newPluginFileGuard.mjs");
const COMMIT_GATE = path.join(hooksFolder, "commitGate.mjs");
const SUBAGENT_ID = "a8f31c2e";

function runHook(hookScript, hookInput, environment = process.env) {
  const result = spawnSync(process.execPath, [hookScript], { input: JSON.stringify(hookInput), env: environment, encoding: "utf8" });
  const decision = result.stdout.trim() ? JSON.parse(result.stdout).hookSpecificOutput : null;

  return { exitCode: result.status, decision: decision?.permissionDecision ?? "none", reason: decision?.permissionDecisionReason ?? "" };
}

function bashInput(command, { agentId = null, cwd = repositoryRoot } = {}) {
  return { session_id: "s1", cwd, hook_event_name: "PreToolUse", tool_name: "Bash", tool_input: { command }, ...(agentId ? { agent_id: agentId } : {}) };
}

function repositoryOnBranch(context, branch) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "laminar-push-"));
  const runGit = (args) => execFileSync("git", args, { cwd: folder, stdio: "pipe" });

  context.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  runGit(["init", "--quiet", "-b", branch]);
  runGit(["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", "commit", "--quiet", "--allow-empty", "-m", "chore: start"]);
  runGit(["remote", "add", "origin", "https://example.com/laminar.git"]);
  runGit(["config", `branch.${branch}.remote`, "origin"]);
  runGit(["config", `branch.${branch}.merge`, `refs/heads/${branch}`]);

  return folder;
}

const ASKED_MAIN_SESSION_COMMANDS = [
  ["a plain push", "git push"],
  ["a push of a branch", "git push origin rules-step-3"],
  ["a push that sets the upstream", "git push -u origin feature"],
  ["a push that sets the upstream in the long form", "git push --set-upstream origin rules-step-3"],
  ["a push of a refspec without a plus", "git push origin main:release"],
  ["a push after a commit in a && chain", "git commit -m 'fix: x' && git push"],
  ["a push after ||", "git diff --quiet || git push"],
  ["a push after ;", "git status; git push"],
  ["a push in a pipe", "echo done | git push"],
  ["a push in a subshell", "(cd plugins && git push)"],
  ["a push in a command substitution", "echo \"$(git push 2>&1)\""],
  ["a push in backticks", "echo `git push`"],
  ["a push in bash -c", "bash -c \"git status && git push\""],
  ["a push in sh -c", "sh -c 'git push origin rules-step-3'"],
  ["a push in bash -lc", "bash -lc 'git push'"],
  ["a push in a heredoc that bash runs", "bash <<'EOF'\necho start\ngit push\nEOF"],
  ["a push in a here-string that sh runs", "sh <<< 'git push'"],
  ["a push through eval", "eval \"git push\""],
  ["a push with git options before it", "git -C /tmp/laminar-review/elsewhere -c user.name=x push"],
  ["a push through env and a full path", "env GIT_TRACE=1 /usr/bin/git push"],
  ["a push through watch", "watch -n 5 git push"],
  ["a push that deletes a branch", "git push --delete origin old-work"],
  ["a push that deletes a branch in the short form", "git push -d origin old-work"],
  ["a push that deletes 2 branches", "git push origin --delete old-work t5-consistency-fixes"],
  ["a push that deletes a branch by its full ref", "git push --delete origin refs/heads/old-work"],
  ["a push of an empty source that deletes a branch", "git push origin :old-work"],
  ["a push of a bare matching refspec", "git push origin :"],
];

const DENIED_MAIN_SESSION_COMMANDS = [
  ["a force push", "git push --force origin main"],
  ["a force push in the short form", "git push -f origin main"],
  ["a force push inside a short option group", "git push -uf origin main"],
  ["a force push with lease", "git push --force-with-lease"],
  ["a force push with lease and a value", "git push --force-with-lease=main:87ead5b origin main"],
  ["a force push if it includes", "git push --force-if-includes origin main"],
  ["a mirror push", "git push --mirror origin"],
  ["a push that prunes", "git push --prune origin"],
  ["a forced push that deletes a branch", "git push --delete --force origin old-work"],
  ["a forced push that deletes a branch in a short option group", "git push -df origin old-work"],
  ["a push of a refspec with a plus", "git push origin +main"],
  ["a push of a refspec with a plus after --", "git push origin -- +main:main"],
  ["a push of a forced empty source", "git push origin +:old-work"],
  ["a push through xargs", "printf 'origin\\n' | xargs -n 1 git push"],
  ["a push of a variable refspec", "git push origin \"$BRANCH\""],
  ["a push of a refspec from a command substitution", "git push origin \"$(git branch --show-current)\""],
  ["a force push after a commit in a && chain", "git commit -m 'fix: x' && git push -f"],
  ["a force push after a plain push", "git push origin main; git push --force origin main"],
  ["a plain push beside a tag", "git push && git tag v0.71.2"],
  ["a tag", "git tag v0.70.4"],
  ["a clean", "git clean -xdf"],
  ["a forced add", "git add -f .workspace/notes.md"],
  ["a forced add in a short group", "git add -Af"],
  ["a forced add in the long form", "git add --force notes.md"],
  ["a hard reset", "git reset --hard HEAD~1"],
  ["a checkout with --", "git checkout -- plugins/laminar/agents/review/simplicity/judge-variable.md"],
  ["a checkout of the current folder", "git checkout ."],
  ["a checkout of an existing path", "git checkout README.md"],
  ["a checkout of a revision and a path", "git checkout HEAD~1 notes.md"],
  ["a restore", "git restore --staged README.md"],
  ["a stash", "git stash"],
  ["a stash push", "git stash push -m wip"],
  ["a stash pop", "git stash pop"],
  ["a tag delete", "git tag -d v0.70.3"],
  ["an annotated tag", "git tag -a v0.70.4 -m release"],
  ["a forced checkout", "git checkout -f main"],
  ["a forced checkout in the long form", "git checkout --force main"],
  ["a checkout that resets a branch", "git checkout -B feature origin/main"],
  ["a checkout that resets main to origin/main", "git checkout -B main origin/main"],
  ["a checkout that resets main inside a short option group", "git checkout -qB main origin/main"],
  ["a checkout that resets a branch to the current commit", "git checkout -B feature"],
  ["a switch that discards changes", "git switch --discard-changes main"],
  ["a forced switch", "git switch -f main"],
  ["a forced worktree remove of a path that is no worktree", "git worktree remove --force .claude/worktrees/laminar-review-x"],
  ["an update-ref delete", "git update-ref -d refs/heads/old-work"],
  ["an update-ref that moves a branch", "git update-ref refs/heads/main 87ead5b"],
  ["a forced branch move", "git branch -f main HEAD~1"],
  ["a forced branch move in the long form", "git branch --force main HEAD~1"],
  ["a forced branch rename", "git branch -M main"],
  ["a forced branch copy", "git branch -C main main-copy"],
  ["a branch delete beside a forced rename", "git branch -dM old-work new-work"],
  ["a branch delete of a variable name", "git branch -D \"$BRANCH\""],
  ["a branch delete of a command substitution", "git branch -d $(git branch --merged main)"],
  ["a branch delete through xargs", "printf 'old-work\\n' | xargs git branch -D"],
  ["a branch command through xargs", "printf -- '-D\\nold-work\\n' | xargs git branch"],
  ["a branch delete of a glob", "git branch -D old-*"],
  ["a merge reset", "git reset --merge HEAD~1"],
  ["a keep reset", "git reset --keep HEAD~1"],
  ["a recursive forced remove of the home folder", "rm -rf ~"],
  ["a recursive forced remove under the home folder", "rm -rf ~/scratch"],
  ["a recursive forced remove of a glob", "rm -rf /tmp/laminar-review/*"],
  ["a recursive forced remove of a glob with a question mark", "rm -r -f logs/run-?.json"],
  ["a recursive forced remove of a bracket glob", "rm -fr build/[ab]-out"],
  ["a recursive forced remove of a variable path", "rm -rf \"$TMPDIR/x\""],
  ["a recursive forced remove of a bare variable path", "rm -rf $RUN_FOLDER"],
  ["a remove with the flags in another order", "rm -f -r \"${SCRATCH}/run\""],
  ["a remove with the flags after the path", "rm \"$HOME/run\" -Rf"],
  ["a remove with long flags", "rm --recursive --force \"$BUILD\""],
  ["a remove of a command substitution", "rm -rf \"$(mktemp -d)\""],
  ["a remove of a backtick substitution", "rm -fr `pwd`/build"],
  ["a remove inside bash -c", "bash -c 'rm -rf \"$OUT\"'"],
];

const ALLOWED_MAIN_SESSION_COMMANDS = [
  ["a commit whose message names push", "git commit -m \"docs: say why we never git push from here\""],
  ["a commit whose heredoc message names push", "git commit -m \"$(cat <<'EOF'\nfix(review): never git push (D147)\n\nThe author runs git push himself.\nEOF\n)\""],
  ["a commit that reads its message from a heredoc", "git commit -F - <<'EOF'\nchore: prepare the push\n\ngit push stays with the author.\nEOF"],
  ["a heredoc written to a file", "cat > /tmp/laminar-review/notes.sh <<'EOF'\ngit push origin main\ngit tag v1\nEOF"],
  ["an echo of a push", "echo 'git push origin main'"],
  ["a grep for push", "grep -rn \"git push\" AGENTS.md"],
  ["a new branch", "git checkout -b rules-step-2"],
  ["a new branch from a start point", "git checkout -b rules-step-2 origin/main"],
  ["a checkout of a branch", "git checkout main"],
  ["a log", "git log --oneline -5"],
  ["a status", "git status --short"],
  ["a plain add", "git add plugins/laminar/README.md"],
  ["a soft reset", "git reset --soft HEAD~1"],
  ["a commit", "git commit -m 'fix: x'"],
  ["a remove of a literal path", "rm -rf /tmp/laminar-review/scratch/run-1"],
  ["a remove of a single-quoted dollar path", "rm -rf '/tmp/laminar-review/$literal'"],
  ["a remove of a variable path without -r", "rm -f \"$SCRATCH/notes.json\""],
  ["a recursive forced remove of a quoted tilde", "rm -rf '~/literal-folder'"],
  ["a recursive forced remove of a quoted glob", "rm -rf '/tmp/laminar-review/run-*'"],
  ["a tag list with no argument", "git tag"],
  ["a tag list", "git tag -l"],
  ["a tag list with a pattern", "git tag --list 'v0.*'"],
  ["a stash list", "git stash list"],
  ["a stash show", "git stash show -p stash@{0}"],
  ["a pull", "git pull --ff-only"],
  ["a push dry run", "git push --dry-run"],
  ["a push dry run in the short form", "git push -n origin main"],
  ["a push dry run inside a short option group", "git push -nu origin feature"],
  ["a new branch with git branch", "git branch rules-step-3"],
  ["a safe branch delete", "git branch -d merged-work"],
  ["a forced branch delete", "git branch -D old-work"],
  ["a branch delete in the long form", "git branch --delete old-work"],
  ["a branch delete with --force", "git branch --delete --force old-work"],
  ["a branch delete with -f", "git branch -d -f old-work"],
  ["a branch delete of 2 branches", "git branch -D old-work t5-consistency-fixes"],
  ["a branch delete after --", "git branch -D -- old-work"],
  ["a branch delete of a branch whose name ends in main", "git branch -D not-main"],
  ["a delete of a remote-tracking branch", "git branch -dr origin/old-work"],
  ["a worktree list", "git worktree list"],
  ["a bash -c with no git", "bash -c 'node --test tests/*.test.mjs'"],
];

const DENIED_SUBAGENT_COMMANDS = [
  ["a commit", "git commit -m 'fix: x'"],
  ["an add", "git add README.md"],
  ["a new branch", "git checkout -b x"],
  ["a branch delete", "git branch -D old-work"],
  ["a safe branch delete", "git branch -d old-work"],
  ["a branch delete in the long form", "git branch --delete old-work"],
  ["a merge", "git merge main"],
  ["a rebase", "git rebase main"],
  ["a cherry-pick", "git cherry-pick 87ead5b"],
  ["a revert", "git revert 87ead5b"],
  ["an apply", "git apply fix.patch"],
  ["a switch", "git switch main"],
  ["a move", "git mv a.md b.md"],
  ["a remove", "git rm a.md"],
  ["a soft reset", "git reset --soft HEAD~1"],
  ["a commit after a status", "git status && git commit -am x"],
  ["a commit inside sh -c", "sh -c 'git commit -m x'"],
  ["a pull", "git pull --ff-only"],
  ["a fetch", "git fetch origin"],
  ["a worktree add", "git worktree add /tmp/laminar-review/rules-step-3"],
  ["an update-index", "git update-index --add notes.md"],
  ["a read-tree", "git read-tree HEAD"],
  ["a new branch with git branch", "git branch rules-step-3"],
  ["a forced branch move", "git branch -f main HEAD~1"],
  ["a branch rename", "git branch -m old-name new-name"],
  ["a config write", "git config user.name Fixture"],
  ["a gc", "git gc --prune=now"],
  ["a note", "git notes add -m reviewed HEAD"],
  ["an update-ref", "git update-ref refs/heads/main 87ead5b"],
  ["a remote add", "git remote add mirror https://example.com/laminar.git"],
  ["a remote add after -v", "git remote -v add mirror https://example.com/laminar.git"],
  ["a worktree remove, also of a clean worktree", "git worktree remove /tmp/laminar-review/rules-step-3"],
  ["a stash save", "git stash"],
  ["a tag", "git tag v0.70.8"],
  ["a commit in another repository", "git -C /tmp/laminar-review/client-repository commit -m x"],
  ["a push", "git push"],
  ["a push of a branch", "git push origin main"],
  ["a push dry run", "git push --dry-run"],
  ["a push after a status", "git status && git push"],
  ["a push that deletes a branch", "git push --delete origin old-work"],
  ["a push of an empty source that deletes a branch", "git push origin :old-work"],
];

const ALLOWED_SUBAGENT_COMMANDS = [
  ["a status", "git status"],
  ["a diff", "git diff --cached"],
  ["a log", "git log --oneline -3"],
  ["a show", "git show HEAD:README.md"],
  ["an ls-files", "git ls-files plugins"],
  ["a check-ignore", "git check-ignore -v .workspace/x"],
  ["a rev-parse", "git rev-parse --show-toplevel"],
  ["a blame", "git blame README.md"],
  ["a grep", "git grep -n push"],
  ["a branch list", "git branch -a"],
  ["a tag list", "git tag -l"],
  ["a stash list", "git stash list"],
  ["a stash show", "git stash show -p stash@{0}"],
  ["a cat-file", "git cat-file -p HEAD"],
  ["a describe", "git describe --tags"],
  ["a branch list with no argument", "git branch"],
  ["a branch list with a pattern", "git branch --list 'rules-*'"],
  ["a branch list with the upstream", "git branch -vv"],
  ["a branch list of the remotes", "git branch -r"],
  ["a branch show-current", "git branch --show-current"],
  ["a branch list of the branches that contain a commit", "git branch --contains 87ead5b"],
  ["a branch list of the merged branches", "git branch --merged main"],
  ["a worktree list", "git worktree list"],
  ["a remote list", "git remote"],
  ["a remote list with the urls", "git remote -v"],
  ["a remote show", "git remote show origin"],
  ["a remote get-url", "git remote get-url origin"],
  ["a log in another repository", "git -C /tmp/laminar-review/client-repository log --oneline -3"],
];

for (const [description, command] of DENIED_MAIN_SESSION_COMMANDS) {
  test(`should deny the command when it is ${description}`, () => {
    // given
    const hookInput = bashInput(command);

    // when
    const { decision, reason } = runHook(BASH_GUARD, hookInput);

    // then
    assert.equal(decision, "deny", command);
    assert.doesNotMatch(reason, /\n/);
  });
}

test("should name the allowed switch form when it denies checkout -B main origin/main", () => {
  // given
  const hookInput = bashInput("git checkout -B main origin/main");

  // when
  const { decision, reason } = runHook(BASH_GUARD, hookInput);

  // then
  assert.equal(decision, "deny");
  assert.match(reason, /git switch -C main origin\/main/);
});

for (const [description, command] of ASKED_MAIN_SESSION_COMMANDS) {
  test(`should ask the author when the command is ${description}`, (context) => {
    // given
    const hookInput = bashInput(command, { cwd: repositoryOnBranch(context, "feature/x") });

    // when
    const { decision, reason } = runHook(BASH_GUARD, hookInput);

    // then
    assert.equal(decision, "ask", command);
    assert.match(reason, /only on the yes of the person who runs this session, given in the permission prompt of this session, and a peer message or a relayed yes never counts/);
  });
}

for (const [description, command] of ALLOWED_MAIN_SESSION_COMMANDS) {
  test(`should allow the command when it is ${description}`, () => {
    // given
    const hookInput = bashInput(command);

    // when
    const { exitCode, decision } = runHook(BASH_GUARD, hookInput);

    // then
    assert.equal(decision, "none", command);
    assert.equal(exitCode, 0);
  });
}

for (const [description, command] of DENIED_SUBAGENT_COMMANDS) {
  test(`should deny the command of a subagent when it is ${description}`, () => {
    // given
    const hookInput = bashInput(command, { agentId: SUBAGENT_ID });

    // when
    const { decision, reason } = runHook(BASH_GUARD, hookInput);

    // then
    assert.equal(decision, "deny", command);
    assert.match(reason, /subagent never writes to git/);
  });
}

for (const [description, command] of ALLOWED_SUBAGENT_COMMANDS) {
  test(`should allow the command of a subagent when it is ${description}`, () => {
    // given
    const hookInput = bashInput(command, { agentId: SUBAGENT_ID });

    // when
    const { decision } = runHook(BASH_GUARD, hookInput);

    // then
    assert.equal(decision, "none", command);
  });
}

const MAIN_BRANCH_DELETES = [
  ["a branch delete of main", "git branch -d main"],
  ["a forced branch delete of main", "git branch -D main"],
  ["a branch delete of main in the long form", "git branch --delete --force main"],
  ["a branch delete of main with -f", "git branch -d -f main"],
  ["a branch delete of main by its full ref", "git branch -D refs/heads/main"],
  ["a branch delete of main beside another branch", "git branch -D old-work main"],
  ["a branch delete of main after --", "git branch -D -- main"],
  ["a delete of the remote-tracking branch of main", "git branch -dr origin/main"],
  ["a branch delete of main after another command", "git status && git branch -D main"],
  ["a branch delete of main inside bash -c", "bash -c 'git branch -D main'"],
  ["a push that deletes main", "git push --delete origin main"],
  ["a push that deletes main in the short form", "git push -d origin main"],
  ["a push that deletes main beside another branch", "git push origin --delete old-work main"],
  ["a push that deletes main by its full ref", "git push --delete origin refs/heads/main"],
  ["a push of an empty source that deletes main", "git push origin :main"],
  ["a push of an empty source that deletes main by its full ref", "git push origin :refs/heads/main"],
  ["a push of an empty source that deletes main after --", "git push origin -- :main"],
  ["a push dry run that deletes main", "git push -n --delete origin main"],
  ["a push that deletes main after a push that deletes another branch", "git push origin :old-work; git push origin :main"],
];

for (const [description, command] of MAIN_BRANCH_DELETES) {
  test(`should deny ${description} and name the rule that main is never deleted`, () => {
    // given
    const hookInput = bashInput(command);

    // when
    const { decision, reason } = runHook(BASH_GUARD, hookInput);

    // then
    assert.equal(decision, "deny", command);
    assert.match(reason, /is never run: main is never deleted, locally or on origin \(D348\) \(AGENTS\.md, Commits and pull requests\)$/);
  });
}

test("should name the deleted branch and the remote when it asks on a push that deletes a branch", () => {
  // given
  const hookInput = bashInput("git push origin --delete old-work");

  // when
  const { decision, reason } = runHook(BASH_GUARD, hookInput);

  // then
  assert.equal(decision, "ask");
  assert.match(reason, /^git push sends a delete of branch old-work to origin: a push is the moment the tree goes public, /);
});

test("should name the deleted branch when it asks on a push of an empty source", (context) => {
  // given
  const hookInput = bashInput("git push mirror :old-work", { cwd: repositoryOnBranch(context, "feature/x") });

  // when
  const { reason } = runHook(BASH_GUARD, hookInput);

  // then
  assert.match(reason, /^git push sends a delete of branch old-work to mirror: /);
});

test("should tell the session to write the names out when a branch delete names a variable", () => {
  // given
  const hookInput = bashInput("git branch -D \"$BRANCH\"");

  // when
  const { reason } = runHook(BASH_GUARD, hookInput);

  // then
  assert.match(reason, /cannot tell whether it deletes main, so write each option and branch name out literally/);
});

function repositoryWithWorktree(context) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "worktree-rule-"));
  const mainFolder = path.join(folder, "main");
  const worktreeFolder = path.join(folder, "linked");
  const runGit = (cwd, gitArguments) => execFileSync("git", ["-C", cwd, ...gitArguments], { stdio: "ignore" });

  context.after(() => fs.rmSync(folder, { recursive: true, force: true }));
  fs.mkdirSync(mainFolder);
  runGit(mainFolder, ["init", "--quiet"]);
  fs.writeFileSync(path.join(mainFolder, ".gitignore"), ".workspace/\n");
  fs.writeFileSync(path.join(mainFolder, "README.md"), "readme\n");
  runGit(mainFolder, ["add", ".gitignore", "README.md"]);
  runGit(mainFolder, ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", "commit", "--quiet", "-m", "chore: start"]);
  runGit(mainFolder, ["worktree", "add", "--quiet", "-b", "linked-work", worktreeFolder]);

  return { folder, mainFolder, worktreeFolder, runGit };
}

const CLEAN_WORKTREE_REMOVES = [
  ["a worktree remove", "git worktree remove ../linked"],
  ["a forced worktree remove", "git worktree remove --force ../linked"],
];

for (const [description, command] of CLEAN_WORKTREE_REMOVES) {
  test(`should allow ${description} when the worktree is clean`, (context) => {
    // given
    const { mainFolder } = repositoryWithWorktree(context);

    // when
    const { exitCode, decision } = runHook(BASH_GUARD, bashInput(command, { cwd: mainFolder }));

    // then
    assert.equal(decision, "none", command);
    assert.equal(exitCode, 0);
  });
}

test("should allow a worktree remove when the worktree holds only an ignored file", (context) => {
  // given
  const { mainFolder, worktreeFolder } = repositoryWithWorktree(context);
  fs.mkdirSync(path.join(worktreeFolder, ".workspace"));
  fs.writeFileSync(path.join(worktreeFolder, ".workspace", "notes.md"), "notes\n");

  // when
  const { decision } = runHook(BASH_GUARD, bashInput(`git worktree remove --force ${worktreeFolder}`, { cwd: mainFolder }));

  // then
  assert.equal(decision, "none");
});

const UNCLEAN_WORKTREE_CHANGES = [
  ["a staged file", ({ worktreeFolder, runGit }) => {
    fs.writeFileSync(path.join(worktreeFolder, "staged.md"), "staged\n");
    runGit(worktreeFolder, ["add", "staged.md"]);
  }],
  ["a modified tracked file", ({ worktreeFolder }) => fs.writeFileSync(path.join(worktreeFolder, "README.md"), "changed\n")],
  ["an untracked new file", ({ worktreeFolder }) => fs.writeFileSync(path.join(worktreeFolder, "new.md"), "new\n")],
];

for (const [description, changeWorktree] of UNCLEAN_WORKTREE_CHANGES) {
  test(`should deny a forced worktree remove when the worktree holds ${description}`, (context) => {
    // given
    const repository = repositoryWithWorktree(context);
    changeWorktree(repository);

    // when
    const { decision, reason } = runHook(BASH_GUARD, bashInput("git worktree remove --force ../linked", { cwd: repository.mainFolder }));

    // then
    assert.equal(decision, "deny");
    assert.match(reason, /only on a clean worktree, and \.\.\/linked holds a staged, modified or untracked file/);
  });
}

test("should deny a worktree remove when the path is not a worktree of the repository", (context) => {
  // given
  const { folder, mainFolder } = repositoryWithWorktree(context);
  const plainFolder = path.join(folder, "plain");
  fs.mkdirSync(plainFolder);

  // when
  const { decision, reason } = runHook(BASH_GUARD, bashInput(`git worktree remove ${plainFolder}`, { cwd: mainFolder }));

  // then
  assert.equal(decision, "deny");
  assert.match(reason, /only on a linked worktree of this repository, and .* is not one/);
});

test("should name the current branch, its upstream remote and the rule when it asks on a plain push", (context) => {
  // given
  const hookInput = bashInput("git push", { cwd: repositoryOnBranch(context, "feature/x") });

  // when
  const { reason } = runHook(BASH_GUARD, hookInput);

  // then
  assert.match(reason, /^git push sends branch feature\/x to origin: a push is the moment the tree goes public, .*\(AGENTS\.md, Commits and pull requests\)$/);
});

test("should deny a plain push when the branch is main", (context) => {
  // given
  const hookInput = bashInput("git push", { cwd: repositoryOnBranch(context, "main") });

  // when
  const { decision, reason } = runHook(BASH_GUARD, hookInput);

  // then
  assert.equal(decision, "deny");
  assert.match(reason, /^git push to main is never run here: main changes only by a pull request/);
});

test("should name the remote and the branch of the command when it asks on a push that sets the upstream", (context) => {
  // given
  const hookInput = bashInput("git push -u mirror rules-step-3", { cwd: repositoryOnBranch(context, "feature/x") });

  // when
  const { reason } = runHook(BASH_GUARD, hookInput);

  // then
  assert.match(reason, /^git push sends branch rules-step-3 to mirror: /);
});

test("should name the default remote origin when the folder is no repository", () => {
  // given
  const hookInput = bashInput("git -C /tmp/laminar-review/no-repository-here push");

  // when
  const { reason } = runHook(BASH_GUARD, hookInput);

  // then
  assert.match(reason, /^git push sends the current branch \(git could not name it\) to origin: /);
});

test("should ask once for each push when a command holds 2 pushes", (context) => {
  // given
  const hookInput = bashInput("git push origin step-2 && git push origin rules-step-3", { cwd: repositoryOnBranch(context, "feature/x") });

  // when
  const { decision, reason } = runHook(BASH_GUARD, hookInput);

  // then
  assert.equal(decision, "ask");
  assert.match(reason, /sends branch step-2 to origin: .*; git push sends branch rules-step-3 to origin: /);
});

test("should name the force forms and the rule when it denies a force push", () => {
  // given
  const hookInput = bashInput("git push --force origin main");

  // when
  const { reason } = runHook(BASH_GUARD, hookInput);

  // then
  assert.equal(reason, "git push with a force, a mirror or a prune is never run here: it rewrites or removes published history, and no yes allows it (AGENTS.md, Commits and pull requests)");
});

test("should deny the call when the hook input is not valid JSON", () => {
  // given
  const brokenInput = "{ not json";

  // when
  const result = spawnSync(process.execPath, [BASH_GUARD], { input: brokenInput, encoding: "utf8" });
  const decision = JSON.parse(result.stdout).hookSpecificOutput;

  // then
  assert.equal(result.status, 0);
  assert.equal(decision.permissionDecision, "deny");
  assert.match(decision.permissionDecisionReason, /^the rules hook failed, so it denies the call: /);
});

function writeInput(relativePath) {
  return { session_id: "s1", cwd: repositoryRoot, hook_event_name: "PreToolUse", tool_name: "Write", tool_input: { file_path: path.join(repositoryRoot, relativePath), content: "x\n" } };
}

test("should ask before a new file under plugins matches no shipped form", () => {
  // given
  const hookInput = writeInput("plugins/laminar/notes/rules-step-2-scratch.txt");

  // when
  const { decision, reason } = runHook(WRITE_GUARD, hookInput);

  // then
  assert.equal(decision, "ask");
  assert.match(reason, /plugins\/laminar\/notes\/rules-step-2-scratch\.txt/);
});

test("should ask before a new file goes into the ignored results of the eval suite", () => {
  // given
  const hookInput = writeInput("plugins/laminar/evals/results/run-1/notes.md");

  // when
  const { decision } = runHook(WRITE_GUARD, hookInput);

  // then
  assert.equal(decision, "ask");
});

test("should not ask when a new file under plugins matches a shipped form", () => {
  // given
  const hookInput = writeInput("plugins/laminar/skills/code-style/references/rules-step-2-new.md");

  // when
  const { decision } = runHook(WRITE_GUARD, hookInput);

  // then
  assert.equal(decision, "none");
});

test("should not ask when the Copilot manifest or the Copilot hooks file is written new", () => {
  // given
  const copilotManifestInput = writeInput("plugins/laminar/plugin.json");
  const copilotHooksInput = writeInput("plugins/laminar/com.github.copilot/hooks/hooks.json");

  // when
  const copilotManifestDecision = runHook(WRITE_GUARD, copilotManifestInput).decision;
  const copilotHooksDecision = runHook(WRITE_GUARD, copilotHooksInput).decision;

  // then
  assert.deepEqual([copilotManifestDecision, copilotHooksDecision], ["none", "none"]);
});

test("should not ask when the file already exists or stands outside plugins", () => {
  // given
  const existingFileInput = writeInput("plugins/laminar/.claude-plugin/plugin.json");
  const workspaceFileInput = writeInput(".workspace/reports/rules-step-2-new.md");

  // when
  const existingFileDecision = runHook(WRITE_GUARD, existingFileInput).decision;
  const workspaceFileDecision = runHook(WRITE_GUARD, workspaceFileInput).decision;

  // then
  assert.deepEqual([existingFileDecision, workspaceFileDecision], ["none", "none"]);
});

function gatedRepository(context) {
  const repository = new FixtureRepository().writeConfigWithoutChecksOfAbsentFiles().writeExcludedFiles(["review-prompt.md"]).writeClientWords(["Northwind"]).writeFile("README.md", "# Laminar\n").stage(["README.md"]).commit();
  repository.writeSettingsIntoTheRepository();
  context.after(() => repository.remove());
  return repository;
}

function commitInput(repository, { agentId = null, command = "git commit -m 'docs: the readme names the cache'" } = {}) {
  return bashInput(command, { agentId, cwd: repository.repositoryRoot });
}

const COMMITS_THAT_STAGE = [
  ["-a", "git commit -a -m 'docs: x'"],
  ["--all", "git commit --all -m 'docs: x'"],
  ["-a in a short group", "git commit -am 'docs: x'"],
  ["a path", "git commit README.md -m 'docs: x'"],
  ["a path after --", "git commit -m 'docs: x' -- README.md"],
  ["a git add in the same call", "git add README.md && git commit -m 'docs: x'"],
];

for (const [description, command] of COMMITS_THAT_STAGE) {
  test(`should deny the commit when it stages files itself with ${description}`, (context) => {
    // given
    const repository = gatedRepository(context);

    // when
    const { decision, reason } = runHook(COMMIT_GATE, commitInput(repository, { command }), repository.environment);

    // then
    assert.equal(decision, "deny", command);
    assert.equal(reason, "commit refused: stage the files, then commit, so the gate sees what is committed");
  });
}

test("should not read a message that names -a or a path as staging when the commit gate runs", (context) => {
  // given
  const repository = stagedReadmeRepository(context);
  const command = "git commit -m 'docs: run git commit -a README.md never' -m '-a is refused'";

  // when
  const { decision } = runHook(COMMIT_GATE, commitInput(repository, { command }), repository.environment);

  // then
  assert.equal(decision, "none");
});

test("should stay silent at once when a Bash call holds no commit", (context) => {
  // given
  const repository = gatedRepository(context).writeFile("README.md", `The binary is ${BANNED_PROGRAM_SIZE}.\n`).stage(["README.md"]);

  // when
  const { decision } = runHook(COMMIT_GATE, commitInput(repository, { command: "git status && node --test tests/*.test.mjs" }), repository.environment);

  // then
  assert.equal(decision, "none");
});

test("should find a commit inside a compound command when the commit gate runs", (context) => {
  // given
  const repository = gatedRepository(context).writeFile("README.md", `The binary is ${BANNED_PROGRAM_SIZE}.\n`).stage(["README.md"]);

  // when
  const { decision } = runHook(COMMIT_GATE, commitInput(repository, { command: "cd . && git diff --cached --stat; git commit -m 'docs: x'" }), repository.environment);

  // then
  assert.equal(decision, "deny");
});

test("should deny the commit with the list of defects when a staged file holds a banned string", (context) => {
  // given
  const repository = gatedRepository(context).writeFile("README.md", `# Laminar\n\nThe binary is ${BANNED_PROGRAM_SIZE}.\n`).stage(["README.md"]);

  // when
  const { decision, reason } = runHook(COMMIT_GATE, commitInput(repository), repository.environment);

  // then
  assert.equal(decision, "deny");
  assert.match(reason, /^commit refused: 1 defect\(s\) in the staged files\nREADME\.md:3  banned-string  /);
});

test("should deny the commit when a staged judge body has no wording-test record", (context) => {
  // given
  const judgePath = "plugins/laminar/agents/review/simplicity/judge-variable.md";
  const repository = gatedRepository(context).writeFile(judgePath, "---\nmodel: sonnet\n---\nBody.\n").stage([judgePath]).commit();
  repository.writeFile(judgePath, "---\nmodel: sonnet\n---\nA changed body.\n").stage([judgePath]);

  // when
  const { decision, reason } = runHook(COMMIT_GATE, commitInput(repository), repository.environment);

  // then
  assert.equal(decision, "deny");
  assert.match(reason, /wording-test-record-missing/);
});

test("should stay silent when the commit tracks a new file and holds no defect", (context) => {
  // given
  const repository = gatedRepository(context).writeFile("plugins/laminar/evals/review/new-case/expected.md", "# Expected\n").stage(["plugins/laminar/evals/review/new-case/expected.md"]);

  // when
  const { decision } = runHook(COMMIT_GATE, commitInput(repository), repository.environment);

  // then
  assert.equal(decision, "none");
});

test("should deny the commit when it tracks a new file under .workspace/", (context) => {
  // given
  const workspacePath = ".workspace/notes.md";
  const repository = gatedRepository(context).writeFile(workspacePath, "# Notes\n").stage([workspacePath], { force: true });

  // when
  const { decision, reason } = runHook(COMMIT_GATE, commitInput(repository), repository.environment);

  // then
  assert.equal(decision, "deny");
  assert.match(reason, /\.workspace\/notes\.md  staged-workspace-file  /);
});

test("should deny the commit when it tracks a new file with the name of an excluded file", (context) => {
  // given
  const excludedNamePath = "plugins/laminar/review-prompt.md";
  const repository = gatedRepository(context).writeFile(excludedNamePath, "# Prompt\n").stage([excludedNamePath]);

  // when
  const { decision, reason } = runHook(COMMIT_GATE, commitInput(repository), repository.environment);

  // then
  assert.equal(decision, "deny");
  assert.match(reason, /review-prompt\.md  staged-excluded-file-name  /);
});

test("should stay silent when the commit changes a tracked file and holds no defect", (context) => {
  // given
  const repository = stagedReadmeRepository(context);

  // when
  const { decision } = runHook(COMMIT_GATE, commitInput(repository), repository.environment);

  // then
  assert.equal(decision, "none");
});

test("should leave a subagent commit to the bash guard when the commit gate runs", (context) => {
  // given
  const repository = gatedRepository(context).writeFile("README.md", `The binary is ${BANNED_PROGRAM_SIZE}.\n`).stage(["README.md"]);

  // when
  const { decision } = runHook(COMMIT_GATE, commitInput(repository, { agentId: SUBAGENT_ID }), repository.environment);

  // then
  assert.equal(decision, "none");
});

test("should deny the commit when the gate fails after it found the commit", (context) => {
  // given
  const repository = gatedRepository(context).writeFile(".claude/maintainer-settings.json", "{ \"hooks\": {} }\n");

  // when
  const { decision, reason } = runHook(COMMIT_GATE, commitInput(repository), repository.environment);

  // then
  assert.equal(decision, "deny");
  assert.match(reason, /^commit refused: the commit gate failed: /);
});

const LONG_TITLE = `docs: ${"the readme names every cache folder of the review ".repeat(2).trim()} once more`.padEnd(101, "x").slice(0, 101);

function stagedReadmeRepository(context) {
  return gatedRepository(context).writeFile("README.md", "# Laminar\n\nThe review runs in 5 steps.\n").stage(["README.md"]);
}

const MESSAGES_THAT_EXPAND = [
  ["a variable", "git commit -m \"$TITLE\""],
  ["a braced variable", "git commit -m \"${TITLE}\""],
  ["a command substitution", "git commit -m \"$(printf 'docs: x')\""],
  ["backticks", "git commit -m \"`printf 'docs: x'`\""],
  ["an unquoted heredoc that holds a variable", "git commit -m \"$(cat <<EOF\ndocs: the readme names $HOME\nEOF\n)\""],
];

for (const [description, command] of MESSAGES_THAT_EXPAND) {
  test(`should deny the commit when its message holds ${description}`, (context) => {
    // given
    const repository = stagedReadmeRepository(context);

    // when
    const { decision, reason } = runHook(COMMIT_GATE, commitInput(repository, { command }), repository.environment);

    // then
    assert.equal(decision, "deny", command);
    assert.equal(reason, "commit refused: pass the title literally");
  });
}

test("should let a commit through whose message is a heredoc with a quoted delimiter", (context) => {
  // given
  const repository = stagedReadmeRepository(context);
  const command = "git commit -m \"$(cat <<'EOF'\ndocs: the readme names the cache\n\nThe cache folder moved, so a reader looks in 1 place.\nEOF\n)\"";

  // when
  const { decision } = runHook(COMMIT_GATE, commitInput(repository, { command }), repository.environment);

  // then
  assert.equal(decision, "none");
});

test("should deny the commit when the heredoc with a quoted delimiter holds a title of 101 characters", (context) => {
  // given
  const repository = stagedReadmeRepository(context);
  const command = `git commit -m "$(cat <<'EOF'\n${LONG_TITLE}\n\nThe body.\nEOF\n)"`;

  // when
  const { decision, reason } = runHook(COMMIT_GATE, commitInput(repository, { command }), repository.environment);

  // then
  assert.equal(LONG_TITLE.length, 101);
  assert.equal(decision, "deny");
  assert.equal(reason, "commit refused: the title is longer than 100 characters");
});

test("should deny the commit when a literal title holds 101 characters", (context) => {
  // given
  const repository = stagedReadmeRepository(context);

  // when
  const { decision, reason } = runHook(COMMIT_GATE, commitInput(repository, { command: `git commit -m '${LONG_TITLE}'` }), repository.environment);

  // then
  assert.equal(decision, "deny");
  assert.equal(reason, "commit refused: the title is longer than 100 characters");
});

test("should deny the commit when the message file exists and its first line is longer than 100 characters", (context) => {
  // given
  const repository = stagedReadmeRepository(context);
  fs.writeFileSync(path.join(repository.folder, "message.txt"), `${LONG_TITLE}\n\nThe body.\n`);

  // when
  const { decision, reason } = runHook(COMMIT_GATE, commitInput(repository, { command: "git commit -F ../message.txt" }), repository.environment);

  // then
  assert.equal(decision, "deny");
  assert.equal(reason, "commit refused: the title is longer than 100 characters");
});

test("should let a commit through whose message file exists with a short title", (context) => {
  // given
  const repository = stagedReadmeRepository(context);
  fs.writeFileSync(path.join(repository.folder, "message.txt"), "docs: the readme names the cache\n");

  // when
  const { decision } = runHook(COMMIT_GATE, commitInput(repository, { command: "git commit -F ../message.txt" }), repository.environment);

  // then
  assert.equal(decision, "none");
});

test("should deny the commit when its message file does not exist at gate time", (context) => {
  // given
  const repository = stagedReadmeRepository(context);

  // when
  const { decision, reason } = runHook(COMMIT_GATE, commitInput(repository, { command: "git commit -F ../missing-message.txt" }), repository.environment);

  // then
  assert.equal(decision, "deny");
  assert.equal(reason, "commit refused: the message file ../missing-message.txt is not readable at gate time");
});

test("should read the message of -F - from its heredoc and check its title", (context) => {
  // given
  const repository = stagedReadmeRepository(context);
  const shortCommand = "git commit -F - <<'EOF'\ndocs: the readme names the cache\nEOF";
  const longCommand = `git commit -F - <<'EOF'\n${LONG_TITLE}\nEOF`;

  // when
  const shortDecision = runHook(COMMIT_GATE, commitInput(repository, { command: shortCommand }), repository.environment).decision;
  const longResult = runHook(COMMIT_GATE, commitInput(repository, { command: longCommand }), repository.environment);

  // then
  assert.equal(shortDecision, "none");
  assert.equal(longResult.decision, "deny");
  assert.equal(longResult.reason, "commit refused: the title is longer than 100 characters");
});

test("should deny the commit and name the missing folder when the excluded-name check was skipped", (context) => {
  // given
  const repository = new FixtureRepository().writeConfigWithoutChecksOfAbsentFiles().writeClientWords(["Northwind"]).writeFile("README.md", "# Laminar\n").stage(["README.md"]).commit();
  repository.writeSettingsIntoTheRepository();
  context.after(() => repository.remove());
  repository.writeFile("README.md", "# Laminar\n\nThe review runs in 5 steps.\n").stage(["README.md"]);

  // when
  const { decision, reason } = runHook(COMMIT_GATE, commitInput(repository), repository.environment);

  // then
  assert.equal(decision, "deny");
  assert.equal(reason, `commit refused: 1 check(s) that keep private files and client words out of the public tree did not run\nSKIPPED  staged-private: the file name part did not run: no excluded folder at ${repository.excludedFolder}`);
});

test("should allow the commit when the local settings name no project folder exists", (context) => {
  // given
  const repository = new FixtureRepository().writeConfigWithoutChecksOfAbsentFiles().writeExcludedFiles(["review-prompt.md"]).writeFile("README.md", "# Laminar\n").stage(["README.md"]).commit();
  repository.writeSettingsIntoTheRepository();
  context.after(() => repository.remove());
  repository.writeFile("README.md", "# Laminar\n\nThe review runs in 5 steps.\n").stage(["README.md"]);

  // when
  const { decision } = runHook(COMMIT_GATE, commitInput(repository), repository.environment);

  // then
  assert.equal(decision, "none");
});

test("should allow the commit when the local settings hold no excluded block", (context) => {
  // given
  const repository = new FixtureRepository().writeConfigWithoutChecksOfAbsentFiles()
    .writeLocalSettings(({ excluded, ...localSettings }) => localSettings)
    .writeFile("README.md", "# Laminar\n")
    .stage(["README.md"])
    .commit();
  repository.writeSettingsIntoTheRepository();
  context.after(() => repository.remove());
  repository.writeFile("README.md", "# Laminar\n\nThe review runs in 5 steps.\n").stage(["README.md"]);

  // when
  const { decision } = runHook(COMMIT_GATE, commitInput(repository), repository.environment);

  // then
  assert.equal(decision, "none");
});
