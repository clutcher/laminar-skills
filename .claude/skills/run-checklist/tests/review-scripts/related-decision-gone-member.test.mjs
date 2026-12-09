import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");
const designScripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const MODEL_FIXTURE = path.join(here, "fixtures/design/repair-jobs-design-model.json");

const { RELATION, RelatedDecisions, findRelationToTheDecision, readClassOfTreeKeyMap } = await import(path.join(scripts, "review/render/verdicts/RelatedDecisions.mjs"));
const { buildDecidedReview } = await import(path.join(designScripts, "plan/DecidedReview.mjs"));
const { createDesignModel } = await import(path.join(designScripts, "model/DesignModel.mjs"));
const { DecidedResults, readDecidedReviewFile } = await import(path.join(scripts, "review/render/verdicts/DecidedResults.mjs"));

// A ferry ticket desk: the plan decided S1 on a method that the next run's tree no longer holds, and the next review raises S1 on the refund beside it.
const DESK_FILE = "ferry/src/main/java/org/example/ferry/TicketDesk.java";
const NIGHT_DESK_FILE = "ferry/src/main/java/org/example/ferry/night/TicketDesk.java";

const treeAbstraction = (scale, displayName, name, file, from, to, children = []) => ({ scale, displayName, name, path: file, lines: { from, to }, children });

// The next run's tree: TicketDesk#sellTicket is gone, its siblings stand.
const TREE_WITHOUT_THE_DECIDED_METHOD = [
  treeAbstraction("CLASS", "TicketDesk", "TicketDesk", DESK_FILE, 1, 30, [treeAbstraction("METHOD", "TicketDesk#refundTicket", "refundTicket", DESK_FILE, 20, 23)]),
  treeAbstraction("CLASS", "TicketDesk", "TicketDesk", NIGHT_DESK_FILE, 1, 30, [treeAbstraction("METHOD", "TicketDesk#closeDesk", "closeDesk", NIGHT_DESK_FILE, 10, 13)]),
];

const CLASS_OF_TREE_KEY_MAP = readClassOfTreeKeyMap(TREE_WITHOUT_THE_DECIDED_METHOD);

const createResult = (displayName, check, scale, file) => ({ check, scale, file, abstraction: { displayName, scale } });

const createGoneSellDecision = fields => ({ check: "S1", scale: "method", displayName: "TicketDesk#sellTicket", formerNames: [], file: DESK_FILE, classFormerNames: [], reason: "question to the author", says: "the desk keeps the sale whole", ...fields });

const REFUND_RESULT = createResult("TicketDesk#refundTicket", "S1", "METHOD", DESK_FILE);

test("should relate the sibling of a decided method that is gone from the tree, by the class and the file the decision carries", () => {
  // given
  const sellDecision = createGoneSellDecision({ classDisplayName: "TicketDesk" });

  // when
  const relation = findRelationToTheDecision(sellDecision, REFUND_RESULT, CLASS_OF_TREE_KEY_MAP);

  // then
  assert.equal(relation, RELATION.SIBLING);
});

test("should list the decision of a gone method as related to the open sibling result of its class, and to no result of a class of 1 name in another file", () => {
  // given
  const sellDecision = createGoneSellDecision({ classDisplayName: "TicketDesk" });
  const nightCloseResult = createResult("TicketDesk#closeDesk", "S1", "METHOD", NIGHT_DESK_FILE);

  // when
  const related = new RelatedDecisions([sellDecision], [REFUND_RESULT, nightCloseResult], CLASS_OF_TREE_KEY_MAP);

  // then
  assert.deepEqual(related.listRelatedOfTheFinding(REFUND_RESULT), [{ decision: sellDecision, relation: RELATION.SIBLING }]);
  assert.deepEqual(related.listRelatedOfTheFinding(nightCloseResult), []);
});

test("should relate nothing by a decided method that is gone from the tree where the decision carries no class", () => {
  // given
  const sellDecision = createGoneSellDecision({ classDisplayName: "" });

  // when
  const relation = findRelationToTheDecision(sellDecision, REFUND_RESULT, CLASS_OF_TREE_KEY_MAP);

  // then
  assert.equal(relation, "");
});

// The next run's class result on TicketDesk whose evidence names sellTicket: the method is gone, so the name can only be a call of another sellTicket.
const DESK_CLASS_RESULT = { check: "S1", scale: "class", displayName: "TicketDesk", abstraction: { displayName: "TicketDesk" }, file: DESK_FILE, line: 1, inChange: true, reviewedKind: "modified", evidence: [{ file: DESK_FILE, line: 12, text: "sellTicket(booking.passenger());" }] };

const CHANGE_KINDS = { readKindOfTheFinding: given => given.reviewedKind };

const matchTheDecisionsOfTheFile = (decided, findings) => {
  const filePath = path.join(createTemporaryFolder("related-gone-member-"), "decided-review.json");
  fs.writeFileSync(filePath, JSON.stringify({ plan: 1, baseCommit: "a1", planCommit: "b2", decided }));
  return new DecidedResults(readDecidedReviewFile(filePath), findings, CHANGE_KINDS);
};

const SELL_LINES_FINGERPRINT = "a1b2c3d4e5f6";

test("should keep a class result open whose evidence names a decided method that the model removed, which the same decision on a held method would mark", () => {
  // given
  const heldSellDecision = createGoneSellDecision({ classDisplayName: "TicketDesk", plannedKind: "modified", linesFingerprint: SELL_LINES_FINGERPRINT });
  const removedSellDecision = { ...heldSellDecision, methodRemoved: true };

  // when
  const besideTheHeld = matchTheDecisionsOfTheFile([heldSellDecision], [DESK_CLASS_RESULT]);
  const besideTheRemoved = matchTheDecisionsOfTheFile([removedSellDecision], [DESK_CLASS_RESULT]);

  // then
  assert.equal(besideTheHeld.listMarks().length, 1);
  assert.deepEqual([besideTheRemoved.listMarks().length, besideTheRemoved.notMet.length], [0, 1]);
});

// A method added again under the name of the removed one: its own key, which only the lines it was ruled on could tell apart.
const READDED_SELL_RESULT = { check: "S1", scale: "method", displayName: "TicketDesk#sellTicket", abstraction: { displayName: "TicketDesk#sellTicket" }, file: DESK_FILE, line: 14, inChange: true, reviewedKind: "modified" };

test("should not decide a method added again under the name of a removed method by a decision on the removed method with no lines fingerprint", () => {
  // given
  const heldSellDecision = createGoneSellDecision({ classDisplayName: "TicketDesk", plannedKind: "modified" });
  const removedSellDecision = { ...heldSellDecision, methodRemoved: true };

  // when
  const besideTheHeld = matchTheDecisionsOfTheFile([heldSellDecision], [READDED_SELL_RESULT]);
  const besideTheRemoved = matchTheDecisionsOfTheFile([removedSellDecision], [READDED_SELL_RESULT]);

  // then
  assert.equal(besideTheHeld.decided.length, 1);
  assert.deepEqual([besideTheRemoved.listMarks().length, besideTheRemoved.notMet.length], [0, 1]);
});

test("should stop the render with the number of a decision whose methodRemoved is no boolean, never read it as a method of its class", () => {
  // given
  const filePath = path.join(createTemporaryFolder("related-gone-member-"), "decided-review.json");
  fs.writeFileSync(filePath, JSON.stringify({ plan: 1, decided: [createGoneSellDecision({ classDisplayName: "TicketDesk", methodRemoved: "yes" })] }));

  // when
  const readTheFile = () => readDecidedReviewFile(filePath);

  // then
  assert.throws(readTheFile, /decision 1 \(S1 TicketDesk#sellTicket\) has a methodRemoved that is no boolean$/);
});

test("should relate the open sibling of a decided method that the model removed, by the class the decision carries", () => {
  // given
  const removedSellDecision = createGoneSellDecision({ classDisplayName: "TicketDesk", methodRemoved: true });

  // when
  const relation = findRelationToTheDecision(removedSellDecision, REFUND_RESULT, CLASS_OF_TREE_KEY_MAP);

  // then
  assert.equal(relation, RELATION.SIBLING);
});

// A repair workshop: the export of a plan whose model removes or renames the decided method of a class it holds.
const DESK_MODEL_FILE = "src/main/java/com/example/workshop/repair/RepairDesk.java";

const createModel = changeTheFixture => {
  const given = JSON.parse(fs.readFileSync(MODEL_FIXTURE, "utf8"));
  changeTheFixture(given);
  return createDesignModel(given);
};

const findModelClass = (given, name) => given.classes.find(theClass => theClass.name === name);

const createRunOfOneMethodItem = displayName => ({ items: [{ number: 3, findings: [{ index: 0, displayName, check: "S5", scale: "method", places: [{ file: DESK_MODEL_FILE, line: 12 }] }] }] });

const exportTheDecisionOfItem3 = (model, inputRun) => buildDecidedReview({ model, modelBefore: null, plan: 1, inputRun, entries: [], readShapeRun: () => null, baseCommit: "a1", planCommit: "b2", earlier: null }).decidedReview.decided[0];

test("should export the declaring class, the file and the mark methodRemoved of a method decision whose method the model removes from its class", () => {
  // given
  const model = createModel(given => {
    findModelClass(given, "RepairDesk").removed = ["cancelJob"];
    given.decisions.findings = [{ number: 3, reason: "question to the author", says: "the desk keeps the cancel step whole" }];
  });

  // when
  const decision = exportTheDecisionOfItem3(model, createRunOfOneMethodItem("RepairDesk#cancelJob"));

  // then
  assert.deepEqual([decision.displayName, decision.classDisplayName, decision.file, decision.methodRemoved], ["RepairDesk#cancelJob", "RepairDesk", DESK_MODEL_FILE, true]);
});

test("should export no mark methodRemoved on a method decision whose method the class of the model holds", () => {
  // given
  const model = createModel(given => {
    given.decisions.findings = [{ number: 3, reason: "question to the author", says: "the desk keeps 2 steps for opening a job" }];
  });

  // when
  const decision = exportTheDecisionOfItem3(model, createRunOfOneMethodItem("RepairDesk#openJob"));

  // then
  assert.deepEqual([decision.classDisplayName, "methodRemoved" in decision], ["RepairDesk", false]);
});

// The renamed method stands in the next tree under its new name, so a class on this decision would relate the method to itself as a sibling.
test("should export no class for a method decision that keeps the old name of a method the model renames, for want of a lines fingerprint", () => {
  // given
  const model = createModel(given => {
    const openJob = findModelClass(given, "RepairDesk").methods.find(method => method.name === "openJob");
    openJob.oldName = "openJob";
    openJob.name = "startJob";
    given.decisions.findings = [{ number: 3, reason: "question to the author", says: "the desk keeps 2 steps for opening a job" }];
  });

  // when
  const decision = exportTheDecisionOfItem3(model, createRunOfOneMethodItem("RepairDesk#openJob"));

  // then
  assert.deepEqual([decision.displayName, "classDisplayName" in decision, decision.file], ["RepairDesk#openJob", false, DESK_MODEL_FILE]);
});

test("should export no class and no mark methodRemoved for a method decision on an old name that the class also lists under removed", () => {
  // given
  const model = createModel(given => {
    const repairDesk = findModelClass(given, "RepairDesk");
    const openJob = repairDesk.methods.find(method => method.name === "openJob");
    openJob.oldName = "openJob";
    openJob.name = "startJob";
    repairDesk.removed = ["openJob"];
    given.decisions.findings = [{ number: 3, reason: "question to the author", says: "the desk keeps 2 steps for opening a job" }];
  });

  // when
  const decision = exportTheDecisionOfItem3(model, createRunOfOneMethodItem("RepairDesk#openJob"));

  // then
  assert.deepEqual([decision.displayName, "classDisplayName" in decision, "methodRemoved" in decision], ["RepairDesk#openJob", false, false]);
});
