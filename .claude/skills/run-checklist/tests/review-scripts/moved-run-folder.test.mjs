import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { runReviewCommand } from "./answered-review-fixture.mjs";
import { ARCHIVE, ARCHIVE_OF_FOLDERS } from "./archive-fixture.mjs";
import { askEveryStage, createLeastValue, runCommand } from "./asked-stages-fixture.mjs";
import { removeScratchRepositories, scratchChange } from "./scratch-change.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

test.after(removeScratchRepositories);

async function finishAReview() {
  const { repository } = scratchChange({ "README.md": ["# Archive"] }, { [ARCHIVE]: ARCHIVE_OF_FOLDERS });
  const run = path.join(createTemporaryFolder("moved-run-"), "run");
  await runCommand(["extract", "--run", run, "--repo", repository, "--files", ARCHIVE], repository);
  await runCommand(["plan", "--run", run], repository);
  await askEveryStage(run, repository, ({ schema }) => createLeastValue(schema));
  await runCommand(["results", "--run", run], repository);
  return { repository, run };
}

const readEveryFile = folder => Object.fromEntries(fs.readdirSync(folder, { recursive: true }).sort()
  .filter(name => fs.statSync(path.join(folder, name)).isFile())
  .map(name => [name, fs.readFileSync(path.join(folder, name), "utf8")]));

for (const command of ["plan", "next", "results"]) {
  test(`should stop ${command} on a copy of a finished run, name the folder that holds its answers, and leave every file as it was`, async () => {
    // given
    const { repository, run } = await finishAReview();
    const copy = `${run}-copy`;
    fs.cpSync(run, copy, { recursive: true });
    const filesBefore = readEveryFile(copy);

    // when
    const { exitCode, errorLines } = await runReviewCommand([command, "--run", copy], repository);

    // then
    assert.equal(exitCode, 1);
    assert.ok(errorLines.join("\n").startsWith(`${command}: the run folder ${copy} is a copy, or it was moved: `), errorLines.join("\n"));
    assert.ok(errorLines.join("\n").includes(`were asked in ${run}, `));
    assert.deepEqual(readEveryFile(copy), filesBefore);
  });
}

test("should write the report again when a moved run folder stands at its first path again", async () => {
  // given
  const { repository, run } = await finishAReview();
  const report = fs.readFileSync(path.join(run, "review.md"), "utf8");
  fs.renameSync(run, `${run}-away`);
  fs.renameSync(`${run}-away`, run);

  // when
  const { exitCode, errorLines } = await runReviewCommand(["results", "--run", run], repository);

  // then
  assert.equal(exitCode, 0, errorLines.join("\n"));
  assert.equal(fs.readFileSync(path.join(run, "review.md"), "utf8"), report);
});
