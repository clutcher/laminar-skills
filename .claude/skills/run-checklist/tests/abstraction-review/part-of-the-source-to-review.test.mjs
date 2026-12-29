import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { runTheReview } from "./commandLineFixture.mjs";
import { createCheckoutFolder } from "./resultsFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const EXIT_CODE_OF_A_STOP = 1;

const EXIT_CODE_OF_A_USAGE_ERROR = 2;

const createScratchFolder = () => createTemporaryFolder("part-to-review-");

async function createRunOfTheCheckout() {
  const { abstractionsFile, documentLines } = createCheckoutFolder();
  const sourceFolder = createScratchFolder();
  fs.writeFileSync(path.join(sourceFolder, "document.md"), documentLines.join("\n"));
  const abstractionsPath = path.join(createScratchFolder(), "checkout.json");
  fs.writeFileSync(abstractionsPath, JSON.stringify({ ...abstractionsFile, sources: [{ path: "document.md", lineCount: documentLines.length }] }));
  const runFolder = path.join(createScratchFolder(), "run");
  await runTheReview(["extract", "--by-failure", "--abstractions", abstractionsPath, "--run", runFolder], sourceFolder);
  return runFolder;
}

const planWith = (runFolder, ...options) => runTheReview(["plan", "--run", runFolder, ...options], createScratchFolder());

test("should stop, name the unknown id and list ids of the run when no abstraction stands under a given id", async () => {
  // given
  const runFolder = await createRunOfTheCheckout();

  // when
  const { exitCode, errorLines } = await planWith(runFolder, "--under", "design:/checkout,design:/chekout");

  // then
  assert.equal(exitCode, EXIT_CODE_OF_A_STOP);
  assert.ok(errorLines[0].includes("holds no abstraction under design:/chekout;"), errorLines[0]);
  assert.ok(errorLines[0].includes("design:/checkout"), errorLines[0]);
  assert.equal(fs.existsSync(path.join(runFolder, "plan.json")), false);
});

test("should plan when each given id keeps an abstraction", async () => {
  const { exitCode, errorLines } = await planWith(await createRunOfTheCheckout(), "--under", "design:/checkout");
  assert.equal(exitCode, 0, errorLines.join("\n"));
});

test("should refuse the option and never plan the whole source when the list of ids or checks is empty", async () => {
  const runFolder = await createRunOfTheCheckout();
  for (const option of ["--under", "--checks"]) {
    for (const given of ["", " , "]) {
      // when
      const { exitCode, errorLines } = await planWith(runFolder, option, given);

      // then
      assert.equal(exitCode, EXIT_CODE_OF_A_USAGE_ERROR, `${option} "${given}"`);
      assert.ok(errorLines[0].includes(`the option ${option} of plan needs a value`), errorLines[0]);
    }
  }
  assert.equal(fs.existsSync(path.join(runFolder, "plan.json")), false);
});
