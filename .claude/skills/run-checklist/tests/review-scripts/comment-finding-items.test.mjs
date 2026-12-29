import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { formatEveryItem } from "./settled-findings-fixture.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { createFixGroups } = await import(path.join(scripts, "review/findings/groups/FixGroups.mjs"));
const { BOOK_FIXES } = await import("./book-fixes.mjs");

const SCHEDULER = "harbour-ferry/src/main/java/com/example/ferry/sailing/SailingScheduler.java";

const findingOf = ({ id, checkId, track, judgeType, line, text, summary }) => ({
  id, judgeCallId: id.split("|")[0], checkId, track, judgeType, summary, shownName: "SailingScheduler#withSailingsTheHarbourOmitted", line, file: SCHEDULER, scale: "method", confidence: "high",
  ownLines: { from: 22, to: 31 }, enclosingName: "SailingScheduler",
  citedLines: [{ file: SCHEDULER, line, text }],
});

const METHOD_NAME_S2 = findingOf({
  id: "U1|S2", checkId: "S2", track: "SIMPLICITY", judgeType: "judge-simplicity-method", line: 22,
  text: "private static Timetable withSailingsTheHarbourOmitted(Timetable timetable, List<Berth> berths) {",
  summary: "The name starts with the relating word with and does not state the adding of cancelled sailings",
});

const HARBOUR_COMMENT_S5 = findingOf({
  id: "U4|S5", checkId: "S5", track: "COMMENT", judgeType: "judge-simplicity-comment", line: 20,
  text: "// the harbour office sends no sailing at all for a berth it closed, so we add a cancelled one here",
  summary: "The comment explains how the harbour office behaves, which the edge that reads the harbour office can state in its own names",
});

const METHOD_PART_S5 = findingOf({
  id: "U1|S5", checkId: "S5", track: "SIMPLICITY", judgeType: "judge-simplicity-method", line: 27,
  text: "berths.forEach(berth -> sailings.putIfAbsent(berth, Sailing.cancelled(berth)));",
  summary: "The body fills cancelled sailings in a loop that has no name of its own",
});

test("should keep a comment finding as an item of its own when the method judge raised only another check on that method", () => {
  // given
  const findings = [METHOD_NAME_S2, HARBOUR_COMMENT_S5];

  // when
  const groups = createFixGroups(findings);

  // then
  assert.deepEqual(groups.map(group => group.findings.map(finding => finding.id)), [["U1|S2"], ["U4|S5"]]);
  assert.deepEqual(groups.map(group => group.judgeType), ["judge-simplicity-method", "judge-simplicity-comment"]);
});

test("should print what the comment judge said and the book's fix of a comment under the comment item of the draft list", () => {
  // given
  const groups = createFixGroups([METHOD_NAME_S2, HARBOUR_COMMENT_S5]);

  // when
  const draft = formatEveryItem(groups);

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
  const groups = createFixGroups(findings);

  // then
  assert.deepEqual(groups.map(group => group.findings.map(finding => finding.id)), [["U1|S2", "U1|S5"], ["U4|S5"]]);
});

test("should join the comment finding into the method item when both judges raise the same check on the comment's line", () => {
  // given
  const methodOnTheComment = { ...METHOD_PART_S5, line: 20, citedLines: HARBOUR_COMMENT_S5.citedLines };

  // when
  const groups = createFixGroups([HARBOUR_COMMENT_S5, METHOD_NAME_S2, methodOnTheComment]);

  // then
  assert.equal(groups.length, 1);
  assert.equal(groups[0].judgeType, "judge-simplicity-method");
  assert.deepEqual(groups[0].findings.map(finding => finding.id), ["U1|S2", "U1|S5", "U4|S5"]);
});
