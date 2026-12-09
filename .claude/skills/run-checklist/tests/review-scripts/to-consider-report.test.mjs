import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { SettledFindings } = await import(path.join(scripts, "review/render/verdicts/SettledFindings.mjs"));
const { buildReaderReport } = await import(path.join(scripts, "review/render/reports/ReaderReport.mjs"));
const { buildSarifReport } = await import(path.join(scripts, "review/render/reports/SarifReport.mjs"));
const { BOOK_FIXES } = await import("./book-fixes.mjs");

const RELEASE_PLANNER = "release/src/main/java/com/example/release/ReleasePlanner.java";

const COPY_QUESTION = "Must applications `release` and `customs` always give the same answer for the system to stay correct, or is the copy kept on purpose?";

const copyAcrossApplications = {
  check: "S1", file: RELEASE_PLANNER, line: 14, displayName: "ReleasePlanner#isHeldAtCustoms", scale: "METHOD",
  abstraction: { scale: "METHOD", name: "isHeldAtCustoms", displayName: "ReleasePlanner#isHeldAtCustoms", enclosing: "ReleasePlanner" },
  summary: "The customs hold rule lives in the release service and in the customs service.",
  direction: "Keep the rule in the customs service and read its answer.",
  confidence: "high", consider: COPY_QUESTION, inChange: true,
};

const nameThatMispredicts = {
  check: "S2", file: RELEASE_PLANNER, line: 30, displayName: "ReleasePlanner#canRelease", scale: "METHOD",
  abstraction: { scale: "METHOD", name: "canRelease", displayName: "ReleasePlanner#canRelease", enclosing: "ReleasePlanner" },
  summary: "The name asks a question while the method releases the order.",
  direction: "Name the release.",
  confidence: "moderate", whatWouldConfirm: "whether a caller reads the answer", inChange: true,
};

const groupsOf = (...findings) => findings.map((finding, order) => ({ id: `G${order + 1}`, file: finding.file, line: finding.line, displayName: finding.displayName, scale: finding.scale, inChange: finding.inChange, possibleFindings: [finding] }));

const verdictsFor = verdictPairs => new Map(verdictPairs.map(([itemId, verdict]) => [itemId, [{ itemId, ...verdict }]]));

const readerReportOf = settled => buildReaderReport({ banner: "**Run**", changeSummary: "The change created class `ReleasePlanner`. It changed no other abstraction, in 1 file.", settled, covered: [] });

test("should print a question to consider after the findings, with what was found, the book's fix if it is a defect and no confidence", () => {
  // given
  const settled = new SettledFindings(groupsOf(copyAcrossApplications, nameThatMispredicts), verdictsFor([["G1", { check: "S1", decision: "keep" }], ["G2", { check: "S2", decision: "keep" }]]));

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
  const lowered = new SettledFindings(groupsOf(copyAcrossApplications), verdictsFor([["G1", { check: "S1", decision: "lower", confidence: "low", whatWouldConfirm: "the caller" }]]));
  const rejected = new SettledFindings(groupsOf(copyAcrossApplications), verdictsFor([["G1", { check: "S1", decision: "reject", fact: "Line 14 reads the answer the customs service returns." }]]));

  // when
  const kept = lowered.considered[0];

  // then
  assert.deepEqual([kept.loweredFrom, kept.consider, lowered.kept.length], ["", COPY_QUESTION, 0]);
  assert.deepEqual([rejected.considered.length, rejected.rejected.length], [0, 1]);
});

test("should keep a question to consider as a question where an older verifier raised it with a fact", () => {
  // given
  const verdicts = verdictsFor([["G1", { check: "S1", decision: "raise", confidence: "high", fact: "Line 14 decides again the hold rule the customs service owns." }]]);

  // when
  const settled = new SettledFindings(groupsOf(copyAcrossApplications), verdicts);

  // then
  assert.deepEqual([settled.kept.length, settled.considered.length], [0, 1]);
  assert.doesNotMatch(readerReportOf(settled), /raised from/);
});

test("should give a question to consider the SARIF level note with no confidence, and a finding the level warning", () => {
  // given
  const settled = new SettledFindings(groupsOf(copyAcrossApplications, nameThatMispredicts), new Map());

  // when
  const sarif = JSON.parse(buildSarifReport(settled.kept, "0.0.0", null, null, settled.considered));

  // then
  const [finding, consideration] = sarif.runs[0].results;
  assert.deepEqual([finding.level, finding.properties.confidence, finding.rank], ["warning", "moderate", 0.6]);
  assert.deepEqual([consideration.level, consideration.rank, consideration.properties.confidence, consideration.properties.to_consider], ["note", undefined, undefined, true]);
  assert.equal(consideration.message.text, `Incomplete Mental Model: ${COPY_QUESTION}`);
});

test("should mark in SARIF whether a finding and a question to consider stand in test code", () => {
  // given
  const nameThatMispredictsInATest = { ...nameThatMispredicts, file: "release/src/test/java/com/example/release/ReleasePlannerTest.java", isTest: true };
  const settled = new SettledFindings(groupsOf(copyAcrossApplications, nameThatMispredictsInATest), new Map());

  // when
  const sarif = JSON.parse(buildSarifReport(settled.kept, "0.0.0", null, null, settled.considered));

  // then
  const [finding, consideration] = sarif.runs[0].results;
  assert.deepEqual([finding.properties.test_code, consideration.properties.test_code], [true, false]);
});
