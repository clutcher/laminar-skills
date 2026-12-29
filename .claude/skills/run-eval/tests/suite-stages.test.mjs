import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createTemporaryFolder } from "../../run-checklist/tests/review-scripts/temporary-folders.mjs";
import { listCallsWithNoAnswer } from "../scripts/headless/CallsWithNoAnswer.mjs";
import { SharedStage } from "../scripts/headless/SharedStage.mjs";
import { answerWithNoFinding, finishTheBatch, runSuiteScript } from "./fixtures/standInModelOfTheSuite.mjs";

// The first screen call of each case asks about several abstractions at once.
const CASES_WITH_A_JOINED_SCREEN_CALL = ["caller-guard-before-the-premium-check", "product-review-split-into-cases-by-its-reply"];

const readJson = (...names) => JSON.parse(fs.readFileSync(path.join(...names), "utf8"));

function prepareTheSuite() {
  const workspace = createTemporaryFolder("suite-stages-");
  const folders = { suite: path.join(workspace, "gate", "stages"), suitesFolder: path.join(workspace, "suites") };
  const prepared = runSuiteScript("suite-prepare.mjs", folders.suite, folders.suitesFolder, ["--cases", CASES_WITH_A_JOINED_SCREEN_CALL.join(",")]);
  assert.equal(prepared.status, 0, prepared.stderr);
  return folders;
}

let folders;
let askedLabels;

before(async () => {
  folders = prepareTheSuite();
  askedLabels = await finishTheBatch(1, folders);
});

test("should ask each call of each stage when a call asks about several abstractions at once", () => {
  const [runFolders] = readJson(folders.suite, "batches.json");

  assert.equal(runFolders.length, CASES_WITH_A_JOINED_SCREEN_CALL.length);
  assert.ok(askedLabels.some(label => / and \d+ more$/.test(label)), askedLabels.join(", "));
  for (const runFolder of runFolders) {
    assert.equal(readJson(runFolder, "plan.json").openStage, undefined);
    assert.deepEqual(listCallsWithNoAnswer(runFolder), []);
    assert.ok(fs.existsSync(path.join(runFolder, "review.md")));
  }
});

test("should stop with the run and its stage when a stage is open and none of its calls can be sent", () => {
  // given
  const sharedFolder = createTemporaryFolder("suite-stages-shared-");
  const runFolder = path.join(sharedFolder, "run");
  fs.mkdirSync(path.join(runFolder, "stages"), { recursive: true });
  fs.writeFileSync(path.join(runFolder, "plan.json"), JSON.stringify({ openStage: { stage: 3, callHashes: ["lost"] } }));

  // when
  const open = () => SharedStage.create(sharedFolder, "runReview.mjs", [runFolder]).open();

  // then
  assert.throws(open, new RegExp(`${runFolder}.*stage 3`));
});

function gradeTheSuite({ suite, suitesFolder }) {
  const graded = runSuiteScript("suite-grade.mjs", suite, suitesFolder);
  assert.equal(graded.status, 0, graded.stderr);
  return readJson(suite, "grades.json").map(({ grade }) => grade);
}

test("should grade a case with dead calls as missing and ask only those calls again when the batch opens after 2 dead rounds", async () => {
  // given
  const foldersOfTheDead = prepareTheSuite();
  const dieOnEachPrevention = (message, options) => (options.agentType.endsWith("judge-correctness-prevention") ? null : answerWithNoFinding(message, options));
  await finishTheBatch(1, foldersOfTheDead, dieOnEachPrevention);
  await finishTheBatch(1, foldersOfTheDead, dieOnEachPrevention);
  const gradesOfTheDead = gradeTheSuite(foldersOfTheDead);
  const askedAgentTypes = [];

  // when
  await finishTheBatch(1, foldersOfTheDead, (message, options) => {
    askedAgentTypes.push(options.agentType);
    return answerWithNoFinding(message, options);
  });
  const grades = gradeTheSuite(foldersOfTheDead);

  // then
  assert.deepEqual(gradesOfTheDead, ["missing", "missing"]);
  assert.deepEqual([...new Set(askedAgentTypes)], ["laminar:review-judge-correctness-prevention"]);
  assert.equal(grades.includes("missing"), false);
});
