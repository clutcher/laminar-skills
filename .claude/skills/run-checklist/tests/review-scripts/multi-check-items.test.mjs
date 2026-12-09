import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildFixGroups } = await import(path.join(scripts, "review/merge/draft/FixGroup.mjs"));
const { buildDraftReport } = await import(path.join(scripts, "review/merge/draft/DraftReport.mjs"));
const { BOOK_FIXES } = await import("./book-fixes.mjs");

const GATE = "harbour-ferry/src/main/java/com/example/ferry/boarding/BoardingGate.java";

const findingOf = ({ possibleFindingId, check, track, judgeType, summary, direction }) => ({
  possibleFindingId, check, track, judgeType, summary, direction, displayName: "BoardingGate#admits", line: 14, file: GATE, scale: "METHOD", confidence: "high",
  abstraction: { enclosing: "BoardingGate" },
  quotes: [{ file: GATE, line: 14, text: "// check the vessel has free seats and the ticket is for this sailing" }],
});

const METHOD_S5 = findingOf({
  possibleFindingId: "U2|S5", check: "S5", track: "SIMPLICITY", judgeType: "judge-simplicity-method",
  summary: "admits holds an unnamed seat check under a comment", direction: "name the seat check as a method of its own",
});

const COMMENT_S5 = findingOf({
  possibleFindingId: "U7|S5", check: "S5", track: "COMMENT", judgeType: "judge-simplicity-comment",
  summary: "the comment says what the block does and names a missing part", direction: "replace the comment with a named seat check",
});

const METHOD_S2 = findingOf({
  possibleFindingId: "U2|S2", check: "S2", track: "SIMPLICITY", judgeType: "judge-simplicity-method",
  summary: "admits reads as a pure question but the body also books the seat", direction: "rename admits for the booking it makes",
});

const leadLinesOf = draft => draft.split("\n").filter(line => /^ {3}- (Prediction Failure|Unnamed Part Failure):/.test(line));

test("should print the check once in the draft item when two judges raise the same check on the same lines", () => {
  // given
  const groups = buildFixGroups([METHOD_S5, COMMENT_S5]);

  // when
  const draft = buildDraftReport(groups);

  // then
  assert.deepEqual(leadLinesOf(draft), ["   - Unnamed Part Failure: Admits holds an unnamed seat check under a comment."]);
  assert.equal((draft.match(/Direction:/g) || []).length, 1);
});

test("should print each check once in the group's order when the same check is raised twice beside a second check", () => {
  // given
  const groups = buildFixGroups([METHOD_S5, COMMENT_S5, METHOD_S2]);

  // when
  const draft = buildDraftReport(groups);

  // then
  assert.equal(groups.length, 1);
  assert.ok(draft.endsWith([
    "1. [G1] Method `admits` in `BoardingGate`",
    "   - Prediction Failure: Admits reads as a pure question but the body also books the seat.",
    "   - Unnamed Part Failure: Admits holds an unnamed seat check under a comment.",
    "   - Directions:",
    `     - Prediction Failure: ${BOOK_FIXES.S2}`,
    `     - Unnamed Part Failure: ${BOOK_FIXES.S5}`,
    "",
  ].join("\n")));
});

test("should list every check with High under the confidence point when only one check of the item sits below high", () => {
  // given
  const unsure = { ...METHOD_S5, confidence: "low", whatWouldConfirm: "whether the seat count is read before the gate opens" };
  const groups = buildFixGroups([METHOD_S2, unsure]);

  // when
  const draft = buildDraftReport(groups);

  // then
  assert.ok(draft.endsWith([
    "   - Confidence:",
    "     - Prediction Failure: High",
    "     - Unnamed Part Failure: Low. To confirm: whether the seat count is read before the gate opens.",
    "",
  ].join("\n")));
});

test("should print the second place of each check under 1 also in point when two checks each name a second place", () => {
  // given
  const withPlace = (finding, displayName) => ({ ...finding, alsoAt: [{ file: GATE, line: 30, displayName }] });
  const groups = buildFixGroups([withPlace(METHOD_S2, "BoardingGate#closeGate"), withPlace(METHOD_S5, "BoardingGate#reopen")]);

  // when
  const draft = buildDraftReport(groups);

  // then
  assert.ok(draft.includes([
    "   - Also in:",
    "     - Prediction Failure: `BoardingGate#closeGate`.",
    "     - Unnamed Part Failure: `BoardingGate#reopen`.",
  ].join("\n")));
});

test("should print the test plan points of each check under 1 point per kind before the possible fixes when two test plan checks land on the same abstraction", () => {
  // given
  const detectionOf = fields => ({ ...findingOf({ ...fields, track: "DETECTION", judgeType: "judge-correctness-test-plan" }), displayName: "BoardingGate", scale: "CLASS" });
  const pathNeeded = { ...detectionOf({ possibleFindingId: "U5|CD4", check: "CD4", summary: "no test boards a passenger through the gate", direction: "add a test that boards a passenger" }),
    entry: { file: GATE, line: 14, displayName: "BoardingGate#admits" }, outcome: "the passenger holds a seat" };
  const branchesNeeded = { ...detectionOf({ possibleFindingId: "U5|CD5", check: "CD5", summary: "the full vessel branch is taken by no test", direction: "add a unit test of the full vessel" }),
    branches: [{ file: GATE, line: 20, displayName: "BoardingGate#admits", outcome: "a full vessel turns the passenger away" }], input: "a vessel with 0 free seats" };

  // when
  const draft = buildDraftReport(buildFixGroups([pathNeeded, branchesNeeded]));

  // then
  assert.ok(draft.endsWith([
    "   - Integration Test Needed: No test boards a passenger through the gate.",
    "   - Unit Test Needed: The full vessel branch is taken by no test.",
    "   - Path:",
    "     - Integration Test Needed: enters at `BoardingGate#admits`, checks the passenger holds a seat.",
    "   - Branches:",
    "     - Unit Test Needed: a full vessel turns the passenger away.",
    "   - Input:",
    "     - Unit Test Needed: A vessel with 0 free seats.",
    "   - Directions:",
    `     - Integration Test Needed: ${BOOK_FIXES.CD4}`,
    `     - Unit Test Needed: ${BOOK_FIXES.CD5}`,
    "",
  ].join("\n")));
});
