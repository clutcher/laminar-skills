import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { PUSH_RULE_AUTHOR_YES, PUSH_RULE_PULL_REQUEST, pushRulingOf } from "../scripts/rules/PushRules.mjs";
import { switchRefusalOf } from "../scripts/rules/SwitchRules.mjs";
import { readWorkingTreeContent } from "../../run-checklist/scripts/files/TreeContent.mjs";
import { writeCleanCheckStamp } from "../../run-checklist/scripts/report/CleanCheckStamp.mjs";
import { SHARED_SETTINGS_PATH, findRepositoryRoot, readSharedSettings } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";

const PUSH_SETTINGS = readSharedSettings(path.join(findRepositoryRoot(import.meta.dirname), SHARED_SETTINGS_PATH)).hooks.git.askedSubcommands.push;

function wordsOf(...texts) {
  return texts.map((text) => ({ text, expands: false, holdsGlob: false }));
}

function createRepositoryOnBranch(context, branchName) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "push-rule-"));
  execFileSync("git", ["init", "--quiet", "--initial-branch", branchName], { cwd: folder });
  context.after(() => {
    if (path.dirname(folder) === os.tmpdir() && path.basename(folder).startsWith("push-rule-")) {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  });

  return folder;
}

function getRuling(folder, pushRule, ...pushWords) {
  return pushRulingOf(wordsOf(...pushWords), false, folder, PUSH_SETTINGS, pushRule);
}

test("should read the switch of the live settings as author-yes before the switch-over", () => {
  const settings = readSharedSettings(path.join(findRepositoryRoot(import.meta.dirname), SHARED_SETTINGS_PATH));

  assert.ok([PUSH_RULE_AUTHOR_YES, PUSH_RULE_PULL_REQUEST].includes(settings.hooks.git.pushRule));
});

test("should ask on a push of main under author-yes", (context) => {
  const folder = createRepositoryOnBranch(context, "main");

  assert.equal(getRuling(folder, PUSH_RULE_AUTHOR_YES, "origin", "main").decision, "ask");
});

test("should ask on a push of a feature branch under both values", (context) => {
  const folder = createRepositoryOnBranch(context, "feature");

  assert.deepEqual([PUSH_RULE_AUTHOR_YES, PUSH_RULE_PULL_REQUEST].map((pushRule) => getRuling(folder, pushRule, "origin", "feature").decision), ["ask", "ask"]);
});

test("should deny a push of main under pull-request", (context) => {
  const folder = createRepositoryOnBranch(context, "feature");

  assert.equal(getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin", "main").decision, "deny");
});

test("should deny a push that names main as the target of a refspec under pull-request", (context) => {
  const folder = createRepositoryOnBranch(context, "feature");

  assert.deepEqual(["feature:main", "HEAD:refs/heads/main", "feature:refs/heads/main"].map((refspec) => getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin", refspec).decision), ["deny", "deny", "deny"]);
});

test("should deny a push with no refspec while the current branch is main under pull-request", (context) => {
  const folder = createRepositoryOnBranch(context, "main");

  assert.equal(getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin").decision, "deny");
});

test("should deny a push of every branch under pull-request", (context) => {
  const folder = createRepositoryOnBranch(context, "feature");

  assert.equal(getRuling(folder, PUSH_RULE_PULL_REQUEST, "--all", "origin").decision, "deny");
});

test("should deny a force push under both values", (context) => {
  const folder = createRepositoryOnBranch(context, "feature");

  assert.deepEqual([PUSH_RULE_AUTHOR_YES, PUSH_RULE_PULL_REQUEST].map((pushRule) => getRuling(folder, pushRule, "--force", "origin", "feature").decision), ["deny", "deny"]);
});

test("should deny a push where the switch holds an unknown value", (context) => {
  const folder = createRepositoryOnBranch(context, "feature");

  assert.match(getRuling(folder, "anyone", "origin", "feature").reason, /hooks\.git\.pushRule/);
});

const PUBLISH_CHECK_FOLDER = ".claude/skills/check-before-push/scripts";
const RANGE_CHECK = "check-range.mjs";
const EXCLUDED_CHECK = "excluded-content-check.mjs";
const RECEIVED_ARGUMENTS_FILE = "received-arguments.txt";
const STAMP_FILE = ".workspace/state/last-clean-check.json";
const PASSING_CHECK = { exitCode: 0, output: "TOTAL 1 commits, 1 PASS" };

function writePublishCheck(folder, script, { exitCode, output }) {
  const scriptText = [
    "import fs from \"node:fs\";",
    `fs.appendFileSync(${JSON.stringify(RECEIVED_ARGUMENTS_FILE)}, ${JSON.stringify(script)} + " " + process.argv.slice(2).join(" ") + "\\n");`,
    `console.log(${JSON.stringify(output)});`,
    `process.exit(${exitCode});`,
  ].join("\n");
  fs.mkdirSync(path.join(folder, PUBLISH_CHECK_FOLDER), { recursive: true });
  fs.writeFileSync(path.join(folder, PUBLISH_CHECK_FOLDER, script), `${scriptText}\n`);
}

function createMaintainerRepositoryOnFeatureBranch(context, { rangeCheck = PASSING_CHECK, excludedCheck = PASSING_CHECK, fetchedMain = true, cleanChecklist = true } = {}) {
  const folder = createRepositoryOnBranch(context, "main");
  const runGit = (gitArguments) => execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", ...gitArguments], { cwd: folder, stdio: "pipe" });
  fs.mkdirSync(path.join(folder, path.dirname(SHARED_SETTINGS_PATH)), { recursive: true });
  fs.writeFileSync(path.join(folder, SHARED_SETTINGS_PATH), `${JSON.stringify({ checklist: { stampFile: STAMP_FILE } })}\n`);
  fs.writeFileSync(path.join(folder, ".gitignore"), `/.workspace/\n/${RECEIVED_ARGUMENTS_FILE}\n`);
  [[RANGE_CHECK, rangeCheck], [EXCLUDED_CHECK, excludedCheck]].filter(([, check]) => check).forEach(([script, check]) => writePublishCheck(folder, script, check));
  runGit(["add", "."]);
  runGit(["commit", "--quiet", "-m", "chore: start"]);

  if (fetchedMain) {
    runGit(["update-ref", "refs/remotes/origin/main", "HEAD"]);
  }

  runGit(["switch", "--quiet", "-c", "feature"]);
  fs.writeFileSync(path.join(folder, "cart.txt"), "The cart.\n");
  runGit(["add", "cart.txt"]);
  runGit(["commit", "--quiet", "-m", "feat: add the cart"]);

  if (cleanChecklist) {
    recordCleanChecklist(folder);
  }

  return folder;
}

function recordCleanChecklist(folder) {
  writeCleanCheckStamp(path.join(folder, STAMP_FILE), readWorkingTreeContent(folder));
}

function readReceivedArguments(folder) {
  return fs.readFileSync(path.join(folder, RECEIVED_ARGUMENTS_FILE), "utf8").trim().split("\n");
}

test("should run both publish checks over the range from origin/main and ask when they pass", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context);

  // when
  const ruling = getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin", "feature");

  // then
  assert.equal(ruling.decision, "ask");
  assert.deepEqual(readReceivedArguments(folder), [`${RANGE_CHECK} --from origin/main --to feature`, `${EXCLUDED_CHECK} . origin/main..feature`]);
});

test("should check the source of a refspec and the current branch of a push with no refspec", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context);

  // when
  const rulings = [getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin", "feature:release"), getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin")];

  // then
  assert.deepEqual(rulings.map((ruling) => ruling.decision), ["ask", "ask"]);
  assert.deepEqual(readReceivedArguments(folder).filter((line) => line.startsWith(RANGE_CHECK)), [`${RANGE_CHECK} --from origin/main --to feature`, `${RANGE_CHECK} --from origin/main --to feature`]);
});

test("should deny a push with the output of the publish check when it finds a defect", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context, { rangeCheck: { exitCode: 1, output: "#1 abc1234 DEFECT home-path 1\nTOTAL 1 commits, 0 PASS, 1 with defects, 0 range defects, 1 defects, 0.1 s" } });

  // when
  const ruling = getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin", "feature");

  // then
  assert.equal(ruling.decision, "deny");
  assert.match(ruling.reason, /^git push is refused: the publish check check-range\.mjs found a defect in origin\/main\.\.feature; .*\n#1 abc1234 DEFECT home-path 1\nTOTAL 1 commits/);
});

test("should deny a push when the excluded content check finds a match", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context, { excludedCheck: { exitCode: 1, output: "commits with a match: abc1234" } });

  // when
  const ruling = getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin", "feature");

  // then
  assert.equal(ruling.decision, "deny");
  assert.match(ruling.reason, /excluded-content-check\.mjs found a defect/);
});

test("should deny a push when a publish check fails as a tool", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context, { excludedCheck: { exitCode: 2, output: "STOP: no excluded folder" } });

  // when
  const ruling = getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin", "feature");

  // then
  assert.equal(ruling.decision, "deny");
  assert.match(ruling.reason, /could not run on origin\/main\.\.feature \(exit 2\)\nSTOP: no excluded folder$/);
});

test("should name a crash of a publish check as a failure to run and not as a defect", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context, { rangeCheck: { exitCode: 1, output: "Error: ENOENT: no such file or directory" } });

  // when
  const ruling = getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin", "feature");

  // then
  assert.equal(ruling.decision, "deny");
  assert.match(ruling.reason, /check-range\.mjs could not run on origin\/main\.\.feature \(exit 1\)\nError: ENOENT/);
  assert.doesNotMatch(ruling.reason, /found a defect/);
});

test("should deny a push when a publish check script is missing", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context, { rangeCheck: null });

  // when
  const ruling = getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin", "feature");

  // then
  assert.equal(ruling.decision, "deny");
  assert.match(ruling.reason, /check-range\.mjs is missing in this checkout$/);
});

test("should deny a push when origin/main names no commit", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context, { fetchedMain: false });

  // when
  const ruling = getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin", "feature");

  // then
  assert.equal(ruling.decision, "deny");
  assert.match(ruling.reason, /origin\/main names no commit/);
});

test("should deny a push of every branch or of the matching branches in a maintainer repository under author-yes", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context);

  // when
  const rulings = [getRuling(folder, PUSH_RULE_AUTHOR_YES, "--all", "origin"), getRuling(folder, PUSH_RULE_AUTHOR_YES, "origin", ":")];

  // then
  assert.deepEqual(rulings.map((ruling) => ruling.decision), ["deny", "deny"]);
  assert.match(rulings[0].reason, /needs each pushed branch by its name/);
});

test("should ask on a push that only deletes a branch without a publish check", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context, { rangeCheck: null, fetchedMain: false });

  // when
  const ruling = getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin", "--delete", "old-work");

  // then
  assert.equal(ruling.decision, "ask");
});

test("should ask with no publish check in a repository that holds no maintainer settings", (context) => {
  // given
  const folder = createRepositoryOnBranch(context, "feature");

  // when
  const ruling = getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin", "feature");

  // then
  assert.equal(ruling.decision, "ask");
});

function getRulingWithBudget(folder, budgetMilliseconds, ...pushWords) {
  return pushRulingOf(wordsOf(...pushWords), false, folder, PUSH_SETTINGS, PUSH_RULE_PULL_REQUEST, budgetMilliseconds);
}

function runFixtureGit(folder, gitArguments) {
  return execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", ...gitArguments], { cwd: folder, stdio: "pipe" });
}

test("should deny a push of tags or of the tags that follow, which publish refs other than the current branch", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context);

  // when
  const rulings = [getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin", "--tags"), getRuling(folder, PUSH_RULE_AUTHOR_YES, "--follow-tags", "origin", "feature")];

  // then
  assert.deepEqual(rulings.map((ruling) => ruling.decision), ["deny", "deny"]);
  assert.match(rulings[0].reason, /of tags is never run here/);
});

test("should deny a push whose refspec has a source that is no local branch", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context);
  runFixtureGit(folder, ["tag", "v1", "origin/main"]);

  // when
  const rulings = ["v1", "v1:v1", "refs/tags/v1:refs/tags/v1", "feature~1:release", "tag"].map((refspec) => getRuling(folder, PUSH_RULE_AUTHOR_YES, "origin", refspec));

  // then
  assert.deepEqual(rulings.map((ruling) => ruling.decision), ["deny", "deny", "deny", "deny", "deny"]);
  assert.match(rulings[0].reason, /resolves only a local branch/);
});

test("should check every branch that a push names and accept the full ref name of a branch", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context);
  runFixtureGit(folder, ["branch", "second", "feature"]);

  // when
  const ruling = getRuling(folder, PUSH_RULE_AUTHOR_YES, "origin", "feature", "refs/heads/second:second");

  // then
  assert.equal(ruling.decision, "ask");
  assert.deepEqual(readReceivedArguments(folder).filter((line) => line.startsWith(RANGE_CHECK)), [`${RANGE_CHECK} --from origin/main --to feature`, `${RANGE_CHECK} --from origin/main --to refs/heads/second`]);
});

test("should deny a push of @ or HEAD while the current branch is main under pull-request", (context) => {
  // given
  const folder = createRepositoryOnBranch(context, "main");

  // when
  const rulings = ["@", "HEAD", "@:main", "HEAD:main"].map((refspec) => getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin", refspec));

  // then
  assert.deepEqual(rulings.map((ruling) => ruling.decision), ["deny", "deny", "deny", "deny"]);
  assert.match(rulings[0].reason, /push to main/);
});

test("should check the current branch for a push of @", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context);

  // when
  const ruling = getRuling(folder, PUSH_RULE_PULL_REQUEST, "origin", "@");

  // then
  assert.equal(ruling.decision, "ask");
  assert.deepEqual(readReceivedArguments(folder), [`${RANGE_CHECK} --from origin/main --to feature`, `${EXCLUDED_CHECK} . origin/main..feature`]);
});

function writeSleepingPublishCheck(folder, script, sleepMilliseconds) {
  const scriptText = [`await new Promise((resolve) => setTimeout(resolve, ${sleepMilliseconds}));`, "process.exit(0);"].join("\n");
  fs.writeFileSync(path.join(folder, PUBLISH_CHECK_FOLDER, script), `${scriptText}\n`);
}

test("should deny a push when a publish check runs past the shared deadline", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context);
  writeSleepingPublishCheck(folder, RANGE_CHECK, 5000);

  // when
  const startedAt = Date.now();
  const ruling = getRulingWithBudget(folder, 500, "origin", "feature");

  // then
  assert.equal(ruling.decision, "deny");
  assert.match(ruling.reason, /ran out of its shared time while check-range\.mjs ran/);
  assert.ok(Date.now() - startedAt < 4000);
});

test("should deny a push when the first check leaves no time for the second", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context);
  writeSleepingPublishCheck(folder, RANGE_CHECK, 600);
  writeSleepingPublishCheck(folder, EXCLUDED_CHECK, 5000);

  // when
  const ruling = getRulingWithBudget(folder, 1500, "origin", "feature");

  // then
  assert.equal(ruling.decision, "deny");
  assert.match(ruling.reason, /ran out of its shared time/);
});

const CHECKLIST_STEP = /run node \.claude\/skills\/run-checklist\/scripts\/checklist\.mjs, read its output, and push from there$/;

test("should deny a push with the command to run when no clean checklist is recorded, before any publish check runs", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context, { cleanChecklist: false });

  // when
  const ruling = getRuling(folder, PUSH_RULE_AUTHOR_YES, "origin", "feature");

  // then
  assert.equal(ruling.decision, "deny");
  assert.match(ruling.reason, /^git push of feature is refused: \.workspace\/state\/last-clean-check\.json of this checkout records no clean run/);
  assert.match(ruling.reason, CHECKLIST_STEP);
  assert.equal(fs.existsSync(path.join(folder, RECEIVED_ARGUMENTS_FILE)), false);
});

test("should deny a push when the record of the clean checklist is broken or has the form of an older checklist", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context);
  const stampTexts = ["{ broken", JSON.stringify({ checkedAt: "2026-12-01T10:00:00.000Z", changedPaths: [], contentHashesByPath: {}, skippedChecks: [] })];

  // when
  const rulings = stampTexts.map((stampText) => {
    fs.writeFileSync(path.join(folder, STAMP_FILE), stampText);
    return getRuling(folder, PUSH_RULE_AUTHOR_YES, "origin", "feature");
  });

  // then
  assert.deepEqual(rulings.map((ruling) => ruling.decision), ["deny", "deny"]);
  assert.match(rulings[1].reason, /records no clean run/);
});

test("should deny a push and name the file when a commit changed it after the clean checklist", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context);
  fs.writeFileSync(path.join(folder, "cart.txt"), "The cart with 1 item.\n");
  runFixtureGit(folder, ["commit", "--quiet", "-a", "-m", "feat: add an item"]);

  // when
  const ruling = getRuling(folder, PUSH_RULE_AUTHOR_YES, "origin", "feature");

  // then
  assert.equal(ruling.decision, "deny");
  assert.match(ruling.reason, /read other content than the commit that is pushed, in 1 file\(s\): cart\.txt; in a checkout of feature/);
  assert.match(ruling.reason, CHECKLIST_STEP);
});

test("should deny a push when the clean checklist read a change or a file that no commit holds", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context, { cleanChecklist: false });
  fs.writeFileSync(path.join(folder, "cart.txt"), "A repair with no commit.\n");
  fs.writeFileSync(path.join(folder, "order.txt"), "A file with no commit.\n");
  recordCleanChecklist(folder);

  // when
  const ruling = getRuling(folder, PUSH_RULE_AUTHOR_YES, "origin", "feature");

  // then
  assert.equal(ruling.decision, "deny");
  assert.match(ruling.reason, /in 2 file\(s\): cart\.txt, order\.txt;/);
});

test("should ask on a push when the working tree changed after the clean checklist and the pushed commit did not", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context);
  fs.writeFileSync(path.join(folder, "cart.txt"), "Work with no commit.\n");

  // when
  const ruling = getRuling(folder, PUSH_RULE_AUTHOR_YES, "origin", "feature");

  // then
  assert.equal(ruling.decision, "ask");
});

test("should ask on a push when the change that the clean checklist read was committed and folded after it", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context, { cleanChecklist: false });
  fs.writeFileSync(path.join(folder, "cart.txt"), "The cart with 1 item.\n");
  recordCleanChecklist(folder);
  runFixtureGit(folder, ["commit", "--quiet", "-a", "--amend", "--no-edit"]);

  // when
  const ruling = getRuling(folder, PUSH_RULE_AUTHOR_YES, "origin", "feature");

  // then
  assert.equal(ruling.decision, "ask");
});

test("should compare the clean checklist with the pushed branch and not with the branch that is checked out", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context);
  runFixtureGit(folder, ["branch", "same-content", "feature"]);
  runFixtureGit(folder, ["branch", "other-content", "main"]);

  // when
  const rulings = ["same-content", "other-content"].map((branch) => getRuling(folder, PUSH_RULE_AUTHOR_YES, "origin", branch));

  // then
  assert.deepEqual(rulings.map((ruling) => ruling.decision), ["ask", "deny"]);
  assert.match(rulings[1].reason, /in 1 file\(s\): cart\.txt; in a checkout of other-content/);
});

test("should deny a push of 2 branches when the clean checklist read the content of only 1", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context);
  runFixtureGit(folder, ["branch", "other-content", "main"]);

  // when
  const ruling = getRuling(folder, PUSH_RULE_AUTHOR_YES, "origin", "feature", "other-content");

  // then
  assert.equal(ruling.decision, "deny");
  assert.match(ruling.reason, /^git push of other-content is refused/);
});

test("should read a link and an executable file in the same form from the disk and from a commit, and see a changed mode", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context, { cleanChecklist: false });
  fs.symlinkSync("cart.txt", path.join(folder, "basket.txt"));
  fs.writeFileSync(path.join(folder, "pay.sh"), "exit 0\n", { mode: 0o755 });
  runFixtureGit(folder, ["add", "basket.txt", "pay.sh"]);
  runFixtureGit(folder, ["commit", "--quiet", "-m", "feat: add the basket"]);
  recordCleanChecklist(folder);
  const rulingOfTheSameContent = getRuling(folder, PUSH_RULE_AUTHOR_YES, "origin", "feature");

  // when
  fs.chmodSync(path.join(folder, "pay.sh"), 0o644);
  recordCleanChecklist(folder);
  const rulingOfTheOtherMode = getRuling(folder, PUSH_RULE_AUTHOR_YES, "origin", "feature");

  // then
  assert.equal(rulingOfTheSameContent.decision, "ask");
  assert.match(rulingOfTheOtherMode.reason, /in 1 file\(s\): pay\.sh;/);
});

test("should deny a push when the settings name no file for the record of the clean checklist", (context) => {
  // given
  const folder = createMaintainerRepositoryOnFeatureBranch(context);
  fs.writeFileSync(path.join(folder, SHARED_SETTINGS_PATH), "{}\n");

  // when
  const ruling = getRuling(folder, PUSH_RULE_AUTHOR_YES, "origin", "feature");

  // then
  assert.equal(ruling.decision, "deny");
  assert.match(ruling.reason, /names no checklist\.stampFile/);
});

function createDivergedMainRepository(context, { equivalent }) {
  const folder = createRepositoryOnBranch(context, "main");
  runFixtureGit(folder, ["commit", "--quiet", "--allow-empty", "-m", "chore: start"]);
  runFixtureGit(folder, ["switch", "--quiet", "-c", "landed"]);
  fs.writeFileSync(path.join(folder, "a.txt"), "a\n");
  runFixtureGit(folder, ["add", "a.txt"]);
  runFixtureGit(folder, ["commit", "--quiet", "-m", "feat: add a as landed"]);
  runFixtureGit(folder, ["update-ref", "refs/remotes/origin/main", "HEAD"]);
  runFixtureGit(folder, ["switch", "--quiet", "main"]);

  if (equivalent) {
    fs.writeFileSync(path.join(folder, "a.txt"), "a\n");
    runFixtureGit(folder, ["add", "a.txt"]);
    runFixtureGit(folder, ["commit", "--quiet", "-m", "feat: add a as written locally"]);
  } else {
    fs.writeFileSync(path.join(folder, "b.txt"), "b\n");
    runFixtureGit(folder, ["add", "b.txt"]);
    runFixtureGit(folder, ["commit", "--quiet", "-m", "feat: add b only locally"]);
  }

  return folder;
}

test("should allow switch -C main origin/main when every commit of main has an equivalent on origin/main", (context) => {
  // given
  const folder = createDivergedMainRepository(context, { equivalent: true });

  // when
  const refusal = switchRefusalOf(wordsOf("-C", "main", "origin/main"), folder, false);

  // then
  assert.equal(refusal, null);
});

test("should refuse switch -C main origin/main when a commit of main has no equivalent on origin/main", (context) => {
  // given
  const folder = createDivergedMainRepository(context, { equivalent: false });

  // when
  const refusal = switchRefusalOf(wordsOf("-C", "main", "origin/main"), folder, false);

  // then
  assert.match(refusal, /1 commit\(s\) of main have no equivalent on origin\/main/);
});

test("should refuse every other form of switch -C and leave the plain forms alone", (context) => {
  // given
  const folder = createDivergedMainRepository(context, { equivalent: true });

  // when
  const refusals = [["-C", "feature", "origin/main"], ["-C", "main", "HEAD~3"], ["--force-create", "main"], ["-C", "main", "origin/main", "--track"]].map((words) => switchRefusalOf(wordsOf(...words), folder, false));
  const plainRefusals = [["main"], ["-c", "feature"], ["-c", "feature", "origin/main"]].map((words) => switchRefusalOf(wordsOf(...words), folder, false));

  // then
  assert.ok(refusals.every((refusal) => /never run here except as/.test(refusal)));
  assert.deepEqual(plainRefusals, [null, null, null]);
});
