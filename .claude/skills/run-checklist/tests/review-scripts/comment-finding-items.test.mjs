import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildFixGroups } = await import(path.join(scripts, "review/merge/draft/FixGroup.mjs"));
const { buildDraftItems } = await import(path.join(scripts, "review/merge/draft/DraftItem.mjs"));
const { buildDraftReport } = await import(path.join(scripts, "review/merge/draft/DraftReport.mjs"));
const { BOOK_FIXES } = await import("./book-fixes.mjs");

const SCHEDULER = "harbour-ferry/src/main/java/com/example/ferry/sailing/SailingScheduler.java";

const NO_CONTEXT = { readContextAround: () => [] };

const findingOf = ({ possibleFindingId, check, track, judgeType, line, text, summary, direction }) => ({
  possibleFindingId, check, track, judgeType, summary, direction, displayName: "SailingScheduler#withSailingsTheHarbourOmitted", line, file: SCHEDULER, scale: "METHOD", confidence: "high",
  ownLines: { from: 22, to: 31 }, abstraction: { enclosing: "SailingScheduler" },
  quotes: [{ file: SCHEDULER, line, text }],
});

const METHOD_NAME_S2 = findingOf({
  possibleFindingId: "U1|S2", check: "S2", track: "SIMPLICITY", judgeType: "judge-simplicity-method", line: 22,
  text: "private static Timetable withSailingsTheHarbourOmitted(Timetable timetable, List<Berth> berths) {",
  summary: "The name starts with the relating word with and does not state the adding of cancelled sailings",
  direction: "Name the work with a verb, such as addCancelledSailingsForEmptyBerths",
});

const HARBOUR_COMMENT_S5 = findingOf({
  possibleFindingId: "U4|S5", check: "S5", track: "COMMENT", judgeType: "judge-simplicity-comment", line: 20,
  text: "// the harbour office sends no sailing at all for a berth it closed, so we add a cancelled one here",
  summary: "The comment explains how the harbour office behaves, which the edge that reads the harbour office can state in its own names",
  direction: "Remove the comment and turn the missing sailings into cancelled sailings where the code reads the harbour office",
});

const METHOD_PART_S5 = findingOf({
  possibleFindingId: "U1|S5", check: "S5", track: "SIMPLICITY", judgeType: "judge-simplicity-method", line: 27,
  text: "berths.forEach(berth -> sailings.putIfAbsent(berth, Sailing.cancelled(berth)));",
  summary: "The body fills cancelled sailings in a loop that has no name of its own",
  direction: "Name the filling of cancelled sailings as a method of its own",
});

test("should keep a comment finding as an item of its own when the method judge raised only another check on that method", () => {
  // given
  const findings = [METHOD_NAME_S2, HARBOUR_COMMENT_S5];

  // when
  const groups = buildFixGroups(findings);

  // then
  assert.deepEqual(groups.map(group => group.possibleFindings.map(possibleFinding => possibleFinding.possibleFindingId)), [["U1|S2"], ["U4|S5"]]);
  assert.deepEqual(groups.map(group => group.judgeType), ["judge-simplicity-method", "judge-simplicity-comment"]);
});

test("should send the comment item to the verifier under the comment judge with only its own check", () => {
  // given
  const groups = buildFixGroups([METHOD_NAME_S2, HARBOUR_COMMENT_S5]);

  // when
  const items = buildDraftItems(groups, NO_CONTEXT);

  // then
  assert.deepEqual(items.map(item => ({ checks: item.checks, judgeType: item.judgeType })), [
    { checks: ["S2"], judgeType: "judge-simplicity-method" },
    { checks: ["S5"], judgeType: "judge-simplicity-comment" },
  ]);
});

test("should print what the comment judge said and the book's fix of a comment under the comment item of the draft list", () => {
  // given
  const groups = buildFixGroups([METHOD_NAME_S2, HARBOUR_COMMENT_S5]);

  // when
  const draft = buildDraftReport(groups);

  // then
  assert.ok(draft.includes([
    "2. [G2] Method `withSailingsTheHarbourOmitted` in `SailingScheduler`",
    "   - Unnamed Part Failure: The comment explains how the harbour office behaves, which the edge that reads the harbour office can state in its own names.",
    `   - Direction: ${BOOK_FIXES.S5_OF_A_COMMENT}`,
  ].join("\n")));
});

test("should keep the comment finding apart from the method's unnamed part when the 2 quote different lines", () => {
  // given
  const findings = [METHOD_NAME_S2, METHOD_PART_S5, HARBOUR_COMMENT_S5];

  // when
  const groups = buildFixGroups(findings);

  // then
  assert.deepEqual(groups.map(group => group.possibleFindings.map(possibleFinding => possibleFinding.possibleFindingId)), [["U1|S2", "U1|S5"], ["U4|S5"]]);
});

test("should join the comment finding into the method item when both judges raise the same check on the comment's line", () => {
  // given
  const methodOnTheComment = { ...METHOD_PART_S5, line: 20, quotes: HARBOUR_COMMENT_S5.quotes };

  // when
  const groups = buildFixGroups([HARBOUR_COMMENT_S5, METHOD_NAME_S2, methodOnTheComment]);

  // then
  assert.equal(groups.length, 1);
  assert.equal(groups[0].judgeType, "judge-simplicity-method");
  assert.deepEqual(groups[0].possibleFindings.map(possibleFinding => possibleFinding.possibleFindingId), ["U1|S2", "U1|S5", "U4|S5"]);
});
