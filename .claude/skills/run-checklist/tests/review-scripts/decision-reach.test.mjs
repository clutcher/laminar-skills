import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { computeFingerprintOfAnEarlierItem, createFilesOfTheRun, readFingerprintsOfAnEarlierRun } from "./decided-run-fixture.mjs";
import { writeReportWithDecisions } from "./decided-report-fixture.mjs";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");
const designScripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { readJudgeType } = await import(path.join(scripts, "checks/JudgeType.mjs"));
const { DecidedResults } = await import(path.join(scripts, "review/render/verdicts/DecidedResults.mjs"));
const { LinesFingerprintsOfTheRun } = await import(path.join(scripts, "review/render/verdicts/LinesFingerprint.mjs"));
const { RELATION, findRelationToTheDecision, readClassOfTreeKeyMap } = await import(path.join(scripts, "review/render/verdicts/RelatedDecisions.mjs"));
const { checkDecidedListForm, resolveDecidedList, findReachDefects, DecidedListStop } = await import(path.join(designScripts, "plan/DecidedList.mjs"));
const { buildDecidedReview } = await import(path.join(designScripts, "plan/DecidedReview.mjs"));
const { readRunFolder } = await import(path.join(designScripts, "round/RunFolder.mjs"));
const { createDesignModel } = await import(path.join(designScripts, "model/DesignModel.mjs"));

// A ferry ticket desk: the person ruled S1 on the sale of a ticket, and the next review raises the same check on the refund beside it.
const DESK_FILE = "ferry/src/main/java/org/example/ferry/TicketDesk.java";

const SELL_LINES = ["10: Ticket sellTicket(Passenger passenger) {", "11: Fare fare = fares.findFare(passenger.route());", "12: return tickets.save(new Ticket(passenger, fare));", "13: }"];

const REFUND_LINES = ["20: void refundTicket(Ticket ticket) {", "21: Fare fare = fares.findFare(ticket.route());", "22: payments.refund(ticket, fare);", "23: }"];

const codeUnderReview = (id, displayName, name, enclosing, scale, from, to, ownLines) => ({
  id, abstractionId: "A1", displayName, name, enclosing, path: DESK_FILE, lines: { from, to }, scale, track: "SIMPLICITY",
  judgeType: readJudgeType({ track: "SIMPLICITY", scale }),
  checks: [{ id: "S1", name: "S1", fields: [] }, { id: "S2", name: "S2", fields: [] }],
  slice: { need: "OWN", sections: [{ section: "ownLines", lines: ownLines }] },
});

const SELL_TICKET = codeUnderReview("U1", "TicketDesk#sellTicket", "sellTicket", "TicketDesk", "METHOD", 10, 13, SELL_LINES);

const REFUND_TICKET = codeUnderReview("U2", "TicketDesk#refundTicket", "refundTicket", "TicketDesk", "METHOD", 20, 23, REFUND_LINES);

const TICKET_DESK = codeUnderReview("U3", "TicketDesk", "TicketDesk", "", "CLASS", 1, 30, [...SELL_LINES, ...REFUND_LINES]);

const EVERY_CODE_UNDER_REVIEW = [SELL_TICKET, REFUND_TICKET, TICKET_DESK];

const convertLine = line => ({ file: DESK_FILE, line: Number(line.split(": ")[0]), text: line.slice(line.indexOf(": ") + 2) });

const createJudgedCode = (id, { name, scale, lines, slice }, fields = {}) => ({ id, scale: scale.toLowerCase(), name, file: DESK_FILE, ...lines, ownLines: slice.sections[0].lines.map(convertLine), ...fields });

const DESK_CODE = createJudgedCode("A1", TICKET_DESK);

const SELL_CODE = createJudgedCode("A2", SELL_TICKET, { enclosingId: "A1" });

const REFUND_CODE = createJudgedCode("A3", REFUND_TICKET, { enclosingId: "A1" });

const finding = (code, shownName, checkId, line, summary) => ({ code, shownName, checkId, line, text: code.ownLines.find(own => own.line === line).text, summary });

const SELL_FINDING = finding(SELL_CODE, "TicketDesk#sellTicket", "S1", 11, "The fare lookup by route is written here and again in the refund.");

const SELL_NAME_FINDING = finding(SELL_CODE, "TicketDesk#sellTicket", "S2", 12, "The name sellTicket does not say that it also saves the ticket.");

const REFUND_FINDING = finding(REFUND_CODE, "TicketDesk#refundTicket", "S1", 21, "The fare lookup by route is written here and again in the sale.");

const DESK_FINDING = finding(DESK_CODE, "TicketDesk", "S1", 21, "The desk decides the fare lookup in 2 of its methods.");

// A run folder of an earlier version, as the design reads it.
const createRunFolder = () => {
  const folder = createTemporaryFolder("laminar-decision-reach-");
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ mode: "REPOSITORY", target: "/tmp/laminar-review/target", codeUnderReview: EVERY_CODE_UNDER_REVIEW }));
  return folder;
};

const decision = fields => ({ formerNames: [], file: DESK_FILE, reason: "fix apart", says: "the fare lookup is fixed apart.", decidedBy: "user", plan: 1, source: "findings.json", plannedKind: "modified", ...fields });

const SELL_DECISION = decision({ check: "S1", scale: "method", displayName: "TicketDesk#sellTicket", linesFingerprint: computeFingerprintOfAnEarlierItem(SELL_TICKET) });

const render = (findings, decided) => writeReportWithDecisions({ codes: [DESK_CODE, SELL_CODE, REFUND_CODE], findings, decided, fileFields: { plan: 1 } });

const findResult = (sarif, displayName, check) => sarif.runs[0].results.find(result => result.properties.abstraction === displayName && result.ruleId === check);

const RELATED_LINE = "   - Related to a decision: S1 on method `TicketDesk#sellTicket`, fix apart: the fare lookup is fixed apart. This item is open; add its key to the reach of that decision, or rule on it apart.";

test("should print a related line under the open item of another inner abstraction when a decision holds the same check on another member of its declaring class", () => {
  // given
  const findings = [SELL_FINDING, REFUND_FINDING];

  // when
  const rendered = render(findings, [SELL_DECISION]);

  // then
  assert.ok(rendered.review.split("\n").includes(RELATED_LINE));
  assert.match(rendered.evidence, /^Related to a decision, by the same check on another inner abstraction of the same class: S1 on method `TicketDesk#sellTicket`, fix apart, decided by user, source: plan 1, findings\.json: the fare lookup is fixed apart\.$/m);
  assert.deepEqual(findResult(rendered.sarif, "TicketDesk#refundTicket", "S1").properties.related_decisions, [{ relation: RELATION.OTHER_INNER_ABSTRACTION, check: "S1", scale: "method", displayName: "TicketDesk#sellTicket", reason: "fix apart", plan: 1 }]);
});

test("should keep the related item open, counted and with no suppression when a decision relates it", () => {
  // given
  const findings = [SELL_FINDING, REFUND_FINDING];

  // when
  const rendered = render(findings, [SELL_DECISION]);

  // then
  const refund = findResult(rendered.sarif, "TicketDesk#refundTicket", "S1");
  assert.equal(refund.level, "warning");
  assert.ok(!("suppressions" in refund));
  assert.equal(rendered.written.counts.kept, 1);
  assert.equal(rendered.written.counts.items, 1);
  assert.equal(rendered.written.counts.decided, 1);
  assert.match(rendered.review, /^1\. Method `refundTicket` in `TicketDesk`/m);
});

test("should print a related line under a class item when a decision holds the same check on a member the class declares", () => {
  // given
  const findings = [SELL_FINDING, DESK_FINDING];

  // when
  const rendered = render(findings, [SELL_DECISION]);

  // then
  assert.deepEqual(findResult(rendered.sarif, "TicketDesk", "S1").properties.related_decisions.map(related => related.relation), [RELATION.MEMBER_AND_CLASS]);
  assert.match(rendered.evidence, /^Related to a decision, by the same check on a member and its declaring class: S1 on method `TicketDesk#sellTicket`/m);
});

test("should print no related line when the only decision on the abstraction holds another check", () => {
  // given
  const findings = [SELL_FINDING, SELL_NAME_FINDING];

  // when
  const rendered = render(findings, [SELL_DECISION]);

  // then
  assert.ok(!rendered.review.includes("Related to a decision"));
  assert.ok(!rendered.evidence.includes("Related to a decision"));
  assert.ok(!("related_decisions" in findResult(rendered.sarif, "TicketDesk#sellTicket", "S2").properties));
});

test("should print no related line and no SARIF property when no decision relates an open result", () => {
  // given
  const findings = [SELL_FINDING, SELL_NAME_FINDING];
  const unrelated = decision({ check: "S1", scale: "method", displayName: "FerryTimetable#readDepartures", file: "ferry/src/main/java/org/example/ferry/FerryTimetable.java" });

  // when
  const rendered = render(findings, [unrelated]);

  // then
  assert.ok(!rendered.review.includes("Related to a decision"));
  assert.ok(!JSON.stringify(rendered.sarif).includes("related_decisions"));
});

// The relation of a class decision down to a method, and of 2 nested types with 1 simple name, from the keys and the tree of the run.
const SLIP_FILE = "ferry/src/main/java/org/example/ferry/RefundSlip.java";
const PASS_FILE = "ferry/src/main/java/org/example/ferry/BoardingPass.java";
const NIGHT_DESK_FILE = "ferry/src/main/java/org/example/ferry/night/TicketDesk.java";

const createClass = (id, name, file, to, fields = {}) => ({ id, scale: "class", name, file, from: 1, to, ...fields });

const createMethod = (id, name, enclosingId, file, from, to, fields = {}) => ({ id, scale: "method", name, enclosingId, file, from, to, ...fields });

const TRAVELLER_LINES = { from: 10, to: 20 };

// The review lists the members of a nested type under the type around it.
const RELATION_RUN = createFilesOfTheRun([
  createClass("A1", "TicketDesk", DESK_FILE, 30), createMethod("A2", "sellTicket", "A1", DESK_FILE, 10, 13), createMethod("A3", "refundTicket", "A1", DESK_FILE, 20, 23),
  createClass("A4", "TicketDesk", NIGHT_DESK_FILE, 30), createMethod("A5", "closeDesk", "A4", NIGHT_DESK_FILE, 10, 13),
  createClass("A6", "RefundSlip", SLIP_FILE, 40), createClass("A7", "Traveller", SLIP_FILE, 20, { enclosingId: "A6", ...TRAVELLER_LINES }),
  createMethod("A8", "describe", "A7", SLIP_FILE, 12, 14, { shownName: "Traveller#describe", listedUnderId: "A6" }), createMethod("A9", "print", "A6", SLIP_FILE, 25, 30),
  createClass("A10", "BoardingPass", PASS_FILE, 40), createClass("A11", "Traveller", PASS_FILE, 20, { enclosingId: "A10", ...TRAVELLER_LINES }),
  createMethod("A12", "describe", "A11", PASS_FILE, 12, 14, { shownName: "Traveller#describe", listedUnderId: "A10" }), createMethod("A13", "seat", "A11", PASS_FILE, 15, 17, { shownName: "Traveller#seat", listedUnderId: "A10" }),
  createClass("A14", "refunds.test", "ferry/web/refunds.test.ts", 30), createClass("A15", "holds.test", "ferry/web/holds.test.ts", 30),
  createClass("A16", "Desk", "Ferry/Booking/Desk.cs", 30, { shownName: "Ferry.Booking.Desk" }), createClass("A17", "Desk", "Ferry/Refunds/Desk.cs", 30, { shownName: "Ferry.Refunds.Desk" }),
]);

const CLASS_OF_TREE_KEY_MAP = readClassOfTreeKeyMap(RELATION_RUN);

const treeResult = (shownName, checkId, scale, file) => ({ checkId, scale, file, shownName });

const treeDecision = (check, scale, displayName, file) => ({ check, scale, displayName, file, formerNames: [], classDisplayName: "" });

test("should relate a method result to a decision on the class that declares it in the same file", () => {
  // given
  const classDecision = treeDecision("S1", "class", "TicketDesk", DESK_FILE);

  // when
  const relation = findRelationToTheDecision(classDecision, treeResult("TicketDesk#refundTicket", "S1", "method", DESK_FILE), CLASS_OF_TREE_KEY_MAP);

  // then
  assert.equal(relation, RELATION.MEMBER_AND_CLASS);
});

test("should relate 2 nested types with 1 simple name at class scale as nested types of the same name, by the nesting of the tree", () => {
  // given
  const nestedDecision = treeDecision("S2", "class", "BoardingPass.Traveller", PASS_FILE);

  // when
  const relation = findRelationToTheDecision(nestedDecision, treeResult("RefundSlip.Traveller", "S2", "class", SLIP_FILE), CLASS_OF_TREE_KEY_MAP);

  // then
  assert.equal(relation, RELATION.NESTED_TYPE_OF_THE_SAME_NAME);
});

test("should relate nothing between 2 classes of 1 name in 2 files, as nested types of the same name or as a member and its class", () => {
  // given
  const sellDecision = treeDecision("S1", "method", "TicketDesk#sellTicket", DESK_FILE);
  const deskDecision = treeDecision("S1", "class", "TicketDesk", DESK_FILE);
  const nightClose = treeResult("TicketDesk#closeDesk", "S1", "method", NIGHT_DESK_FILE);

  // when
  const relations = [findRelationToTheDecision(sellDecision, nightClose, CLASS_OF_TREE_KEY_MAP), findRelationToTheDecision(deskDecision, nightClose, CLASS_OF_TREE_KEY_MAP), findRelationToTheDecision(sellDecision, treeResult("TicketDesk", "S1", "class", NIGHT_DESK_FILE), CLASS_OF_TREE_KEY_MAP)];

  // then
  assert.deepEqual(relations, ["", "", ""]);
});

test("should relate nothing between members of 2 nested types of 1 simple name in 2 files", () => {
  // given
  const describeDecision = treeDecision("S1", "method", "Traveller#describe", SLIP_FILE);
  const nestedDecision = treeDecision("S1", "class", "RefundSlip.Traveller", SLIP_FILE);

  // when
  const relations = [findRelationToTheDecision(describeDecision, treeResult("Traveller#seat", "S1", "method", PASS_FILE), CLASS_OF_TREE_KEY_MAP), findRelationToTheDecision(nestedDecision, treeResult("Traveller#describe", "S1", "method", PASS_FILE), CLASS_OF_TREE_KEY_MAP)];

  // then
  assert.deepEqual(relations, ["", ""]);
});

test("should relate nothing between 2 classes whose display names hold a dot but that the tree nests in no class", () => {
  // given
  const testFileDecision = treeDecision("S1", "class", "refunds.test", "ferry/web/refunds.test.ts");
  const namespaceDecision = treeDecision("S1", "class", "Ferry.Booking.Desk", "Ferry/Booking/Desk.cs");
  const settingsDecision = treeDecision("S1", "class", "lending.reminders", "ferry/application.yml");

  // when
  const relations = [
    findRelationToTheDecision(testFileDecision, treeResult("holds.test", "S1", "class", "ferry/web/holds.test.ts"), CLASS_OF_TREE_KEY_MAP),
    findRelationToTheDecision(namespaceDecision, treeResult("Ferry.Refunds.Desk", "S1", "class", "Ferry/Refunds/Desk.cs"), CLASS_OF_TREE_KEY_MAP),
    findRelationToTheDecision(settingsDecision, treeResult("catalogue.reminders", "S1", "class", "ferry/application.yml"), CLASS_OF_TREE_KEY_MAP),
  ];

  // then
  assert.deepEqual(relations, ["", "", ""]);
});

test("should relate nothing on another check of the same abstraction, nor on the own key of the decision", () => {
  // given
  const sellDecision = treeDecision("S1", "method", "TicketDesk#sellTicket", DESK_FILE);

  // when
  const relations = [treeResult("TicketDesk#sellTicket", "S2", "method", DESK_FILE), treeResult("TicketDesk#sellTicket", "S1", "method", DESK_FILE)].map(result => findRelationToTheDecision(sellDecision, result, CLASS_OF_TREE_KEY_MAP));

  // then
  assert.deepEqual(relations, ["", ""]);
});

test("should read the declaring class of a member of a nested type from the spans, not from the class the review lists it under", () => {
  // given
  const run = RELATION_RUN;

  // when
  const classOfTreeKeyMap = readClassOfTreeKeyMap(run);

  // then
  assert.equal(classOfTreeKeyMap.get(`${SLIP_FILE}\tmethod\tTraveller#describe`).declaringClass.shownName, "RefundSlip.Traveller");
  assert.equal(classOfTreeKeyMap.get(`${SLIP_FILE}\tmethod\tRefundSlip#print`).declaringClass.shownName, "RefundSlip");
});

// The reach: the person extends the ruling on the sale to the refund by name.
const REFUND_REACH = decision({ check: "S1", scale: "method", displayName: "TicketDesk#refundTicket", source: "reach of S1 TicketDesk#sellTicket", reachOf: "TicketDesk#sellTicket", linesFingerprint: computeFingerprintOfAnEarlierItem(REFUND_TICKET) });

const REFUND_TICKET_CHANGED = codeUnderReview("U2", "TicketDesk#refundTicket", "refundTicket", "TicketDesk", "METHOD", 20, 24, [...REFUND_LINES.slice(0, 3), "23: audit.record(ticket);", "24: }"]);

const CHANGE_KINDS = { readKindOfTheFinding: () => "modified" };

const deskResult = (displayName, check) => ({ checkId: check, scale: "method", shownName: displayName, file: DESK_FILE, line: 21, inChange: true, citedLines: [] });

const matchTheDecisions = (decisions, codeUnderReviewOfTheRun) => new DecidedResults({ filePath: "decided-review.json", decisions, overrides: [] }, [deskResult("TicketDesk#refundTicket", "S1")], CHANGE_KINDS, { linesFingerprints: readFingerprintsOfAnEarlierRun(codeUnderReviewOfTheRun) });

test("should decide a result by a reach key while the lines of that key stand as they were when the person ruled", () => {
  // given
  const decisions = [REFUND_REACH];

  // when
  const matched = matchTheDecisions(decisions, [REFUND_TICKET]);

  // then
  assert.equal(matched.decided.length, 1);
  assert.equal(matched.decided[0].decision.reachOf, "TicketDesk#sellTicket");
});

test("should not honor a stale reach key and set its result apart as changed since when the lines of the key changed after the ruling", () => {
  // given
  const decisions = [REFUND_REACH];

  // when
  const matched = matchTheDecisions(decisions, [REFUND_TICKET_CHANGED]);

  // then
  assert.equal(matched.decided.length, 0);
  assert.equal(matched.changedSince.length, 1);
});

test("should apply no reach decision without a lines fingerprint and list it apart", () => {
  // given
  const decisions = [{ ...REFUND_REACH, linesFingerprint: "" }];

  // when
  const matched = matchTheDecisions(decisions, [REFUND_TICKET]);

  // then
  assert.equal(matched.decided.length + matched.changedSince.length, 0);
  assert.deepEqual(matched.reachWithoutAFingerprint.map(reach => reach.displayName), ["TicketDesk#refundTicket"]);
});

test("should print a result decided by a reach key with the key of the ruling in the 3 reports", () => {
  // given
  const findings = [SELL_FINDING, REFUND_FINDING];

  // when
  const rendered = render(findings, [SELL_DECISION, REFUND_REACH]);

  // then
  assert.match(rendered.review, /fix apart, decided by user in plan 1: the fare lookup is fixed apart\. · decided by the reach of `TicketDesk#sellTicket`/);
  assert.match(rendered.evidence, /matched by its display name, decided by the reach of `TicketDesk#sellTicket`/);
  assert.equal(findResult(rendered.sarif, "TicketDesk#refundTicket", "S1").suppressions[0].properties.reachOf, "TicketDesk#sellTicket");
  assert.ok(!rendered.review.includes("Related to a decision"));
});

// The person ruled only on the key a reach decision names, so a hint that pointed at the reach would name no ruling of his on that key.
test("should relate no other inner abstraction to a reach decision whose member stands, while the person's own decision on the class of that inner abstraction still relates it", () => {
  // given
  const reachDecision = { ...treeDecision("S1", "method", "TicketDesk#refundTicket", DESK_FILE), reachOf: "TicketDesk#sellTicket" };
  const deskDecision = treeDecision("S1", "class", "TicketDesk", DESK_FILE);
  const sellResult = treeResult("TicketDesk#sellTicket", "S1", "method", DESK_FILE);

  // when
  const relations = [reachDecision, deskDecision].map(decided => findRelationToTheDecision(decided, sellResult, CLASS_OF_TREE_KEY_MAP));

  // then
  assert.deepEqual(relations, ["", RELATION.MEMBER_AND_CLASS]);
  assert.equal(findRelationToTheDecision({ ...reachDecision, reachOf: "" }, sellResult, CLASS_OF_TREE_KEY_MAP), RELATION.OTHER_INNER_ABSTRACTION);
});

// The export and the design check of the reach, on a run folder of the design.
const RUN_REVIEW_TEXT = ["**Run** · repository mode", "## Simplicity", "### Production code", "1. Method `sellTicket` in `TicketDesk`", "   - Incomplete Mental Model: the fare lookup is written twice.", "## Limits", ""].join("\n");

const writeDesignRunFolder = () => {
  const folder = createTemporaryFolder("laminar-decision-reach-run-");
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ codeUnderReview: EVERY_CODE_UNDER_REVIEW }));
  fs.writeFileSync(path.join(folder, "review.md"), RUN_REVIEW_TEXT);
  fs.writeFileSync(path.join(folder, "review.sarif"), JSON.stringify({ runs: [{ results: [{
    ruleId: "S1", level: "warning", message: { text: "S1 on TicketDesk#sellTicket" },
    locations: [{ physicalLocation: { artifactLocation: { uri: DESK_FILE }, region: { startLine: 11 } } }],
    properties: { abstraction: "TicketDesk#sellTicket", scale: "method", check: "S1", test_code: false },
  }] }] }));
  return folder;
};

const reachEntry = reach => ({ displayName: "TicketDesk#sellTicket", check: "S1", reason: "fix apart", says: "the fare lookup is fixed apart", decidedBy: "user", reach });

test("should export 1 decision per reach key with the lines fingerprint of that key and the key of its ruling", () => {
  // given
  const run = readRunFolder(writeDesignRunFolder(), false);
  const decidedList = checkDecidedListForm([reachEntry([{ displayName: "TicketDesk#refundTicket", scale: "method" }])]);
  const { decisionOfFindingMap } = resolveDecidedList(decidedList, run);
  const entries = run.findings.map(listed => ({ number: 1, check: "S1", displayName: listed.displayName, scale: "method", file: DESK_FILE, ...decisionOfFindingMap.get(listed.index) }));
  const model = createDesignModel({ version: 1, folders: [], classes: [{ file: DESK_FILE, name: "TicketDesk", methods: [{ name: "sellTicket", unchanged: true }, { name: "refundTicket", unchanged: true }] }], decisions: {} });

  // when
  const { decidedReview } = buildDecidedReview({ model, modelBefore: null, plan: 1, inputRun: run, entries, readShapeRun: () => null, baseCommit: "a1", planCommit: "b2", earlier: null, linesFingerprints: readFingerprintsOfAnEarlierRun(EVERY_CODE_UNDER_REVIEW) });

  // then
  const reachDecision = decidedReview.decided.find(decided => decided.reachOf);
  assert.equal(decidedReview.decided.length, 2);
  assert.equal(reachDecision.displayName, "TicketDesk#refundTicket");
  assert.equal(reachDecision.source, "reach of S1 TicketDesk#sellTicket");
  assert.equal(reachDecision.linesFingerprint, computeFingerprintOfAnEarlierItem(REFUND_TICKET));
});

test("should give a named defect for a reach key the run does not hold and for one whose lines give no fingerprint", () => {
  // given
  const decidedList = checkDecidedListForm([reachEntry([{ displayName: "TicketDesk#printReceipt", scale: "method" }, { displayName: "TicketDesk", scale: "class" }])]);
  const hunkOnlyDesk = { ...TICKET_DESK, slice: { need: "OWN", sections: [{ section: "ownLines", lines: REFUND_LINES }] } };

  // when
  const defects = findReachDefects(decidedList, readFingerprintsOfAnEarlierRun([SELL_TICKET, hunkOnlyDesk]));

  // then
  assert.deepEqual(defects.map(defect => [defect.code, defect.name]), [["reach-key-unknown", "TicketDesk#printReceipt"], ["reach-key-without-fingerprint", "TicketDesk"]]);
});

test("should refuse a reach that names a pattern or the key of its own ruling with the named defect decided-list-malformed", () => {
  // given
  const given = [reachEntry([{ displayName: "TicketDesk#*Ticket", scale: "method" }]), reachEntry([{ displayName: "TicketDesk#sellTicket", scale: "method" }])];

  // when
  const stop = (() => { try { checkDecidedListForm(given); return null; } catch (error) { return error; } })();

  // then
  assert.ok(stop instanceof DecidedListStop);
  assert.deepEqual(stop.defects.map(defect => defect.code), ["decided-list-malformed", "decided-list-malformed"]);
  assert.match(stop.defects[0].sentence, /^decided\[0\]\.reach\[0\]: displayName "TicketDesk#\*Ticket" is a pattern/);
  assert.match(stop.defects[1].sentence, /^decided\[1\]\.reach\[0\] names the key of its own ruling$/);
});

// A reach never stands in for a ruling: a result set apart by an earlier ruling, a finding the round sends to a fix, a name 2 files hold, and the class of a method.
const sarifResultOf = (displayName, scale, check, line, suppression = null) => ({
  ruleId: check, level: "warning", message: { text: `${check} on ${displayName}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: DESK_FILE }, region: { startLine: line } } }],
  properties: { abstraction: displayName, scale, check, test_code: false },
  ...(suppression ? { suppressions: [suppression] } : {}),
});

const CHANGED_SINCE_SUPPRESSION = { kind: "external", status: "underReview", properties: { reason: "fix apart", check: "S1", displayName: "TicketDesk#refundTicket", linesFingerprintNow: computeFingerprintOfAnEarlierItem(REFUND_TICKET) } };

const DECIDED_SUPPRESSION = { kind: "external", status: "accepted", properties: { reason: "fix apart", check: "S1", displayName: "TicketDesk#refundTicket" } };

const writeDesignRunFolderOf = (itemLines, sarifResults) => {
  const folder = createTemporaryFolder("laminar-decision-reach-run-");
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ codeUnderReview: EVERY_CODE_UNDER_REVIEW }));
  fs.writeFileSync(path.join(folder, "review.md"), ["**Run** · repository mode", "## Simplicity", "### Production code", ...itemLines, "## Limits", ""].join("\n"));
  fs.writeFileSync(path.join(folder, "review.sarif"), JSON.stringify({ runs: [{ results: sarifResults }] }));
  return readRunFolder(folder, false);
};

const SELL_ITEM_LINES = ["1. Method `sellTicket` in `TicketDesk`", "   - Incomplete Mental Model: the fare lookup is written twice."];

const REFUND_ITEM_LINES = ["2. Method `refundTicket` in `TicketDesk`", "   - Incomplete Mental Model: the fare lookup is written twice."];

const REFUND_KEY = { displayName: "TicketDesk#refundTicket", scale: "method" };

const REFUND_OWN_ENTRY = { displayName: "TicketDesk#refundTicket", check: "S1", reason: "project convention", says: "the refund keeps its own lookup", decidedBy: "user" };

const DESK_FINGERPRINTS = readFingerprintsOfAnEarlierRun(EVERY_CODE_UNDER_REVIEW);

const findReachDefectCodes = (given, run, model = null) => {
  const decidedList = checkDecidedListForm(given);
  const { decisionOfFindingCheckMap } = resolveDecidedList(decidedList, run);
  return findReachDefects(decidedList, DESK_FINGERPRINTS, { run, decisionOfFindingCheckMap, model }).map(defect => defect.code);
};

test("should refuse a reach key whose result this run set apart by an earlier ruling, decided or changed since, unless the list rules on it by its own entry", () => {
  // given
  const changedSinceRun = writeDesignRunFolderOf(SELL_ITEM_LINES, [sarifResultOf("TicketDesk#sellTicket", "method", "S1", 11), sarifResultOf("TicketDesk#refundTicket", "method", "S1", 21, CHANGED_SINCE_SUPPRESSION)]);
  const decidedRun = writeDesignRunFolderOf(SELL_ITEM_LINES, [sarifResultOf("TicketDesk#sellTicket", "method", "S1", 11), sarifResultOf("TicketDesk#refundTicket", "method", "S1", 21, DECIDED_SUPPRESSION)]);

  // when
  const codes = [
    findReachDefectCodes([reachEntry([REFUND_KEY])], changedSinceRun),
    findReachDefectCodes([reachEntry([REFUND_KEY])], decidedRun),
    findReachDefectCodes([reachEntry([REFUND_KEY]), { ...REFUND_OWN_ENTRY, linesFingerprintNow: computeFingerprintOfAnEarlierItem(REFUND_TICKET) }], changedSinceRun),
  ];

  // then
  assert.deepEqual(codes, [["reach-key-already-decided"], ["reach-key-already-decided"], []]);
});

test("should refuse a reach key on a finding the same round sends to a fix, and take one the list or the designer rules on, an item to consider and a finding of another check", () => {
  // given
  const run = writeDesignRunFolderOf([...SELL_ITEM_LINES, ...REFUND_ITEM_LINES], [sarifResultOf("TicketDesk#sellTicket", "method", "S1", 11), sarifResultOf("TicketDesk#refundTicket", "method", "S1", 21)]);
  const considerRefundRun = writeDesignRunFolderOf([...SELL_ITEM_LINES, ...REFUND_ITEM_LINES], [sarifResultOf("TicketDesk#sellTicket", "method", "S1", 11), { ...sarifResultOf("TicketDesk#refundTicket", "method", "S1", 21), properties: { ...sarifResultOf("TicketDesk#refundTicket", "method", "S1", 21).properties, to_consider: true } }]);
  const designerModel = { decisions: { findings: [{ number: 2, check: "S1", reason: "project convention", says: "kept" }] } };
  const writerModel = { decisions: { findings: [{ number: 2, check: "S1", closedBy: "1 fare lookup" }] } };

  // when
  const codes = [
    findReachDefectCodes([reachEntry([REFUND_KEY])], run),
    findReachDefectCodes([reachEntry([REFUND_KEY])], run, writerModel),
    findReachDefectCodes([reachEntry([REFUND_KEY]), REFUND_OWN_ENTRY], run),
    findReachDefectCodes([reachEntry([REFUND_KEY])], run, designerModel),
    findReachDefectCodes([reachEntry([REFUND_KEY])], considerRefundRun),
    findReachDefectCodes([reachEntry([{ ...REFUND_KEY, check: "S2" }])], run),
  ];

  // then
  assert.deepEqual(codes, [["reach-key-sent-to-a-fix"], ["reach-key-sent-to-a-fix"], [], [], [], []]);
});

test("should refuse a reach key with no file where 2 files of the run hold its name, and take it with the file", () => {
  // given
  const nightRefund = { ...REFUND_TICKET, id: "U9", path: NIGHT_DESK_FILE, slice: { need: "OWN", sections: [{ section: "ownLines", lines: ["20: void refundTicket(Ticket ticket) {", "21: nightPayments.refund(ticket);", "22: }"] }] } };
  const fingerprints = readFingerprintsOfAnEarlierRun([nightRefund, ...EVERY_CODE_UNDER_REVIEW]);

  // when
  const withoutFile = findReachDefects(checkDecidedListForm([reachEntry([REFUND_KEY])]), fingerprints);
  const withFile = findReachDefects(checkDecidedListForm([reachEntry([{ ...REFUND_KEY, file: DESK_FILE }])]), fingerprints);

  // then
  assert.deepEqual(withoutFile.map(defect => defect.code), ["reach-key-ambiguous"]);
  assert.match(withoutFile[0].sentence, /2 files hold it/);
  assert.deepEqual(withFile, []);
});

test("should keep a class result open beside a method reach decision on a method of that class, which a direct decision would decide", () => {
  // given
  const classFinding = finding(DESK_CODE, "TicketDesk", "S1", 20, "The desk decides the fare lookup in refundTicket and also writes a payments audit.");
  const reachWithAClass = { ...REFUND_REACH, classDisplayName: "TicketDesk" };
  const directWithAClass = { ...reachWithAClass, reachOf: undefined, source: "findings.json" };

  // when
  const besideTheReach = render([classFinding], [reachWithAClass]);
  const besideTheDirect = render([classFinding], [directWithAClass]);

  // then
  assert.equal(besideTheReach.written.counts.kept, 1);
  assert.ok(!("suppressions" in findResult(besideTheReach.sarif, "TicketDesk", "S1")));
  assert.equal(findResult(besideTheDirect.sarif, "TicketDesk", "S1").suppressions[0].properties.matchedBy, "classOfTheMethod");
});

test("should stop the render with the number of a decision that is no object, never with an error of the language", () => {
  // given
  const decided = [null];

  // when
  const stop = (() => { try { render([SELL_FINDING], decided); return null; } catch (error) { return error; } })();

  // then
  assert.ok(stop && !(stop instanceof TypeError));
  assert.equal(stop.constructor.name, "RunFileStop");
  assert.match(stop.message, /decision 1 is no object/);
});

// The property: a reach never replaces a ruling of the person on its key, in any order of the entries, also beside a decision of an earlier plan.
const listPermutations = given => (given.length <= 1 ? [given] : given.flatMap((first, at) => listPermutations([...given.slice(0, at), ...given.slice(at + 1)]).map(rest => [first, ...rest])));

const DESK_MODEL = createDesignModel({ version: 1, folders: [], classes: [{ file: DESK_FILE, name: "TicketDesk", methods: [{ name: "sellTicket", unchanged: true }, { name: "refundTicket", unchanged: true }] }], decisions: {} });

const findingEntry = fields => ({ number: 1, scale: "method", file: DESK_FILE, ...fields });

const OWN_ON_THE_KEY = findingEntry({ number: 2, check: "S1", displayName: "TicketDesk#refundTicket", reason: "project convention", says: "the person's own ruling on the refund", decidedBy: "user" });

const createReachEntries = reachName => [
  findingEntry({ check: "S1", displayName: "TicketDesk#sellTicket", reason: "fix apart", says: "the sale ruling", decidedBy: "user", reach: [{ displayName: reachName, scale: "method" }] }),
  findingEntry({ check: "S2", displayName: "TicketDesk#sellTicket", reason: "fix apart", says: "the sale name ruling", decidedBy: "user", reach: [{ displayName: reachName, scale: "method", check: "S1" }] }),
];

const UNRELATED = findingEntry({ check: "S3", displayName: "TicketDesk#sellTicket", reason: "fix apart", says: "an unrelated ruling", decidedBy: "user" });

const earlierOnTheKey = fields => ({ check: "S1", scale: "method", displayName: "TicketDesk#refundTicket", formerNames: [], file: DESK_FILE, reason: "fix apart", says: "the person's ruling of plan 1 on the refund", decidedBy: "user", plan: 1, source: "findings.json", plannedKind: "unchanged", linesFingerprint: "000000000000", ...fields });

const EARLIER_ON_THE_KEY = earlierOnTheKey({});

const KEY_NAMES = new Set(["TicketDesk#refundTicket", "TicketDesk#refund"]);

const createDeskModel = (refundMethod, findings = []) => createDesignModel({ version: 1, folders: [], classes: [{ file: DESK_FILE, name: "TicketDesk", methods: [{ name: "sellTicket", unchanged: true }, refundMethod] }], decisions: { findings } });

const createFingerprintsWithTheRefundAs = displayName => readFingerprintsOfAnEarlierRun([SELL_TICKET, { ...REFUND_TICKET, displayName, name: displayName.split("#")[1] }, TICKET_DESK]);

// 1 form of the person's ruling on the refund: the entries it adds, the model, the run, the refreshed results, the earlier decisions it may stand beside and the decision it must leave on the key.
const RULING_FORMS = [
  { name: "an entry of findings.json", ownEntries: [OWN_ON_THE_KEY], reachName: "TicketDesk#refundTicket", earlierChoices: [null, EARLIER_ON_THE_KEY], expected: { says: OWN_ON_THE_KEY.says, plan: 2 } },
  { name: "an object of the designer in decisions.findings", ownEntries: [], reachName: "TicketDesk#refundTicket", earlierChoices: [null, EARLIER_ON_THE_KEY], expected: { says: "the designer's object on the refund", plan: 2 },
    model: createDeskModel({ name: "refundTicket", unchanged: true }, [{ number: 2, check: "S1", reason: "project convention", says: "the designer's object on the refund", decidedBy: "user" }]),
    readInputRun: () => writeDesignRunFolderOf([...SELL_ITEM_LINES, ...REFUND_ITEM_LINES], [sarifResultOf("TicketDesk#sellTicket", "method", "S1", 11), sarifResultOf("TicketDesk#refundTicket", "method", "S1", 21)]) },
  { name: "a refreshed decision of a result changed since", ownEntries: [], reachName: "TicketDesk#refundTicket", earlierChoices: [EARLIER_ON_THE_KEY], expected: { says: "the person's refreshed ruling on the refund", plan: 2 },
    refreshed: [{ finding: { displayName: "TicketDesk#refundTicket", displayNameOfTheDecision: "TicketDesk#refundTicket", scale: "method", check: "S1", file: DESK_FILE }, decision: { reason: "project convention", says: "the person's refreshed ruling on the refund", decidedBy: "user" }, round: 2 }] },
  { name: "an earlier decision whose former name the reach names", ownEntries: [], reachName: "TicketDesk#refund", earlierChoices: [earlierOnTheKey({ formerNames: ["TicketDesk#refund"] })], expected: { says: EARLIER_ON_THE_KEY.says, plan: 1 } },
  { name: "an earlier decision on the old name of a method the model renames", ownEntries: [], reachName: "TicketDesk#refundTicket", earlierChoices: [earlierOnTheKey({ displayName: "TicketDesk#refund" })], expected: { says: EARLIER_ON_THE_KEY.says, plan: 1 },
    model: createDeskModel({ name: "refundTicket", oldName: "refund" }), earlierModel: createDeskModel({ name: "refund", unchanged: true }) },
  { name: "an earlier decision alone", ownEntries: [], reachName: "TicketDesk#refundTicket", earlierChoices: [EARLIER_ON_THE_KEY], expected: { says: EARLIER_ON_THE_KEY.says, plan: 1 } },
];

const listDecisionsOnTheKey = (form, entries, earlier) => {
  const model = form.model || DESK_MODEL;
  return buildDecidedReview({ model, modelBefore: null, plan: 2, inputRun: form.readInputRun ? form.readInputRun() : null, entries, readShapeRun: () => null, baseCommit: "a1", planCommit: "b2", earlier: earlier ? { model: form.earlierModel || model, decided: [earlier] } : null, linesFingerprints: createFingerprintsWithTheRefundAs(form.reachName), refreshed: form.refreshed || [] })
    .decidedReview.decided.filter(decided => decided.check === "S1" && decided.scale === "method" && [decided.displayName, ...decided.formerNames].some(name => KEY_NAMES.has(name)));
};

test("should keep the person's own decision on a key over every reach that names it, in every form of the ruling, every order of the entries and beside an earlier decision", () => {
  // given
  const cases = [];
  for (const form of RULING_FORMS) {
    const [firstReach, secondReach] = createReachEntries(form.reachName);
    for (const entries of [[...form.ownEntries, firstReach, UNRELATED], [...form.ownEntries, firstReach, secondReach, UNRELATED]]) {
      for (const ordered of listPermutations(entries)) for (const earlier of form.earlierChoices) cases.push({ form, ordered, earlier });
    }
  }

  // when
  const outcomes = cases.map(({ form, ordered, earlier }) => listDecisionsOnTheKey(form, ordered, earlier).map(decided => ({ says: decided.says, plan: decided.plan, reachOf: decided.reachOf || "" })));

  // then
  assert.equal(cases.length, 60 + 16 + 4 * 8);
  outcomes.forEach((onTheKey, at) => assert.deepEqual(onTheKey, [{ ...cases[at].form.expected, reachOf: "" }], `${cases[at].form.name}, case ${at}: ${cases[at].ordered.map(entry => entry.says).join(", ")}${cases[at].earlier ? ", with the earlier decision" : ""}`));
});

test("should stop the render with the number of a decision whose reachOf is present and no text, so it never decides as a direct decision", () => {
  // given
  const classFinding = finding(DESK_CODE, "TicketDesk", "S1", 20, "The desk decides the fare lookup in refundTicket and also writes a payments audit.");
  const givenReachOfs = [true, 1, {}, null, ""];

  // when
  const stops = givenReachOfs.map(reachOf => { try { render([classFinding], [{ ...REFUND_REACH, classDisplayName: "TicketDesk", reachOf }]); return null; } catch (error) { return error; } });

  // then
  for (const stop of stops) {
    assert.equal(stop && stop.constructor.name, "RunFileStop");
    assert.match(stop.message, /decision 1 \(S1 TicketDesk#refundTicket\) has a reachOf that is no text/);
  }
});

test("should decide the next result of a reach key of a class item the designer closes, from the decided list through the export to the render", () => {
  // given
  const run = writeDesignRunFolderOf(["1. Class `TicketDesk`", "   - Incomplete Mental Model: the fare lookup is written twice."], [sarifResultOf("TicketDesk", "class", "S1", 21)]);
  const decidedList = checkDecidedListForm({ round: 1, decided: [{ number: 1, check: "S1", reason: "project convention", says: "the desk keeps both lookups", decidedBy: "user", reach: [REFUND_KEY] }] });
  const { decisionOfFindingCheckMap, defects } = resolveDecidedList(decidedList, run);
  const model = createDesignModel({ version: 1, folders: [], classes: [{ file: DESK_FILE, name: "TicketDesk", methods: [{ name: "sellTicket", unchanged: true }, { name: "refundTicket", unchanged: true }] }], decisions: { findings: [{ number: 1, check: "S1", reason: "project convention", says: "the desk keeps both lookups", decidedBy: "user" }] } });

  // when
  const reachDefects = findReachDefects(decidedList, DESK_FINGERPRINTS, { run, decisionOfFindingCheckMap, model });
  const { decidedReview } = buildDecidedReview({ model, modelBefore: null, plan: 1, inputRun: run, entries: [], readShapeRun: () => null, baseCommit: "a1", planCommit: "b2", earlier: null, linesFingerprints: DESK_FINGERPRINTS, decisionOfFindingCheckMap });
  const next = render([REFUND_FINDING], decidedReview.decided);

  // then
  assert.deepEqual([...defects, ...reachDefects], []);
  const reachDecision = decidedReview.decided.find(decided => decided.reachOf);
  assert.deepEqual([reachDecision.displayName, reachDecision.reachOf, reachDecision.linesFingerprint, "classDisplayName" in reachDecision], ["TicketDesk#refundTicket", "TicketDesk", computeFingerprintOfAnEarlierItem(REFUND_TICKET), false]);
  assert.equal(next.written.counts.kept, 0);
  assert.equal(findResult(next.sarif, "TicketDesk#refundTicket", "S1").suppressions[0].properties.reachOf, "TicketDesk");
});

// The old form of the list, the form a replay of an older loop hands over, and malformed lists: a named defect, never a thrown error.
test("should resolve a decided list of the old form, a plain JSON list, with no thrown error", () => {
  // given
  const run = readRunFolder(writeDesignRunFolder(), false);
  const oldForm = [reachEntry(undefined)];

  // when
  const resolved = resolveDecidedList(oldForm, run);

  // then
  assert.deepEqual(resolved.defects, []);
  assert.equal(resolved.decisionOfFindingCheckMap.size, 1);
});

test("should give the named defect decided-list-malformed when decided is not a list or an object is malformed, with no thrown error", () => {
  // given
  const run = readRunFolder(writeDesignRunFolder(), false);
  const malformed = [{ round: 1, decided: { displayName: "TicketDesk#sellTicket" } }, { decided: [null] }, [{ displayName: "TicketDesk#sellTicket", check: "S1", reason: "fix apart", says: "kept", reach: "TicketDesk#refundTicket" }], 7];

  // when
  const defects = malformed.map(given => resolveDecidedList(given, run).defects);

  // then
  assert.deepEqual(defects.map(listed => listed.map(defect => defect.code)), [["decided-list-malformed"], ["decided-list-malformed"], ["decided-list-malformed"], ["decided-list-malformed"]]);
});

const MODEL_OF_THE_DESK = { version: 1, folders: [], classes: [{ file: DESK_FILE, name: "TicketDesk", methods: [{ name: "sellTicket", unchanged: true }] }], decisions: {} };

const runTheCommand = (script, given) => {
  const resultsFolder = createTemporaryFolder("laminar-decision-reach-results-");
  const runFolder = writeDesignRunFolder();
  const modelPath = path.join(resultsFolder, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(MODEL_OF_THE_DESK));
  const decidedPath = path.join(resultsFolder, "decided.json");
  fs.writeFileSync(decidedPath, JSON.stringify(given));
  const resultsOption = script === "finishModel.mjs" ? ["--results", resultsFolder] : [];
  return spawnSync(process.execPath, [path.join(designScripts, script), "--model", modelPath, ...resultsOption, "--review", path.join(runFolder, "review.md"), "--decided", decidedPath], { encoding: "utf8" });
};

for (const script of ["finishModel.mjs", "checkDesign.mjs"]) {
  test(`should print the named defect decided-list-malformed and exit 2 from ${script} when decided is not a list`, () => {
    // given
    const given = { round: 1, decided: { displayName: "TicketDesk#sellTicket" } };

    // when
    const command = runTheCommand(script, given);

    // then
    assert.equal(command.status, 2);
    assert.match(command.stdout, /^defect\tdecided-list-malformed\t\tdecided: the list decided of the file is no JSON list$/m);
    assert.ok(!/TypeError|is not iterable/.test(command.stderr));
  });

  test(`should print the named defect decided-list-malformed and exit 2 from ${script} for a malformed object`, () => {
    // given
    const given = [{ displayName: "TicketDesk#sellTicket", check: "S1", reason: "fix apart", says: "kept", reach: [{ displayName: "TicketDesk#refundTicket" }] }];

    // when
    const command = runTheCommand(script, given);

    // then
    assert.equal(command.status, 2);
    assert.match(command.stdout, /^defect\tdecided-list-malformed\t\tdecided\[0\]\.reach\[0\] names no displayName and scale as text$/m);
    assert.ok(!/TypeError|is not iterable/.test(command.stderr));
  });

  test(`should read a decided list of the old form in ${script} with no decided defect and no thrown error`, () => {
    // given
    const given = [{ displayName: "TicketDesk#sellTicket", check: "S1", reason: "fix apart", says: "kept" }];

    // when
    const command = runTheCommand(script, given);

    // then
    assert.ok(!/^defect\tdecided-/m.test(command.stdout));
    assert.ok(!/^stopped\tdecided/m.test(command.stdout));
    assert.ok(!/TypeError|is not iterable|\n {4}at /.test(command.stderr));
  });
}

for (const [form, innerKey] of [["nested", "innerAbstractions"], ["children", "children"]]) {
  test(`should check the reach against the tree of a run of the person's ruling of an earlier ${form} version`, () => {
    // given
    const runFolder = createRunFolder();
    fs.rmSync(path.join(runFolder, "prepare.json"));
    const sell = { id: "A2", displayName: "TicketDesk#sellTicket", name: "sellTicket", scale: "METHOD", path: "src/TicketDesk.java", lines: { from: 1, to: 1 }, slice: { need: "OWN", sections: [{ section: "ownLines", lines: ["1: void sellTicket() {}"] }] } };
    fs.writeFileSync(path.join(runFolder, "review-abstractions.json"), JSON.stringify({ abstractions: [{ id: "A1", [innerKey]: [sell] }] }));
    const keys = ["TicketDesk#sellTicket", "TicketDesk#shredTicket"].map(displayName => ({ displayName, scale: "method" }));
    const decidedList = { round: null, decided: [{ displayName: "TicketDesk#refundTicket", check: "S1", reason: "fix apart", says: "fixed apart", reach: keys }] };

    // when
    const defects = findReachDefects(decidedList, LinesFingerprintsOfTheRun.readFrom(runFolder), { run: { runFolder, findings: [] } });

    // then
    assert.deepEqual(defects.map(defect => [defect.code, defect.name]), [["reach-key-unknown", "TicketDesk#shredTicket"]]);
  });
}
