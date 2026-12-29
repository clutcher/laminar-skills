import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./judged-code-fixture.mjs";

const { markWhetherItIsInTheChange } = await import(path.join(scripts, "review/findings/marks/ChangeMark.mjs"));
const { ChangedLines } = await import(path.join(scripts, "code/inputs/change/ChangedLines.mjs"));
const { PublicChangeKinds } = await import(path.join(scripts, "code/inputs/change/PublicChangeKinds.mjs"));

const createCode = ({ scale, isCreatedInTheChange = false, ...code }) => ({ ...code, scale, isAModule: scale === "module", isCreatedInTheChange });

const SETTLEMENT = "ledger/src/main/java/com/example/ledger/settlement";
const NETTING_RUN = `${SETTLEMENT}/NettingRun.java`;
const NETTING_SCHEDULE = `${SETTLEMENT}/NettingSchedule.java`;
const SETTLEMENT_FILE = `${SETTLEMENT}/SettlementFile.java`;
const PAYOUT_MAPPER = "ledger/src/main/java/com/example/ledger/payout/in/graphql/PayoutMapper.java";
const INVOICES = "ledger/src/main/java/com/example/ledger/invoices";
const INVOICE_TOTALS = `${INVOICES}/InvoiceTotals.java`;
const ARCHIVED_INVOICE = "ledger/src/main/java/com/example/ledger/invoices-archive/ArchivedInvoice.java";

const theNewSettlementFolder = createCode({ scale: "module", path: SETTLEMENT, lines: null, isCreatedInTheChange: true });
const theChangedSettlementFolder = createCode({ scale: "module", path: SETTLEMENT, lines: null });
const theInvoicesFolder = createCode({ scale: "module", path: INVOICES, lines: null });
const thePayoutMapper = createCode({ scale: "class", path: PAYOUT_MAPPER, lines: { from: 34, to: 292 } });
const theNewNettingRun = createCode({ scale: "class", path: NETTING_RUN, lines: { from: 5, to: 40 }, isCreatedInTheChange: true });

const aFindingOn = (code, check, evidence) => ({
  code, check, confidence: "moderate", evidence,
  summary: "The settlement folder holds the netting schedule beside the files that settle a day.",
});

const NO_KINDS = new PublicChangeKinds();

// Whether each finding is in the change, given beside it the code that its judge was asked about.
const markEach = (findings, changedLines, publicChangeKinds = NO_KINDS) => findings
  .map(({ code, ...finding }) => markWhetherItIsInTheChange(finding, code, { isWhollyNew: false, changedLines: new ChangedLines(changedLines), publicChangeKinds }).inChange);

test("should mark a finding on a folder the change created in the change, though the judge numbered the lines of its listing", () => {
  // given
  const changedLines = {
    [NETTING_RUN]: { lines: [[1, 40]], removedAfter: [], added: true },
    [NETTING_SCHEDULE]: { lines: [[1, 25]], removedAfter: [], added: true },
    [SETTLEMENT_FILE]: { lines: [[1, 30]], removedAfter: [], added: true },
  };
  const finding = aFindingOn(theNewSettlementFolder, "S5", [{ file: "settlement/NettingSchedule.java", lines: [21] }, { file: "settlement/SettlementFile.java", lines: [22] }]);

  // when
  const marked = markEach([finding], changedLines);

  // then
  assert.deepEqual(marked, [true]);
});

test("should leave a folder finding in existing code when it names a changed file of the folder only by a line the change did not change", () => {
  // given
  const changedLines = { [NETTING_SCHEDULE]: { lines: [[12, 14]], removedAfter: [] } };
  const finding = aFindingOn(theChangedSettlementFolder, "S5", [{ file: NETTING_SCHEDULE, lines: [22] }]);

  // when
  const marked = markEach([finding], changedLines);

  // then
  assert.deepEqual(marked, [false]);
});

test("should mark a folder finding in the change when it names a changed file by its path inside the folder", () => {
  // given
  const changedLines = { [NETTING_SCHEDULE]: { lines: [[3, 3], [12, 14]], removedAfter: [] } };
  const byNameInTheFolder = aFindingOn(theChangedSettlementFolder, "S5", [{ file: "NettingSchedule.java", lines: [3] }]);
  const byTheEndOfItsPath = aFindingOn(theChangedSettlementFolder, "S5", [{ file: "settlement/NettingSchedule.java", lines: [3] }]);

  // when
  const marked = markEach([byNameInTheFolder, byTheEndOfItsPath], changedLines);

  // then
  assert.deepEqual(marked, [true, true]);
});

test("should leave a folder finding in existing code when it names only files of the folder the change did not touch", () => {
  // given
  const changedLines = { [NETTING_RUN]: { lines: [[12, 14]], removedAfter: [] } };
  const finding = aFindingOn(theChangedSettlementFolder, "S5", [{ file: SETTLEMENT_FILE, lines: [1] }, { file: NETTING_SCHEDULE, lines: [2] }]);

  // when
  const marked = markEach([finding], changedLines);

  // then
  assert.deepEqual(marked, [false]);
});

test("should leave a folder finding in existing code when only a folder whose name starts with the same words changed", () => {
  // given
  const changedLines = { [ARCHIVED_INVOICE]: { lines: [[8, 9]], removedAfter: [] } };
  const finding = aFindingOn(theInvoicesFolder, "S2", [{ file: INVOICE_TOTALS, lines: [3] }, { file: "ArchivedInvoice.java", lines: [4] }]);

  // when
  const marked = markEach([finding], changedLines);

  // then
  assert.deepEqual(marked, [false]);
});

test("should mark a finding on a class the change created in the change, whatever lines the judge quoted", () => {
  // given
  const changedLines = { [NETTING_RUN]: { lines: [[1, 40]], removedAfter: [], added: true } };
  const finding = aFindingOn(theNewNettingRun, "S2", [{ file: NETTING_RUN, lines: [52] }]);

  // when
  const marked = markEach([finding], changedLines);

  // then
  assert.deepEqual(marked, [true]);
});

test("should keep the judge's mark of existing code on a class the change created when no line it quotes changed", () => {
  // given
  const changedLines = { [NETTING_RUN]: { lines: [[5, 40]], removedAfter: [], added: true }, [SETTLEMENT_FILE]: { lines: [[3, 4]], removedAfter: [] } };
  const hiddenCalendar = { ...aFindingOn(theNewNettingRun, "CP5", [{ file: SETTLEMENT_FILE, lines: [18] }]), inChange: false };

  // when
  const marked = markEach([hiddenCalendar], changedLines);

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
  const marked = markEach([unmappedCurrency, silentFallback, changedMapping], changedLines);

  // then
  assert.deepEqual(marked, [false, false, true]);
});

const theInvoicesFolderWithOnlyBodyEdits = createCode({ scale: "module", path: INVOICES, lines: null });

const kindsOfBodyEditsIn = editedFile => new PublicChangeKinds({ files: [{ path: editedFile, kind: "modified", declarations: [] }], folders: [] });

test("should leave a finding on a folder whose files only had body edits in existing code when it names an edited file with no line", () => {
  // given
  const changedLines = { [INVOICE_TOTALS]: { lines: [[12, 13]], removedAfter: [] } };
  const finding = aFindingOn(theInvoicesFolderWithOnlyBodyEdits, "S5", [{ file: "invoices/InvoiceTotals.java" }, { file: "invoices/InvoiceNumbering.java" }]);

  // when
  const marked = markEach([finding], changedLines, kindsOfBodyEditsIn(INVOICE_TOTALS));

  // then
  assert.deepEqual(marked, [false]);
});

test("should leave a finding on a folder whose files only had body edits in existing code when it names only files the change did not touch", () => {
  // given
  const changedLines = { [INVOICE_TOTALS]: { lines: [[12, 13]], removedAfter: [] } };
  const finding = aFindingOn(theInvoicesFolderWithOnlyBodyEdits, "S5", [{ file: "invoices/InvoiceNumbering.java" }, { file: "invoices/InvoiceArchive.java" }]);

  // when
  const marked = markEach([finding], changedLines, kindsOfBodyEditsIn(INVOICE_TOTALS));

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

const thePayoutWebFolder = createCode({ scale: "module", path: PAYOUT_WEB, lines: null });

const kindsOfTheWebFolderWith = files => new PublicChangeKinds({
  files: Object.entries(files).map(([filePath, kind]) => ({ path: filePath, kind, declarations: [] })),
  folders: [{ path: PAYOUT_WEB, kind: "modified" }],
});

const KINDS_OF_AN_ADDED_CONTROLLER = kindsOfTheWebFolderWith({ [PAYOUT_RETRY_CONTROLLER]: "created", [PAYOUTS_RESPONSE]: "unchanged" });

const CHANGED_LINES_OF_AN_ADDED_CONTROLLER_AND_A_MOVED_IMPORT = {
  [PAYOUT_RETRY_CONTROLLER]: { lines: [[1, 22]], removedAfter: [], added: true },
  [PAYOUTS_RESPONSE]: { lines: [[THE_IMPORT_LINE_OF_THE_RESPONSE, THE_IMPORT_LINE_OF_THE_RESPONSE]], removedAfter: [], added: false },
};

test("should leave a finding on a modified folder in existing code when the judge marked it in the change and no file it names was added, moved in or changed on its lines", () => {
  // given
  const responseBesideTheControllers = {
    ...aFindingOn(thePayoutWebFolder, "S5", [{ file: PAYOUTS_RESPONSE, lines: [THE_ITEM_LINE_OF_THE_RESPONSE] }, { file: PAYOUTS_CONTROLLER, lines: [THE_MAPPING_LINE_OF_THE_CONTROLLER] }]),
    belongingAnswers: ["PayoutRetryController.java: yes", "PayoutsController.java: yes", "PayoutsResponse.java: detail of PayoutsController"],
    inChange: true,
  };

  // when
  const marked = markEach([responseBesideTheControllers], CHANGED_LINES_OF_AN_ADDED_CONTROLLER_AND_A_MOVED_IMPORT, KINDS_OF_AN_ADDED_CONTROLLER);

  // then
  assert.deepEqual(marked, [false]);
});

test("should mark a finding on a modified folder in the change when it names a file the change added, with or without its lines", () => {
  // given
  const withALine = aFindingOn(thePayoutWebFolder, "S5", [{ file: PAYOUTS_CONTROLLER, lines: [THE_MAPPING_LINE_OF_THE_CONTROLLER] }, { file: PAYOUT_RETRY_CONTROLLER, lines: [5] }]);
  const withNoLine = aFindingOn(thePayoutWebFolder, "S5", [{ file: "PayoutRetryController.java" }]);

  // when
  const marked = markEach([withALine, withNoLine], CHANGED_LINES_OF_AN_ADDED_CONTROLLER_AND_A_MOVED_IMPORT, KINDS_OF_AN_ADDED_CONTROLLER);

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
  const marked = markEach([finding], changedLines, kinds);

  // then
  assert.deepEqual(marked, [true]);
});

test("should leave a finding on a modified folder in existing code when the only changed line of a file it names is an import line outside its lines", () => {
  // given
  const finding = aFindingOn(thePayoutWebFolder, "S5", [{ file: PAYOUTS_RESPONSE, lines: [THE_ITEM_LINE_OF_THE_RESPONSE] }]);

  // when
  const marked = markEach([finding], CHANGED_LINES_OF_AN_ADDED_CONTROLLER_AND_A_MOVED_IMPORT, KINDS_OF_AN_ADDED_CONTROLLER);

  // then
  assert.deepEqual(marked, [false]);
});

test("should mark a finding on a modified folder in the change when it names a file the change moved in, though none of its lines changed", () => {
  // given
  const changedLines = { [PAYOUTS_RESPONSE]: { lines: [[1, 1]], removedAfter: [], added: false } };
  const kinds = kindsOfTheWebFolderWith({ [PAYOUTS_RESPONSE]: "moved" });
  const finding = aFindingOn(thePayoutWebFolder, "S5", [{ file: PAYOUTS_RESPONSE, lines: [THE_ITEM_LINE_OF_THE_RESPONSE] }]);

  // when
  const marked = markEach([finding], changedLines, kinds);

  // then
  assert.deepEqual(marked, [true]);
});

const GARDEN = "garden/src/main/java/com/example/garden";
const PLOTS = `${GARDEN}/plots`;
const SEASONS = `${GARDEN}/seasons`;
const BEDS = `${GARDEN}/beds`;
const SOIL_SAMPLES = `${BEDS}/soilsamples`;

const thePlotsFolder = createCode({ scale: "module", path: PLOTS, lines: null });
const theBedsFolder = createCode({ scale: "module", path: BEDS, lines: null });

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

test("should mark a finding on a folder a class moved out of in the change when an answer names a created folder beside it as the other place, though its evidence names only untouched files", () => {
  // given
  const { changedLines, kinds } = PLOT_PLANNER_MOVED_TO_BEDS_AND_SEASONS_CREATED;
  const sowingCalendar = aFolderFindingWithAnswers(thePlotsFolder, [{ file: `${PLOTS}/PlotSize.java` }, { file: `${PLOTS}/SowingCalendar.java` }], ["PlotSize.java: yes", "SowingCalendar.java: other place com/example/garden/seasons"]);

  // when
  const marked = markEach([sowingCalendar], changedLines, kinds);

  // then
  assert.deepEqual(marked, [true]);
});

test("should mark a finding on a folder in the change when an answer names an inner abstraction the change moved out of it", () => {
  // given
  const { changedLines, kinds } = PLOT_PLANNER_MOVED_TO_BEDS_AND_SEASONS_CREATED;
  const plannerAnswer = aFolderFindingWithAnswers(thePlotsFolder, [{ file: `${PLOTS}/PlotSize.java`, lines: [4] }], ["PlotSize.java: yes", "PlotPlanner.java: other place beds"]);

  // when
  const marked = markEach([plannerAnswer], changedLines, kinds);

  // then
  assert.deepEqual(marked, [true]);
});

test("should leave a finding on a folder in existing code when only a yes answer or an answer naming an untouched place names an inner abstraction the change added", () => {
  // given
  const { changedLines, kinds } = PLOT_PLANNER_MOVED_TO_BEDS_AND_SEASONS_CREATED;
  const onlyYesForTheMovedIn = aFolderFindingWithAnswers(theBedsFolder, [{ file: `${BEDS}/BedEdging.java`, lines: [6] }], ["PlotPlanner.java: yes", "BedEdging.java: other place borders"]);

  // when
  const marked = markEach([onlyYesForTheMovedIn], changedLines, kinds);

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
  const marked = markEach([soilSamples], changedLines, kinds);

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
    const marked = markEach([finding], changedLines, kinds);

    // then
    assert.deepEqual(marked, [isMarked]);
  });
}

const NO_CHANGED_LINE = {};

const SINCE_THE_START_OF_THE_BRANCH = new PublicChangeKinds({ kindBase: "main" });

test("should mark a finding as existing code when the kind base is given and the branch holds no changed line since it", () => {
  // given
  const unmappedCurrency = aFindingOn(thePayoutMapper, "CP4", [{ file: PAYOUT_MAPPER, lines: [115, 116] }]);

  // when
  const marked = markEach([unmappedCurrency], NO_CHANGED_LINE, SINCE_THE_START_OF_THE_BRANCH);

  // then
  assert.deepEqual(marked, [false]);
});

test("should keep the judge's mark of the change when the kind base is given and the branch holds no changed line since it", () => {
  // given
  const markedInTheChangeByTheJudge = { ...aFindingOn(thePayoutMapper, "CP4", [{ file: PAYOUT_MAPPER, lines: [115, 116] }]), inChange: true };

  // when
  const marked = markEach([markedInTheChangeByTheJudge], NO_CHANGED_LINE, SINCE_THE_START_OF_THE_BRANCH);

  // then
  assert.deepEqual(marked, [true]);
});

test("should leave a finding unmarked when no kind base is given and the change holds no changed line", () => {
  // given
  const unmappedCurrency = aFindingOn(thePayoutMapper, "CP4", [{ file: PAYOUT_MAPPER, lines: [115, 116] }]);

  // when
  const marked = markEach([unmappedCurrency], NO_CHANGED_LINE);

  // then
  assert.deepEqual(marked, [undefined]);
});
