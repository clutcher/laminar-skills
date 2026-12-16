import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const FIXTURE = path.join(here, "fixtures/design/repair-jobs-design-model.json");
const MODEL_FILE = "design-model.json";

// The whole migration of the repair-jobs model, as plan 1 plans it with no current tree.
const WHOLE_MODEL_STEPS = 26;

const CUT_HEAD_LINE = /^Planned groups: /m;

const runScript = (script, words) => spawnSync(process.execPath, [path.join(scripts, script), ...words], { encoding: "utf8" });

const runGit = (repositoryRoot, words) => spawnSync("git", ["-c", "user.name=Repair Clerk", "-c", "user.email=clerk@workshop.example", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...words], { cwd: repositoryRoot, encoding: "utf8" });

const commitTheFile = (repositoryRoot, file, text) => {
  fs.writeFileSync(path.join(repositoryRoot, file), text);
  runGit(repositoryRoot, ["add", "-A"]);
  runGit(repositoryRoot, ["commit", "-q", "-m", `write ${file}`]);
};

// The start command reads only the head of this repository and the files of its plan commit, and the finish command gets no --repo, so 1 file serves.
const createWorkshopRepository = () => {
  const repositoryRoot = createTemporaryFolder("design-replan-repo-");
  runGit(repositoryRoot, ["init", "-q"]);
  commitTheFile(repositoryRoot, "README.md", "the workshop\n");
  return repositoryRoot;
};

const readJson = filePath => JSON.parse(fs.readFileSync(filePath, "utf8"));

const getPlanFolder = (resultsFolder, plan) => path.join(resultsFolder, "plans", String(plan));

const runStartPlan = (resultsFolder, repositoryRoot, words = []) => runScript("startPlan.mjs", ["--results", resultsFolder, "--repo", repositoryRoot, ...words]);

const runFinishModel = resultsFolder => runScript("finishModel.mjs", ["--model", path.join(resultsFolder, MODEL_FILE), "--results", resultsFolder, "--classes", ""]);

const readResultOf = run => JSON.parse(run.stdout.split("\n").find(line => line.startsWith("RESULT ")).slice("RESULT ".length));

const readMigrationStepsOf = finished => JSON.parse(finished.stdout.split("\n").find(line => line.startsWith("migration\tRESULT ")).slice("migration\tRESULT ".length)).steps;

const readMigration = resultsFolder => fs.readFileSync(path.join(resultsFolder, "migration.md"), "utf8");

// The fixture holds a stop of round 1 from an older plan, which these tests leave out, so plan 1 has no writer that stopped.
const writeTheModelWithNoStop = resultsFolder => {
  const given = readJson(FIXTURE);
  delete given.decisions.stops;
  fs.writeFileSync(path.join(resultsFolder, MODEL_FILE), JSON.stringify(given, null, 2));
};

// Plan 1 of the repair-jobs model, started and finished on the head of the repository, with no writer after it.
const planTheFirstPlan = () => {
  const repositoryRoot = createWorkshopRepository();
  const resultsFolder = createTemporaryFolder("design-replan-results-");
  runStartPlan(resultsFolder, repositoryRoot);
  writeTheModelWithNoStop(resultsFolder);
  const finished = runFinishModel(resultsFolder);
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  assert.equal(readMigrationStepsOf(finished), WHOLE_MODEL_STEPS);
  return { repositoryRoot, resultsFolder };
};

const assertPlannedAsALaterPlan = (started, finished, resultsFolder) => {
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.match(started.stdout, /^carried: /m);
  assert.deepEqual([readResultOf(started).later, readResultOf(started).replan], [true, false]);
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  assert.match(readMigration(resultsFolder), CUT_HEAD_LINE);
};

test("should plan the whole model with no carry when the plan before ended ready on the same plan commit and no writer ran", () => {
  // given
  const { repositoryRoot, resultsFolder } = planTheFirstPlan();
  const modelOfPlan1 = readJson(path.join(resultsFolder, MODEL_FILE));

  // when
  const started = runStartPlan(resultsFolder, repositoryRoot);
  const finished = runFinishModel(resultsFolder);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.doesNotMatch(started.stdout, /^carried: /m);
  assert.match(started.stdout, /^re-plan: plan 1 wrote no group on the plan commit [0-9a-f]{40}, so this plan carries nothing and plans the whole model$/m);
  assert.deepEqual(readResultOf(started), { plan: 2, later: false, replan: true, carried: null, stops: null, secondStops: 0 });
  assert.deepEqual(readJson(path.join(resultsFolder, MODEL_FILE)), modelOfPlan1);
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  assert.equal(readMigrationStepsOf(finished), WHOLE_MODEL_STEPS);
  assert.doesNotMatch(readMigration(resultsFolder), CUT_HEAD_LINE);
});

test("should plan the whole model again when the writers of the plan before left only uncommitted files and the next call gives no stop list", () => {
  // given
  const { repositoryRoot, resultsFolder } = planTheFirstPlan();
  fs.writeFileSync(path.join(repositoryRoot, "RepairDesk.java"), "class RepairDesk {\n");

  // when
  const started = runStartPlan(resultsFolder, repositoryRoot);
  const finished = runFinishModel(resultsFolder);

  // then
  assert.equal(readResultOf(started).replan, true, started.stdout + started.stderr);
  assert.equal(readMigrationStepsOf(finished), WHOLE_MODEL_STEPS);
});

test("should cut the plan after a group commit, because the head moved past the plan commit of the plan before", () => {
  // given
  const { repositoryRoot, resultsFolder } = planTheFirstPlan();
  commitTheFile(repositoryRoot, "CHANGES.md", "migration group 1 written\n");

  // when
  const started = runStartPlan(resultsFolder, repositoryRoot);
  const finished = runFinishModel(resultsFolder);

  // then
  assertPlannedAsALaterPlan(started, finished, resultsFolder);
  assert.equal(readMigrationStepsOf(finished), 0);
});

for (const writerTrace of [{ name: "self-check", isAFolder: true }, { name: "build", isAFolder: true }, { name: "self-check.json", isAFolder: false }]) {
  test(`should cut the plan on the same plan commit when the folder of the plan before holds ${writerTrace.name} and the writers left uncommitted files`, () => {
    // given
    const { repositoryRoot, resultsFolder } = planTheFirstPlan();
    const tracePath = path.join(getPlanFolder(resultsFolder, 1), writerTrace.name);
    if (writerTrace.isAFolder) fs.mkdirSync(path.join(tracePath, "group-1"), { recursive: true });
    else fs.writeFileSync(tracePath, "[]\n");
    fs.writeFileSync(path.join(repositoryRoot, "RepairDesk.java"), "class RepairDesk {}\n");

    // when
    const started = runStartPlan(resultsFolder, repositoryRoot);
    const finished = runFinishModel(resultsFolder);

    // then
    assertPlannedAsALaterPlan(started, finished, resultsFolder);
    assert.equal(readMigrationStepsOf(finished), 0);
  });
}

test("should cut the plan to the stopped group when a writer of the plan before stopped on the same plan commit", () => {
  // given
  const { repositoryRoot, resultsFolder } = planTheFirstPlan();
  const stopPath = path.join(createTemporaryFolder("design-replan-stop-"), "stop.json");
  fs.writeFileSync(stopPath, JSON.stringify([{ group: 1, stop: { reason: "stopped-without-a-reason", at: "RepairDesk", says: "the writer gave no answer" }, leftFiles: [] }]));

  // when
  const started = runStartPlan(resultsFolder, repositoryRoot, ["--stop", stopPath]);
  const finished = runFinishModel(resultsFolder);

  // then
  assertPlannedAsALaterPlan(started, finished, resultsFolder);
  assert.match(readMigration(resultsFolder), /^Planned groups: 1; every other group is left out$/m);
  assert.deepEqual(readJson(path.join(getPlanFolder(resultsFolder, 2), MODEL_FILE)).decisions.stops.map(stop => stop.plan), [1]);
});

test("should give the plan number again and plan the whole model when the plan ended at base-missing", () => {
  // given
  const repositoryRoot = createWorkshopRepository();
  const resultsFolder = createTemporaryFolder("design-replan-results-");
  const endedAtTheBase = runStartPlan(resultsFolder, repositoryRoot, ["--run", path.join(resultsFolder, "run"), "--autonomous"]);
  const outcome = readJson(path.join(getPlanFolder(resultsFolder, 1), "outcome.json"));

  // when
  const started = runStartPlan(resultsFolder, repositoryRoot);
  writeTheModelWithNoStop(resultsFolder);
  const finished = runFinishModel(resultsFolder);

  // then
  assert.equal(endedAtTheBase.status, 1, endedAtTheBase.stdout + endedAtTheBase.stderr);
  assert.equal(outcome.stop.reason, "base-missing");
  assert.deepEqual(readResultOf(started), { plan: 1, later: false, replan: false });
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  assert.equal(readMigrationStepsOf(finished), WHOLE_MODEL_STEPS);
  assert.doesNotMatch(readMigration(resultsFolder), CUT_HEAD_LINE);
});
