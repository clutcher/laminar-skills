import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { createAbstraction } from "./abstractionsFixture.mjs";
import { createCite, createFinding, createResult, EVALS_FOLDER, writeTheRunFolder } from "./documentCaseFixture.mjs";

const { addMeantIdsOfTheCode, isAskedLine, listLinesOfTheCodeCase, readHalfOfTheCase } = await import(path.join(EVALS_FOLDER, "code-case-lines.mjs"));
const { formatTheGradeOfTheCodeCase, gradeTheCodeCase } = await import(path.join(EVALS_FOLDER, "grade-code-case.mjs"));
const { CasePart, DocumentGradeStop, LineVerdict } = await import(path.join(EVALS_FOLDER, "grade-document.mjs"));

const NOTES = JSON.parse(fs.readFileSync(path.join(EVALS_FOLDER, "code-case-line-notes.json"), "utf8"));

const FOLDER_ID = "design:/src-harbour";

const PILOT_ID = "design:/src-harbour/pilot";

const BOOK_ID = "design:/src-harbour/pilot/book";

const REST_ID = "design:/src-harbour/pilot/rest";

const BERTH_ID = "design:/src-harbour/pilot/berth";

const TUG_ID = "design:/src-harbour/tug";

const createPilotExpectation = (detailsPoints, pointName) => [
  "# harbour", "", "## Simplicity", "", "### Production code", "",
  "1. Class `Pilot`", "   - Unnamed Part Failure", ...detailsPoints.map(point => `   - ${pointName}: ${point}`),
  "2. Method `Pilot#book`", "   - Prediction Failure",
  "3. Method `Pilot#book`", "   - Incomplete Mental Model", "",
  "## Must not appear", "",
  "Class `Tug`, Prediction Failure, because the name says what it holds",
  "Module `src/harbour`, Prediction Failure, because the folder holds the harbour", "",
];

const createHarbour = () => [
  createAbstraction({ id: FOLDER_ID, name: "src/harbour", scale: "module" }),
  createAbstraction({ id: PILOT_ID, name: "Pilot", scale: "class", enclosingAbstractionId: FOLDER_ID }),
  createAbstraction({ id: BOOK_ID, name: "book", scale: "method", enclosingAbstractionId: PILOT_ID }),
  createAbstraction({ id: REST_ID, name: "rest", scale: "method", enclosingAbstractionId: PILOT_ID }),
  createAbstraction({ id: BERTH_ID, name: "berth", scale: "method", enclosingAbstractionId: PILOT_ID }),
  createAbstraction({ id: TUG_ID, name: "Tug", scale: "class", enclosingAbstractionId: FOLDER_ID, reviewScope: "context only" }),
];

function findCaseNameOfTheHalf(half) {
  let number = 1;
  while (readHalfOfTheCase(`harbour-${number}`) !== half) number += 1;
  return `harbour-${number}`;
}

function writeTheCodeCase(half = CasePart.REST, detailsPoints = ["`rest`"], pointName = "Details") {
  const caseFolder = path.join(createTemporaryFolder("laminar-code-case-"), findCaseNameOfTheHalf(half));
  fs.mkdirSync(caseFolder);
  fs.writeFileSync(path.join(caseFolder, "expected.md"), createPilotExpectation(detailsPoints, pointName).join("\n"));
  return caseFolder;
}

const createUnnamedPart = detailIds => ({ abstractionId: PILOT_ID, checkId: "UP/detailsAmongParts", cites: detailIds.map(detailId => createCite(detailId, "innerAbstractions")) });

function writeTheRun(...detailIds) {
  const unnamedPart = createUnnamedPart(detailIds.length === 0 ? [REST_ID] : detailIds);
  return writeTheRunFolder({
    abstractions: createHarbour(),
    results: [
      createResult(unnamedPart),
      createResult({ abstractionId: BOOK_ID, state: "pass" }),
      createResult({ abstractionId: FOLDER_ID, state: "pass" }),
      createResult({ abstractionId: FOLDER_ID, checkId: "PF/misplacedInnerPart" }),
      createResult({ abstractionId: TUG_ID, state: "not asked", reason: "context" }),
    ],
    findings: [createFinding(unnamedPart), createFinding({ abstractionId: FOLDER_ID, checkId: "PF/misplacedInnerPart" })],
  });
}

const listVerdicts = ({ grades }) => grades.map(({ caseLine, verdict }) => [caseLine.failure, caseLine.abstractions[0].name, verdict]);

test("should choose only the lines of the 2 failures and read their details", () => {
  // when
  const lines = listLinesOfTheCodeCase(writeTheCodeCase());

  // then
  assert.deepEqual(lines.map(({ expectation, failure, detailSets, checkIds }) => [expectation, failure, detailSets, checkIds]), [
    ["expected", "Unnamed Part Failure", [{ names: ["rest"], optionalNames: [] }], ["UP/detailsAmongParts"]],
    ["expected", "Prediction Failure", [], ["PF/misleadingName"]],
    ["forbidden", "Prediction Failure", [], ["PF/misleadingName"]],
    ["forbidden", "Prediction Failure", [], ["PF/misleadingName", "PF/misplacedInnerPart"]],
  ]);
  assert.ok(lines.every(isAskedLine));
});

test("should find the abstraction and the detail that a line names", () => {
  // given
  const [unnamedPart, prediction] = listLinesOfTheCodeCase(writeTheCodeCase());
  const abstractionsFile = { abstractions: createHarbour() };

  // then
  assert.deepEqual(addMeantIdsOfTheCode(unnamedPart, abstractionsFile).meantDetailSets, [{ meantIdsOfEachDetail: [[REST_ID]], optionalIds: [] }]);
  assert.deepEqual(addMeantIdsOfTheCode(prediction, abstractionsFile).meantIdsOfEachName, [[BOOK_ID]]);
});

test("should grade each line by its abstraction, its failure and its details", () => {
  // given
  const caseFolder = writeTheCodeCase();

  // when
  const graded = gradeTheCodeCase(caseFolder, writeTheRun());

  // then
  assert.deepEqual(listVerdicts(graded), [
    ["Unnamed Part Failure", "Pilot", LineVerdict.KEPT],
    ["Prediction Failure", "Pilot#book", LineVerdict.MISSED],
    ["Prediction Failure", "src/harbour", LineVerdict.HIT],
  ]);
  assert.deepEqual(graded.linesNotGraded.map(({ caseLine }) => caseLine.abstractions[0].name), ["Tug"]);
});

test("should say that a finding names wrong details when it cites another member", () => {
  // when
  const graded = gradeTheCodeCase(writeTheCodeCase(), writeTheRun(BOOK_ID));

  // then
  assert.equal(graded.grades[0].verdict, LineVerdict.WRONG_DETAILS);
});

test("should accept each set of details that the line allows and no other set", () => {
  // given
  const caseFolder = writeTheCodeCase(CasePart.REST, ["`book`", "`rest`, `berth`"]);
  const gradeUnnamedPart = (...detailIds) => gradeTheCodeCase(caseFolder, writeTheRun(...detailIds)).grades[0].verdict;

  // then
  assert.equal(gradeUnnamedPart(BOOK_ID), LineVerdict.KEPT);
  assert.equal(gradeUnnamedPart(REST_ID, BERTH_ID), LineVerdict.KEPT);
  assert.equal(gradeUnnamedPart(REST_ID), LineVerdict.WRONG_DETAILS);
  assert.equal(gradeUnnamedPart(BOOK_ID, REST_ID, BERTH_ID), LineVerdict.WRONG_DETAILS);
});

test("should accept a finding with or without a detail that it may also name", () => {
  // given
  const caseFolder = writeTheCodeCase(CasePart.REST, ["`rest`; may also name `book`"]);
  const gradeUnnamedPart = (...detailIds) => gradeTheCodeCase(caseFolder, writeTheRun(...detailIds)).grades[0].verdict;

  // then
  assert.equal(gradeUnnamedPart(REST_ID), LineVerdict.KEPT);
  assert.equal(gradeUnnamedPart(REST_ID, BOOK_ID), LineVerdict.KEPT);
  assert.equal(gradeUnnamedPart(BOOK_ID), LineVerdict.WRONG_DETAILS);
  assert.equal(gradeUnnamedPart(REST_ID, BERTH_ID), LineVerdict.WRONG_DETAILS);
});

test("should stop on a point of details in another form", () => {
  // given
  const caseFolder = writeTheCodeCase(CasePart.REST, ["`rest`, or `book`"]);

  // then
  assert.throws(() => listLinesOfTheCodeCase(caseFolder), DocumentGradeStop);
});

test("should grade the other lines of a case where a line names an abstraction the way in does not give", () => {
  const caseFolder = writeTheCodeCase();
  fs.appendFileSync(path.join(caseFolder, "expected.md"), "Class `Lighthouse`, Unnamed Part Failure, because the harbour has none\n");

  const { grades, linesNotGraded } = gradeTheCodeCase(caseFolder, writeTheRun());

  assert.ok(grades.some(({ verdict }) => verdict === LineVerdict.KEPT));
  assert.ok(linesNotGraded.some(({ caseLine, reason }) => caseLine.label.includes("Lighthouse") && reason === "the way in gives no such abstraction"));
});

test("should print a line of the confirming half only where the option asks for it", () => {
  // given
  const graded = gradeTheCodeCase(writeTheCodeCase(CasePart.HELD_OUT), writeTheRun());

  // when
  const counts = formatTheGradeOfTheCodeCase(graded, false).join("\n");
  const lines = formatTheGradeOfTheCodeCase(graded, true).join("\n");

  // then
  assert.doesNotMatch(counts, /Pilot|Tug|src\/harbour|book/);
  assert.match(lines, /Class `Pilot`/);
});

test("should name an existing case and a reason in each note on the case lines", () => {
  for (const note of [...NOTES.leftOut, ...NOTES.unsure]) {
    const caseFolder = path.join(EVALS_FOLDER, "review", note.case);
    assert.ok(fs.existsSync(path.join(caseFolder, "expected.md")), note.case);
    assert.ok(note.reason.length > 0, note.case);
    const isMet = listLinesOfTheCodeCase(caseFolder).some(line => (note.failure ?? line.failure) === line.failure && (note.expectation ?? line.expectation) === line.expectation);
    assert.ok(isMet, `${note.case}: the note is about no line`);
  }
});

test("should hold no line that is both left out and unsure", () => {
  const caseFolders = fs.readdirSync(path.join(EVALS_FOLDER, "review")).map(name => path.join(EVALS_FOLDER, "review", name)).filter(folder => fs.existsSync(path.join(folder, "expected.md")));
  const labels = caseFolders.flatMap(listLinesOfTheCodeCase).filter(({ leftOutReason, doubt }) => leftOutReason !== undefined && doubt !== undefined).map(({ label }) => label);
  assert.deepEqual(labels, []);
});

const writeTheCaseAcceptedAs = acceptedAs => {
  const caseFolder = writeTheCodeCase();
  const expectedFile = path.join(caseFolder, "expected.md");
  const expectation = fs.readFileSync(expectedFile, "utf8").replace("   - Prediction Failure", `   - Prediction Failure\n   - Also accepted as: ${acceptedAs}`);
  fs.writeFileSync(expectedFile, expectation);
  return caseFolder;
};

const FEE_ID = "design:/src-harbour/pilot/book/fee";

const SLOT_ID = "design:/src-harbour/pilot/book/slot";

const createHarbourWithTheVariablesOfTheMethod = () => [
  ...createHarbour(),
  createAbstraction({ id: FEE_ID, name: "fee", scale: "variable", enclosingAbstractionId: BOOK_ID }),
  createAbstraction({ id: SLOT_ID, name: "slot", scale: "variable", enclosingAbstractionId: BOOK_ID }),
];

function writeTheRunWithAnUnnamedPartOfTheMethod(detailId) {
  const unnamedPart = { abstractionId: BOOK_ID, checkId: "UP/detailsAmongParts", cites: [createCite(detailId, "innerAbstractions")] };
  return writeTheRunFolder({
    abstractions: createHarbourWithTheVariablesOfTheMethod(),
    results: [createResult(unnamedPart), createResult({ abstractionId: BOOK_ID, state: "pass" })],
    findings: [createFinding(unnamedPart)],
  });
}

test("should find a line by the failure it is also accepted as and count it under its own", () => {
  // given
  const caseFolder = writeTheCaseAcceptedAs("Unnamed Part Failure");

  // when
  const graded = gradeTheCodeCase(caseFolder, writeTheRunWithAnUnnamedPartOfTheMethod(FEE_ID));

  // then
  const gradesOfTheMethod = graded.grades.filter(({ caseLine }) => caseLine.abstractions[0].name === "Pilot#book");
  assert.deepEqual(gradesOfTheMethod.map(({ caseLine, verdict }) => [caseLine.checkId, verdict]), [["PF/misleadingName", LineVerdict.KEPT]]);
  assert.deepEqual(graded.unlistedFindings, []);
});

test("should ask for the details of the accepted failure only where it names them", () => {
  // given
  const caseFolder = writeTheCaseAcceptedAs("Unnamed Part Failure, with the details `fee`");
  const gradeTheMethod = detailId => gradeTheCodeCase(caseFolder, writeTheRunWithAnUnnamedPartOfTheMethod(detailId)).grades
    .find(({ caseLine }) => caseLine.abstractions[0].name === "Pilot#book").verdict;

  // then
  assert.equal(gradeTheMethod(FEE_ID), LineVerdict.KEPT);
  assert.equal(gradeTheMethod(SLOT_ID), LineVerdict.WRONG_DETAILS);
});

test("should stop on an accepted failure that names no check", () => {
  // given
  const caseFolder = writeTheCaseAcceptedAs("Unnamed Part");

  // then
  assert.throws(() => listLinesOfTheCodeCase(caseFolder), DocumentGradeStop);
});

const writeTheCaseOfMissingParts = (...detailsOfEachPart) => writeTheCodeCase(CasePart.REST, detailsOfEachPart, "Details of 1 part");

function writeTheRunWithUnnamedParts(...detailIdsOfEachFinding) {
  const unnamedParts = detailIdsOfEachFinding.map(createUnnamedPart);
  return writeTheRunFolder({ abstractions: createHarbour(), results: [createResult(unnamedParts[0])], findings: unnamedParts.map(createFinding) });
}

const gradeThePartsOfThePilot = (caseFolder, ...detailIdsOfEachFinding) => gradeTheCodeCase(caseFolder, writeTheRunWithUnnamedParts(...detailIdsOfEachFinding));

test("should keep a finding that names exactly 1 of the missing parts and list it nowhere else", () => {
  // given
  const caseFolder = writeTheCaseOfMissingParts("`book`", "`rest`");

  // when
  const graded = gradeThePartsOfThePilot(caseFolder, [REST_ID]);

  // then
  assert.equal(graded.grades[0].verdict, LineVerdict.KEPT);
  assert.deepEqual(graded.unlistedFindings, []);
  assert.equal(gradeThePartsOfThePilot(caseFolder, [BOOK_ID, REST_ID]).grades[0].verdict, LineVerdict.WRONG_DETAILS);
});

test("should show how many of the missing parts the findings name", () => {
  // given
  const caseFolder = writeTheCaseOfMissingParts("`book`", "`rest`");

  // when
  const oneFound = gradeThePartsOfThePilot(caseFolder, [REST_ID]);
  const bothFound = gradeThePartsOfThePilot(caseFolder, [REST_ID], [BOOK_ID]);

  // then
  assert.match(formatTheGradeOfTheCodeCase(oneFound, false).join("\n"), /^PASS .* kept, 1 of 2 missing parts found$/m);
  assert.match(formatTheGradeOfTheCodeCase(bothFound, false).join("\n"), /^PASS .* kept, 2 of 2 missing parts found$/m);
});

test("should count the other side of the split apart, neither found nor wrong", () => {
  // given
  const caseFolder = writeTheCaseOfMissingParts("`book`", "`rest`");

  // when
  const graded = gradeThePartsOfThePilot(caseFolder, [BERTH_ID]);
  const printed = formatTheGradeOfTheCodeCase(graded, false).join("\n");

  // then
  assert.equal(graded.grades[0].verdict, LineVerdict.RIGHT_LIST_OTHER_SIDE);
  assert.match(printed, /^SIDE .* right list, other side, 0 of 2 missing parts found$/m);
  assert.match(printed, /0\/1 planted failure\(s\) kept, 0 with wrong details, 1 with right list, other side, 0\/2 missing part\(s\) found/);
});

test("should count a finding with the right list and wrong details apart from a right part", () => {
  // given
  const caseFolder = writeTheCaseOfMissingParts("`book`", "`rest`");

  // when
  const printed = formatTheGradeOfTheCodeCase(gradeThePartsOfThePilot(caseFolder, [BERTH_ID, REST_ID]), false).join("\n");

  // then
  assert.match(printed, /0\/1 planted failure\(s\) kept, 1 with wrong details, 0\/2 missing part\(s\) found/);
});

test("should grade a case with 1 missing part as a case with 1 set of details", () => {
  // given
  const grade = gradeThePartsOfThePilot(writeTheCaseOfMissingParts("`rest`"), [BOOK_ID, BERTH_ID]).grades[0];

  // then
  assert.equal(grade.verdict, LineVerdict.WRONG_DETAILS);
  assert.equal(grade.missingPartsFound, undefined);
});

test("should stop on an item with both forms of details", () => {
  // given
  const caseFolder = writeTheCaseOfMissingParts("`rest`");
  const expectedFile = path.join(caseFolder, "expected.md");
  fs.writeFileSync(expectedFile, fs.readFileSync(expectedFile, "utf8").replace("   - Details of 1 part", "   - Details: `book`\n   - Details of 1 part"));

  // then
  assert.throws(() => listLinesOfTheCodeCase(caseFolder), DocumentGradeStop);
});

test("should mean no abstraction when the line names a kind that has no scale", () => {
  // given
  const step = createAbstraction({ id: "design:/src-harbour/pilot/book/moor", name: "Harbour", enclosingAbstractionId: BOOK_ID });
  const caseLine = { label: "E1", abstractions: [{ kind: "Application", name: "Harbour", enclosing: "" }], detailSets: [], statesMissingParts: false };

  // when
  const meant = addMeantIdsOfTheCode(caseLine, { abstractions: [...createHarbour(), step] });

  // then
  assert.deepEqual(meant.meantIdsOfEachName, [[]]);
});
