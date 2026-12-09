import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const SCRIPTS = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const FIXTURE_MODEL = path.join(here, "fixtures/design/repair-jobs-design-model.json");

const MODEL_FILE = "design-model.json";

const INPUT_DECIDED_LIST_PATH = "plans/1/input-decided-list.json";

const INPUT_DECIDED_LIST = [{ displayName: "RepairDesk", check: "S5", reason: "question to the author", says: "the desk keeps the parts count for now", decidedBy: "user" }];

// The designer's own list adds a ruling that the input gave only as text.
const LIST_WITH_AN_ADDED_RULING = [...INPUT_DECIDED_LIST, { displayName: "PartsCatalogue", check: "S5", reason: "fix apart", says: "the catalogue moves with the stock change", decidedBy: "user" }];

const NOT_THE_INPUT_LINE = /^defect\tdecided-list-not-the-input\t/m;

const runScript = (script, words) => spawnSync(process.execPath, [path.join(SCRIPTS, script), ...words], { encoding: "utf8" });

const runGit = (repositoryRoot, words) => spawnSync("git", ["-c", "user.name=Shop Clerk", "-c", "user.email=clerk@shop.example", ...words], { cwd: repositoryRoot, encoding: "utf8" });

const createShopRepository = () => {
  const repositoryRoot = createTemporaryFolder("decided-input-repo-");
  runGit(repositoryRoot, ["init", "--quiet"]);
  fs.writeFileSync(path.join(repositoryRoot, "README.md"), "shop\n");
  runGit(repositoryRoot, ["add", "README.md"]);
  runGit(repositoryRoot, ["commit", "--quiet", "-m", "start the shop"]);
  return repositoryRoot;
};

const writeTheList = (folder, fileName, list) => {
  const listPath = path.join(folder, fileName);
  fs.writeFileSync(listPath, JSON.stringify(list));
  return listPath;
};

// The start command runs before the model exists, as in a first plan, and the designer then writes the model.
const startThePlan = startWords => {
  const repositoryRoot = createShopRepository();
  const resultsFolder = createTemporaryFolder("decided-input-results-");
  const start = runScript("startPlan.mjs", ["--results", resultsFolder, "--repo", repositoryRoot, ...startWords]);
  assert.equal(start.status, 0, start.stdout + start.stderr);
  fs.copyFileSync(FIXTURE_MODEL, path.join(resultsFolder, MODEL_FILE));
  return { repositoryRoot, resultsFolder, modelPath: path.join(resultsFolder, MODEL_FILE) };
};

const runTheCheck = (plan, decidedPath) => runScript("checkDesign.mjs", ["--model", plan.modelPath, "--decided", decidedPath]);

const runTheFinish = (plan, decidedPath) => runScript("finishModel.mjs", ["--model", plan.modelPath, "--results", plan.resultsFolder, "--repo", plan.repositoryRoot, "--decided", decidedPath]);

const computeSha256 = filePath => createHash("sha256").update(fs.readFileSync(filePath)).digest("hex");

test("should keep the SHA-256 of the bytes of the input decided list when the start command gets --decided", () => {
  // given
  const inputPath = writeTheList(createTemporaryFolder("decided-input-caller-"), "decided.json", INPUT_DECIDED_LIST);

  // when
  const plan = startThePlan(["--decided", inputPath]);

  // then
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(plan.resultsFolder, INPUT_DECIDED_LIST_PATH), "utf8")), { path: inputPath, sha256: computeSha256(inputPath) });
});

test("should take the decided list when the check gets the same file that the input gave the start command", () => {
  // given
  const inputPath = writeTheList(createTemporaryFolder("decided-input-caller-"), "decided.json", INPUT_DECIDED_LIST);
  const plan = startThePlan(["--decided", inputPath]);

  // when
  const check = runTheCheck(plan, inputPath);

  // then
  assert.doesNotMatch(check.stdout, NOT_THE_INPUT_LINE, check.stdout + check.stderr);
  assert.doesNotMatch(check.stdout, /"stopped":"decided"/);
});

test("should stop the check and the finish when the designer passes its own list in place of the input decided list", () => {
  // given
  const inputPath = writeTheList(createTemporaryFolder("decided-input-caller-"), "decided.json", INPUT_DECIDED_LIST);
  const plan = startThePlan(["--decided", inputPath]);
  const ownListPath = writeTheList(plan.resultsFolder, "decided-plan1.json", LIST_WITH_AN_ADDED_RULING);

  // when
  const check = runTheCheck(plan, ownListPath);
  const finish = runTheFinish(plan, ownListPath);

  // then
  assert.equal(check.status, 1, check.stdout + check.stderr);
  assert.match(check.stdout, NOT_THE_INPUT_LINE);
  assert.match(check.stdout, /"stopped":"decided"/);
  assert.equal(finish.status, 1, finish.stdout + finish.stderr);
  assert.match(finish.stdout, NOT_THE_INPUT_LINE);
  assert.match(finish.stdout, /^stopped\tdecided\t/m);
  assert.equal(fs.existsSync(path.join(plan.resultsFolder, "plans/1/outcome.json")), false);
});

test("should stop the check when the designer extends the input decided list in place", () => {
  // given
  const inputPath = writeTheList(createTemporaryFolder("decided-input-caller-"), "decided.json", INPUT_DECIDED_LIST);
  const plan = startThePlan(["--decided", inputPath]);
  writeTheList(path.dirname(inputPath), "decided.json", LIST_WITH_AN_ADDED_RULING);

  // when
  const check = runTheCheck(plan, inputPath);

  // then
  assert.equal(check.status, 1, check.stdout + check.stderr);
  assert.match(check.stdout, NOT_THE_INPUT_LINE);
});

test("should stop the check and the finish when the input gave the start command no decided list and they get --decided", () => {
  // given
  const plan = startThePlan([]);
  const ownListPath = writeTheList(plan.resultsFolder, "decided-composed.json", LIST_WITH_AN_ADDED_RULING);

  // when
  const check = runTheCheck(plan, ownListPath);
  const finish = runTheFinish(plan, ownListPath);

  // then
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(plan.resultsFolder, INPUT_DECIDED_LIST_PATH), "utf8")), { path: null, sha256: null });
  assert.equal(check.status, 1, check.stdout + check.stderr);
  assert.match(check.stdout, NOT_THE_INPUT_LINE);
  assert.match(check.stdout, /gave the start command of plan 1 no decided list/);
  assert.equal(finish.status, 1, finish.stdout + finish.stderr);
  assert.match(finish.stdout, NOT_THE_INPUT_LINE);
});
