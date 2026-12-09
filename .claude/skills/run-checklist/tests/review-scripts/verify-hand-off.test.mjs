import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { VerifyHandOff } = await import(path.join(scripts, "review/merge/verify/VerifyHandOff.mjs"));
const { splitIntoVerifyWaves, MAX_REFUTER_CALLS_PER_WAVE } = await import(path.join(scripts, "review/merge/verify/VerifyWaves.mjs"));
const { CalledCodeUnderReview } = await import(path.join(scripts, "review/merge/verify/CalledCodeUnderReview.mjs"));

const TIMETABLE = "ferry/src/main/java/org/harbour/ferry/FerryTimetable.java";
const FARE_TABLE = "ferry/src/main/java/org/harbour/ferry/FareTable.java";
const HARBOUR_CLIENT = "booking/src/main/java/org/harbour/booking/HarbourClient.java";

const CODE_UNDER_REVIEW_TEXT = `Repository root: /repos/harbour\n\n\`\`\`\n--- ownLines\n11: Sailing last = sailings.get(sailings.size() - 1);\n12: return last;\n\`\`\`\n`;

const lastSailingNameFinding = {
  number: 1,
  possibleFindingId: "U1|S2",
  codeUnderReviewId: "U1",
  judgeType: "judge-simplicity-method",
  check: "S2",
  displayName: "FerryTimetable#lastSailingFrom",
  scale: "METHOD",
  summary: "The name predicts the last sailing from a harbour, but line 11 takes the last sailing of the whole day.",
  prediction: "the last sailing that leaves the named harbour",
  found: "the last sailing of the day, from any harbour",
  confidence: "high",
  evidence: [{ file: TIMETABLE, line: 11, text: "Sailing last = sailings.get(sailings.size() - 1);" }],
};

const fareDecisionFinding = {
  number: 2,
  possibleFindingId: "U1|S1",
  codeUnderReviewId: "U1",
  judgeType: "judge-simplicity-decision",
  check: "S1",
  displayName: "FerryTimetable#lastSailingFrom",
  scale: "METHOD",
  summary: "Whether a sailing is the last of the day is decided here and again in the fare table.",
  confidence: "moderate",
  whatWouldConfirm: "whether the fare table must follow the timetable",
  evidence: [{ file: TIMETABLE, lines: [11, 12] }],
  places: [{ file: FARE_TABLE, lines: [40], sameDecision: true }],
  alsoAt: [{ file: HARBOUR_CLIENT, line: 22, text: "boolean lastOfTheDay = sailing.isLast();" }],
};

const copyInTheBookingApplication = {
  number: 3,
  possibleFindingId: "U1|S1",
  codeUnderReviewId: "U1",
  judgeType: "judge-simplicity-decision",
  check: "S1",
  displayName: "FerryTimetable#lastSailingFrom",
  scale: "METHOD",
  summary: "The booking application decides again which sailing is the last of the day.",
  consider: "Is the copy in the booking application deliberate?",
  confidence: "moderate",
  evidence: [{ file: HARBOUR_CLIENT, line: 22, text: "boolean lastOfTheDay = sailing.isLast();" }],
};

const testPlanFinding = {
  number: 4,
  possibleFindingId: "U2|CD4",
  codeUnderReviewId: "U2",
  judgeType: "judge-correctness-test-plan",
  check: "CD4",
  displayName: "ferry",
  scale: "APPLICATION",
  summary: "No test verifies the timetable entry boundary of the ferry application.",
  evidence: [{ file: TIMETABLE, line: 11 }],
};

const loopedFareReadFinding = {
  number: 5,
  possibleFindingId: "U3|P1",
  codeUnderReviewId: "U3",
  judgeType: "judge-performance-io-paths",
  check: "P1",
  displayName: "FareTable#fareOf",
  scale: "METHOD",
  summary: "The fare of each sailing is read from the database inside the loop over the sailings.",
  evidence: [{ file: FARE_TABLE, line: 40 }],
};

const scriptNamedValueFinding = {
  possibleFindingId: "U4|S2",
  check: "S2",
  displayName: "s in FareTable#fareOf",
  scale: "VARIABLE",
  scriptRaised: true,
  summary: "The name s is a single letter.",
  evidence: [{ file: FARE_TABLE, line: 41 }],
};

const itemOf = (id, number, group) => ({
  id,
  number,
  displayName: group.possibleFindings[0].displayName,
  checks: [...new Set(group.possibleFindings.map(possibleFinding => possibleFinding.check))],
  consideredChecks: group.possibleFindings.filter(possibleFinding => possibleFinding.consider).map(possibleFinding => possibleFinding.check),
  judgeType: group.judgeType,
  inChange: true,
  changedQuotedLines: `${TIMETABLE}:11`,
  changedLines: `${TIMETABLE}:11-12`,
  changedLinesByFileMap: { [TIMETABLE]: "11-12" },
  belongingAnswers: [],
  quotedLines: [{ file: TIMETABLE, line: 11, text: "Sailing last = sailings.get(sailings.size() - 1);", context: [] }],
});

const timetableGroup = { id: "G2", judgeType: "judge-simplicity-method", possibleFindings: [lastSailingNameFinding, fareDecisionFinding, copyInTheBookingApplication] };
const testPlanGroup = { id: "G3", judgeType: "judge-correctness-test-plan", possibleFindings: [testPlanFinding] };
const ioPathGroup = { id: "G4", judgeType: "judge-performance-io-paths", possibleFindings: [loopedFareReadFinding] };
const scriptGroup = { id: "G1", judgeType: "script", verdict: { decision: "keep", settledBy: "script" }, possibleFindings: [scriptNamedValueFinding] };

const EVERY_CODE_UNDER_REVIEW = [
  { id: "U1", judgeType: "judge-simplicity-method" },
  { id: "U2", judgeType: "judge-correctness-test-plan" },
  { id: "U3", judgeType: "judge-performance-io-paths" },
];

const runFolderWithTheCodeUnderReview = () => {
  const folder = createTemporaryFolder("laminar-verify-hand-off-");
  fs.mkdirSync(path.join(folder, "code-under-review"), { recursive: true });
  for (const codeUnderReview of EVERY_CODE_UNDER_REVIEW) fs.writeFileSync(path.join(folder, "code-under-review", `${codeUnderReview.id}-${codeUnderReview.judgeType}.md`), CODE_UNDER_REVIEW_TEXT);
  return folder;
};

const handOffOfTheTimetableReview = folder => new VerifyHandOff(folder, {
  groups: [scriptGroup, timetableGroup, testPlanGroup, ioPathGroup],
  items: [itemOf("G2", 1, timetableGroup), itemOf("G3", 2, testPlanGroup), itemOf("G4", 3, ioPathGroup)],
  everyCodeUnderReview: EVERY_CODE_UNDER_REVIEW,
});

const readRunFile = (folder, relativePath) => fs.readFileSync(path.join(folder, relativePath), "utf8");

const itemTuplesOf = (itemCount, refuterCallsPerItem) => Array.from({ length: itemCount }, (_, index) => [index + 1, Array.from({ length: refuterCallsPerItem }, (__, at) => index * refuterCallsPerItem + at + 1)]);

test("should list for the refuter only the possible findings a judge raised as a finding outside the test plan and the I/O paths", () => {
  // given
  const folder = runFolderWithTheCodeUnderReview();

  // when
  const verify = handOffOfTheTimetableReview(folder).writeTo();

  // then
  assert.deepEqual(verify, { fileForms: { refute: "refute/{number}.md", verifier: "verify/{item}.md" }, list: [[1, [1, 2]]] });
});

test("should count the refuter calls, the possible findings left out of the refuter and the verify waves", () => {
  // given
  const folder = runFolderWithTheCodeUnderReview();

  // when
  const counts = handOffOfTheTimetableReview(folder).buildCounts();

  // then
  assert.deepEqual(counts, { refuterCalls: 2, excludedFromRefutation: 3, verifyWaves: 1 });
});

test("should write no refute file for a consideration, a test plan item, an I/O path item or a finding the script settled", () => {
  // given
  const folder = runFolderWithTheCodeUnderReview();

  // when
  handOffOfTheTimetableReview(folder).writeTo();

  // then
  assert.deepEqual(fs.readdirSync(path.join(folder, "refute")).sort(), ["1.md", "2.md"]);
  assert.deepEqual(fs.readdirSync(path.join(folder, "verify")), ["1.md"]);
});

test("should write the possible finding under its labels, then the rules of its 1 check, then the whole code under review", () => {
  // given
  const folder = runFolderWithTheCodeUnderReview();

  // when
  handOffOfTheTimetableReview(folder).writeTo();

  // then
  const refuteFile = readRunFile(folder, "refute/1.md");
  assert.ok(refuteFile.startsWith([
    "Finding: FerryTimetable#lastSailingFrom · METHOD",
    "Check: S2 · Prediction Failure",
    "Claim: The name predicts the last sailing from a harbour, but line 11 takes the last sailing of the whole day.",
    "Prediction: the last sailing that leaves the named harbour",
    "Found: the last sailing of the day, from any harbour",
    "Belonging answers: none",
    "Places:",
    `- ${TIMETABLE}:11 · Sailing last = sailings.get(sailings.size() - 1);`,
    `Changed lines: ${TIMETABLE}:11-12`,
    "",
    "Rules: judge-simplicity-method",
    "",
  ].join("\n")));
  assert.ok(refuteFile.endsWith(`Code under review: ${path.resolve(folder)}/code-under-review/U1-judge-simplicity-method.md\n\n${CODE_UNDER_REVIEW_TEXT}`));
});

test("should mark the places where the judge saw the same decision and list them with the other places under Also in", () => {
  // given
  const folder = runFolderWithTheCodeUnderReview();

  // when
  handOffOfTheTimetableReview(folder).writeTo();

  // then
  const refuteFile = readRunFile(folder, "refute/2.md");
  assert.match(refuteFile, new RegExp(`\nPlaces:\n- ${TIMETABLE}:11, 12\nAlso in:\n- ${FARE_TABLE}:40 · same decision\n- ${HARBOUR_CLIENT}:22 · boolean lastOfTheDay = sailing.isLast\\(\\);\n`));
  assert.match(refuteFile, /\nRules: judge-simplicity-decision\n/);
});

test("should leave the judge's confidence and what would confirm it out of the refute file and keep them in the verify file", () => {
  // given
  const folder = runFolderWithTheCodeUnderReview();

  // when
  handOffOfTheTimetableReview(folder).writeTo();

  // then
  const refuteFile = readRunFile(folder, "refute/2.md");
  const verifyFile = readRunFile(folder, "verify/1.md");
  assert.doesNotMatch(refuteFile, /^(Confidence|To confirm): /m);
  assert.match(verifyFile, /\nTo confirm: whether the fare table must follow the timetable\n/);
  assert.match(verifyFile, /\nConfidence: high\n/);
});

test("should write the verify file of an item with every possible finding of the item, the refuted and the not refuted alike", () => {
  // given
  const folder = runFolderWithTheCodeUnderReview();

  // when
  handOffOfTheTimetableReview(folder).writeTo();

  // then
  const verifyFile = readRunFile(folder, "verify/1.md");
  assert.ok(verifyFile.startsWith("Item: G2 · `FerryTimetable#lastSailingFrom`\nChecks: S2, S1\nTo consider: S1\n"));
  assert.deepEqual(verifyFile.split("\n").filter(line => line.startsWith("Possible finding: ")), [
    "Possible finding: 1 · S2 · FerryTimetable#lastSailingFrom",
    "Possible finding: 2 · S1 · FerryTimetable#lastSailingFrom",
    "Possible finding: 3 · S1 · FerryTimetable#lastSailingFrom",
  ]);
  assert.deepEqual(verifyFile.split("\n").filter(line => line.startsWith("Rules: ")), ["Rules: judge-simplicity-method", "Rules: judge-simplicity-decision"]);
  assert.equal(verifyFile.split("\n").filter(line => line.startsWith("Code under review: ")).length, 2);
});

test("should remove the refute files and verify files of an earlier merge of the same run", () => {
  // given
  const folder = runFolderWithTheCodeUnderReview();
  fs.mkdirSync(path.join(folder, "refute"));
  fs.writeFileSync(path.join(folder, "refute", "9.md"), "Finding: FareTable#fareOf · METHOD\n");

  // when
  handOffOfTheTimetableReview(folder).writeTo();

  // then
  assert.equal(fs.existsSync(path.join(folder, "refute", "9.md")), false);
});

test("should keep every item in 1 verify wave and name no waves when the refuter calls stay within the cap", () => {
  // given
  const list = itemTuplesOf(150, 3);

  // when
  const waves = splitIntoVerifyWaves(list);

  // then
  assert.deepEqual(waves, [{ number: 1, items: [[1, 150]] }]);
});

test("should split the items into verify waves of at most 450 refuter calls when a large draft holds more", () => {
  // given
  const list = itemTuplesOf(1000, 1);

  // when
  const waves = splitIntoVerifyWaves(list);

  // then
  assert.equal(MAX_REFUTER_CALLS_PER_WAVE, 450);
  assert.deepEqual(waves, [{ number: 1, items: [[1, 450]] }, { number: 2, items: [[451, 900]] }, { number: 3, items: [[901, 1000]] }]);
});

test("should never split the possible findings of 1 item across 2 verify waves", () => {
  // given
  const list = itemTuplesOf(152, 3);

  // when
  const waves = splitIntoVerifyWaves(list);

  // then
  assert.deepEqual(waves, [{ number: 1, items: [[1, 150]] }, { number: 2, items: [[151, 152]] }]);
});

test("should name in a verify wave only the items the refuter reads, so an item left out breaks the interval", () => {
  // given
  const list = [[1, [1]], [2, [2]], [4, [4, 5]]];

  // when
  const waves = splitIntoVerifyWaves(list, 2);

  // then
  assert.deepEqual(waves, [{ number: 1, items: [[1, 2]] }, { number: 2, items: [[4, 4]] }]);
});

test("should name the verify waves in the hand-off only when the draft is split into more than 1", () => {
  // given
  const folder = runFolderWithTheCodeUnderReview();
  const groups = Array.from({ length: 460 }, (_, index) => ({ id: `G${index + 1}`, judgeType: "judge-simplicity-method", possibleFindings: [{ ...lastSailingNameFinding, number: index + 1 }] }));
  const items = groups.map((group, index) => itemOf(group.id, index + 1, group));

  // when
  const handOff = new VerifyHandOff(folder, { groups, items, everyCodeUnderReview: EVERY_CODE_UNDER_REVIEW });

  // then
  assert.deepEqual(handOff.buildVerify().waves, [{ number: 1, items: [[1, 450]] }, { number: 2, items: [[451, 460]] }]);
  assert.equal(handOff.buildCounts().verifyWaves, 2);
});

const SAILINGS_READ_TEXT = `Repository root: /repos/harbour\n\n\`\`\`\n--- ownLines\n30: private List<Sailing> readSailingsOrEmpty(Harbour harbour) {\n31: try {\n32: return sailingSource.readSailings(harbour);\n33: } catch (SailingSourceException exception) {\n34: log.warn("sailing source failed for harbour {}", harbour.code(), exception);\n35: return List.of();\n\`\`\`\n`;

const timetableAbstractions = [{
  id: "A1",
  path: TIMETABLE,
  children: [
    { id: "A2", path: TIMETABLE, slice: { sections: [{ section: "ownLines", lines: ["11: Sailing last = sailings.get(sailings.size() - 1);"] }] }, children: [] },
    { id: "A3", path: TIMETABLE, slice: { sections: [{ section: "ownLines", lines: ["30: private List<Sailing> readSailingsOrEmpty(Harbour harbour) {"] }, { section: "callersInFile", lines: ["11: Sailing last = sailings.get(sailings.size() - 1);"] }] }, children: [] },
  ],
}];

const CODE_UNDER_REVIEW_WITH_THE_CALLED_METHOD = [
  { id: "U1", abstractionId: "A2", judgeType: "judge-simplicity-method" },
  { id: "U5", abstractionId: "A3", judgeType: "judge-simplicity-method" },
  { id: "U6", abstractionId: "A3", judgeType: "judge-correctness-prevention" },
];

const runFolderWithTheCalledMethod = () => {
  const folder = runFolderWithTheCodeUnderReview();
  fs.writeFileSync(path.join(folder, "code-under-review", "U5-judge-simplicity-method.md"), SAILINGS_READ_TEXT);
  fs.writeFileSync(path.join(folder, "code-under-review", "U6-judge-correctness-prevention.md"), SAILINGS_READ_TEXT);
  return folder;
};

const lastSailingGroup = { id: "G2", judgeType: "judge-simplicity-method", possibleFindings: [lastSailingNameFinding] };

const handOffWithTheCalledMethod = folder => new VerifyHandOff(folder, {
  groups: [lastSailingGroup],
  items: [itemOf("G2", 1, lastSailingGroup)],
  everyCodeUnderReview: CODE_UNDER_REVIEW_WITH_THE_CALLED_METHOD,
  calledCodeUnderReview: new CalledCodeUnderReview(timetableAbstractions, CODE_UNDER_REVIEW_WITH_THE_CALLED_METHOD),
});

const listCodeUnderReviewFilesOf = text => text.split("\n").filter(line => line.startsWith("Code under review: ")).map(line => path.basename(line));

test("should add to the verify file the code under review of a method called at a place of the possible finding, after its own", () => {
  // given
  const folder = runFolderWithTheCalledMethod();

  // when
  handOffWithTheCalledMethod(folder).writeTo();

  // then
  const verifyFile = readRunFile(folder, "verify/1.md");
  assert.deepEqual(listCodeUnderReviewFilesOf(verifyFile), ["U1-judge-simplicity-method.md", "U5-judge-simplicity-method.md"]);
  assert.match(verifyFile, /\n34: log\.warn\("sailing source failed for harbour \{\}", harbour\.code\(\), exception\);\n/);
});

test("should show in the refute file no code under review of a method under review called at a place of the possible finding", () => {
  // given
  const folder = runFolderWithTheCalledMethod();

  // when
  handOffWithTheCalledMethod(folder).writeTo();

  // then
  const refuteFile = readRunFile(folder, "refute/1.md");
  assert.deepEqual(listCodeUnderReviewFilesOf(refuteFile), ["U1-judge-simplicity-method.md"]);
  assert.doesNotMatch(refuteFile, /log\.warn/);
});

const handOffOfAPlaceThatCallsNothing = (folder, abstractions) => {
  const elsewhereFinding = { ...lastSailingNameFinding, evidence: [{ file: TIMETABLE, line: 12, text: "return last;" }] };
  const group = { id: "G2", judgeType: "judge-simplicity-method", possibleFindings: [elsewhereFinding] };
  return new VerifyHandOff(folder, {
    groups: [group],
    items: [itemOf("G2", 1, group)],
    everyCodeUnderReview: CODE_UNDER_REVIEW_WITH_THE_CALLED_METHOD,
    calledCodeUnderReview: new CalledCodeUnderReview(abstractions, CODE_UNDER_REVIEW_WITH_THE_CALLED_METHOD),
  });
};

test("should add to the verify file only the code under review of a method that an earlier line of the abstraction calls when the place of the possible finding calls nothing", () => {
  // given
  const folder = runFolderWithTheCalledMethod();
  const abstractionsWithTheCallThenTheReturn = [{ ...timetableAbstractions[0], children: [
    { id: "A2", path: TIMETABLE, slice: { sections: [{ section: "ownLines", lines: ["11: Sailing last = sailings.get(sailings.size() - 1);", "12: return last;"] }] }, children: [] },
    timetableAbstractions[0].children[1],
  ] }];

  // when
  handOffOfAPlaceThatCallsNothing(folder, abstractionsWithTheCallThenTheReturn).writeTo();

  // then
  assert.deepEqual(listCodeUnderReviewFilesOf(readRunFile(folder, "verify/1.md")), ["U1-judge-simplicity-method.md", "U5-judge-simplicity-method.md"]);
  assert.deepEqual(listCodeUnderReviewFilesOf(readRunFile(folder, "refute/1.md")), ["U1-judge-simplicity-method.md"]);
});

test("should add no code under review of a called method when no line of the abstraction calls a method of the run", () => {
  // given
  const folder = runFolderWithTheCalledMethod();
  const abstractionsWithNoCall = [{ ...timetableAbstractions[0], children: [
    { id: "A2", path: TIMETABLE, slice: { sections: [{ section: "ownLines", lines: ["12: return last;"] }] }, children: [] },
    timetableAbstractions[0].children[1],
  ] }];

  // when
  handOffOfAPlaceThatCallsNothing(folder, abstractionsWithNoCall).writeTo();

  // then
  assert.deepEqual(listCodeUnderReviewFilesOf(readRunFile(folder, "verify/1.md")), ["U1-judge-simplicity-method.md"]);
  assert.deepEqual(listCodeUnderReviewFilesOf(readRunFile(folder, "refute/1.md")), ["U1-judge-simplicity-method.md"]);
});
