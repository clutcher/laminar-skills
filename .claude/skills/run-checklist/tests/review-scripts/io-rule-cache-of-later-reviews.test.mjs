import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { ARCHIVE, ARCHIVE_OF_FOLDERS } from "./archive-fixture.mjs";
import { askEveryStage, createLeastValue, runCommand } from "./asked-stages-fixture.mjs";
import { removeScratchRepositories, scratchChange } from "./scratch-change.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const formerCacheHome = process.env.XDG_CACHE_HOME;

test.beforeEach(() => {
  process.env.XDG_CACHE_HOME = createTemporaryFolder("io-rule-cache-");
});

test.after(() => {
  if (formerCacheHome === undefined) delete process.env.XDG_CACHE_HOME;
  else process.env.XDG_CACHE_HOME = formerCacheHome;
  removeScratchRepositories();
});

const MAKING_A_FOLDER_IS_IO = Object.freeze({ on: "node:fs", callee: ["mkdirSync"], answer: "io" });

const WRITING_A_FILE_IS_IO = Object.freeze({ on: "node:fs", callee: ["writeFileSync"], answer: "io" });

const isOfTheIoScreen = ({ agentType }) => agentType.endsWith("screen-io");

const isAboutTheOpenGroups = ({ message }) => message.includes("Groups to answer: ");

const createArchive = () => scratchChange({ "README.md": ["# Archive"] }, { [ARCHIVE]: ARCHIVE_OF_FOLDERS }).repository;

// Reviews the archive in a new run folder and gives how many calls of the I/O screen it sent.
async function countScreenCallsOfAReview(repository, { firstRules, secondRules }) {
  const run = path.join(createTemporaryFolder("io-rule-cache-run-"), "run");
  await runCommand(["extract", "--run", run, "--repo", repository, "--files", ARCHIVE], repository);
  await runCommand(["plan", "--run", run], repository);
  const sent = await askEveryStage(run, repository, call => {
    if (isOfTheIoScreen(call)) return { rules: isAboutTheOpenGroups(call) ? secondRules : firstRules };
    return call.agentType.endsWith("screen-presence") ? undefined : createLeastValue(call.schema);
  });
  return sent.filter(isOfTheIoScreen).length;
}

test("should ask the I/O screen again in a later review when both answers of the first review left a group open", async () => {
  // given
  const repository = createArchive();
  const answersThatLeaveAGroupOpen = { firstRules: [MAKING_A_FOLDER_IS_IO], secondRules: [MAKING_A_FOLDER_IS_IO] };

  // when
  const callsOfTheFirstReview = await countScreenCallsOfAReview(repository, answersThatLeaveAGroupOpen);
  const callsOfTheLaterReview = await countScreenCallsOfAReview(repository, answersThatLeaveAGroupOpen);

  // then
  assert.equal(callsOfTheFirstReview, 2);
  assert.equal(callsOfTheLaterReview, 2);
});

test("should ask no I/O screen in a later review when both answers of the first review together answer every group", async () => {
  // given
  const repository = createArchive();
  const answersThatCoverEveryGroup = { firstRules: [MAKING_A_FOLDER_IS_IO], secondRules: [WRITING_A_FILE_IS_IO] };

  // when
  const callsOfTheFirstReview = await countScreenCallsOfAReview(repository, answersThatCoverEveryGroup);
  const callsOfTheLaterReview = await countScreenCallsOfAReview(repository, answersThatCoverEveryGroup);

  // then
  assert.equal(callsOfTheFirstReview, 2);
  assert.equal(callsOfTheLaterReview, 0);
});
