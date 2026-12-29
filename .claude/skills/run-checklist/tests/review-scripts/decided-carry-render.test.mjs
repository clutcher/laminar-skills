import test from "node:test";
import assert from "node:assert/strict";
import { computeFingerprintOfAnEarlierItem, readFingerprintsOfAnEarlierRun } from "./decided-run-fixture.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { DecidedResults } = await import(path.join(scripts, "review/render/verdicts/DecidedResults.mjs"));

// A bakery whose oven schedule the pull request wrote and whose plan leaves it as it is.
const OVEN_FILE = "bakery/src/main/java/org/example/bakery/OvenSchedule.java";

const ovenCode = (displayName, name, scale, texts) => ({
  displayName, name, scale, path: OVEN_FILE, lines: { from: 30, to: 30 + texts.length - 1 },
  slice: { need: "OWN", sections: [{ section: "ownLines", lines: texts.map((text, offset) => `${30 + offset}: ${text}`) }] },
});

const RESERVE_SLOT = ovenCode("OvenSchedule#reserveSlot", "reserveSlot", "METHOD", ["boolean reserveSlot(Slot slot) {", "    return slots.add(slot);", "}"]);

const RESERVE_SLOT_WITH_A_LIMIT = ovenCode("OvenSchedule#reserveSlot", "reserveSlot", "METHOD", ["boolean reserveSlot(Slot slot) {", "    if (slots.size() > 8) return false;", "    return slots.add(slot);", "}"]);

const ovenResult = (check, scale, displayName, fields = {}) => ({
  checkId: check, scale, shownName: displayName, file: OVEN_FILE, line: 31, inChange: true, reviewedKind: "created", citedLines: [], ...fields,
});

const CHANGE_KINDS = { readKindOfTheFinding: given => given.reviewedKind };

const ovenDecision = fields => ({ formerNames: [], file: OVEN_FILE, reason: "fix apart", says: "the slot check is fixed apart", decidedBy: "caller", plan: 2, source: "input run item 1", plannedKind: "unchanged", ...fields });

const matchTheOvenDecisions = (decisions, findings, codeUnderReview, options = {}) => new DecidedResults(
  { filePath: "decided-review.json", decisions: decisions.map(ovenDecision), overrides: [] },
  findings,
  CHANGE_KINDS,
  { linesFingerprints: readFingerprintsOfAnEarlierRun(codeUnderReview), ...options },
);

const SLOT_DECISION = { check: "S5", scale: "method", displayName: "OvenSchedule#reserveSlot", linesFingerprint: computeFingerprintOfAnEarlierItem(RESERVE_SLOT) };

test("should keep a decision with a lines fingerprint decided when the plan leaves its code unchanged and the review reads it created", () => {
  // given
  const result = ovenResult("S5", "method", "OvenSchedule#reserveSlot");

  // when
  const matched = matchTheOvenDecisions([SLOT_DECISION], [result], [RESERVE_SLOT]);

  // then
  assert.equal(matched.expired.length, 0);
  assert.equal(matched.decided.length, 1);
});

test("should set a decision with a lines fingerprint apart as changed since, not expired, when its lines changed in code the plan left", () => {
  // given
  const result = ovenResult("S5", "method", "OvenSchedule#reserveSlot");

  // when
  const matched = matchTheOvenDecisions([SLOT_DECISION], [result], [RESERVE_SLOT_WITH_A_LIMIT]);

  // then
  assert.equal(matched.expired.length, 0);
  assert.equal(matched.changedSince.length, 1);
});

test("should keep an outside-the-change decision with a lines fingerprint decided when the change touches its result", () => {
  // given
  const result = ovenResult("S5", "method", "OvenSchedule#reserveSlot");

  // when
  const matched = matchTheOvenDecisions([{ ...SLOT_DECISION, reason: "outside the change", plannedKind: "outside" }], [result], [RESERVE_SLOT]);

  // then
  assert.equal(matched.expired.length, 0);
  assert.equal(matched.decided.length, 1);
});

test("should let a decision without a lines fingerprint expire when the plan leaves its code unchanged and the review reads it created", () => {
  // given
  const result = ovenResult("S5", "method", "OvenSchedule#reserveSlot");

  // when
  const matched = matchTheOvenDecisions([{ ...SLOT_DECISION, linesFingerprint: "" }], [result], [RESERVE_SLOT]);

  // then
  assert.equal(matched.decided.length, 0);
  assert.equal(matched.expired[0].expiry, "the plan leaves it unchanged and the review reads it created");
});

// The rename mask: the plan renames countLoaves to readLoavesOfCustomer, which the lines of OrderDesk call.
const DESK_FILE = "bakery/src/main/java/org/example/bakery/OrderDesk.java";

const deskCode = texts => ({ displayName: "OrderDesk", name: "OrderDesk", scale: "CLASS", path: DESK_FILE, lines: { from: 1, to: texts.length }, slice: { need: "OWN", sections: [{ section: "ownLines", lines: texts.map((text, offset) => `${1 + offset}: ${text}`) }] } });

const DESK_BEFORE = deskCode(["public class OrderDesk {", "    int loaves() { return countLoaves(); }", "}"]);

const DESK_RENAMED = deskCode(["public class OrderDesk {", "    int loaves() { return readLoavesOfCustomer(); }", "}"]);

const DESK_CHANGED = deskCode(["public class OrderDesk {", "    int loaves() { return readLoavesOfCustomer() + 1; }", "}"]);

const RENAME_MASK = [["countLoaves", "readLoavesOfCustomer"]];

test("should give the same lines fingerprint before and after a planned rename when the rename mask names it", () => {
  // given
  const before = computeFingerprintOfAnEarlierItem(DESK_BEFORE, RENAME_MASK);

  // when
  const after = computeFingerprintOfAnEarlierItem(DESK_RENAMED, RENAME_MASK);

  // then
  assert.equal(after, before);
  assert.notEqual(computeFingerprintOfAnEarlierItem(DESK_RENAMED), computeFingerprintOfAnEarlierItem(DESK_BEFORE));
});

test("should give another lines fingerprint when the lines change beyond the planned rename", () => {
  // given
  const before = computeFingerprintOfAnEarlierItem(DESK_BEFORE, RENAME_MASK);

  // when
  const after = computeFingerprintOfAnEarlierItem(DESK_CHANGED, RENAME_MASK);

  // then
  assert.notEqual(after, before);
});

test("should find the renames of the plan that the lines use as the rename mask of a decision", () => {
  // given
  const fingerprints = readFingerprintsOfAnEarlierRun([DESK_BEFORE]);

  // when
  const found = fingerprints.findLinesFingerprintWithItsRenames(["OrderDesk"], "class", DESK_FILE, [...RENAME_MASK, ["bookSlot", "reserveSlot"]]);

  // then
  assert.deepEqual(found, { linesFingerprint: computeFingerprintOfAnEarlierItem(DESK_BEFORE, RENAME_MASK), renameMask: RENAME_MASK });
});

test("should keep a decision decided when the next run's lines differ from its lines only by a rename of its rename mask", () => {
  // given
  const result = { ...ovenResult("S2", "class", "OrderDesk"), file: DESK_FILE };
  const decision = { check: "S2", scale: "class", displayName: "OrderDesk", file: DESK_FILE, plannedKind: "modified", linesFingerprint: computeFingerprintOfAnEarlierItem(DESK_BEFORE, RENAME_MASK), renameMask: RENAME_MASK };

  // when
  const matched = matchTheOvenDecisions([decision], [result], [DESK_RENAMED]);

  // then
  assert.equal(matched.decided.length, 1);
  assert.equal(matched.changedSince.length, 0);
});

const { formatChangedSinceLine } = await import(path.join(scripts, "review/render/reports/ReaderReport.mjs"));
const { readTheLinesOfTheWriters } = await import(path.join(scripts, "review/render/verdicts/DecidedResults.mjs"));
const { createTemporaryFolder } = await import("./temporary-folders.mjs");
const fs = (await import("node:fs")).default;

const writeThePlanFolderWithASelfCheck = writtenCode => {
  const planFolder = createTemporaryFolder("decided-carry-plan-");
  const groupFolder = path.join(planFolder, "self-check", "group-1");
  fs.mkdirSync(groupFolder, { recursive: true });
  fs.writeFileSync(path.join(groupFolder, "prepare.json"), JSON.stringify({ codeUnderReview: [writtenCode] }));
  return planFolder;
};

test("should name the plan whose writers wrote the lines of a changed-since result, and still count it changed since", () => {
  // given
  const planFolder = writeThePlanFolderWithASelfCheck(DESK_CHANGED);
  const written = readTheLinesOfTheWriters({ filePath: path.join(planFolder, "decided-review.json"), plan: 1 });
  const result = { ...ovenResult("S2", "class", "OrderDesk"), file: DESK_FILE, summary: "OrderDesk does not say it counts loaves." };
  const decision = ovenDecision({ check: "S2", scale: "class", displayName: "OrderDesk", file: DESK_FILE, plan: 1, plannedKind: "modified", linesFingerprint: computeFingerprintOfAnEarlierItem(DESK_BEFORE, RENAME_MASK), renameMask: RENAME_MASK });

  // when
  const matched = new DecidedResults({ filePath: path.join(planFolder, "decided-review.json"), decisions: [decision], overrides: [] }, [result], CHANGE_KINDS, { linesFingerprints: readFingerprintsOfAnEarlierRun([DESK_CHANGED]), written });

  // then
  assert.equal(matched.changedSince.length, 1);
  assert.equal(matched.decided.length, 0);
  assert.equal(matched.changedSince[0].writtenByPlan, 1);
  assert.match(formatChangedSinceLine(matched.changedSince[0]).split("\n")[0], / · the class changed since the decision: changed by the writers of plan 1$/);
});

test("should name no plan when the lines of a changed-since result differ from the lines its writers wrote", () => {
  // given
  const planFolder = writeThePlanFolderWithASelfCheck(DESK_RENAMED);
  const written = readTheLinesOfTheWriters({ filePath: path.join(planFolder, "decided-review.json"), plan: 1 });
  const result = { ...ovenResult("S2", "class", "OrderDesk"), file: DESK_FILE };
  const decision = ovenDecision({ check: "S2", scale: "class", displayName: "OrderDesk", file: DESK_FILE, plan: 1, plannedKind: "modified", linesFingerprint: "0a1b2c3d4e5f" });

  // when
  const matched = new DecidedResults({ filePath: path.join(planFolder, "decided-review.json"), decisions: [decision], overrides: [] }, [result], CHANGE_KINDS, { linesFingerprints: readFingerprintsOfAnEarlierRun([DESK_CHANGED]), written });

  // then
  assert.equal(matched.changedSince[0].writtenByPlan, null);
  assert.doesNotMatch(formatChangedSinceLine(matched.changedSince[0]), /changed by the writers/);
});

test("should give a lines fingerprint when the own lines hold a blank line outside the span, such as the line a hunk shows above an added method", () => {
  // given
  const withABlankLineAbove = { ...RESERVE_SLOT, slice: { need: "OWN", sections: [{ section: "ownLines", lines: ["29: ", ...RESERVE_SLOT.slice.sections[0].lines] }] } };

  // when
  const linesFingerprint = computeFingerprintOfAnEarlierItem(withABlankLineAbove);

  // then
  assert.equal(linesFingerprint, computeFingerprintOfAnEarlierItem(RESERVE_SLOT));
});

test("should give no lines fingerprint when a line outside the span holds code", () => {
  // given
  const withACodeLineAbove = { ...RESERVE_SLOT, slice: { need: "OWN", sections: [{ section: "ownLines", lines: ["29: @Override", ...RESERVE_SLOT.slice.sections[0].lines] }] } };

  // when
  const linesFingerprint = computeFingerprintOfAnEarlierItem(withACodeLineAbove);

  // then
  assert.equal(linesFingerprint, "");
});

const { readDecidedReviewFile } = await import(path.join(scripts, "review/render/verdicts/DecidedResults.mjs"));

test("should name the decided review file of the plan folder when the file given to the render is a JSON list", () => {
  // given
  const filePath = path.join(createTemporaryFolder("decided-carry-list-"), "decided.json");
  fs.writeFileSync(filePath, JSON.stringify([{ displayName: "OrderDesk", check: "S2", reason: "fix apart" }]));

  // when
  const readTheFile = () => readDecidedReviewFile(filePath);

  // then
  assert.throws(readTheFile, /holds no list decided; the file is a JSON list, the form of a decided list, and --decided-review takes the file plans\/<n>\/decided-review\.json of the results folder$/);
});

// Fix B1: a combined result is decided only while the lines of each of its decisions stand as they were.
const TAKE_ORDER_V1 = { ...deskCode(["void takeOrder(Order order) {", "    desk.add(order);", "}"]), displayName: "OrderDesk#takeOrder", name: "takeOrder", scale: "METHOD" };

const TAKE_ORDER_V2 = { ...deskCode(["void takeOrder(Order order) {", "    desk.add(order);", "    mail.send(order);", "}"]), displayName: "OrderDesk#takeOrder", name: "takeOrder", scale: "METHOD" };

const takeOrderResult = () => ({ ...ovenResult("S2", "method", "OrderDesk#takeOrder"), file: DESK_FILE, combined: { checkIds: ["S2", "S5"] } });

const takeOrderDecision = fields => ({ scale: "method", displayName: "OrderDesk#takeOrder", file: DESK_FILE, plannedKind: "modified", ...fields });

test("should set a combined result apart as changed since when the decision on 1 of its checks was made on lines that changed since", () => {
  // given
  const decisions = [takeOrderDecision({ check: "S5", plan: 1, linesFingerprint: computeFingerprintOfAnEarlierItem(TAKE_ORDER_V1) }), takeOrderDecision({ check: "S2", plan: 2, linesFingerprint: computeFingerprintOfAnEarlierItem(TAKE_ORDER_V2) })];

  // when
  const matched = matchTheOvenDecisions(decisions, [takeOrderResult()], [TAKE_ORDER_V2]);

  // then
  assert.equal(matched.decided.length, 0);
  assert.equal(matched.changedSince.length, 1);
  assert.equal(matched.changedSince[0].decision.check, "S5");
  assert.deepEqual(matched.changedSince[0].alsoDecidedBy.map(decision => decision.check), ["S2"]);
});

test("should set a combined result apart as changed since when its first decision holds no lines fingerprint and the other reads changed since", () => {
  // given
  const decisions = [takeOrderDecision({ check: "S5", plan: 1, linesFingerprint: computeFingerprintOfAnEarlierItem(TAKE_ORDER_V1) }), takeOrderDecision({ check: "S2", plan: 2, linesFingerprint: "" })];

  // when
  const matched = matchTheOvenDecisions(decisions, [takeOrderResult()], [TAKE_ORDER_V2]);

  // then
  assert.equal(matched.decided.length, 0);
  assert.equal(matched.changedSince.length, 1);
});

test("should keep a combined result decided when the lines of each of its decisions stand as they were", () => {
  // given
  const decisions = [takeOrderDecision({ check: "S5", plan: 1, linesFingerprint: computeFingerprintOfAnEarlierItem(TAKE_ORDER_V2) }), takeOrderDecision({ check: "S2", plan: 2, linesFingerprint: computeFingerprintOfAnEarlierItem(TAKE_ORDER_V2) })];

  // when
  const matched = matchTheOvenDecisions(decisions, [takeOrderResult()], [TAKE_ORDER_V2]);

  // then
  assert.equal(matched.decided.length, 1);
  assert.equal(matched.changedSince.length, 0);
});

// Fix B2: a folder decision of outside the change with a fingerprint expires only where the names of its inner abstractions changed, and one without a fingerprint expires where the change touches it.
const ORDERS_FOLDER = "bakery/orders";

const ordersModule = childFiles => ({ displayName: ORDERS_FOLDER, name: "orders", scale: "MODULE", path: ORDERS_FOLDER, slice: { need: "OWN", sections: [{ section: "fileList", lines: childFiles.map(file => `${ORDERS_FOLDER}/${file}`) }] } });

const ORDERS_BEFORE = ordersModule(["OrderDesk.java", "Till.java"]);

const ordersResult = inChange => ({ checkId: "S5", scale: "module", shownName: ORDERS_FOLDER, file: ORDERS_FOLDER, line: 0, inChange, reviewedKind: "modified", citedLines: [] });

const ordersDecision = { check: "S5", scale: "module", displayName: ORDERS_FOLDER, file: "", plannedKind: "", reason: "outside the change", linesFingerprint: computeFingerprintOfAnEarlierItem(ORDERS_BEFORE) };

test("should keep an outside-the-change folder decision with a fingerprint of the names of its inner abstractions applied when the change rewrites files inside the folder and adds none", () => {
  // given
  const result = ordersResult(true);

  // when
  const matched = matchTheOvenDecisions([ordersDecision], [result], [ORDERS_BEFORE]);

  // then
  assert.equal(matched.decided.length, 1);
  assert.equal(matched.expired.length, 0);
});

test("should let an outside-the-change folder decision expire in a shape run when an inner abstraction joins the folder and the change touches it", () => {
  // given
  const result = ordersResult(true);
  const ordersAfter = ordersModule(["OrderDesk.java", "Till.java", "Receipt.java"]);

  // when
  const matched = matchTheOvenDecisions([ordersDecision], [result], [ordersAfter], { isAShapeRun: true });

  // then
  assert.equal(matched.decided.length, 0);
  assert.match(matched.expired[0].expiry, /its lines changed since the decision/);
});

test("should let an outside-the-change folder decision without a fingerprint expire when the change touches the result", () => {
  // given
  const result = ordersResult(true);

  // when
  const matched = matchTheOvenDecisions([{ ...ordersDecision, linesFingerprint: "" }], [result], [ORDERS_BEFORE]);

  // then
  assert.equal(matched.decided.length, 0);
  assert.equal(matched.expired[0].expiry, "the change touches it");
});

test("should set a folder decision apart as changed since when an inner abstraction joins the folder outside the change", () => {
  // given
  const result = ordersResult(false);

  // when
  const matched = matchTheOvenDecisions([ordersDecision], [result], [ordersModule(["OrderDesk.java", "Till.java", "Receipt.java"])]);

  // then
  assert.equal(matched.expired.length, 0);
  assert.equal(matched.changedSince.length, 1);
});

// Fix M1: lines that hold both names of a rename keep both, so a swap of the 2 names reads changed since.
const MOVE_STOCK = texts => ({ ...deskCode(texts), displayName: "OrderDesk#moveStock", name: "moveStock", scale: "METHOD" });

test("should give another lines fingerprint when the lines swap the 2 names of a rename of the rename mask", () => {
  // given
  const before = MOVE_STOCK(["void moveStock(int count, int total) {", "    store(count, total);", "}"]);
  const swapped = MOVE_STOCK(["void moveStock(int count, int total) {", "    store(total, count);", "}"]);

  // when
  const fingerprints = [before, swapped].map(code => computeFingerprintOfAnEarlierItem(code, [["count", "total"]]));

  // then
  assert.notEqual(fingerprints[1], fingerprints[0]);
});

test("should give another lines fingerprint when the lines now hold the new name of a rename beside its old name", () => {
  // given
  const before = MOVE_STOCK(["int cap(Loan loan) {", "    int limit = loan.max();", "    return limit;", "}"]);
  const changed = MOVE_STOCK(["int cap(Loan loan) {", "    int limit = loan.max();", "    return maxLoans;", "}"]);

  // when
  const fingerprints = [before, changed].map(code => computeFingerprintOfAnEarlierItem(code, [["limit", "maxLoans"]]));

  // then
  assert.notEqual(fingerprints[1], fingerprints[0]);
});

// Fix M2: the self-check groups are read by number, and the last group that wrote the lines gives them.
test("should read the lines of the writers from the group of the highest number that gives them", () => {
  // given
  const planFolder = writeThePlanFolderWithASelfCheck(DESK_RENAMED);
  for (const [group, code] of [["group-2", DESK_RENAMED], ["group-10", DESK_CHANGED]]) {
    fs.mkdirSync(path.join(planFolder, "self-check", group), { recursive: true });
    fs.writeFileSync(path.join(planFolder, "self-check", group, "prepare.json"), JSON.stringify({ codeUnderReview: [code] }));
  }
  const written = readTheLinesOfTheWriters({ filePath: path.join(planFolder, "decided-review.json"), plan: 1 });
  const result = { ...ovenResult("S2", "class", "OrderDesk"), file: DESK_FILE };
  const decision = ovenDecision({ check: "S2", scale: "class", displayName: "OrderDesk", file: DESK_FILE, plan: 1, plannedKind: "modified", linesFingerprint: computeFingerprintOfAnEarlierItem(DESK_BEFORE) });

  // when
  const matched = new DecidedResults({ filePath: path.join(planFolder, "decided-review.json"), decisions: [decision], overrides: [] }, [result], CHANGE_KINDS, { linesFingerprints: readFingerprintsOfAnEarlierRun([DESK_CHANGED]), written });

  // then
  assert.equal(matched.changedSince[0].writtenByPlan, 1);
});
