import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const designScripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { checkDecidedListForm, resolveDecidedList, DecidedListStop } = await import(path.join(designScripts, "plan/DecidedList.mjs"));
const { buildDecidedReview } = await import(path.join(designScripts, "plan/DecidedReview.mjs"));
const { readRunFolder, createFinderOfTheRunHoldingTheKey } = await import(path.join(designScripts, "round/RunFolder.mjs"));
const { createDesignModel } = await import(path.join(designScripts, "model/DesignModel.mjs"));
const { LinesFingerprintsOfTheRun, computeLinesFingerprint } = await import(path.resolve(designScripts, "../../review/scripts/review/render/verdicts/LinesFingerprint.mjs"));

// A bakery run whose render set apart 1 result as decided and 1 as decided but changed since, and kept 1 finding.
const DESK_FILE = "src/main/java/org/example/bakery/OrderDesk.java";

const sarifResult = (displayName, check, suppressions) => ({
  ruleId: check, level: "warning", message: { text: `${check} on ${displayName}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: DESK_FILE }, region: { startLine: 12 } } }],
  properties: { abstraction: displayName, scale: "method", check, test_code: false },
  ...(suppressions ? { suppressions } : {}),
});

// A suppression under review carries the lines fingerprint of the decision and the one of the lines as the run read them.
const LINES_FINGERPRINT_OF_THE_RUN = "5e1f0a7c2b9d";

const LINES_FINGERPRINT_OF_ROUND_2 = "a4c81d3e6f20";

const suppression = (status, displayName, check, linesFingerprintNow = LINES_FINGERPRINT_OF_THE_RUN) => [{ kind: "external", status, justification: "fix apart: the desk is fixed apart", properties: { check, displayName, reason: "fix apart", decidedBy: "caller", plan: 1, source: "input run item 1", matchedBy: "displayName", ...(status === "underReview" ? { linesFingerprint: "dd2efb0d498e", linesFingerprintNow } : {}) } }];

const REVIEW_TEXT = ["**Run** · repository mode", "## Simplicity", "### Production code", "1. Method `takeOrder` in `OrderDesk`", "   - Prediction Failure: takeOrder also counts loaves.", "## Limits", ""].join("\n");

const writeRunFolder = (folder, results) => {
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ codeUnderReview: [] }));
  fs.writeFileSync(path.join(folder, "review.md"), REVIEW_TEXT);
  fs.writeFileSync(path.join(folder, "review.sarif"), JSON.stringify({ runs: [{ results }] }));
  return folder;
};

const createBakeryRun = () => readRunFolder(writeRunFolder(createTemporaryFolder("decided-carry-run-"), [
  sarifResult("OrderDesk#takeOrder", "S2"),
  sarifResult("OrderDesk#countLoaves", "S5", suppression("accepted", "OrderDesk#countLoaves", "S5")),
  sarifResult("OrderDesk#closeDay", "S5", suppression("underReview", "OrderDesk#closeDay", "S5")),
]), false);

const entry = (displayName, fields = {}) => ({ displayName, check: "S5", reason: "fix apart", says: "the desk is fixed apart", ...fields });

test("should read the round of the run and the list from a decided list file that names its round", () => {
  // given
  const given = { round: 2, decided: [entry("OrderDesk#closeDay", { round: 2 })] };

  // when
  const decidedList = checkDecidedListForm(given);

  // then
  assert.equal(decidedList.round, 2);
  assert.equal(decidedList.decided.length, 1);
});

test("should read a plain decided list as a list with no round", () => {
  // given
  const given = [entry("OrderDesk#closeDay")];

  // when
  const decidedList = checkDecidedListForm(given);

  // then
  assert.deepEqual(decidedList, { round: null, decided: given });
});

test("should refuse a decided list whose round or whose entry round is no whole number above 0", () => {
  // given
  const withABadRound = { round: 0, decided: [] };
  const withABadEntryRound = [entry("OrderDesk#closeDay", { round: "2" })];

  // when
  const refusals = [withABadRound, withABadEntryRound].map(given => assert.throws(() => checkDecidedListForm(given), DecidedListStop));

  // then
  assert.equal(refusals.length, 2);
});

test("should refresh a result the run set apart as decided but changed since when an entry of the round of the run carries the lines fingerprint this run gives it", () => {
  // given
  const run = createBakeryRun();

  // when
  const resolved = resolveDecidedList({ round: 2, decided: [entry("OrderDesk#closeDay", { round: 2, linesFingerprintNow: LINES_FINGERPRINT_OF_THE_RUN })] }, run);

  // then
  assert.deepEqual(resolved.refreshed.map(refresh => [refresh.finding.displayName, refresh.round]), [["OrderDesk#closeDay", 2]]);
  assert.deepEqual(resolved.notRefreshedLines, []);
});

test("should refresh nothing and print 1 line when an entry with a lines fingerprint names a result still decided, because only a result changed since carries the fingerprint of this run", () => {
  // given
  const run = createBakeryRun();

  // when
  const resolved = resolveDecidedList({ round: 2, decided: [entry("OrderDesk#countLoaves", { round: 2, linesFingerprintNow: LINES_FINGERPRINT_OF_THE_RUN })] }, run);

  // then
  assert.deepEqual(resolved.refreshed, []);
  assert.deepEqual(resolved.notRefreshedLines, ["not refreshed\tOrderDesk#countLoaves\tS5\tno-result-changed-since\tthe decided list names the finding key OrderDesk#countLoaves with the check S5 with a lines fingerprint, and this run set apart no result decided but changed since under it, so there is no ruling to make again"]);
});

test("should refresh nothing and print 1 line when an entry without the round of the run names a result decided but changed since", () => {
  // given
  const run = createBakeryRun();

  // when
  const resolved = resolveDecidedList({ round: 2, decided: [entry("OrderDesk#closeDay", { round: 1, linesFingerprintNow: LINES_FINGERPRINT_OF_THE_RUN })] }, run);

  // then
  assert.deepEqual(resolved.refreshed, []);
  assert.deepEqual(resolved.notRefreshedLines, ["not refreshed\tOrderDesk#closeDay\tS5\tround-not-of-the-run\tthe decided list names the finding key OrderDesk#closeDay with the check S5, which this run set apart as decided but changed since, and the entry is not of the round of the run; give the entry round 2 to rule on its current lines"]);
});

test("should ask for the round of the list too when a plain list names a result decided but changed since", () => {
  // given
  const run = createBakeryRun();

  // when
  const resolved = resolveDecidedList(checkDecidedListForm([entry("OrderDesk#closeDay", { round: 2, linesFingerprintNow: LINES_FINGERPRINT_OF_THE_RUN })]), run);

  // then
  assert.deepEqual(resolved.refreshed, []);
  assert.match(resolved.notRefreshedLines[0], /; give the list the round of this run and the entry the same round to rule on its current lines$/);
});

test("should print no line for an entry without the round that names a result still decided, because its decision holds", () => {
  // given
  const run = createBakeryRun();

  // when
  const resolved = resolveDecidedList({ round: 2, decided: [entry("OrderDesk#countLoaves")] }, run);

  // then
  assert.deepEqual(resolved.refreshed, []);
  assert.deepEqual(resolved.notRefreshedLines, []);
});

// The export of plan 2: the carried decision of plan 1 on closeDay holds the fingerprint of plan 1's lines.
const CLOSE_DAY = { displayName: "OrderDesk#closeDay", name: "closeDay", scale: "METHOD", path: DESK_FILE, lines: { from: 20, to: 22 }, slice: { need: "OWN", sections: [{ section: "ownLines", lines: ["20: void closeDay() {", "21:     ledger.close(today);", "22: }"] }] } };

const CARRIED_CLOSE_DAY = { check: "S5", scale: "method", displayName: "OrderDesk#closeDay", formerNames: [], file: DESK_FILE, reason: "fix apart", says: "the close is fixed apart", decidedBy: "caller", plan: 1, source: "findings.json", plannedKind: "modified", linesFingerprint: "dd2efb0d498e" };

const BAKERY_MODEL = { version: 1, folders: [], classes: [{ file: DESK_FILE, name: "OrderDesk", methods: [{ name: "closeDay", unchanged: true }] }], decisions: {} };

test("should export a refreshed result as a decision of this plan with the lines fingerprint of this run, in place of the carried decision", () => {
  // given
  const run = createBakeryRun();
  const { refreshed } = resolveDecidedList({ round: 2, decided: [entry("OrderDesk#closeDay", { round: 2, linesFingerprintNow: LINES_FINGERPRINT_OF_THE_RUN, says: "the close is fixed apart, also with the new ledger" })] }, run);
  const model = createDesignModel(BAKERY_MODEL);

  // when
  const { decidedReview } = buildDecidedReview({ model, modelBefore: null, plan: 2, inputRun: run, entries: [], readShapeRun: () => null, baseCommit: "a1", planCommit: "b2", earlier: { model, decided: [CARRIED_CLOSE_DAY] }, linesFingerprints: new LinesFingerprintsOfTheRun({ codeUnderReview: [CLOSE_DAY] }, null), refreshed });

  // then
  assert.equal(decidedReview.decided.length, 1);
  const [decision] = decidedReview.decided;
  assert.deepEqual([decision.plan, decision.source, decision.says, decision.linesFingerprint], [2, "decided list round 2", "the close is fixed apart, also with the new ledger", computeLinesFingerprint(CLOSE_DAY)]);
});

test("should name the run beside the given one that holds a key no finding of the given run holds", () => {
  // given
  const parent = createTemporaryFolder("decided-carry-runs-");
  const givenRun = readRunFolder(writeRunFolder(path.join(parent, "review-1"), [sarifResult("OrderDesk#takeOrder", "S2")]), false);
  writeRunFolder(path.join(parent, "review-2"), [sarifResult("OvenSchedule#reserveSlot", "S5")]);

  // when
  const resolved = resolveDecidedList({ round: null, decided: [{ displayName: "OvenSchedule#reserveSlot", check: "S5", reason: "fix apart", says: "the slot is fixed apart" }] }, givenRun, createFinderOfTheRunHoldingTheKey(givenRun.runFolder));

  // then
  assert.equal(resolved.defects[0].sentence, `the decided list names the finding key OvenSchedule#reserveSlot with the check S5, and no finding of the run holds it; the run ${path.join(parent, "review-2")} holds it`);
});

test("should keep the carried decision and print 1 line when this run gives a refreshed result changed since no lines fingerprint", () => {
  // given
  const run = createBakeryRun();
  const { refreshed } = resolveDecidedList({ round: 2, decided: [entry("OrderDesk#closeDay", { round: 2, linesFingerprintNow: LINES_FINGERPRINT_OF_THE_RUN })] }, run);
  const model = createDesignModel(BAKERY_MODEL);

  // when
  const { decidedReview, droppedLines } = buildDecidedReview({ model, modelBefore: null, plan: 2, inputRun: run, entries: [], readShapeRun: () => null, baseCommit: "a1", planCommit: "b2", earlier: { model, decided: [CARRIED_CLOSE_DAY] }, linesFingerprints: new LinesFingerprintsOfTheRun({ codeUnderReview: [] }, null), refreshed });

  // then
  assert.deepEqual(decidedReview.decided, [CARRIED_CLOSE_DAY]);
  assert.deepEqual(droppedLines, ["not refreshed\tOrderDesk#closeDay\tS5\tlines-not-in-the-run\tthis run gives the lines of OrderDesk#closeDay no fingerprint, so the decided list cannot rule on its current lines, and the decision of the earlier plan stays"]);
});

// Fix B: a method the plan renames in a class that keeps its name; fix C: a class whose file the plan moves.
const BAKERY_FOLDER = "src/main/java/org/example/bakery";
const OVEN_FILE = `${BAKERY_FOLDER}/OvenSchedule.java`;
const MIXER_FILE = `${BAKERY_FOLDER}/DoughMixer.java`;
const KNEADER_FILE = `${BAKERY_FOLDER}/DoughKneader.java`;

const BOOK_SLOT = { displayName: "OvenSchedule#bookSlot", name: "bookSlot", scale: "METHOD", path: OVEN_FILE, lines: { from: 8, to: 10 }, slice: { need: "OWN", sections: [{ section: "ownLines", lines: ["8: boolean bookSlot(Slot slot) {", "9:     return slots.add(slot);", "10: }"] }] } };

const RENAMING_MODEL = {
  version: 1,
  folders: [{ path: BAKERY_FOLDER, kind: "modified", children: [{ name: "OvenSchedule.java", kind: "modified" }] }],
  classes: [{ file: OVEN_FILE, name: "OvenSchedule", methods: [{ name: "reserveSlot", oldName: "bookSlot", parameters: [], returns: "boolean", body: "same body" }] }],
  decisions: {},
};

const exportTheEntries = (model, entries, codeUnderReview) => buildDecidedReview({ model: createDesignModel(model), modelBefore: null, plan: 1, inputRun: null, entries, readShapeRun: () => null, baseCommit: "a1", planCommit: "b2", earlier: null, linesFingerprints: new LinesFingerprintsOfTheRun({ codeUnderReview }, null) }).decidedReview.decided;

const SLOT_ENTRY = { number: 1, check: "S5", displayName: "OvenSchedule#bookSlot", scale: "method", file: OVEN_FILE, reason: "project convention", says: "the project books and checks a slot in 1 method" };

test("should export a decision with a lines fingerprint under the new name of a method the plan renames in a class that keeps its name", () => {
  // given
  const codeUnderReview = [BOOK_SLOT];

  // when
  const [decision] = exportTheEntries(RENAMING_MODEL, [SLOT_ENTRY], codeUnderReview);

  // then
  assert.equal(decision.displayName, "OvenSchedule#reserveSlot");
  assert.deepEqual(decision.formerNames, ["OvenSchedule#bookSlot"]);
});

test("should keep the old name of a decision without a lines fingerprint on a method the plan renames in a class that keeps its name, so the new name does not meet it", () => {
  // given
  const codeUnderReview = [];

  // when
  const [decision] = exportTheEntries(RENAMING_MODEL, [SLOT_ENTRY], codeUnderReview);

  // then
  assert.equal(decision.displayName, "OvenSchedule#bookSlot");
  assert.ok(!decision.formerNames.includes("OvenSchedule#reserveSlot"));
});

const movingModel = classes => ({
  version: 1,
  folders: [{ path: BAKERY_FOLDER, kind: "modified", children: classes.map(theClass => ({ name: path.basename(theClass.file), kind: "created", oldPath: MIXER_FILE })) }],
  classes,
  decisions: {},
});

const MIX_BATCH_ENTRY = { number: 2, check: "S5", displayName: "DoughMixer#mixBatch", scale: "method", file: MIXER_FILE, reason: "fix apart", says: "the mixer is fixed apart" };

test("should export a decision on the old path of a moved file under the class the model moved there", () => {
  // given
  const model = movingModel([{ file: KNEADER_FILE, name: "DoughKneader", oldName: "DoughMixer", methods: [{ name: "mixBatch", parameters: [], returns: "int", body: "same body" }] }]);

  // when
  const [decision] = exportTheEntries(model, [MIX_BATCH_ENTRY], []);

  // then
  assert.deepEqual([decision.displayName, decision.file, decision.plannedKind], ["DoughKneader#mixBatch", KNEADER_FILE, "created"]);
  assert.ok(decision.formerNames.includes("DoughMixer#mixBatch"));
});

test("should give a decision on a split file to the class that names the old class as its old name, and none to the class carved out", () => {
  // given
  const model = movingModel([
    { file: KNEADER_FILE, name: "DoughKneader", oldName: "DoughMixer", methods: [{ name: "mixBatch", parameters: [], returns: "int", body: "same body" }] },
    { file: `${BAKERY_FOLDER}/DoughScale.java`, name: "DoughScale", methods: [{ name: "weighFlour", parameters: [], returns: "int", body: "weighs the flour" }] },
  ]);

  // when
  const decisions = exportTheEntries(model, [MIX_BATCH_ENTRY], []);

  // then
  assert.deepEqual(decisions.map(decision => decision.displayName), ["DoughKneader#mixBatch"]);
  assert.equal(decisions[0].classDisplayName, "DoughKneader");
});

// Fix B3: the round of the run comes from the rounds folder that the round script writes in the results folder.
const { findTheRoundOfTheRun } = await import(path.join(designScripts, "round/RunFolder.mjs"));
const { spawnSync } = await import("node:child_process");

const writeTheRecordedRounds = (resultsFolder, rounds) => {
  for (const round of rounds) writeRunFolder(path.join(resultsFolder, "rounds", String(round)), [sarifResult(`OrderDesk#round${round}`, "S2")]);
  return path.join(resultsFolder, "rounds");
};

test("should give a run the round after the last recorded round when the rounds folder holds no copy of its review", () => {
  // given
  const resultsFolder = createTemporaryFolder("decided-carry-results-");
  const roundsFolder = writeTheRecordedRounds(resultsFolder, [1, 2]);
  const run = createBakeryRun();

  // when
  const round = findTheRoundOfTheRun(roundsFolder, run.runFolder);

  // then
  assert.equal(round, 3);
});

test("should give a run the recorded round whose copy of review.sarif equals its own", () => {
  // given
  const resultsFolder = createTemporaryFolder("decided-carry-results-");
  const roundsFolder = writeTheRecordedRounds(resultsFolder, [1, 2]);
  const run = createBakeryRun();
  fs.copyFileSync(path.join(run.runFolder, "review.sarif"), path.join(roundsFolder, "2", "review.sarif"));

  // when
  const round = findTheRoundOfTheRun(roundsFolder, run.runFolder);

  // then
  assert.equal(round, 2);
});

test("should give a run no round when the results folder holds no rounds folder, because then only the caller counts the rounds", () => {
  // given
  const resultsFolder = createTemporaryFolder("decided-carry-results-");
  const run = createBakeryRun();

  // when
  const round = findTheRoundOfTheRun(path.join(resultsFolder, "rounds"), run.runFolder);

  // then
  assert.equal(round, null);
});

test("should refresh nothing and report the list when the list of round 2 is given with the run of round 3", () => {
  // given
  const run = createBakeryRun();

  // when
  const resolved = resolveDecidedList({ round: 2, decided: [entry("OrderDesk#closeDay", { round: 2 })] }, run, () => "", 3);

  // then
  assert.deepEqual(resolved.refreshed, []);
  assert.deepEqual(resolved.defects.map(defect => [defect.code, defect.sentence]), [["decided-round-not-of-the-run", "the decided list names round 2, and the rounds folder of the results folder gives this run round 3, so the list was written for another run"]]);
});

test("should refresh as before when the round of the list equals the round the rounds folder gives the run", () => {
  // given
  const run = createBakeryRun();

  // when
  const resolved = resolveDecidedList({ round: 3, decided: [entry("OrderDesk#closeDay", { round: 3, linesFingerprintNow: LINES_FINGERPRINT_OF_THE_RUN })] }, run, () => "", 3);

  // then
  assert.deepEqual(resolved.defects, []);
  assert.deepEqual(resolved.refreshed.map(refresh => [refresh.finding.displayName, refresh.round]), [["OrderDesk#closeDay", 3]]);
});

test("should report an entry of a later round than the round of the run, and decide nothing with it", () => {
  // given
  const run = createBakeryRun();

  // when
  const resolved = resolveDecidedList({ round: 2, decided: [entry("OrderDesk#closeDay", { round: 3 })] }, run);

  // then
  assert.deepEqual(resolved.refreshed, []);
  assert.equal(resolved.decisionOfFindingCheckMap.size, 0);
  assert.deepEqual(resolved.defects.map(defect => [defect.code, defect.sentence]), [["decided-round-not-of-the-run", "the decided list names the finding key OrderDesk#closeDay with the check S5 with round 3, a later round than round 2 of the run, so the entry was written for another run"]]);
});

test("should stop the finish command before it writes findings.json when the round of the list is not the round the rounds folder gives the run", () => {
  // given
  const resultsFolder = createTemporaryFolder("decided-carry-results-");
  writeTheRecordedRounds(resultsFolder, [1, 2]);
  const run = createBakeryRun();
  const modelPath = path.join(resultsFolder, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(BAKERY_MODEL));
  const decidedPath = path.join(resultsFolder, "decided.json");
  fs.writeFileSync(decidedPath, JSON.stringify({ round: 2, decided: [entry("OrderDesk#closeDay", { round: 2 })] }));

  // when
  const finish = spawnSync(process.execPath, [path.join(designScripts, "finishModel.mjs"), "--model", modelPath, "--results", resultsFolder, "--review", path.join(run.runFolder, "review.md"), "--decided", decidedPath], { encoding: "utf8" });

  // then
  assert.equal(finish.status, 1);
  assert.match(finish.stdout, /^defect\tdecided-round-not-of-the-run\t\tthe decided list names round 2, and the rounds folder of the results folder gives this run round 3/m);
  assert.match(finish.stdout, /^stopped\tdecided\t/m);
  assert.ok(!fs.existsSync(path.join(resultsFolder, "findings.json")));
  assert.ok(!fs.existsSync(path.join(resultsFolder, "plans")));
});

// Ruling B3 option 3: an entry refreshes only where it carries the lines fingerprint this run gives the result, with or without the rounds folder.
test("should refresh nothing when the list of round 2 is given with the run of round 3 and the results folder holds no rounds folder", () => {
  // given
  const runOfRound3 = createBakeryRun();
  const listOfRound2 = { round: 2, decided: [entry("OrderDesk#closeDay", { round: 2, linesFingerprintNow: LINES_FINGERPRINT_OF_ROUND_2 })] };

  // when
  const resolved = resolveDecidedList(listOfRound2, runOfRound3);

  // then
  assert.deepEqual(resolved.refreshed, []);
  assert.deepEqual(resolved.defects, []);
  assert.deepEqual(resolved.notRefreshedLines, [`not refreshed\tOrderDesk#closeDay\tS5\tfingerprint-differs\tthe decided list names the finding key OrderDesk#closeDay with the check S5, which this run set apart as decided but changed since, and the entry carries the lines fingerprint ${LINES_FINGERPRINT_OF_ROUND_2}, which is not the fingerprint of its lines in this run, so the ruling was made on other lines`]);
});

test("should refresh nothing when a loop stamps the round of the list and of each entry from 1 counter on a list of an earlier run", () => {
  // given
  const runOfRound3 = createBakeryRun();
  const listOfRound2 = [entry("OrderDesk#closeDay", { linesFingerprintNow: LINES_FINGERPRINT_OF_ROUND_2 })];
  const roundOfTheCounter = 3;
  const stampedList = { round: roundOfTheCounter, decided: listOfRound2.map(decided => ({ ...decided, round: roundOfTheCounter })) };

  // when
  const resolved = resolveDecidedList(checkDecidedListForm(stampedList), runOfRound3);

  // then
  assert.deepEqual(resolved.refreshed, []);
  assert.deepEqual(resolved.notRefreshedLines.map(line => line.split("\t")[3]), ["fingerprint-differs"]);
});

test("should refresh a result changed since when the entry carries the lines fingerprint this run gives it and the results folder holds no rounds folder", () => {
  // given
  const runOfRound3 = createBakeryRun();
  const listOfRound3 = { round: 3, decided: [entry("OrderDesk#closeDay", { round: 3, linesFingerprintNow: LINES_FINGERPRINT_OF_THE_RUN })] };

  // when
  const resolved = resolveDecidedList(listOfRound3, runOfRound3);

  // then
  assert.deepEqual(resolved.refreshed.map(refresh => [refresh.finding.displayName, refresh.finding.check, refresh.round]), [["OrderDesk#closeDay", "S5", 3]]);
  assert.deepEqual(resolved.notRefreshedLines, []);
});

test("should refresh nothing and report the entry when it carries no lines fingerprint", () => {
  // given
  const run = createBakeryRun();

  // when
  const resolved = resolveDecidedList({ round: 2, decided: [entry("OrderDesk#closeDay", { round: 2 })] }, run);

  // then
  assert.deepEqual(resolved.refreshed, []);
  assert.deepEqual(resolved.notRefreshedLines, ["not refreshed\tOrderDesk#closeDay\tS5\tno-fingerprint\tthe decided list names the finding key OrderDesk#closeDay with the check S5, which this run set apart as decided but changed since, and the entry carries no linesFingerprintNow; once the lines are read, copy linesFingerprintNow of its underReview suppression in review.sarif of this run, which review-evidence.md prints after now on its line Lines fingerprint"]);
});

// Look on option 3, point 2: a refresh of a result that a method decision marked by the class of its method replaces that decision.
const { DecidedResults } = await import(path.resolve(designScripts, "../../review/scripts/review/render/verdicts/DecidedResults.mjs"));

const createDeskCode = (displayName, name, scale, texts) => ({ displayName, name, scale, path: DESK_FILE, lines: { from: 10, to: 10 + texts.length - 1 }, slice: { need: "OWN", sections: [{ section: "ownLines", lines: texts.map((text, offset) => `${10 + offset}: ${text}`) }] } });

const CLOSE_DAY_OF_PLAN_1 = createDeskCode("OrderDesk#closeDay", "closeDay", "METHOD", ["void closeDay() {", "  till.close();", "}"]);

const CLOSE_DAY_NOW = createDeskCode("OrderDesk#closeDay", "closeDay", "METHOD", ["void closeDay() {", "  till.close();", "  mail.send();", "}"]);

const ORDER_DESK_NOW = createDeskCode("OrderDesk", "OrderDesk", "CLASS", ["class OrderDesk {", "  void closeDay() {", "    till.close();", "    mail.send();", "  }", "}"]);

const ORDER_DESK_RESULT = { check: "S2", scale: "class", displayName: "OrderDesk", abstraction: { displayName: "OrderDesk" }, file: DESK_FILE, line: 10, inChange: true, reviewedKind: "modified", evidence: [{ text: "OrderDesk also closes the day in closeDay and mails it" }] };

const CLOSE_DAY_DECISION_OF_PLAN_1 = { check: "S2", scale: "method", displayName: "OrderDesk#closeDay", formerNames: [], classDisplayName: "OrderDesk", classFormerNames: [], file: DESK_FILE, reason: "fix apart", says: "the close is fixed apart", decidedBy: "caller", plan: 1, source: "input run item 1", plannedKind: "modified", renameMask: [], linesFingerprint: computeLinesFingerprint(CLOSE_DAY_OF_PLAN_1) };

const renderTheOrderDesk = decisions => new DecidedResults({ filePath: "decided-review.json", decisions, overrides: [] }, [ORDER_DESK_RESULT], { readKindOfTheFinding: finding => finding.reviewedKind }, { linesFingerprints: new LinesFingerprintsOfTheRun({ codeUnderReview: [CLOSE_DAY_NOW, ORDER_DESK_NOW] }, null) });

const writeTheRunOfTheMark = mark => readRunFolder(writeRunFolder(createTemporaryFolder("decided-carry-class-of-method-"), [{
  ruleId: "S2", level: "warning", message: { text: "S2 on OrderDesk" },
  locations: [{ physicalLocation: { artifactLocation: { uri: DESK_FILE }, region: { startLine: 10 } } }],
  properties: { abstraction: "OrderDesk", scale: "class", check: "S2", test_code: false },
  suppressions: [{ kind: "external", status: "underReview", justification: "fix apart: the close is fixed apart", properties: { check: mark.decision.check, displayName: mark.decision.displayName, reason: "fix apart", plan: 1, matchedBy: mark.matchedBy, linesFingerprint: mark.decision.linesFingerprint, linesFingerprintNow: mark.linesFingerprintNow } }],
}]), false);

test("should read a result decided in the next render when the decided list refreshes it and a method decision had marked it by the class of its method", () => {
  // given
  const [markOfRunN] = renderTheOrderDesk([CLOSE_DAY_DECISION_OF_PLAN_1]).changedSince;
  const run = writeTheRunOfTheMark(markOfRunN);
  const { refreshed } = resolveDecidedList({ round: 2, decided: [{ displayName: "OrderDesk", check: "S2", reason: "fix apart", says: "the close stays apart, also with the mail", round: 2, linesFingerprintNow: markOfRunN.linesFingerprintNow }] }, run);
  const model = createDesignModel(BAKERY_MODEL);
  const { decidedReview } = buildDecidedReview({ model, modelBefore: null, plan: 2, inputRun: run, entries: [], readShapeRun: () => null, baseCommit: "a1", planCommit: "b2", earlier: { model, decided: [CLOSE_DAY_DECISION_OF_PLAN_1] }, linesFingerprints: new LinesFingerprintsOfTheRun({ codeUnderReview: [CLOSE_DAY_NOW, ORDER_DESK_NOW] }, null), refreshed });

  // when
  const renderOfRunNPlus1 = renderTheOrderDesk(decidedReview.decided);

  // then
  assert.equal(markOfRunN.matchedBy, "classOfTheMethod");
  assert.deepEqual(decidedReview.decided.map(decision => [decision.scale, decision.displayName, decision.source]), [["class", "OrderDesk", "decided list round 2"]]);
  assert.deepEqual([renderOfRunNPlus1.decided.length, renderOfRunNPlus1.changedSince.length], [1, 0]);
});

// Fix M1: the rename mask of a decision holds only the renames of its own class, and of a method only its own.
const DESK_CAP = { displayName: "OrderDesk#cap", name: "cap", scale: "METHOD", path: DESK_FILE, lines: { from: 30, to: 33 }, slice: { need: "OWN", sections: [{ section: "ownLines", lines: ["30: int cap(Loan loan) {", "31:     int limit = loan.max();", "32:     return limit;", "33: }"] }] } };

const TILL_FILE = `${BAKERY_FOLDER}/Till.java`;

const TILL_RENAMING_MODEL = {
  version: 1,
  folders: [],
  classes: [
    { file: DESK_FILE, name: "OrderDesk", methods: [{ name: "cap", unchanged: true }] },
    { file: TILL_FILE, name: "Till", fields: [{ name: "maxLoans", oldName: "limit", type: "int" }], methods: [] },
  ],
  decisions: {},
};

const CAP_ENTRY = { number: 1, check: "S5", displayName: "OrderDesk#cap", scale: "method", file: DESK_FILE, reason: "fix apart", says: "the cap is fixed apart" };

test("should leave a rename of another class out of the rename mask of a decision, also where its lines use the old name", () => {
  // given
  const codeUnderReview = [DESK_CAP];

  // when
  const [decision] = exportTheEntries(TILL_RENAMING_MODEL, [CAP_ENTRY], codeUnderReview);

  // then
  assert.equal(decision.linesFingerprint, computeLinesFingerprint(DESK_CAP));
  assert.equal(decision.renameMask, undefined);
});

test("should put a rename of a field of the own class in the rename mask of a method decision", () => {
  // given
  const model = { ...TILL_RENAMING_MODEL, classes: [{ file: DESK_FILE, name: "OrderDesk", fields: [{ name: "maxLoans", oldName: "limit", type: "int" }], methods: [{ name: "cap", unchanged: true }] }] };

  // when
  const [decision] = exportTheEntries(model, [CAP_ENTRY], [DESK_CAP]);

  // then
  assert.deepEqual(decision.renameMask, [["limit", "maxLoans"]]);
});
