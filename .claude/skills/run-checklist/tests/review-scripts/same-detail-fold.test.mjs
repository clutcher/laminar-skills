import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { SettledFindings } = await import(path.join(scripts, "review/render/verdicts/SettledFindings.mjs"));
const { foldTheSameDetails } = await import(path.join(scripts, "review/render/verdicts/SameDetailFold.mjs"));
const { buildReaderReport } = await import(path.join(scripts, "review/render/reports/ReaderReport.mjs"));

const LABELS = "parcel-desk/src/main/java/com/example/parcel/labels";
const PARCEL_DESK = "parcel-desk/src/main/java/com/example/parcel/ParcelDesk.java";

const FOUND_BY_THE_FOLDER_JUDGE = "The labels folder also holds 2 fee files that no folder names.";
const FOUND_BY_THE_INNER_JUDGE = "The folder claims labels but holds the fees.";

const folderFinding = fields => ({
  check: "S5", scale: "MODULE", displayName: LABELS, file: LABELS, line: 1, confidence: "high", track: "SIMPLICITY",
  judgeType: "judge-simplicity-module", summary: FOUND_BY_THE_FOLDER_JUDGE, quotes: [],
  belongingAnswers: ["LabelPrinter.java: yes", "FeeTable.java: detail of fees", "FeeRate.java: detail of fees"],
  ...fields,
});

const innerFolderFinding = fields => folderFinding({
  judgeType: "judge-simplicity-module-inner-abstractions", summary: FOUND_BY_THE_INNER_JUDGE, details: ["FeeTable", "FeeRate"],
  belongingAnswers: ["LabelPrinter: yes", "FeeTable: detail of fees", "FeeRate: detail of fees"],
  ...fields,
});

const classFinding = fields => ({
  check: "S5", scale: "CLASS", displayName: "ParcelDesk", file: PARCEL_DESK, line: 12, confidence: "high", track: "SIMPLICITY",
  judgeType: "judge-simplicity-class", summary: "ParcelDesk also prices parcels.", quotes: [],
  belongingAnswers: ["ParcelDesk.takeIn: yes", "ParcelDesk.priceOf: detail of pricing"],
  ...fields,
});

const innerClassFinding = fields => classFinding({ judgeType: "judge-simplicity-class-inner-abstractions", summary: "ParcelDesk claims a desk and holds pricing.", ...fields });

const listKept = findings => new SettledFindings([{ id: "G1", possibleFindings: findings }], new Map()).kept;

const listSummaries = findings => findings.map(finding => finding.summary);

test("should report 1 finding when both judges of a folder name the same detail", () => {
  // given
  const findings = [folderFinding(), innerFolderFinding()];

  // when
  const kept = listKept(findings);

  // then
  assert.deepEqual(kept.map(finding => [finding.summary, finding.alsoFoundAs.summary]), [[FOUND_BY_THE_FOLDER_JUDGE, FOUND_BY_THE_INNER_JUDGE]]);
});

test("should report 1 finding when both judges of a class name the same method, 1 with its class before it", () => {
  // given
  const findings = [classFinding(), innerClassFinding({ line: 20, details: ["priceOf(Parcel parcel)"] })];

  // when
  const kept = listKept(findings);

  // then
  assert.equal(kept.length, 1);
});

test("should report 1 finding when both judges of a class quote the same line and name no same detail", () => {
  // given
  const sameLine = { quotes: [{ file: PARCEL_DESK, line: 12, text: "int priceOf(Parcel parcel) {" }] };
  const findings = [classFinding({ ...sameLine, belongingAnswers: [] }), innerClassFinding({ ...sameLine, details: ["price"] })];

  // when
  const kept = listKept(findings);

  // then
  assert.equal(kept.length, 1);
});

test("should report 2 findings when the 2 judges of a class name different methods of it", () => {
  // given
  const findings = [classFinding(), innerClassFinding({ line: 30, details: ["ParcelDesk.printLabel"] })];

  // when
  const kept = listKept(findings);

  // then
  assert.equal(kept.length, 2);
});

test("should report 2 findings when the 2 judges of a class name different fields that stand on 1 line", () => {
  // given
  const sameLine = { quotes: [{ file: PARCEL_DESK, line: 3, text: "public record ParcelDesk(String iban, String bic, String street, String city) {}" }] };
  const account = classFinding({ ...sameLine, belongingAnswers: ["iban: detail of bank account", "bic: detail of bank account"] });
  const address = innerClassFinding({ ...sameLine, details: ["street", "city"] });

  // when
  const kept = listKept([account, address]);

  // then
  assert.equal(kept.length, 2);
});

test("should report 2 findings when the 2 judges of a folder name files that share only the word before the dot, with no extension", () => {
  // given
  const findings = [folderFinding({ belongingAnswers: ["cart.printer: detail of printing"] }), innerFolderFinding({ details: ["cart.mail"] })];

  // when
  const kept = listKept(findings);

  // then
  assert.equal(kept.length, 2);
});

test("should report 1 finding when only 1 judge of a folder writes the extension of a file name with 2 words", () => {
  // given
  const findings = [folderFinding({ belongingAnswers: ["cart.printer.ts: detail of printing"] }), innerFolderFinding({ details: ["cart.printer"] })];

  // when
  const kept = listKept(findings);

  // then
  assert.equal(kept.length, 1);
});

for (const method of ["priceOf(int weight, int size)", "priceOf(weight: number, size: number)", "priceOf(@Max(value = 30) int weight, int size)", "priceOf()"]) {
  test(`should report 1 finding when both judges of a class name the method ${method} and quote different lines of it`, () => {
    // given
    const findings = [
      classFinding({ quotes: [{ file: PARCEL_DESK, line: 20, text: "head" }], belongingAnswers: [`${method}: detail of pricing`] }),
      innerClassFinding({ quotes: [{ file: PARCEL_DESK, line: 21, text: "body" }], details: [method] }),
    ];

    // when
    const kept = listKept(findings);

    // then
    assert.equal(kept.length, 1);
  });
}

test("should report 2 findings when the class judge answers yes for the method with parameters that the inner judge names", () => {
  // given
  const priceBelongs = classFinding({ belongingAnswers: ["priceOf(weight: number): yes", "printLabel(): detail of labels"] });
  const findings = [priceBelongs, innerClassFinding({ details: ["priceOf(weight: number)"] })];

  // when
  const kept = listKept(findings);

  // then
  assert.equal(kept.length, 2);
});

test("should show each missing part once in the review when both findings of the inner judge quote lines of the finding of the folder judge", () => {
  // given
  const feeLine = { file: `${LABELS}/FeeTable.java`, line: 1, text: "class FeeTable {" };
  const routeLine = { file: `${LABELS}/CourierRoute.java`, line: 1, text: "class CourierRoute {" };
  const bothParts = folderFinding({ possibleFindingId: "U1|S5", quotes: [feeLine, routeLine], belongingAnswers: ["FeeTable.java: detail of fees", "CourierRoute.java: detail of routes"] });
  const fees = innerFolderFinding({ possibleFindingId: "U2|S5", quotes: [feeLine] });
  const routes = innerFolderFinding({ possibleFindingId: "U2|S5", quotes: [routeLine], summary: "The folder claims labels but holds the routes.", details: ["CourierRoute"] });
  const settled = new SettledFindings([{ id: "G1", possibleFindings: [bothParts, fees, routes] }], new Map());

  // when
  const review = buildReaderReport({ banner: "**Run**", settled, covered: [] });

  // then
  assert.equal(review.split(FOUND_BY_THE_FOLDER_JUDGE).length - 1, 1);
  assert.equal(review.split(routes.summary).length - 1, 1);
});

test("should report the second missing part of the inner judge on its own when the folder judge found both in 1 finding", () => {
  // given
  const bothParts = folderFinding({ belongingAnswers: ["FeeTable.java: detail of fees", "CourierRoute.java: detail of routes"] });
  const routes = "The folder claims labels but holds the routes.";
  const findings = [bothParts, innerFolderFinding(), innerFolderFinding({ summary: routes, details: ["CourierRoute"] })];

  // when
  const kept = listKept(findings);

  // then
  assert.deepEqual(listSummaries(kept), [FOUND_BY_THE_FOLDER_JUDGE, routes]);
});

test("should keep the finding of the inner judge when the finding of the folder judge was not verified", () => {
  // given
  const standing = [{ finding: folderFinding({ notVerified: true }) }, { finding: innerFolderFinding() }];

  // when
  const folded = foldTheSameDetails(standing);

  // then
  assert.deepEqual(folded.map(({ finding }) => [finding.summary, finding.alsoFoundAs.summary]), [[FOUND_BY_THE_INNER_JUDGE, FOUND_BY_THE_FOLDER_JUDGE]]);
});

test("should lead with the verified finding when the finding that was not verified has the higher confidence", () => {
  // given
  const standing = [{ finding: folderFinding({ confidence: "low" }) }, { finding: innerFolderFinding({ notVerified: true }) }];

  // when
  const folded = foldTheSameDetails(standing);

  // then
  assert.deepEqual(folded.map(({ finding }) => [finding.summary, finding.confidence]), [[FOUND_BY_THE_FOLDER_JUDGE, "low"]]);
});

test("should lead with the finding of the inner judge when its confidence is higher", () => {
  // given
  const findings = [folderFinding({ confidence: "low", whatWouldConfirm: "a second fee file" }), innerFolderFinding({ confidence: "moderate" })];

  // when
  const kept = listKept(findings);

  // then
  assert.deepEqual(kept.map(finding => [finding.summary, finding.confidence, finding.whatWouldConfirm]), [[FOUND_BY_THE_INNER_JUDGE, "moderate", ""]]);
});

test("should lead with the finding of the folder judge when both judges have the same confidence", () => {
  // given
  const findings = [folderFinding({ confidence: "moderate" }), innerFolderFinding({ confidence: "moderate" })];

  // when
  const kept = listKept(findings);

  // then
  assert.deepEqual(listSummaries(kept), [FOUND_BY_THE_FOLDER_JUDGE]);
});

test("should keep 2 findings of 1 judge apart when they name the same detail", () => {
  // given
  const standing = [{ finding: innerFolderFinding() }, { finding: innerFolderFinding({ summary: "The folder claims labels but holds the rates." }) }];

  // when
  const folded = foldTheSameDetails(standing);

  // then
  assert.deepEqual(folded, standing);
});
