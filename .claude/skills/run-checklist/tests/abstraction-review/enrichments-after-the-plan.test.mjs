import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createPlace, createStatedText, GARDEN_SHOP_FOLDER, readGardenShopAbstractionsJson } from "./abstractionsFixture.mjs";
import { runTheReview } from "./commandLineFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const SENDS_THE_EVENT = createStatedText("the Order Service sends this event when the payment of an order is captured", createPlace(68, 68, "Events"));

const STARTS_TO_PACK = createStatedText("the warehouse starts to pack the order when it receives the event", createPlace(68, 68, "Events"));

const CHANGED_AFTER_THE_PLAN = "changed after the plan";

const createChecks = statedTexts => ({ enrichments: [{ name: "textsThatCheckARule", items: statedTexts.map(({ text, place }) => ({ role: "text", place, text })) }] });

const writeChecks = (folder, statedTexts) => fs.writeFileSync(path.join(folder, "enrichments.json"), JSON.stringify(createChecks(statedTexts)));

function changeTheCheck(runFolder) {
  const enrichmentsPath = path.join(runFolder, "enrichments.json");
  fs.writeFileSync(enrichmentsPath, fs.readFileSync(enrichmentsPath, "utf8").replace(SENDS_THE_EVENT.text, STARTS_TO_PACK.text));
}

async function runTheReviewToItsEnd(argv, workingFolder) {
  const ended = await runTheReview(argv, workingFolder);
  assert.equal(ended.exitCode, 0, ended.errorLines.join("\n"));
  return ended.lines.join("\n");
}

async function createPlannedRun() {
  const givenFolder = createTemporaryFolder("given-files-");
  const abstractionsPath = path.join(givenFolder, "abstractions.json");
  fs.writeFileSync(abstractionsPath, JSON.stringify({ ...readGardenShopAbstractionsJson(), sourceRoot: GARDEN_SHOP_FOLDER }));
  writeChecks(givenFolder, [SENDS_THE_EVENT]);
  const runFolder = path.join(createTemporaryFolder("planned-run-"), "run");
  const takeTheGivenFiles = () => runTheReviewToItsEnd(["extract", "--by-failure", "--abstractions", abstractionsPath, "--run", runFolder], givenFolder);
  const planTheRun = () => runTheReviewToItsEnd(["plan", "--run", runFolder], givenFolder);
  await takeTheGivenFiles();
  await planTheRun();
  return { givenFolder, runFolder, takeTheGivenFiles, planTheRun };
}

for (const command of ["next", "results"]) {
  test(`should stop ${command} when an enrichment changed after the plan`, async () => {
    // given
    const { givenFolder, runFolder } = await createPlannedRun();
    await runTheReviewToItsEnd(["next", "--run", runFolder, "--approved"], givenFolder);
    changeTheCheck(runFolder);

    // when
    const { exitCode, errorLines } = await runTheReview([command, "--run", runFolder], givenFolder);

    // then
    assert.notEqual(exitCode, 0);
    assert.ok(errorLines.join("\n").includes(CHANGED_AFTER_THE_PLAN), errorLines.join("\n"));
  });
}

test("should ask for a new approval when the run is planned again with a changed enrichment", async () => {
  // given
  const { givenFolder, runFolder, takeTheGivenFiles, planTheRun } = await createPlannedRun();
  await runTheReviewToItsEnd(["next", "--run", runFolder, "--approved"], givenFolder);
  writeChecks(givenFolder, [STARTS_TO_PACK]);
  await takeTheGivenFiles();
  await planTheRun();

  // when
  const { exitCode, errorLines } = await runTheReview(["next", "--run", runFolder], givenFolder);

  // then
  assert.notEqual(exitCode, 0);
  assert.ok(errorLines.join("\n").includes("--approved"), errorLines.join("\n"));
});

test("should stop a later command and name the enrichments file when the run folder holds none", async () => {
  // given
  const { givenFolder, runFolder } = await createPlannedRun();
  fs.rmSync(path.join(runFolder, "enrichments.json"));

  // when
  const { exitCode, errorLines } = await runTheReview(["plan", "--run", runFolder], givenFolder);

  // then
  assert.notEqual(exitCode, 0);
  assert.ok(errorLines.join("\n").includes(`the run folder ${runFolder} holds no enrichments.json`), errorLines.join("\n"));
});
