import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ASK_SCRIPTS_FOLDER } from "./planFixture.mjs";
import { runTheReview } from "./commandLineFixture.mjs";
import { createCheckoutFolder, createRunFolder, writeFactsOfADocumentRun } from "./resultsFixture.mjs";

const { readRunPlan } = await import(path.join(ASK_SCRIPTS_FOLDER, "../cli/RunPlan.mjs"));

const STEP_ALONE = Object.freeze({ checkId: "PF/misleadingName", stepName: "whatTheNamePredicts" });

function writeFormerPlan(runFolder, choices) {
  const plan = { version: 1, planHash: "shop", filter: { checkIds: [], idPrefixes: [] }, pairs: [], unsent: [], ...choices };
  fs.writeFileSync(path.join(runFolder, "plan.json"), JSON.stringify(plan));
}

function createRunFolderOfAStepAlone() {
  const { runFolder } = createRunFolder(createCheckoutFolder());
  writeFactsOfADocumentRun(runFolder);
  writeFormerPlan(runFolder, { only: STEP_ALONE });
  fs.writeFileSync(path.join(runFolder, "coverage.json"), "{}");
  fs.writeFileSync(path.join(runFolder, "coverage.md"), "");
  fs.mkdirSync(path.join(runFolder, "answers"));
  fs.writeFileSync(path.join(runFolder, "answers", "shop.json"), JSON.stringify({ origin: "model" }));
  return runFolder;
}

for (const [condition, choices, command] of [
  ["the former plan has no filter", {}, "run plan again"],
  [
    "the former plan has a filter and a checks folder",
    { filter: { checkIds: ["PF", "UP"], idPrefixes: ["design:/checkout"] }, checksFolder: "/shop/checks" },
    "run plan again with --checks PF,UP --under design:/checkout --checks-folder /shop/checks",
  ],
]) {
  test(`should name the command that plans the same run when ${condition}`, () => {
    // given
    const { runFolder } = createRunFolder(createCheckoutFolder());
    writeFormerPlan(runFolder, choices);

    // when
    const read = () => readRunPlan(runFolder);

    // then
    assert.throws(read, error => error.message.endsWith(`reads only the version 2; ${command}`));
  });
}

const NEW_RUN_FOLDER = /its answers cannot be taken over; start a new run folder, and run extract --by-failure and plan --only PF\/misleadingName\/whatTheNamePredicts there/;

test("should send a former run of a step alone to a new run folder when its plan is read", () => {
  // given
  const runFolder = createRunFolderOfAStepAlone();

  // when
  const read = () => readRunPlan(runFolder);

  // then
  assert.throws(read, NEW_RUN_FOLDER);
});

test("should send a former run of a step alone to a new run folder when the step is planned again", async () => {
  // given
  const runFolder = createRunFolderOfAStepAlone();

  // when
  const { exitCode, errorLines } = await runTheReview(["plan", "--run", runFolder, "--only", `${STEP_ALONE.checkId}/${STEP_ALONE.stepName}`], runFolder);

  // then
  assert.equal(exitCode, 1);
  assert.match(errorLines.join("\n"), NEW_RUN_FOLDER);
});

test("should send a run folder of the former skill to a new run folder when a later command gets it", async () => {
  // given
  const { runFolder } = createRunFolder(createCheckoutFolder());
  writeFormerPlan(runFolder, { version: 2 });

  // when
  const { exitCode, errorLines } = await runTheReview(["next", "--run", runFolder], runFolder);

  // then
  assert.equal(exitCode, 1);
  assert.match(errorLines.join("\n"), /earlier version of the plugin laminar started.*start the review again with a new run folder/);
});
