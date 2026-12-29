import test from "node:test";
import assert from "node:assert/strict";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { ARCHIVE, ARCHIVE_OF_FOLDERS } from "./archive-fixture.mjs";
import { planTheReviewOfTheRepository } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories, scratchChange } from "./scratch-change.mjs";

const IO_PATHS_JUDGE = "judge-performance-io-paths";

const EVERY_CALL_OF_FS_IS_IO = Object.freeze([{ on: "node:fs*", callee: ["mkdirSync", "writeFileSync"], answer: "io" }]);

const createLoopedFinding = ({ id }, summary, line) => ({
  judgeCallId: id,
  check: "P1",
  confidence: "moderate",
  summary,
  abstractionPlace: { file: ARCHIVE, line },
  evidence: [{ file: ARCHIVE, lines: [line] }],
});

test.after(removeScratchRepositories);

test("should ask about each of 2 end methods that the same loops reach, and give each answer to its own judge call", async () => {
  // given
  const { repository } = scratchChange({ "README.md": ["# Archive"] }, { [ARCHIVE]: ARCHIVE_OF_FOLDERS });
  const planned = planTheReviewOfTheRepository(repository, { source: { files: [ARCHIVE] } });
  const [folderCall, sheetCall] = planned.listJudgeCalls(IO_PATHS_JUDGE);

  // when
  const review = await answerTheReview(planned, {
    ioRules: EVERY_CALL_OF_FS_IS_IO,
    findings: [
      createLoopedFinding(folderCall, "Each sheet makes its folder alone.", 13),
      createLoopedFinding(sheetCall, "Each child is written alone.", 5),
    ],
  });

  // then
  const summariesByCall = review.findings.filter(({ judgeType }) => judgeType === IO_PATHS_JUDGE).map(({ judgeCallId, summary }) => [judgeCallId, summary]);
  assert.deepEqual(review.listFilesOf(IO_PATHS_JUDGE).map(text => /end method `(\w+)`/.exec(text)[1]).sort(), ["writeFolder", "writeSheet"]);
  assert.deepEqual(new Map(summariesByCall), new Map([[folderCall.id, "Each sheet makes its folder alone."], [sheetCall.id, "Each child is written alone."]]));
});
