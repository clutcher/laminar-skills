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

const { DesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));

const { countConsecutivePlans, isAPlanThatCommittedAStoppedGroup } = await import(path.join(scripts, "plan/StopList.mjs"));

const { listUnfinishedGroupsOfThePlanBefore } = await import(path.join(scripts, "plan/FixedFindings.mjs"));

const MODEL_FILE = "design-model.json";

const runScript = (script, words) => spawnSync(process.execPath, [path.join(scripts, script), ...words], { encoding: "utf8" });

const runGit = (repositoryRoot, words) => spawnSync("git", ["-c", "user.name=Repair Clerk", "-c", "user.email=clerk@workshop.example", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...words], { cwd: repositoryRoot, encoding: "utf8" });

const readJson = filePath => JSON.parse(fs.readFileSync(filePath, "utf8"));

const writeJson = (filePath, value) => fs.writeFileSync(filePath, JSON.stringify(value, null, 2));

const readResultOf = run => JSON.parse(run.stdout.split("\n").find(line => line.startsWith("RESULT ")).slice("RESULT ".length));

const createWorkshopRepository = () => {
  const repositoryRoot = createTemporaryFolder("design-cap-repo-");
  runGit(repositoryRoot, ["init", "-q"]);
  fs.writeFileSync(path.join(repositoryRoot, "README.md"), "the workshop\n");
  runGit(repositoryRoot, ["add", "-A"]);
  runGit(repositoryRoot, ["commit", "-q", "-m", "write README.md"]);
  return { repositoryRoot, headCommit: runGit(repositoryRoot, ["rev-parse", "HEAD"]).stdout.trim() };
};

const createStopOf = (plan, group, at) => ({ reason: "behavior-the-design-did-not-decide", at, says: `the ${at} body of group ${group} is not decided`, plan, group });

const createCommittedItem = (group, at, says) => ({ group, committed: true, stop: { reason: "fix-changes-the-model", at, says }, leftFiles: [] });

const createAnswer = (number, says) => ({ number, check: "simplicity-method", answer: "recorded", reason: "changes-the-model", says });

const createSelfCheckGroup = (group, displayName, says) => ({ group, kept: [{ number: 1, check: "S2", displayName }], needsModelChange: [createAnswer(1, says)] });

// A results folder after plans 1 to planCount, each ready on the head of the repository, with the stops that the earlier starts recorded.
const createPlanChainAfter = (planCount, stopsOfThePlans, selfCheckOfTheLastPlan = null) => {
  const { repositoryRoot, headCommit } = createWorkshopRepository();
  const resultsFolder = createTemporaryFolder("design-cap-results-");
  const model = readJson(FIXTURE);
  model.decisions.stops = stopsOfThePlans.map(plan => createStopOf(plan, 1, "RepairDesk"));
  writeJson(path.join(resultsFolder, MODEL_FILE), model);
  for (const commitFile of ["base-commit.txt", "plan-commit.txt"]) fs.writeFileSync(path.join(resultsFolder, commitFile), `${headCommit}\n`);
  for (let plan = 1; plan <= planCount; plan++) {
    const planFolder = path.join(resultsFolder, "plans", String(plan));
    fs.mkdirSync(planFolder, { recursive: true });
    writeJson(path.join(planFolder, MODEL_FILE), model);
    writeJson(path.join(planFolder, "outcome.json"), { plan, outcome: "ready", questions: [], stop: null });
    for (const commitFile of ["base-commit.txt", "plan-commit.txt"]) fs.writeFileSync(path.join(planFolder, commitFile), `${headCommit}\n`);
  }
  if (selfCheckOfTheLastPlan) writeJson(path.join(resultsFolder, "plans", String(planCount), "self-check.json"), selfCheckOfTheLastPlan);
  return { repositoryRoot, resultsFolder };
};

const writeTheStopList = list => {
  const stopPath = path.join(createTemporaryFolder("design-cap-stop-"), "stop.json");
  writeJson(stopPath, list);
  return stopPath;
};

const STOPPED_GROUP = { group: 1, stop: { reason: "behavior-the-design-did-not-decide", at: "RepairDesk", says: "the body of the desk is not decided" }, leftFiles: ["RepairDesk.java"] };

const runStartPlan = (chain, words = []) => runScript("startPlan.mjs", ["--results", chain.resultsFolder, "--repo", chain.repositoryRoot, ...words]);

test("should refuse the fourth plan in a row that answers stops and print the count and the open stops", () => {
  // given
  const chain = createPlanChainAfter(3, [1, 2]);
  const stopPath = writeTheStopList([STOPPED_GROUP]);

  // when
  const started = runStartPlan(chain, ["--stop", stopPath]);

  // then
  assert.equal(started.status, 2, started.stdout + started.stderr);
  assert.match(started.stdout, /^open stops: 1$/m);
  assert.match(started.stdout, /^group\t1\tstopped\tbehavior-the-design-did-not-decide\tRepairDesk\t/m);
  assert.match(started.stderr, /^replan-cap: plan 4 would be plan 4 in a row that answers stops, and 3 are allowed; pass --plan-cap <number> above 3 to start it$/m);
  assert.equal(fs.existsSync(path.join(chain.resultsFolder, "plans/4")), false);
});

test("should start the third plan in a row that answers stops", () => {
  // given
  const chain = createPlanChainAfter(2, [1]);
  const stopPath = writeTheStopList([STOPPED_GROUP]);

  // when
  const started = runStartPlan(chain, ["--stop", stopPath]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.equal(readResultOf(started).plan, 3);
});

test("should start the fourth plan in a row where a higher plan cap is passed", () => {
  // given
  const chain = createPlanChainAfter(3, [1, 2]);
  const stopPath = writeTheStopList([STOPPED_GROUP]);

  // when
  const started = runStartPlan(chain, ["--stop", stopPath, "--plan-cap", "4"]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.equal(readResultOf(started).plan, 4);
});

test("should end an autonomous run at the cap with the reason replan-cap, and start the same plan number after a higher plan cap", () => {
  // given
  const chain = createPlanChainAfter(3, [1, 2]);
  const stopPath = writeTheStopList([STOPPED_GROUP]);

  // when
  const ended = runStartPlan(chain, ["--stop", stopPath, "--autonomous"]);
  const outcome = readJson(path.join(chain.resultsFolder, "plans/4/outcome.json"));
  const startedAfterwards = runStartPlan(chain, ["--stop", stopPath, "--plan-cap", "4"]);

  // then
  assert.equal(ended.status, 1, ended.stdout + ended.stderr);
  assert.equal(outcome.stop.reason, "replan-cap");
  assert.equal(startedAfterwards.status, 0, startedAfterwards.stdout + startedAfterwards.stderr);
  assert.equal(readResultOf(startedAfterwards).plan, 4);
});

test("should count the plans again at a first plan of a new plan chain, which no stop of the plan before leads to", () => {
  // given
  const chain = createPlanChainAfter(5, [1, 2, 3]);
  const modelPath = path.join(chain.resultsFolder, MODEL_FILE);
  const model = readJson(modelPath);
  model.decisions.stops = model.decisions.stops.filter(stop => stop.plan !== 4);
  writeJson(modelPath, model);
  const stopPath = writeTheStopList([STOPPED_GROUP]);

  // when
  const started = runStartPlan(chain, ["--stop", stopPath]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.equal(readResultOf(started).plan, 6);
});

test("should join 2 answers of the plan before into 1 stop list with both, beside the stopped group", () => {
  // given
  const selfCheck = [createSelfCheckGroup(2, "RepairDesk#openJob", "the name claims less than the query gives"), createSelfCheckGroup(3, "JobInvoicing#total", "the method is public and has 1 caller")];
  const chain = createPlanChainAfter(1, [], selfCheck);
  const stopPath = writeTheStopList([STOPPED_GROUP]);

  // when
  const started = runStartPlan(chain, ["--stop", stopPath]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.match(started.stdout, /^collected: 2 answers of committed groups from self-check.json of the plans of the plan chain join the stop list$/m);
  const recorded = readJson(path.join(chain.resultsFolder, MODEL_FILE)).decisions.stops;
  assert.deepEqual(recorded.map(stop => [stop.group, stop.at, stop.committed ?? false]), [[1, "RepairDesk", false], [2, "RepairDesk#openJob", true], [3, "JobInvoicing#total", true]]);
  assert.equal(readResultOf(started).stops, 3);
});

test("should leave a plan chain with no answer of a committed group unchanged", () => {
  // given
  const chain = createPlanChainAfter(1, [], [{ group: 1, kept: [], needsModelChange: [] }]);
  const stopPath = writeTheStopList([STOPPED_GROUP]);

  // when
  const started = runStartPlan(chain, ["--stop", stopPath]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.doesNotMatch(started.stdout, /collected|held|possibly/);
  assert.equal(readResultOf(started).stops, 1);
});

test("should start no plan for an answer of a committed group alone, and list it on every start", () => {
  // given
  const selfCheck = [createSelfCheckGroup(2, "JobInvoicing#total", "the method is public and has 1 caller")];
  const chain = createPlanChainAfter(1, [], selfCheck);
  const stopPath = writeTheStopList([createCommittedItem(3, "RepairJob#close", "the name says close and the method also bills")]);

  // when
  const held = runStartPlan(chain, ["--stop", stopPath]);
  const later = runStartPlan(chain);

  // then
  assert.equal(held.status, 3, held.stdout + held.stderr);
  assert.match(held.stdout.split("\n")[0], /^held: no group stopped/);
  assert.match(held.stdout, /^held items of committed groups: 2$/m);
  assert.match(held.stdout, /^group\t2\tcommitted\tfix-changes-the-model\tJobInvoicing#total\t/m);
  assert.match(held.stdout, /^group\t3\tcommitted\tfix-changes-the-model\tRepairJob#close\t/m);
  assert.equal(fs.existsSync(path.join(chain.resultsFolder, "plans/2")), true);
  assert.equal(readJson(path.join(chain.resultsFolder, MODEL_FILE)).decisions.stops.length, 0);
  assert.match(later.stdout, /^held items of committed groups: 1$/m);
  assert.match(later.stdout, /^group\t2\tcommitted\tfix-changes-the-model\tJobInvoicing#total\t/m);
});

test("should take the held items into the last plan of the plan chain", () => {
  // given
  const selfCheck = [createSelfCheckGroup(2, "JobInvoicing#total", "the method is public and has 1 caller")];
  const chain = createPlanChainAfter(1, [], selfCheck);

  // when
  const started = runStartPlan(chain, ["--last"]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.deepEqual(readJson(path.join(chain.resultsFolder, MODEL_FILE)).decisions.stops.map(stop => [stop.group, stop.at, stop.committed, stop.plan]), [[2, "JobInvoicing#total", true, 1]]);
  assert.equal(readResultOf(started).plan, 2);
});

test("should hold no last plan where no item is held", () => {
  // given
  const chain = createPlanChainAfter(1, []);

  // when
  const started = runStartPlan(chain, ["--last"]);

  // then
  assert.equal(started.status, 3, started.stdout + started.stderr);
  assert.match(started.stdout.split("\n")[0], /^held: no item is held/);
  assert.match(started.stdout, /^held items of committed groups: 0$/m);
  assert.equal(fs.existsSync(path.join(chain.resultsFolder, "plans/2")), false);
});

test("should keep an item that an earlier start recorded out of the held list", () => {
  // given
  const selfCheck = [createSelfCheckGroup(2, "JobInvoicing#total", "the method is public and has 1 caller")];
  const chain = createPlanChainAfter(1, [], selfCheck);
  const first = runStartPlan(chain, ["--last"]);

  // when
  const second = runStartPlan(chain);

  // then
  assert.equal(first.status, 0, first.stdout + first.stderr);
  assert.doesNotMatch(second.stdout, /held items/);
});

const readRecordedAnswers = chain => readJson(path.join(chain.resultsFolder, MODEL_FILE)).decisions.stops.filter(stop => stop.committed);

test("should read a listed item and a collected answer as 1 item where their says differ only in whitespace", () => {
  // given
  const chain = createPlanChainAfter(1, [], [createSelfCheckGroup(2, "JobInvoicing#total", "the method is public and has 1 caller")]);
  const stopPath = writeTheStopList([STOPPED_GROUP, createCommittedItem(2, "JobInvoicing#total", " the method is  public and has 1\ncaller ")]);

  // when
  const started = runStartPlan(chain, ["--stop", stopPath]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.doesNotMatch(started.stdout, /possibly the same finding|collected:/);
  assert.equal(readRecordedAnswers(chain).length, 1);
});

test("should keep both and print a line where 1 listed item and 1 collected answer stand at 1 place and their says differ", () => {
  // given
  const chain = createPlanChainAfter(1, [], [createSelfCheckGroup(2, "JobInvoicing#total", "the method is public and has 1 caller")]);
  const stopPath = writeTheStopList([STOPPED_GROUP, createCommittedItem(2, "JobInvoicing#total", "total is public, 1 caller")]);

  // when
  const started = runStartPlan(chain, ["--stop", stopPath]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.match(started.stdout, /^possibly the same finding\tgroup\t2\tcollected: JobInvoicing#total\tlisted: JobInvoicing#total\t/m);
  assert.equal(readRecordedAnswers(chain).length, 2);
});

test("should keep both and print a line where 2 collected answers stand at 1 place and 1 listed item words one of them otherwise", () => {
  // given
  const twoAnswers = { group: 2, kept: [{ number: 1, displayName: "JobInvoicing#total" }, { number: 2, displayName: "JobInvoicing#total" }], needsModelChange: [createAnswer(1, "the method is public"), createAnswer(2, "the method reads 5 fields")] };
  const chain = createPlanChainAfter(1, [], [twoAnswers]);
  const stopPath = writeTheStopList([STOPPED_GROUP, createCommittedItem(2, "JobInvoicing#total", "total is public")]);

  // when
  const started = runStartPlan(chain, ["--stop", stopPath]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.equal(started.stdout.split("\n").filter(line => line.startsWith("possibly the same finding")).length, 2);
  assert.equal(readRecordedAnswers(chain).length, 3);
});

test("should keep both and print a line where the listed item names only the class of the collected answer", () => {
  // given
  const chain = createPlanChainAfter(1, [], [createSelfCheckGroup(2, "JobInvoicing#total", "the method is public and has 1 caller")]);
  const stopPath = writeTheStopList([STOPPED_GROUP, createCommittedItem(2, "JobInvoicing", "the invoicing class holds a public total")]);

  // when
  const started = runStartPlan(chain, ["--stop", stopPath]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.match(started.stdout, /^possibly the same finding\tgroup\t2\tcollected: JobInvoicing#total\tlisted: JobInvoicing\t/m);
  assert.equal(readRecordedAnswers(chain).length, 2);
});

const ITEM_OF_THE_PLAN_BEFORE = [createSelfCheckGroup(2, "JobInvoicing#total", "the method is public and has 1 caller")];

for (const words of [[], ["--autonomous"]]) {
  const mode = words.length ? "autonomous" : "normal";

  test(`should end with exit code 3 and the first line held in ${mode} mode where no group stopped and no --last is given`, () => {
    // given
    const chain = createPlanChainAfter(1, [], ITEM_OF_THE_PLAN_BEFORE);
    const stopPath = writeTheStopList([createCommittedItem(3, "RepairJob#close", "the name says close and the method also bills")]);

    // when
    const held = runStartPlan(chain, ["--stop", stopPath, ...words]);

    // then
    assert.equal(held.status, 3, held.stdout + held.stderr);
    assert.match(held.stdout.split("\n")[0], /^held: /);
    assert.equal(fs.existsSync(path.join(chain.resultsFolder, "plans/2")), false);
  });

  test(`should start the last plan under the cap in ${mode} mode`, () => {
    // given
    const chain = createPlanChainAfter(1, [], ITEM_OF_THE_PLAN_BEFORE);

    // when
    const started = runStartPlan(chain, ["--last", ...words]);

    // then
    assert.equal(started.status, 0, started.stdout + started.stderr);
    assert.equal(readResultOf(started).plan, 2);
  });

  test(`should hold the items with exit code 3 and write no outcome where --last meets the cap with committed items only in ${mode} mode`, () => {
    // given
    const chain = createPlanChainAfter(3, [1, 2], ITEM_OF_THE_PLAN_BEFORE);

    // when
    const held = runStartPlan(chain, ["--last", ...words]);

    // then
    assert.equal(held.status, 3, held.stdout + held.stderr);
    assert.match(held.stdout.split("\n")[0], /^held: plan cap reached/);
    assert.match(held.stdout, /^group\t2\tcommitted\tfix-changes-the-model\tJobInvoicing#total\t/m);
    assert.equal(fs.existsSync(path.join(chain.resultsFolder, "plans/4")), false);
  });

  test(`should write the outcome replan-cap only where a stopped group is open at the cap with --last in ${mode} mode`, () => {
    // given
    const chain = createPlanChainAfter(3, [1, 2], ITEM_OF_THE_PLAN_BEFORE);
    const stopPath = writeTheStopList([STOPPED_GROUP]);

    // when
    const refused = runStartPlan(chain, ["--last", "--stop", stopPath, ...words]);

    // then
    assert.equal(refused.status, words.length ? 1 : 2, refused.stdout + refused.stderr);
    assert.equal(fs.existsSync(path.join(chain.resultsFolder, "plans/4/outcome.json")), words.length > 0);
  });
}

const writeTheSelfCheckOfThePlan = (chain, plan, groups) => writeJson(path.join(chain.resultsFolder, "plans", String(plan), "self-check.json"), groups);

test("should take an item that plan 1 raised and no start took, at the start of plan 3, and list its plan", () => {
  // given
  const chain = createPlanChainAfter(2, [1]);
  writeTheSelfCheckOfThePlan(chain, 1, [createSelfCheckGroup(2, "JobInvoicing#total", "the method is public and has 1 caller")]);
  const stopPath = writeTheStopList([STOPPED_GROUP]);

  // when
  const started = runStartPlan(chain, ["--stop", stopPath]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.deepEqual(readRecordedAnswers(chain).map(stop => stop.at), ["JobInvoicing#total"]);
});

test("should list an item of the plan before a new plan chain with its plan, and take it into no plan", () => {
  // given
  const chain = createPlanChainAfter(1, []);
  writeTheSelfCheckOfThePlan(chain, 1, [createSelfCheckGroup(2, "JobInvoicing#total", "the method is public and has 1 caller")]);

  // when
  const started = runStartPlan(chain);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.match(started.stdout, /^group\t2\tcommitted\tfix-changes-the-model\tJobInvoicing#total\t.*\tfrom plan 1$/m);
  assert.equal(readRecordedAnswers(chain).length, 0);
});

test("should leave the answers of a group that stopped after its self-check to its own stop", () => {
  // given
  const chain = createPlanChainAfter(1, [], [createSelfCheckGroup(1, "RepairDesk#openJob", "the name claims less than the query gives")]);
  const stopPath = writeTheStopList([STOPPED_GROUP]);

  // when
  const started = runStartPlan(chain, ["--stop", stopPath]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.doesNotMatch(started.stdout, /collected:/);
  assert.equal(readRecordedAnswers(chain).length, 0);
});

test("should print held first, before a line about a possible duplicate", () => {
  // given
  const chain = createPlanChainAfter(1, [], ITEM_OF_THE_PLAN_BEFORE);
  const stopPath = writeTheStopList([createCommittedItem(2, "JobInvoicing#total", "total is public, 1 caller")]);

  // when
  const held = runStartPlan(chain, ["--stop", stopPath]);

  // then
  assert.equal(held.status, 3, held.stdout + held.stderr);
  assert.match(held.stdout.split("\n")[0], /^held: /);
  assert.match(held.stdout, /^possibly the same finding\t/m);
});

test("should add the answer of a stopped group that its stop lacks to the says of the stop, and add no answer that the says hold", () => {
  // given
  const twoAnswers = { group: 1, kept: [{ number: 1, displayName: "RepairDesk#openJob" }, { number: 2, displayName: "RepairDesk#closeJob" }], needsModelChange: [createAnswer(1, "the name claims less than the query gives"), createAnswer(2, "the method reads 5 fields")] };
  const chain = createPlanChainAfter(1, [], [twoAnswers]);
  const stopped = { ...STOPPED_GROUP, stop: { ...STOPPED_GROUP.stop, says: "the body is not decided; RepairDesk#openJob: the name claims less than the query gives" } };
  const stopPath = writeTheStopList([stopped]);

  // when
  const started = runStartPlan(chain, ["--stop", stopPath]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.equal(started.stdout.split("\n").filter(line => line.startsWith("self-check answer of the stopped group 1")).length, 1);
  const recorded = readJson(path.join(chain.resultsFolder, MODEL_FILE)).decisions.stops;
  assert.equal(recorded.length, 1);
  assert.equal(recorded[0].says, "the body is not decided; RepairDesk#openJob: the name claims less than the query gives; its self-check also raised RepairDesk#closeJob: the method reads 5 fields");
});

const readStops = chain => readJson(path.join(chain.resultsFolder, MODEL_FILE)).decisions.stops;

const getOutcomePath = (chain, plan) => path.join(chain.resultsFolder, "plans", String(plan), "outcome.json");

const endThePlanReady = (chain, plan) => writeJson(getOutcomePath(chain, plan), { plan, outcome: "ready", questions: [], stop: null });

const readEveryFileOf = folder => Object.fromEntries(fs.readdirSync(folder, { recursive: true, withFileTypes: true })
  .map(entry => [path.join(entry.parentPath, entry.name), entry.isFile() ? fs.readFileSync(path.join(entry.parentPath, entry.name), "utf8") : null]));

const commitANote = chain => {
  fs.writeFileSync(path.join(chain.repositoryRoot, "NOTES.md"), "a note\n");
  runGit(chain.repositoryRoot, ["add", "-A"]);
  runGit(chain.repositoryRoot, ["commit", "-q", "-m", "write NOTES.md"]);
};

const readHeadOf = chain => runGit(chain.repositoryRoot, ["rev-parse", "HEAD"]).stdout.trim();

test("should leave every file as it was and still take the held item afterwards when the decided list cannot be read", () => {
  // given
  const chain = createPlanChainAfter(1, [], ITEM_OF_THE_PLAN_BEFORE);
  const filesBefore = readEveryFileOf(chain.resultsFolder);

  // when
  const failed = runStartPlan(chain, ["--last", "--decided", path.join(chain.resultsFolder, "no-such-list.json")]);
  const filesAfterTheFailure = readEveryFileOf(chain.resultsFolder);
  const started = runStartPlan(chain, ["--last"]);

  // then
  assert.equal(failed.status, 2, failed.stdout + failed.stderr);
  assert.deepEqual(filesAfterTheFailure, filesBefore);
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.deepEqual(readRecordedAnswers(chain).map(stop => stop.at), ["JobInvoicing#total"]);
});

for (const decidedText of ["{ \"number\": ", ""]) {
  test(`should start no plan when the decided list is the malformed text ${JSON.stringify(decidedText)}`, () => {
    // given
    const chain = createPlanChainAfter(1, [], ITEM_OF_THE_PLAN_BEFORE);
    const decidedPath = path.join(createTemporaryFolder("design-cap-decided-"), "decided.json");
    fs.writeFileSync(decidedPath, decidedText);

    // when
    const failed = runStartPlan(chain, ["--last", "--decided", decidedPath]);

    // then
    assert.equal(failed.status, 2, failed.stdout + failed.stderr);
    assert.match(failed.stderr, /^decided: cannot read /m);
    assert.equal(fs.existsSync(path.join(chain.resultsFolder, "plans/2")), false);
  });
}

test("should leave an older results folder without a plans folder when the start fails", () => {
  // given
  const chain = createPlanChainAfter(0, []);
  const filesBefore = readEveryFileOf(chain.resultsFolder);

  // when
  const failed = runStartPlan(chain, ["--base", "no-such-branch"]);

  // then
  assert.equal(failed.status, 2, failed.stdout + failed.stderr);
  assert.deepEqual(readEveryFileOf(chain.resultsFolder), filesBefore);
});

test("should put the model back when the folder of the plan cannot be written", { skip: process.getuid?.() === 0 }, () => {
  // given
  const chain = createPlanChainAfter(1, [], ITEM_OF_THE_PLAN_BEFORE);
  const filesBefore = readEveryFileOf(chain.resultsFolder);
  const plansFolder = path.join(chain.resultsFolder, "plans");
  fs.chmodSync(plansFolder, 0o555);

  // when
  const failed = runStartPlan(chain, ["--last"]);
  fs.chmodSync(plansFolder, 0o755);

  // then
  assert.equal(failed.status, 2, failed.stdout + failed.stderr);
  assert.match(failed.stderr, /^start: /m);
  assert.deepEqual(readEveryFileOf(chain.resultsFolder), filesBefore);
});

for (const [given, createWords] of [["a stopped group", () => ["--stop", writeTheStopList([STOPPED_GROUP])]], ["--last", () => ["--last"]]]) {
  test(`should give the plan number again and take the held item after an autonomous start with ${given} ended at the missing base`, () => {
    // given
    const chain = createPlanChainAfter(1, [], ITEM_OF_THE_PLAN_BEFORE);
    const words = [...createWords(), "--autonomous"];

    // when
    const ended = runStartPlan(chain, [...words, "--base", "no-such-branch"]);
    const stopsAfterTheEnd = readStops(chain);
    const started = runStartPlan(chain, [...words, "--base", readHeadOf(chain)]);

    // then
    assert.equal(ended.status, 1, ended.stdout + ended.stderr);
    assert.deepEqual(stopsAfterTheEnd, []);
    assert.equal(started.status, 0, started.stdout + started.stderr);
    assert.equal(readResultOf(started).plan, 2);
    assert.deepEqual(readRecordedAnswers(chain).map(stop => [stop.at, stop.plan]), [["JobInvoicing#total", 1]]);
    assert.equal(fs.existsSync(getOutcomePath(chain, 2)), false);
  });
}

test("should clear the outcome of the cap and record the stop once when a higher plan cap starts the plan and a second start follows", () => {
  // given
  const chain = createPlanChainAfter(3, [1, 2], ITEM_OF_THE_PLAN_BEFORE);
  const stopPath = writeTheStopList([STOPPED_GROUP]);

  // when
  const ended = runStartPlan(chain, ["--stop", stopPath, "--autonomous"]);
  const started = runStartPlan(chain, ["--stop", stopPath, "--plan-cap", "4"]);
  const hasAnOutcome = fs.existsSync(getOutcomePath(chain, 4));
  const startedAgain = runStartPlan(chain, ["--stop", stopPath]);

  // then
  assert.deepEqual([ended.status, started.status, startedAgain.status], [1, 0, 0], startedAgain.stdout + startedAgain.stderr);
  assert.equal(hasAnOutcome, false);
  assert.equal(readResultOf(startedAgain).plan, 4);
  assert.deepEqual(readStops(chain).filter(stop => stop.plan === 3).map(stop => stop.at), ["RepairDesk", "JobInvoicing#total"]);
});

test("should keep the plan in progress running when a second start in autonomous mode names a missing base", () => {
  // given
  const chain = createPlanChainAfter(1, [], ITEM_OF_THE_PLAN_BEFORE);
  const started = runStartPlan(chain, ["--last", "--autonomous"]);

  // when
  const failed = runStartPlan(chain, ["--last", "--autonomous", "--base", "no-such-branch"]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.equal(failed.status, 2, failed.stdout + failed.stderr);
  assert.match(failed.stderr, /plan 2 stays in progress/);
  assert.equal(fs.existsSync(getOutcomePath(chain, 2)), false);
});

test("should take the held item into the plan in progress when its first start asked for no answers", () => {
  // given
  const chain = createPlanChainAfter(1, [], ITEM_OF_THE_PLAN_BEFORE);
  const first = runStartPlan(chain);

  // when
  const second = runStartPlan(chain, ["--last"]);

  // then
  assert.equal(first.status, 0, first.stdout + first.stderr);
  assert.equal(second.status, 0, second.stdout + second.stderr);
  assert.equal(readRecordedAnswers(chain).length, 1);
});

test("should add both answers to the stop when 2 methods of the stopped group have the same says", () => {
  // given
  const twoMethods = { group: 1, kept: [{ number: 1, displayName: "RepairDesk#openJob" }, { number: 2, displayName: "RepairDesk#closeJob" }], needsModelChange: [createAnswer(1, "the method is public and has 1 caller"), createAnswer(2, "the method is public and has 1 caller")] };
  const chain = createPlanChainAfter(1, [], [twoMethods]);

  // when
  const started = runStartPlan(chain, ["--stop", writeTheStopList([STOPPED_GROUP])]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.match(readStops(chain)[0].says, /RepairDesk#openJob: the method is public and has 1 caller; its self-check also raised RepairDesk#closeJob: the method is public and has 1 caller$/);
});

test("should add the answer when the stop names only a longer method and longer words", () => {
  // given
  const chain = createPlanChainAfter(1, [], [createSelfCheckGroup(1, "RepairDesk#open", "the method is public")]);
  const stopped = { ...STOPPED_GROUP, stop: { ...STOPPED_GROUP.stop, says: "RepairDesk#openJob: the method is public and has 1 caller" } };

  // when
  const started = runStartPlan(chain, ["--stop", writeTheStopList([stopped])]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.match(readStops(chain)[0].says, /also raised RepairDesk#open: the method is public$/);
});

test("should take 1 item when the self-checks of 2 plans raise the same finding", () => {
  // given
  const chain = createPlanChainAfter(2, [1], ITEM_OF_THE_PLAN_BEFORE);
  writeTheSelfCheckOfThePlan(chain, 1, ITEM_OF_THE_PLAN_BEFORE);

  // when
  const started = runStartPlan(chain, ["--last"]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.equal(readRecordedAnswers(chain).length, 1);
});

test("should start the plan in autonomous mode when a later finding stands on the same method of a committed group", () => {
  // given
  const chain = createPlanChainAfter(1, [], ITEM_OF_THE_PLAN_BEFORE);
  const first = runStartPlan(chain, ["--last", "--autonomous"]);
  endThePlanReady(chain, 2);
  writeTheSelfCheckOfThePlan(chain, 2, [createSelfCheckGroup(2, "JobInvoicing#total", "the method reads 5 fields")]);

  // when
  const second = runStartPlan(chain, ["--last", "--autonomous"]);

  // then
  assert.equal(first.status, 0, first.stdout + first.stderr);
  assert.equal(second.status, 0, second.stdout + second.stderr);
  assert.doesNotMatch(second.stdout, /second stop/);
  assert.equal(fs.existsSync(getOutcomePath(chain, 3)), false);
  assert.deepEqual(readRecordedAnswers(chain).map(stop => [stop.says, stop.plan]), [["the method is public and has 1 caller", 1], ["the method reads 5 fields", 2]]);
});

test("should keep the held item for the next start when a second stop of a writer ends the autonomous run", () => {
  // given
  const chain = createPlanChainAfter(2, [1], ITEM_OF_THE_PLAN_BEFORE);
  const stopPath = writeTheStopList([STOPPED_GROUP]);

  // when
  const ended = runStartPlan(chain, ["--stop", stopPath, "--autonomous"]);
  const stopsAfterTheEnd = readStops(chain);
  const started = runStartPlan(chain, ["--stop", stopPath]);

  // then
  assert.equal(ended.status, 1, ended.stdout + ended.stderr);
  assert.match(ended.stdout, /^second stop\tRepairDesk\tplans 1 and 2\t/m);
  assert.equal(stopsAfterTheEnd.length, 1);
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.equal(readResultOf(started).plan, 3);
  assert.equal(readRecordedAnswers(chain).length, 1);
});

const planTheGroups = (chain, plan, groups) => fs.writeFileSync(path.join(chain.resultsFolder, "plans", String(plan), "migration.workflow.js"), `return ${JSON.stringify({ groups: groups.map(group => ({ group, dependsOn: [] })) })}\n`);

const createChainWithTheStopOfPlan1 = () => {
  const chain = createPlanChainAfter(2, []);
  const modelPath = path.join(chain.resultsFolder, MODEL_FILE);
  const model = readJson(modelPath);
  model.decisions.stops = [{ ...STOPPED_GROUP.stop, plan: 1, group: 1 }];
  writeJson(modelPath, model);
  planTheGroups(chain, 2, [1, 2]);
  return { chain, stopPath: writeTheStopList([STOPPED_GROUP]) };
};

test("should plan every group of the plan before again when its writers never ran and the session passes the old stop again", () => {
  // given
  const { chain, stopPath } = createChainWithTheStopOfPlan1();

  // when
  const started = runStartPlan(chain, ["--stop", stopPath, "--autonomous"]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.match(started.stdout, /^not tried again\tRepairDesk\tno writer of plan 2 ran, so this is no second stop$/m);
  assert.equal(readResultOf(started).secondStops, 0);
  const startedModel = new DesignModel(readJson(path.join(chain.resultsFolder, MODEL_FILE)));
  assert.deepEqual(listUnfinishedGroupsOfThePlanBefore(startedModel, chain.resultsFolder, 3), [1, 2]);
});

test("should end the autonomous run at a second stop when the stop list of the plan before holds the same stop", () => {
  // given
  const { chain, stopPath } = createChainWithTheStopOfPlan1();
  fs.copyFileSync(stopPath, path.join(chain.resultsFolder, "plans/2/stops.json"));

  // when
  const ended = runStartPlan(chain, ["--stop", stopPath, "--autonomous"]);

  // then
  assert.equal(ended.status, 1, ended.stdout + ended.stderr);
  assert.match(ended.stdout, /^second stop\tRepairDesk\tplans 1 and 2\t/m);
});

const MALFORMED_SELF_CHECKS = {
  "text that is no JSON": "[{",
  "an object in place of the list": JSON.stringify({ groups: [] }),
  "a group with no number": JSON.stringify([{ kept: [], needsModelChange: [] }]),
  "an answer with no says": JSON.stringify([{ group: 2, kept: [{ number: 1, displayName: "JobInvoicing#total" }], needsModelChange: [{ number: 1 }] }]),
  "an answer that names no place": JSON.stringify([{ group: 2, kept: [], needsModelChange: [{ number: 1, says: "the method is public" }] }]),
};

for (const [form, selfCheckText] of Object.entries(MALFORMED_SELF_CHECKS)) {
  test(`should exit with 2 and name the file when self-check.json holds ${form}`, () => {
    // given
    const chain = createPlanChainAfter(1, []);
    const selfCheckPath = path.join(chain.resultsFolder, "plans/1/self-check.json");
    fs.writeFileSync(selfCheckPath, selfCheckText);

    // when
    const failed = runStartPlan(chain, ["--stop", writeTheStopList([STOPPED_GROUP]), "--autonomous"]);

    // then
    assert.equal(failed.status, 2, failed.stdout + failed.stderr);
    assert.ok(failed.stderr.startsWith(`self-check: ${selfCheckPath} `), failed.stderr);
    assert.equal(fs.existsSync(path.join(chain.resultsFolder, "plans/2")), false);
  });
}

test("should exit with 2 when the outcome of the plan before is malformed", () => {
  // given
  const chain = createPlanChainAfter(1, []);
  fs.writeFileSync(getOutcomePath(chain, 1), "{");

  // when
  const failed = runStartPlan(chain);

  // then
  assert.equal(failed.status, 2, failed.stdout + failed.stderr);
  assert.match(failed.stderr, /^start: .*outcome\.json/m);
});

test("should list the held item when a new change starts on another base", () => {
  // given
  const chain = createPlanChainAfter(1, [], ITEM_OF_THE_PLAN_BEFORE);
  commitANote(chain);

  // when
  const started = runStartPlan(chain);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.match(started.stdout, /^group\t2\tcommitted\tfix-changes-the-model\tJobInvoicing#total\t.*\tfrom plan 1$/m);
});

test("should start the last plan again when the model holds the item and the start before was cut off before it wrote the plan folder", () => {
  // given
  const chain = createPlanChainAfter(1, [], ITEM_OF_THE_PLAN_BEFORE);
  const cutOff = runStartPlan(chain, ["--last"]);
  fs.rmSync(path.join(chain.resultsFolder, "plans/2"), { recursive: true });

  // when
  const started = runStartPlan(chain, ["--last"]);

  // then
  assert.equal(cutOff.status, 0, cutOff.stdout + cutOff.stderr);
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.equal(readResultOf(started).plan, 2);
  assert.equal(readRecordedAnswers(chain).length, 1);
});


const createRecordedStopsOfThePlans = plans => plans.map(plan => createStopOf(plan, 1, "RepairDesk"));

test("should leave a plan whose writers never ran out of the row, so the fifth plan starts after a dead plan 3", () => {
  // given
  const chain = createPlanChainAfter(4, [1, 2, 3]);
  const modelPath = path.join(chain.resultsFolder, MODEL_FILE);
  const model = readJson(modelPath);
  model.decisions.stops = createRecordedStopsOfThePlans([2, 3]);
  writeJson(modelPath, model);
  for (const plan of [2, 4]) fs.mkdirSync(path.join(chain.resultsFolder, "plans", String(plan), "self-check"), { recursive: true });
  const stopPath = writeTheStopList([STOPPED_GROUP]);

  // when
  const started = runStartPlan(chain, ["--stop", stopPath]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.equal(readResultOf(started).plan, 5);
});

test("should count the plan whose writers never ran where the plan before it ran no writer either", () => {
  // given
  const earlierStops = createRecordedStopsOfThePlans([2, 3, 4, 5]);
  const hasAWriterRun = countedPlan => countedPlan === 2;

  // when
  const consecutivePlanCount = countConsecutivePlans(earlierStops, 6, hasAWriterRun);

  // then
  assert.equal(consecutivePlanCount, 4);
});

test("should count 3 where plan 3 ran no writer and the plans 2 and 4 did", () => {
  // given
  const earlierStops = createRecordedStopsOfThePlans([2, 3, 4]);
  const hasAWriterRun = countedPlan => countedPlan !== 3;

  // when
  const consecutivePlanCount = countConsecutivePlans(earlierStops, 5, hasAWriterRun);

  // then
  assert.equal(consecutivePlanCount, 3);
});

// The recorded stops of plans 2, 3 and 4, where plan 3 records the stops of plan 2 again, and group 3 stands stopped in plan 4.
const RECORDED_STOPS_OF_PLANS_2_TO_4 = [2, 3, 4].map(plan => createStopOf(plan, 3, "ReleaseDesk"));

const COMMITTED_GROUPS_OF_PLAN = new Map([[2, [1, 2]], [4, [1]], [5, [3, 4]]]);

const countPlansAtPlan6 = committedGroupsOfPlan => countConsecutivePlans(
  RECORDED_STOPS_OF_PLANS_2_TO_4,
  6,
  plan => plan !== 3,
  plan => isAPlanThatCommittedAStoppedGroup(RECORDED_STOPS_OF_PLANS_2_TO_4, plan, committedGroupsOfPlan.get(plan) ?? []),
);

test("should start a new plan chain at the plan that commits a group that was stopped in the plan before", () => {
  // when
  const count = countPlansAtPlan6(COMMITTED_GROUPS_OF_PLAN);

  // then
  assert.equal(count, 2);
});

test("should keep counting where a plan commits only other groups, such as the held items of a committed group", () => {
  // given
  const committedGroupsOfPlan = new Map([...COMMITTED_GROUPS_OF_PLAN, [5, [1, 4]]]);

  // when
  const count = countPlansAtPlan6(committedGroupsOfPlan);

  // then
  assert.equal(count, 4);
});

test("should keep counting 3 plans in a row that commit no stopped group", () => {
  // when
  const count = countConsecutivePlans([createStopOf(1, 3, "ReleaseDesk"), createStopOf(2, 3, "ReleaseDesk"), createStopOf(3, 3, "ReleaseDesk")], 4, () => true, () => false);

  // then
  assert.equal(count, 4);
});
