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

async function planTheArchive() {
  const { repository } = scratchChange({ "README.md": ["# Archive"] }, { [ARCHIVE]: ARCHIVE_OF_FOLDERS });
  const run = path.join(createTemporaryFolder("early-results-"), "run");
  await runCommand(["extract", "--run", run, "--repo", repository, "--files", ARCHIVE], repository);
  await runCommand(["plan", "--run", run], repository);
  return { repository, run };
}

const askForTheResults = ({ repository, run }) => runReviewCommand(["results", "--run", run], repository);

const holdsAReport = ({ run }) => fs.existsSync(path.join(run, "review.md"));

test("should write no report of a plan that nobody approved, and name the command that asks its calls", async () => {
  // given
  const planned = await planTheArchive();

  // when
  const { exitCode, errorLines } = await askForTheResults(planned);

  // then
  assert.equal(exitCode, 1);
  assert.match(errorLines.join("\n"), /^results: the plan is not approved, and \d+ call\(s\) of it have no answer, .*next --approved/);
  assert.equal(holdsAReport(planned), false);
});

test("should write no report while a stage is open, and name the command that takes its return", async () => {
  // given
  const planned = await planTheArchive();
  await runCommand(["next", "--run", planned.run, "--approved"], planned.repository);

  // when
  const { exitCode, errorLines } = await askForTheResults(planned);

  // then
  assert.equal(exitCode, 1);
  assert.match(errorLines.join("\n"), /^results: the stage prepare is open, .*next --return/);
  assert.equal(holdsAReport(planned), false);
});

test("should write the report where every stage is done and some calls died, and count what they left open as failed", async () => {
  // given
  const planned = await planTheArchive();
  await askEveryStage(planned.run, planned.repository, ({ agentType, schema }) => (agentType.endsWith("judge-simplicity-method") ? null : createLeastValue(schema)));

  // when
  const { exitCode, lines } = await askForTheResults(planned);

  // then
  assert.equal(exitCode, 0);
  assert.match(lines[0], /, [1-9]\d* failed[ ,]/);
});

test("should write the report again after a new plan of a run whose calls all have their answer", async () => {
  // given
  const planned = await planTheArchive();
  await askEveryStage(planned.run, planned.repository, ({ schema }) => createLeastValue(schema));
  await runCommand(["plan", "--run", planned.run], planned.repository);

  // when
  const { exitCode, errorLines } = await askForTheResults(planned);

  // then
  assert.equal(exitCode, 0, errorLines.join("\n"));
});
