import { createTemporaryFolder } from "./temporary-folders.mjs";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { markTheFindingsInTheChange } = await import(path.join(scripts, "review/merge/returns/PossibleFindings.mjs"));
const { ChangedLines } = await import(path.join(scripts, "code/inputs/change/ChangedLines.mjs"));
const { PublicChangeKinds } = await import(path.join(scripts, "code/inputs/change/PublicChangeKinds.mjs"));

after(removeScratchRepositories);

const SETTLEMENT = "ledger/src/main/java/com/example/ledger/settlement";
const NETTING_RUN = `${SETTLEMENT}/NettingRun.java`;
const NETTING_SCHEDULE = `${SETTLEMENT}/NettingSchedule.java`;
const SETTLEMENT_FILE = `${SETTLEMENT}/SettlementFile.java`;
const PAYOUT_MAPPER = "ledger/src/main/java/com/example/ledger/payout/in/graphql/PayoutMapper.java";
const INVOICES = "ledger/src/main/java/com/example/ledger/invoices";
const INVOICE_TOTALS = `${INVOICES}/InvoiceTotals.java`;
const ARCHIVED_INVOICE = "ledger/src/main/java/com/example/ledger/invoices-archive/ArchivedInvoice.java";

const theNewSettlementFolder = { id: "U1", scale: "MODULE", path: SETTLEMENT, lines: null, changeKind: "CREATED" };
const theChangedSettlementFolder = { id: "U2", scale: "MODULE", path: SETTLEMENT, lines: null, changeKind: "BOUNDARY_CHANGED" };
const theInvoicesFolder = { id: "U3", scale: "MODULE", path: INVOICES, lines: null, changeKind: "BOUNDARY_CHANGED" };
const thePayoutMapper = { id: "U4", scale: "CLASS", path: PAYOUT_MAPPER, lines: { from: 34, to: 292 }, changeKind: "INTERNALS_CHANGED" };
const theNewNettingRun = { id: "U5", scale: "CLASS", path: NETTING_RUN, lines: { from: 5, to: 40 }, changeKind: "CREATED" };

const CODE_UNDER_REVIEW = [theNewSettlementFolder, theChangedSettlementFolder, theInvoicesFolder, thePayoutMapper, theNewNettingRun];

const aFindingOn = (codeUnderReview, check, evidence) => ({
  codeUnderReviewId: codeUnderReview.id, check, confidence: "moderate", evidence,
  summary: "The settlement folder holds the netting schedule beside the files that settle a day.",
});

const markedInTheChange = (findings, changedLines) => markTheFindingsInTheChange(findings, new ChangedLines(changedLines), CODE_UNDER_REVIEW)
  .map(finding => finding.inChange);

test("should mark a finding on a folder the change created in the change, though the judge numbered the lines of its listing", () => {
  // given
  const changedLines = {
    [NETTING_RUN]: { lines: [[1, 40]], removedAfter: [], added: true },
    [NETTING_SCHEDULE]: { lines: [[1, 25]], removedAfter: [], added: true },
    [SETTLEMENT_FILE]: { lines: [[1, 30]], removedAfter: [], added: true },
  };
  const finding = aFindingOn(theNewSettlementFolder, "S5", [{ file: "settlement/NettingSchedule.java", lines: [21] }, { file: "settlement/SettlementFile.java", lines: [22] }]);

  // when
  const marked = markedInTheChange([finding], changedLines);

  // then
  assert.deepEqual(marked, [true]);
});

test("should leave a folder finding in existing code when it names a changed file of the folder only by a line the change did not change", () => {
  // given
  const changedLines = { [NETTING_SCHEDULE]: { lines: [[12, 14]], removedAfter: [] } };
  const finding = aFindingOn(theChangedSettlementFolder, "S5", [{ file: NETTING_SCHEDULE, lines: [22] }]);

  // when
  const marked = markedInTheChange([finding], changedLines);

  // then
  assert.deepEqual(marked, [false]);
});

test("should mark a folder finding in the change when it names a changed file by its path inside the folder", () => {
  // given
  const changedLines = { [NETTING_SCHEDULE]: { lines: [[3, 3], [12, 14]], removedAfter: [] } };
  const byNameInTheFolder = aFindingOn(theChangedSettlementFolder, "S5", [{ file: "NettingSchedule.java", lines: [3] }]);
  const byTheEndOfItsPath = aFindingOn(theChangedSettlementFolder, "S5", [{ file: "settlement/NettingSchedule.java", lines: [3] }]);

  // when
  const marked = markedInTheChange([byNameInTheFolder, byTheEndOfItsPath], changedLines);

  // then
  assert.deepEqual(marked, [true, true]);
});

test("should leave a folder finding in existing code when it names only files of the folder the change did not touch", () => {
  // given
  const changedLines = { [NETTING_RUN]: { lines: [[12, 14]], removedAfter: [] } };
  const finding = aFindingOn(theChangedSettlementFolder, "S5", [{ file: SETTLEMENT_FILE, lines: [1] }, { file: NETTING_SCHEDULE, lines: [2] }]);

  // when
  const marked = markedInTheChange([finding], changedLines);

  // then
  assert.deepEqual(marked, [false]);
});

test("should leave a folder finding in existing code when only a folder whose name starts with the same words changed", () => {
  // given
  const changedLines = { [ARCHIVED_INVOICE]: { lines: [[8, 9]], removedAfter: [] } };
  const finding = aFindingOn(theInvoicesFolder, "S2", [{ file: INVOICE_TOTALS, lines: [3] }, { file: "ArchivedInvoice.java", lines: [4] }]);

  // when
  const marked = markedInTheChange([finding], changedLines);

  // then
  assert.deepEqual(marked, [false]);
});

test("should mark a finding on a class the change created in the change, whatever lines the judge quoted", () => {
  // given
  const changedLines = { [NETTING_RUN]: { lines: [[1, 40]], removedAfter: [], added: true } };
  const finding = aFindingOn(theNewNettingRun, "S2", [{ file: NETTING_RUN, lines: [52] }]);

  // when
  const marked = markedInTheChange([finding], changedLines);

  // then
  assert.deepEqual(marked, [true]);
});

test("should keep the judge's mark of existing code on a class the change created when no line it quotes changed", () => {
  // given
  const changedLines = { [NETTING_RUN]: { lines: [[5, 40]], removedAfter: [], added: true }, [SETTLEMENT_FILE]: { lines: [[3, 4]], removedAfter: [] } };
  const hiddenCalendar = { ...aFindingOn(theNewNettingRun, "CP5", [{ file: SETTLEMENT_FILE, lines: [18] }]), inChange: false };

  // when
  const marked = markedInTheChange([hiddenCalendar], changedLines);

  // then
  assert.deepEqual(marked, [false]);
});

test("should leave a finding on a changed class in existing code when no line it quotes changed", () => {
  // given
  const changedLines = { [PAYOUT_MAPPER]: { lines: [[65, 65], [219, 219], [230, 236]], removedAfter: [] } };
  const unmappedCurrency = aFindingOn(thePayoutMapper, "CP4", [{ file: PAYOUT_MAPPER, lines: [115, 116, 123, 124] }]);
  const silentFallback = aFindingOn(thePayoutMapper, "CP7", [{ file: PAYOUT_MAPPER, lines: [237, 239, 240] }]);
  const changedMapping = aFindingOn(thePayoutMapper, "CP7", [{ file: PAYOUT_MAPPER, lines: [231, 233] }]);

  // when
  const marked = markedInTheChange([unmappedCurrency, silentFallback, changedMapping], changedLines);

  // then
  assert.deepEqual(marked, [false, false, true]);
});

const theInvoicesFolderWithOnlyBodyEdits = { id: "U6", scale: "MODULE", path: INVOICES, lines: null, changeKind: "INTERNALS_CHANGED" };

const kindsOfBodyEditsIn = editedFile => new PublicChangeKinds({ files: [{ path: editedFile, kind: "modified", declarations: [] }], folders: [] });

const markedWithTheirPublicChangeKinds = (findings, changedLines, publicChangeKinds) => markTheFindingsInTheChange(findings, new ChangedLines(changedLines), [theInvoicesFolderWithOnlyBodyEdits], publicChangeKinds)
  .map(finding => finding.inChange);

test("should leave a finding on a folder whose files only had body edits in existing code when it names an edited file with no line", () => {
  // given
  const changedLines = { [INVOICE_TOTALS]: { lines: [[12, 13]], removedAfter: [] } };
  const finding = aFindingOn(theInvoicesFolderWithOnlyBodyEdits, "S5", [{ file: "invoices/InvoiceTotals.java" }, { file: "invoices/InvoiceNumbering.java" }]);

  // when
  const marked = markedWithTheirPublicChangeKinds([finding], changedLines, kindsOfBodyEditsIn(INVOICE_TOTALS));

  // then
  assert.deepEqual(marked, [false]);
});

test("should leave a finding on a folder whose files only had body edits in existing code when it names only files the change did not touch", () => {
  // given
  const changedLines = { [INVOICE_TOTALS]: { lines: [[12, 13]], removedAfter: [] } };
  const finding = aFindingOn(theInvoicesFolderWithOnlyBodyEdits, "S5", [{ file: "invoices/InvoiceNumbering.java" }, { file: "invoices/InvoiceArchive.java" }]);

  // when
  const marked = markedWithTheirPublicChangeKinds([finding], changedLines, kindsOfBodyEditsIn(INVOICE_TOTALS));

  // then
  assert.deepEqual(marked, [false]);
});

const PAYOUT_WEB = "ledger/src/main/java/com/example/ledger/payout/in/web";
const PAYOUTS_RESPONSE = `${PAYOUT_WEB}/PayoutsResponse.java`;
const PAYOUTS_CONTROLLER = `${PAYOUT_WEB}/PayoutsController.java`;
const PAYOUT_RETRY_CONTROLLER = `${PAYOUT_WEB}/PayoutRetryController.java`;
const PAYOUT_ERROR_HANDLER = `${PAYOUT_WEB}/PayoutErrorHandler.java`;

const THE_IMPORT_LINE_OF_THE_RESPONSE = 3;
const THE_ITEM_LINE_OF_THE_RESPONSE = 17;
const THE_MAPPING_LINE_OF_THE_CONTROLLER = 16;

const thePayoutWebFolder = { id: "U7", scale: "MODULE", path: PAYOUT_WEB, lines: null, changeKind: "BOUNDARY_CHANGED" };

const kindsOfTheWebFolderWith = files => new PublicChangeKinds({
  files: Object.entries(files).map(([filePath, kind]) => ({ path: filePath, kind, declarations: [] })),
  folders: [{ path: PAYOUT_WEB, kind: "modified" }],
});

const KINDS_OF_AN_ADDED_CONTROLLER = kindsOfTheWebFolderWith({ [PAYOUT_RETRY_CONTROLLER]: "created", [PAYOUTS_RESPONSE]: "unchanged" });

const CHANGED_LINES_OF_AN_ADDED_CONTROLLER_AND_A_MOVED_IMPORT = {
  [PAYOUT_RETRY_CONTROLLER]: { lines: [[1, 22]], removedAfter: [], added: true },
  [PAYOUTS_RESPONSE]: { lines: [[THE_IMPORT_LINE_OF_THE_RESPONSE, THE_IMPORT_LINE_OF_THE_RESPONSE]], removedAfter: [], added: false },
};

const markedOnTheWebFolder = (findings, changedLines, publicChangeKinds) => markTheFindingsInTheChange(findings, new ChangedLines(changedLines), [thePayoutWebFolder], publicChangeKinds)
  .map(finding => finding.inChange);

test("should leave a finding on a modified folder in existing code when the judge marked it in the change and no file it names was added, moved in or changed on its lines", () => {
  // given
  const responseBesideTheControllers = {
    ...aFindingOn(thePayoutWebFolder, "S5", [{ file: PAYOUTS_RESPONSE, lines: [THE_ITEM_LINE_OF_THE_RESPONSE] }, { file: PAYOUTS_CONTROLLER, lines: [THE_MAPPING_LINE_OF_THE_CONTROLLER] }]),
    belongingAnswers: ["PayoutRetryController.java: yes", "PayoutsController.java: yes", "PayoutsResponse.java: detail of PayoutsController"],
    inChange: true,
  };

  // when
  const marked = markedOnTheWebFolder([responseBesideTheControllers], CHANGED_LINES_OF_AN_ADDED_CONTROLLER_AND_A_MOVED_IMPORT, KINDS_OF_AN_ADDED_CONTROLLER);

  // then
  assert.deepEqual(marked, [false]);
});

test("should mark a finding on a modified folder in the change when it names a file the change added, with or without its lines", () => {
  // given
  const withALine = aFindingOn(thePayoutWebFolder, "S5", [{ file: PAYOUTS_CONTROLLER, lines: [THE_MAPPING_LINE_OF_THE_CONTROLLER] }, { file: PAYOUT_RETRY_CONTROLLER, lines: [5] }]);
  const withNoLine = aFindingOn(thePayoutWebFolder, "S5", [{ file: "PayoutRetryController.java" }]);

  // when
  const marked = markedOnTheWebFolder([withALine, withNoLine], CHANGED_LINES_OF_AN_ADDED_CONTROLLER_AND_A_MOVED_IMPORT, KINDS_OF_AN_ADDED_CONTROLLER);

  // then
  assert.deepEqual(marked, [true, true]);
});

test("should mark a finding on a modified folder in the change when a line it names is a changed line", () => {
  // given
  const theChangedErrorLine = 9;
  const changedLines = { [PAYOUT_ERROR_HANDLER]: { lines: [[theChangedErrorLine, theChangedErrorLine]], removedAfter: [], added: false } };
  const kinds = kindsOfTheWebFolderWith({ [PAYOUT_ERROR_HANDLER]: "modified" });
  const finding = aFindingOn(thePayoutWebFolder, "S5", [{ file: PAYOUT_ERROR_HANDLER, lines: [theChangedErrorLine] }, { file: PAYOUTS_CONTROLLER, lines: [THE_MAPPING_LINE_OF_THE_CONTROLLER] }]);

  // when
  const marked = markedOnTheWebFolder([finding], changedLines, kinds);

  // then
  assert.deepEqual(marked, [true]);
});

test("should leave a finding on a modified folder in existing code when the only changed line of a file it names is an import line outside its lines", () => {
  // given
  const finding = aFindingOn(thePayoutWebFolder, "S5", [{ file: PAYOUTS_RESPONSE, lines: [THE_ITEM_LINE_OF_THE_RESPONSE] }]);

  // when
  const marked = markedOnTheWebFolder([finding], CHANGED_LINES_OF_AN_ADDED_CONTROLLER_AND_A_MOVED_IMPORT, KINDS_OF_AN_ADDED_CONTROLLER);

  // then
  assert.deepEqual(marked, [false]);
});

test("should mark a finding on a modified folder in the change when it names a file the change moved in, though none of its lines changed", () => {
  // given
  const changedLines = { [PAYOUTS_RESPONSE]: { lines: [[1, 1]], removedAfter: [], added: false } };
  const kinds = kindsOfTheWebFolderWith({ [PAYOUTS_RESPONSE]: "moved" });
  const finding = aFindingOn(thePayoutWebFolder, "S5", [{ file: PAYOUTS_RESPONSE, lines: [THE_ITEM_LINE_OF_THE_RESPONSE] }]);

  // when
  const marked = markedOnTheWebFolder([finding], changedLines, kinds);

  // then
  assert.deepEqual(marked, [true]);
});

const GARDEN = "garden/src/main/java/com/example/garden";
const PLOTS = `${GARDEN}/plots`;
const SEASONS = `${GARDEN}/seasons`;
const BEDS = `${GARDEN}/beds`;
const SOIL_SAMPLES = `${BEDS}/soilsamples`;

const thePlotsFolder = { id: "U8", scale: "MODULE", path: PLOTS, lines: null, changeKind: "BOUNDARY_CHANGED" };
const theBedsFolder = { id: "U9", scale: "MODULE", path: BEDS, lines: null, changeKind: "BOUNDARY_CHANGED" };

const markedOnTheGardenFolders = (findings, changedLines, publicChangeKinds) => markTheFindingsInTheChange(findings, new ChangedLines(changedLines), [thePlotsFolder, theBedsFolder], publicChangeKinds)
  .map(finding => finding.inChange);

const PLOT_PLANNER_MOVED_TO_BEDS_AND_SEASONS_CREATED = {
  changedLines: {
    [`${BEDS}/PlotPlanner.java`]: { lines: [[1, 1]], removedAfter: [], added: false },
    [`${SEASONS}/SowingSeason.java`]: { lines: [[1, 20]], removedAfter: [], added: true },
  },
  kinds: new PublicChangeKinds({
    files: [{ path: `${BEDS}/PlotPlanner.java`, kind: "moved", declarations: [] }, { path: `${SEASONS}/SowingSeason.java`, kind: "created", declarations: [] }],
    folders: [{ path: PLOTS, kind: "modified" }, { path: BEDS, kind: "modified" }, { path: SEASONS, kind: "created" }],
    pathsMovedAway: [`${PLOTS}/PlotPlanner.java`],
  }),
};

const aFolderFindingWithAnswers = (folder, evidence, belongingAnswers) => ({ ...aFindingOn(folder, "S5", evidence), belongingAnswers });

test("should mark a finding on a folder a class moved out of in the change when an answer names a created sibling folder as the other place, though its evidence names only untouched files", () => {
  // given
  const { changedLines, kinds } = PLOT_PLANNER_MOVED_TO_BEDS_AND_SEASONS_CREATED;
  const sowingCalendar = aFolderFindingWithAnswers(thePlotsFolder, [{ file: `${PLOTS}/PlotSize.java` }, { file: `${PLOTS}/SowingCalendar.java` }], ["PlotSize.java: yes", "SowingCalendar.java: other place com/example/garden/seasons"]);

  // when
  const marked = markedOnTheGardenFolders([sowingCalendar], changedLines, kinds);

  // then
  assert.deepEqual(marked, [true]);
});

test("should mark a finding on a folder in the change when an answer names a child the change moved out of it", () => {
  // given
  const { changedLines, kinds } = PLOT_PLANNER_MOVED_TO_BEDS_AND_SEASONS_CREATED;
  const plannerAnswer = aFolderFindingWithAnswers(thePlotsFolder, [{ file: `${PLOTS}/PlotSize.java`, lines: [4] }], ["PlotSize.java: yes", "PlotPlanner.java: other place beds"]);

  // when
  const marked = markedOnTheGardenFolders([plannerAnswer], changedLines, kinds);

  // then
  assert.deepEqual(marked, [true]);
});

test("should leave a finding on a folder in existing code when only a yes answer or an answer naming an untouched place names a child the change added", () => {
  // given
  const { changedLines, kinds } = PLOT_PLANNER_MOVED_TO_BEDS_AND_SEASONS_CREATED;
  const onlyYesForTheMovedIn = aFolderFindingWithAnswers(theBedsFolder, [{ file: `${BEDS}/BedEdging.java`, lines: [6] }], ["PlotPlanner.java: yes", "BedEdging.java: other place borders"]);

  // when
  const marked = markedOnTheGardenFolders([onlyYesForTheMovedIn], changedLines, kinds);

  // then
  assert.deepEqual(marked, [false]);
});

test("should mark a finding on a folder in the change when its evidence names a unit file and an answer names a created subfolder", () => {
  // given
  const changedLines = { [`${SOIL_SAMPLES}/SoilSample.java`]: { lines: [[1, 12]], removedAfter: [], added: true } };
  const kinds = new PublicChangeKinds({
    files: [{ path: `${SOIL_SAMPLES}/SoilSample.java`, kind: "created", declarations: [] }],
    folders: [{ path: SOIL_SAMPLES, kind: "created" }, { path: BEDS, kind: "modified" }],
  });
  const soilSamples = aFolderFindingWithAnswers(theBedsFolder, [{ file: `${BEDS}/U2-judge-simplicity-module.md`, lines: [12, 13, 14] }], ["Bed.java: yes", "soilsamples/: other place soiltests", "soiltests/: yes"]);

  // when
  const marked = markedOnTheGardenFolders([soilSamples], changedLines, kinds);

  // then
  assert.deepEqual(marked, [true]);
});

for (const { answer, isMarked } of [
  { answer: "SowingCalendar.java: other place com/example/garden/seasons", isMarked: true },
  { answer: "(PlotPlanner.java): other place beds", isMarked: true },
  { answer: "`PlotPlanner.java` : other place beds", isMarked: true },
  { answer: "(PlotPlanner.java): yes", isMarked: false },
  { answer: "PlotPlanner.java (the planner): other place seasons", isMarked: false },
  { answer: "the PlotPlanner.java: other place beds", isMarked: false },
  { answer: "(shop)/PlotSize.java: other place borders", isMarked: false },
]) {
  test(`should ${isMarked ? "mark a finding on a folder in the change" : "leave a finding on a folder in existing code"} when its answer reads ${answer}`, () => {
    // given
    const { changedLines, kinds } = PLOT_PLANNER_MOVED_TO_BEDS_AND_SEASONS_CREATED;
    const finding = aFolderFindingWithAnswers(thePlotsFolder, [{ file: `${PLOTS}/PlotSize.java`, lines: [4] }], [answer]);

    // when
    const marked = markedOnTheGardenFolders([finding], changedLines, kinds);

    // then
    assert.deepEqual(marked, [isMarked]);
  });
}

const REVIEW = path.join(scripts, "runReview.mjs");

const LEDGER = "ledger/src/main/java/com/example/ledger";

const A_FILE_LIST_LINE_NUMBER = 21;

const javaClass = (name, body = ["    public int days() {", "        return 2;", "    }"]) => [`package com.example.ledger;`, "", `public class ${name} {`, ...body, "}"];

const runFolders = [];

after(() => { for (const folder of runFolders) fs.rmSync(folder, { recursive: true, force: true }); });

const review = (...args) => execFileSync("node", [REVIEW, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

const preparedRunOf = (base, change) => {
  const run = createTemporaryFolder("laminar-in-the-change-run-");
  runFolders.push(run);
  const { repository } = scratchChange(base, change);
  review("extract", "--run", run, "--repo", repository, "--range", "main...change");
  review("prepare", "--run", run);
  return run;
};

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

const findModuleUnderReview = (run, judgeType, folder) => readJson(path.join(run, "prepare.json")).codeUnderReview
  .find(listedCodeUnderReview => listedCodeUnderReview.judgeType === judgeType && listedCodeUnderReview.path === folder);

const moduleUnderReviewOf = (run, folder) => findModuleUnderReview(run, "judge-simplicity-module", folder);

const innerModuleUnderReviewOf = (run, folder) => findModuleUnderReview(run, "judge-simplicity-module-inner-abstractions", folder);

const folderFinding = (codeUnderReview, files) => ({
  check: "S5",
  codeUnderReviewId: codeUnderReview.id,
  summary: "The settlement folder holds the netting schedule beside the files that settle a day.",
  direction: "Move the schedule into a folder named for when netting runs.",
  confidence: "moderate",
  evidence: files.map(file => ({ file, lines: [A_FILE_LIST_LINE_NUMBER] })),
  belongingAnswers: files.map(file => `${path.basename(file)}: other place netting schedule`),
});

const mergedItemsOf = (run, findings) => {
  const judgeReturnFile = path.join(run, "possible-findings.json");
  fs.writeFileSync(judgeReturnFile, JSON.stringify({ findings, covered: [], notRun: [] }));
  review("merge", "--run", run, "--findings", judgeReturnFile);
  return readJson(path.join(run, "merge.json")).draftLines.items;
};

test("should keep a finding on a folder the change created in the change through the merge", () => {
  // given
  const run = preparedRunOf({ "README.md": ["ledger"] }, {
    [`${LEDGER}/settlement/NettingRun.java`]: javaClass("NettingRun"),
    [`${LEDGER}/settlement/NettingSchedule.java`]: javaClass("NettingSchedule"),
    [`${LEDGER}/settlement/SettlementFile.java`]: javaClass("SettlementFile"),
  });
  const settlement = moduleUnderReviewOf(run, `${LEDGER}/settlement`);

  // when
  const items = mergedItemsOf(run, [folderFinding(settlement, ["settlement/NettingSchedule.java"])]);

  // then
  assert.deepEqual(items.map(item => [item.displayName, item.inChange]), [[`${LEDGER}/settlement`, true]]);
});

test("should leave a folder finding in existing code through the merge when the change added a file to the folder that the finding does not name", () => {
  // given
  const base = {
    [`${LEDGER}/settlement/NettingRun.java`]: javaClass("NettingRun"),
    [`${LEDGER}/settlement/SettlementFile.java`]: javaClass("SettlementFile"),
  };
  const run = preparedRunOf(base, { ...base, [`${LEDGER}/settlement/NettingSchedule.java`]: javaClass("NettingSchedule") });
  const settlement = moduleUnderReviewOf(run, `${LEDGER}/settlement`);

  // when
  const items = mergedItemsOf(run, [folderFinding(settlement, [`${LEDGER}/settlement/SettlementFile.java`])]);

  // then
  assert.deepEqual(items.map(item => [item.displayName, item.inChange]), [[`${LEDGER}/settlement`, false]]);
});

const PAYOUTS = `${LEDGER}/payouts`;
const WAYS_TO_PAY_OUT = [`${PAYOUTS}/CardPayout.java`, `${PAYOUTS}/SepaPayout.java`, `${PAYOUTS}/WirePayout.java`];
const PAYOUT_CHOOSER = `${PAYOUTS}/PayoutChooser.java`;

const prepareRunThatAddsAChooserBesideTheWays = () => {
  const waysToPayOut = Object.fromEntries(WAYS_TO_PAY_OUT.map(file => [file, javaClass(path.basename(file, ".java"))]));
  return preparedRunOf(waysToPayOut, { ...waysToPayOut, [PAYOUT_CHOOSER]: javaClass("PayoutChooser") });
};

const buildFindingOnTheWays = (run, filesInTheEvidence) => ({
  check: "S5",
  codeUnderReviewId: innerModuleUnderReviewOf(run, PAYOUTS).id,
  summary: "The payouts folder holds the ways to pay out and no folder names them.",
  confidence: "high",
  missingName: "payout ways",
  details: WAYS_TO_PAY_OUT.map(file => path.basename(file)),
  evidence: filesInTheEvidence.map(file => ({ file })),
  belongingAnswers: ["PayoutChooser.java: yes", ...WAYS_TO_PAY_OUT.map(file => `${path.basename(file)}: detail of payout ways`)],
});

test("should mark a folder finding in the change through the merge when its evidence names the added file that takes the older details as 1 thing", () => {
  // given
  const run = prepareRunThatAddsAChooserBesideTheWays();
  const finding = buildFindingOnTheWays(run, [...WAYS_TO_PAY_OUT, PAYOUT_CHOOSER]);

  // when
  const items = mergedItemsOf(run, [finding]);

  // then
  assert.deepEqual(items.map(item => [item.displayName, item.inChange]), [[PAYOUTS, true]]);
});

test("should leave a folder finding in existing code through the merge when its evidence names only the older details and not the added file beside them", () => {
  // given
  const run = prepareRunThatAddsAChooserBesideTheWays();
  const finding = buildFindingOnTheWays(run, WAYS_TO_PAY_OUT);

  // when
  const items = mergedItemsOf(run, [finding]);

  // then
  assert.deepEqual(items.map(item => [item.displayName, item.inChange]), [[PAYOUTS, false]]);
});

const SETTLEMENT_BEFORE_THE_SPLIT = {
  [`${LEDGER}/settlement/NettingRun.java`]: javaClass("NettingRun"),
  [`${LEDGER}/settlement/SettlementFile.java`]: javaClass("SettlementFile"),
  [`${LEDGER}/settlement/PayoutFee.java`]: javaClass("PayoutFee", ["    public int feeCents(int payoutCents) {", "        int feeCents = payoutCents / 100;", "        return Math.max(25, feeCents);", "    }"]),
};

test("should leave a finding on a folder a file left in existing code through the merge when it names only files the change did not touch", () => {
  // given
  const payoutFeeMovedToFees = { [`${LEDGER}/settlement/PayoutFee.java`]: null, [`${LEDGER}/fees/PayoutFee.java`]: SETTLEMENT_BEFORE_THE_SPLIT[`${LEDGER}/settlement/PayoutFee.java`] };
  const run = preparedRunOf(SETTLEMENT_BEFORE_THE_SPLIT, payoutFeeMovedToFees);
  const settlement = moduleUnderReviewOf(run, `${LEDGER}/settlement`);
  const markedExistingByTheJudge = { ...folderFinding(settlement, ["settlement/SettlementFile.java", "settlement/NettingRun.java"]), inChange: false };

  // when
  const items = mergedItemsOf(run, [markedExistingByTheJudge]);

  // then
  assert.deepEqual(items.map(item => [item.displayName, item.inChange]), [[`${LEDGER}/settlement`, false]]);
});

const PAYOUT_FEES = `${LEDGER}/fees/PayoutFees.java`;

const payoutFees = (divisor, minimumCents) => javaClass("PayoutFees", [
  "    public int feeCents(int payoutCents) {",
  `        int feeCents = payoutCents / ${divisor};`,
  `        return Math.max(${minimumCents}, feeCents);`,
  "    }",
]);

const THE_LINE_THE_FIRST_ROUND_CHANGED = 5;

const commitTheSecondRound = (repository, files) => {
  const git = (...args) => execFileSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args], { cwd: repository, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const lastReviewed = git("rev-parse", "HEAD").trim();
  for (const [given, lines] of Object.entries(files)) fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  git("commit", "--quiet", "-am", "the fix after the review");
  return lastReviewed;
};

const preparedRunOfTheSecondRound = kindBaseArguments => {
  const run = createTemporaryFolder("laminar-in-the-change-run-");
  runFolders.push(run);
  const { repository } = scratchChange({ [PAYOUT_FEES]: payoutFees(100, 25) }, { [PAYOUT_FEES]: payoutFees(50, 25) });
  const lastReviewed = commitTheSecondRound(repository, { [PAYOUT_FEES]: payoutFees(50, 30) });
  review("extract", "--run", run, "--repo", repository, "--range", `${lastReviewed}..change`, ...kindBaseArguments);
  review("prepare", "--run", run);
  return run;
};

const methodUnderReviewOf = (run, displayName) => readJson(path.join(run, "prepare.json")).codeUnderReview
  .find(listedCodeUnderReview => listedCodeUnderReview.judgeType === "judge-simplicity-method" && listedCodeUnderReview.displayName === displayName);

const findingOnTheFirstRoundLine = codeUnderReview => ({
  check: "S2",
  codeUnderReviewId: codeUnderReview.id,
  summary: "feeCents halves the divisor of the fee, so a payout pays twice the fee its name predicts.",
  confidence: "moderate",
  evidence: [{ file: PAYOUT_FEES, lines: [THE_LINE_THE_FIRST_ROUND_CHANGED] }],
});

test("should mark a finding on a line an earlier round of the branch changed in the change when the kind base is the start of the branch", () => {
  // given
  const run = preparedRunOfTheSecondRound(["--kind-base", "main"]);
  const feeCents = methodUnderReviewOf(run, "PayoutFees#feeCents");

  // when
  const items = mergedItemsOf(run, [findingOnTheFirstRoundLine(feeCents)]);

  // then
  assert.deepEqual(items.map(item => [item.displayName, item.inChange]), [["PayoutFees#feeCents", true]]);
});

test("should mark a finding on a line an earlier round changed as existing code when no kind base is given", () => {
  // given
  const run = preparedRunOfTheSecondRound([]);
  const feeCents = methodUnderReviewOf(run, "PayoutFees#feeCents");

  // when
  const items = mergedItemsOf(run, [findingOnTheFirstRoundLine(feeCents)]);

  // then
  assert.deepEqual(items.map(item => [item.displayName, item.inChange]), [["PayoutFees#feeCents", false]]);
});

const theKindsSinceTheStartOfTheBranch = new PublicChangeKinds({ kindBase: "main" });

const markedSinceTheKindBase = (findings, publicChangeKinds) => markTheFindingsInTheChange(findings, new ChangedLines({}), [thePayoutMapper], publicChangeKinds)
  .map(finding => finding.inChange);

test("should mark a finding as existing code when the kind base is given and the branch holds no changed line since it", () => {
  // given
  const unmappedCurrency = aFindingOn(thePayoutMapper, "CP4", [{ file: PAYOUT_MAPPER, lines: [115, 116] }]);

  // when
  const marked = markedSinceTheKindBase([unmappedCurrency], theKindsSinceTheStartOfTheBranch);

  // then
  assert.deepEqual(marked, [false]);
});

test("should keep the judge's mark of the change when the kind base is given and the branch holds no changed line since it", () => {
  // given
  const markedInTheChangeByTheJudge = { ...aFindingOn(thePayoutMapper, "CP4", [{ file: PAYOUT_MAPPER, lines: [115, 116] }]), inChange: true };

  // when
  const marked = markedSinceTheKindBase([markedInTheChangeByTheJudge], theKindsSinceTheStartOfTheBranch);

  // then
  assert.deepEqual(marked, [true]);
});

test("should leave a finding unmarked when no kind base is given and the change holds no changed line", () => {
  // given
  const unmappedCurrency = aFindingOn(thePayoutMapper, "CP4", [{ file: PAYOUT_MAPPER, lines: [115, 116] }]);

  // when
  const marked = markedSinceTheKindBase([unmappedCurrency], new PublicChangeKinds());

  // then
  assert.deepEqual(marked, [undefined]);
});

const PAYOUT_LIMITS = `${LEDGER}/fees/PayoutLimits.java`;

const FEE_CENTS = ["    public int feeCents(int payoutCents) {", "        return payoutCents / 100;", "    }"];

const REFUND_FEE_CENTS = ["    public int refundFeeCents(int refundCents) {", "        int feeCents = refundCents / 200;", "        return Math.max(10, feeCents);", "    }"];

const THE_FIRST_LINE_OF_THE_REFUND_FEE = 8;

const payoutLimits = maximumCents => javaClass("PayoutLimits", ["    public int maximumCents() {", `        return ${maximumCents};`, "    }"]);

const preparedRunOfTheRoundThatRevertedTheBranch = kindBaseArguments => {
  const run = createTemporaryFolder("laminar-in-the-change-run-");
  runFolders.push(run);
  const { repository } = scratchChange({ [PAYOUT_FEES]: payoutFees(100, 25) }, { [PAYOUT_FEES]: payoutFees(50, 25) });
  const lastReviewed = commitTheSecondRound(repository, { [PAYOUT_FEES]: payoutFees(100, 25) });
  review("extract", "--run", run, "--repo", repository, "--range", `${lastReviewed}..change`, ...kindBaseArguments);
  review("prepare", "--run", run);
  return run;
};

test("should mark a finding as existing code when a later round reverted every change of the branch since the kind base", () => {
  // given
  const run = preparedRunOfTheRoundThatRevertedTheBranch(["--kind-base", "main"]);
  const feeCents = methodUnderReviewOf(run, "PayoutFees#feeCents");

  // when
  const items = mergedItemsOf(run, [findingOnTheFirstRoundLine(feeCents)]);

  // then
  assert.deepEqual(items.map(item => [item.displayName, item.inChange]), [["PayoutFees#feeCents", false]]);
});

const preparedRunOfTheRoundThatRestoredARemovedMethod = kindBaseArguments => {
  const run = createTemporaryFolder("laminar-in-the-change-run-");
  runFolders.push(run);
  const withTheRefundFee = javaClass("PayoutFees", [...FEE_CENTS, "", ...REFUND_FEE_CENTS]);
  const base = { [PAYOUT_FEES]: withTheRefundFee, [PAYOUT_LIMITS]: payoutLimits(500000) };
  const { repository } = scratchChange(base, { [PAYOUT_FEES]: javaClass("PayoutFees", FEE_CENTS), [PAYOUT_LIMITS]: payoutLimits(750000) });
  const lastReviewed = commitTheSecondRound(repository, { [PAYOUT_FEES]: withTheRefundFee });
  review("extract", "--run", run, "--repo", repository, "--range", `${lastReviewed}..change`, ...kindBaseArguments);
  review("prepare", "--run", run);
  return run;
};

const findingOnTheRefundFee = codeUnderReview => ({
  check: "S2",
  codeUnderReviewId: codeUnderReview.id,
  summary: "refundFeeCents floors the fee at 10 cents, so a small refund pays more than its name predicts.",
  confidence: "moderate",
  evidence: [{ file: PAYOUT_FEES, lines: [THE_FIRST_LINE_OF_THE_REFUND_FEE + 2] }],
});

test("should mark a finding on a method an earlier round removed and a later round restored as existing code when the kind base is the start of the branch", () => {
  // given
  const run = preparedRunOfTheRoundThatRestoredARemovedMethod(["--kind-base", "main"]);
  const refundFeeCents = methodUnderReviewOf(run, "PayoutFees#refundFeeCents");

  // when
  const items = mergedItemsOf(run, [findingOnTheRefundFee(refundFeeCents)]);

  // then
  assert.deepEqual(items.map(item => [item.displayName, item.inChange]), [["PayoutFees#refundFeeCents", false]]);
});

test("should mark a finding on a method the last round restored in the change when no kind base is given", () => {
  // given
  const run = preparedRunOfTheRoundThatRestoredARemovedMethod([]);
  const refundFeeCents = methodUnderReviewOf(run, "PayoutFees#refundFeeCents");

  // when
  const items = mergedItemsOf(run, [findingOnTheRefundFee(refundFeeCents)]);

  // then
  assert.deepEqual(items.map(item => [item.displayName, item.inChange]), [["PayoutFees#refundFeeCents", true]]);
});

const LOAN_CALENDAR = "seedlibrary/src/main/java/com/example/seedlibrary/loans/LoanCalendar.java";

const LOAN_PERIOD_DAYS = 21;

const LONGER_LOAN_PERIOD_DAYS = 28;

const loanCalendarWith = methods => ["package com.example.seedlibrary.loans;", "", "import java.time.LocalDate;", "", "public class LoanCalendar {", ...methods, "}"];

const dueDateForWith = loanPeriodDays => ["    public LocalDate dueDateFor(LocalDate borrowedOn) {", `        return borrowedOn.plusDays(${loanPeriodDays});`, "    }"];

const RENEWAL_DATE_FOR = ["", "    public LocalDate renewalDateFor(LocalDate dueOn) {", "        return dueOn.plusDays(14);", "    }"];

const readScriptFindingOn = (run, displayName) => readJson(path.join(run, "merge.json")).groups
  .flatMap(group => group.possibleFindings)
  .find(possibleFinding => possibleFinding.scriptRaised && possibleFinding.displayName === displayName);

test("should mark a script finding on a method name the change did not write as existing code when the change wrote another line of its file", () => {
  // given
  const run = preparedRunOf({ [LOAN_CALENDAR]: loanCalendarWith(dueDateForWith(LOAN_PERIOD_DAYS)) }, { [LOAN_CALENDAR]: loanCalendarWith(dueDateForWith(LONGER_LOAN_PERIOD_DAYS)) });

  // when
  mergedItemsOf(run, []);

  // then
  const relatingWordFinding = readScriptFindingOn(run, "LoanCalendar#dueDateFor");
  assert.equal(relatingWordFinding.check, "S2");
  assert.equal(relatingWordFinding.inChange, false);
});

test("should mark a script finding on a method name the change wrote in the change", () => {
  // given
  const run = preparedRunOf({ [LOAN_CALENDAR]: loanCalendarWith(dueDateForWith(LOAN_PERIOD_DAYS)) }, { [LOAN_CALENDAR]: loanCalendarWith([...dueDateForWith(LOAN_PERIOD_DAYS), ...RENEWAL_DATE_FOR]) });

  // when
  mergedItemsOf(run, []);

  // then
  const relatingWordFinding = readScriptFindingOn(run, "LoanCalendar#renewalDateFor");
  assert.equal(relatingWordFinding.check, "S2");
  assert.equal(relatingWordFinding.inChange, true);
});
