import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const PLAN_MIGRATION = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts/planMigration.mjs");

const BAKERY = "src/main/java/bakery";

const BAKERY_TESTS = "src/test/java/bakery";

const OVEN_SCHEDULE_FILE = `${BAKERY}/OvenSchedule.java`;

const OVEN_SCHEDULE_TEST_FILE = `${BAKERY_TESTS}/OvenScheduleTest.java`;

const BOOKING_TESTS = ["shouldBookTheOvenWhenTheTrayIsReady", "shouldRefuseABookingWhenTheOvenIsFull"];

const git = (repository, ...args) => execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args], { cwd: repository, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

const commitTheFile = (repository, file, text, message) => {
  fs.mkdirSync(path.dirname(path.join(repository, file)), { recursive: true });
  fs.writeFileSync(path.join(repository, file), text);
  git(repository, "add", "-A");
  git(repository, "commit", "--quiet", "-m", message);
  return git(repository, "rev-parse", "HEAD");
};

// A bakery repository with a first commit, a second commit on main after it, and a commit of another branch that main never reached.
const createBakeryRepository = () => {
  const repository = createTemporaryFolder("design-plan-before-tree-");
  git(repository, "init", "--quiet", "--initial-branch=main");
  const firstCommit = commitTheFile(repository, OVEN_SCHEDULE_FILE, "class OvenSchedule { void bookOven(String trayId) {} }\n", "first");
  git(repository, "checkout", "--quiet", "-b", "elsewhere");
  const otherBranchCommit = commitTheFile(repository, OVEN_SCHEDULE_TEST_FILE, `class OvenScheduleTest { void ${BOOKING_TESTS[0]}() {} void ${BOOKING_TESTS[1]}() {} }\n`, "elsewhere");
  git(repository, "checkout", "--quiet", "main");
  const mainCommit = commitTheFile(repository, `${BAKERY}/BakeryDesk.java`, "class BakeryDesk {}\n", "second");
  return { repository, firstCommit, otherBranchCommit, mainCommit };
};

const createBakeryModel = unitTests => ({
  version: 1,
  folders: [{ path: BAKERY, kind: "modified", innerAbstractions: [{ name: "OvenSchedule.java", kind: "modified" }, { name: "BakeryDesk.java", kind: "unchanged" }] }],
  classes: [
    { file: OVEN_SCHEDULE_FILE, kindWord: "class", name: "OvenSchedule", zone: "domain", exposed: true, does: "computes", group: 1,
      methods: [{ visibility: "public", name: "bookOven", parameters: [{ name: "trayId", type: "String" }], returns: "void" }] },
  ],
  decisions: { tests: { unit: unitTests, integration: [], removed: [] } },
});

// A results folder of plan 2 on the current tree, whose model holds no test object of OvenScheduleTest, and the folder of plan 1 whose model lists both booking tests, built on the given plan commit.
const createResultsOfPlan2 = (treeCommit, planCommitBefore) => {
  const resultsFolder = createTemporaryFolder("design-plan-before-results-");
  fs.writeFileSync(path.join(resultsFolder, "design-model.json"), JSON.stringify(createBakeryModel([])));
  fs.writeFileSync(path.join(resultsFolder, "plan-commit.txt"), `${treeCommit}\n`);
  const planFolderBefore = path.join(resultsFolder, "plans", "1");
  fs.mkdirSync(planFolderBefore, { recursive: true });
  fs.writeFileSync(path.join(planFolderBefore, "design-model.json"), JSON.stringify(createBakeryModel([{ class: "OvenSchedule", file: OVEN_SCHEDULE_TEST_FILE, tests: BOOKING_TESTS }])));
  fs.writeFileSync(path.join(planFolderBefore, "plan-commit.txt"), `${planCommitBefore}\n`);
  return resultsFolder;
};

const planPlan2 = (resultsFolder, repository) => spawnSync(process.execPath, [PLAN_MIGRATION, "--model", path.join(resultsFolder, "design-model.json"), "--repo", repository, "--out", path.join(resultsFolder, "migration.md"), "--classes", "", "--plan", "2", "--before", path.join(resultsFolder, "plans", "1", "design-model.json")], { encoding: "utf8" });

test("should stop with exit 2 when the plan commit of the plan before is no ancestor of the current tree", () => {
  // given
  const { repository, otherBranchCommit, mainCommit } = createBakeryRepository();
  const resultsFolder = createResultsOfPlan2(mainCommit, otherBranchCommit);

  // when
  const planned = planPlan2(resultsFolder, repository);

  // then
  assert.equal(planned.status, 2, planned.stdout);
  assert.match(planned.stderr, new RegExp(`^before: the model of the plan before, .*plans/1/design-model\\.json, was built on the plan commit ${otherBranchCommit}, which is no ancestor of the current tree ${mainCommit}, so it describes another tree; plan this tree in a new results folder$`, "m"));
  assert.ok(!fs.existsSync(path.join(resultsFolder, "migration.md")));
});

test("should print removed-test-file-unlisted when the plan before on an ancestor of the current tree lists tests of a file the model does not list", () => {
  // given
  const { repository, firstCommit, mainCommit } = createBakeryRepository();
  const resultsFolder = createResultsOfPlan2(mainCommit, firstCommit);

  // when
  const planned = planPlan2(resultsFolder, repository);

  // then
  assert.equal(planned.status, 1, planned.stderr);
  assert.match(planned.stdout, new RegExp(`^defect\\tremoved-test-file-unlisted\\tthe test step of OvenSchedule removes ${BOOKING_TESTS.join(", ")} from ${OVEN_SCHEDULE_TEST_FILE} against the model of the plan before, and the model does not list that file; list the file as modified, or put the tests back in decisions.tests.unit where the change keeps them$`, "m"));
});

test("should read the model before when the plan before has the same plan commit as the current tree", () => {
  // given
  const { repository, mainCommit } = createBakeryRepository();
  const resultsFolder = createResultsOfPlan2(mainCommit, mainCommit);

  // when
  const planned = planPlan2(resultsFolder, repository);

  // then
  assert.equal(planned.status, 1, planned.stderr);
  assert.match(planned.stdout, /^defect\tremoved-test-file-unlisted\t/m);
});
