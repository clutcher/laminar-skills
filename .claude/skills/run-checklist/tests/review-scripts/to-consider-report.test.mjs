import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createGroupOfEach, NO_CHANGE_KINDS, settleTheFindings } from "./settled-findings-fixture.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildReaderReport } = await import(path.join(scripts, "review/render/reports/ReaderReport.mjs"));
const { buildSarifReport } = await import(path.join(scripts, "review/render/reports/SarifReport.mjs"));
const { BOOK_FIXES } = await import("./book-fixes.mjs");

const RELEASE_PLANNER = "release/src/main/java/com/example/release/ReleasePlanner.java";

const COPY_QUESTION = "Must applications `release` and `customs` always give the same answer for the system to stay correct, or is the copy kept on purpose?";

const copyAcrossApplications = {
  checkId: "S1", file: RELEASE_PLANNER, line: 14, shownName: "ReleasePlanner#isHeldAtCustoms", scale: "method",
  summary: "The customs hold rule lives in the release service and in the customs service.",
  confidence: "high", consider: COPY_QUESTION, inChange: true,
};

const nameThatMispredicts = {
  checkId: "S2", file: RELEASE_PLANNER, line: 30, shownName: "ReleasePlanner#canRelease", scale: "method",
  summary: "The name asks a question while the method releases the order.",
  confidence: "moderate", whatWouldConfirm: "whether a caller reads the answer", inChange: true,
};

const readerReportOf = settled => buildReaderReport({ banner: "**Run**", changeSummary: "The change created class `ReleasePlanner`. It changed no other abstraction, in 1 file.", settled, covered: [] });

test("should print a question to consider after the findings, with what was found, the book's fix if it is a defect and no confidence", () => {
  // given
  const settled = settleTheFindings(createGroupOfEach(copyAcrossApplications, nameThatMispredicts));

  // when
  const review = readerReportOf(settled);

  // then
  const [findings, toConsider] = review.split("## To consider\n\n");
  assert.match(findings, /^1\. Method `canRelease` in `ReleasePlanner`$/m);
  assert.ok(toConsider.startsWith([
    "2. Method `isHeldAtCustoms` in `ReleasePlanner`",
    `   - Incomplete Mental Model: ${COPY_QUESTION}`,
    "   - Found: The customs hold rule lives in the release service and in the customs service.",
    `   - Direction, if this is a defect: ${BOOK_FIXES.S1}`,
    "",
    "## Limits",
  ].join("\n")));
});

test("should never lower a question to consider, and drop it where the verifier rejects it with a fact", () => {
  // given
  const lowered = settleTheFindings(createGroupOfEach(copyAcrossApplications), { verdicts: [{ resultId: "F1", ruling: "lower", confidence: "low", whatWouldConfirm: "the caller" }] });
  const rejected = settleTheFindings(createGroupOfEach(copyAcrossApplications), { verdicts: [{ resultId: "F1", ruling: "reject", fact: "Line 14 reads the answer the customs service returns." }] });

  // when
  const kept = lowered.considered[0];

  // then
  assert.deepEqual([kept.loweredFrom, kept.consider, lowered.kept.length], ["", COPY_QUESTION, 0]);
  assert.deepEqual([rejected.considered.length, rejected.rejected.length], [0, 1]);
});

test("should give a question to consider the SARIF level note with no confidence, and a finding the level warning", () => {
  // given
  const settled = settleTheFindings(createGroupOfEach(copyAcrossApplications, nameThatMispredicts));

  // when
  const sarif = JSON.parse(buildSarifReport({ kept: settled.kept, considered: settled.considered, version: "0.0.0", changeKinds: NO_CHANGE_KINDS }));

  // then
  const [finding, consideration] = sarif.runs[0].results;
  assert.deepEqual([finding.level, finding.properties.confidence, finding.rank], ["warning", "moderate", 0.6]);
  assert.deepEqual([consideration.level, consideration.rank, consideration.properties.confidence, consideration.properties.to_consider], ["note", undefined, undefined, true]);
  assert.equal(consideration.message.text, `Incomplete Mental Model: ${COPY_QUESTION}`);
});

test("should mark in SARIF whether a finding and a question to consider stand in test code", () => {
  // given
  const nameThatMispredictsInATest = { ...nameThatMispredicts, file: "release/src/test/java/com/example/release/ReleasePlannerTest.java", isTest: true };
  const settled = settleTheFindings(createGroupOfEach(copyAcrossApplications, nameThatMispredictsInATest));

  // when
  const sarif = JSON.parse(buildSarifReport({ kept: settled.kept, considered: settled.considered, version: "0.0.0", changeKinds: NO_CHANGE_KINDS }));

  // then
  const [finding, consideration] = sarif.runs[0].results;
  assert.deepEqual([finding.properties.test_code, consideration.properties.test_code], [true, false]);
});
