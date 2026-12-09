import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildDraftLinesText, DRAFT_PAGE_LINES } = await import(path.join(scripts, "review/merge/draft/DraftLinesText.mjs"));
const { ChangedLinesText } = await import(path.join(scripts, "review/prepare/formats/ChangedLinesText.mjs"));

const RUN = "/runs/ferry-review";
const FILES = { draftText: "## Simplicity\n\n1. [G1] Method `lastSailingFrom` in `FerryTimetable`\n", draftLinesFile: `${RUN}/draft-lines.md` };

const TIMETABLE = "ferry/src/main/java/org/harbour/ferry/FerryTimetable.java";
const BOOKING_CLIENT = "booking/src/main/java/org/harbour/booking/FerryClient.java";

const contextOf = (from, to, textOf) => Array.from({ length: to - from + 1 }, (_, offset) => ({ line: from + offset, text: textOf(from + offset) }));
const timetableLine = line => `timetable line ${line}`;

const LAST_SAILING_ITEM = {
  id: "G1",
  displayName: "FerryTimetable#lastSailingFrom",
  checks: ["S2", "S5"],
  judgeType: "judge-simplicity-method",
  inChange: true,
  changedQuotedLines: `${TIMETABLE}:11-12`,
  changedLines: `${TIMETABLE}:11-12`,
  changedLinesByFileMap: { [TIMETABLE]: "11-12" },
  belongingAnswers: [],
  quotedLines: [
    { file: TIMETABLE, line: 11, text: timetableLine(11), context: contextOf(8, 14, timetableLine) },
    { file: TIMETABLE, line: 12, text: timetableLine(12), context: contextOf(9, 15, timetableLine) },
  ],
};

const DEPARTURE_ITEM = {
  id: "G2",
  displayName: "FerryTimetable#departuresFrom",
  checks: ["EB1"],
  consideredChecks: ["EB1"],
  judgeType: "judge-design-entry-boundary",
  inChange: false,
  changedQuotedLines: "none",
  changedLines: "none",
  changedLinesByFileMap: { [TIMETABLE]: "none", [BOOKING_CLIENT]: "none · removed after 30" },
  belongingAnswers: ["pier: read by the booking application"],
  quotedLines: [{ file: TIMETABLE, line: 6, text: timetableLine(6), context: contextOf(4, 8, timetableLine) }],
  callers: [{ application: "booking", file: BOOKING_CLIENT, line: 31, text: "ferryClient.departuresFrom(pier)", context: [{ line: 30, text: "Pier pier = trip.pier();" }, { line: 31, text: "ferryClient.departuresFrom(pier)" }] }],
};

const COVERED_PATH = {
  id: "P1",
  displayName: "FerryController#departures",
  test: "FerryControllerTest#shouldListDeparturesWhenThePierIsKnown",
  check: "CD4",
  judgeType: "judge-correctness-test-plan",
  outcome: "A known pier returns its departures.",
  quotedLines: [{ file: "ferry/src/main/java/org/harbour/ferry/FerryController.java", line: 21, text: "return timetable.departuresFrom(pier);", context: [{ line: 21, text: "return timetable.departuresFrom(pier);" }] }],
};

const DRAFT_LINES = {
  mode: "REPOSITORY",
  target: "/repos/harbour",
  rules: { "judge-simplicity-method": "## Method rules\n\n### Reasoning rules\n\n- A name predicts what the method does.\n", "judge-design-entry-boundary": "## Entry boundary rules\n" },
  items: [LAST_SAILING_ITEM, DEPARTURE_ITEM],
  coveredPaths: [COVERED_PATH],
};

const linesOf = text => text.split("\n");

test("should print each context line once and mark every quoted line when 2 quoted lines share their context", () => {
  // when
  const text = buildDraftLinesText(DRAFT_LINES, FILES);

  // then
  const item = text.split("Item: G1")[1].split("\n\n")[0];
  assert.equal(linesOf(item).filter(line => line.endsWith(": timetable line 11")).length, 1);
  assert.deepEqual(linesOf(item).filter(line => line.startsWith("> ")), ["> 11: timetable line 11", "> 12: timetable line 12"]);
  assert.ok(linesOf(item).includes("  8: timetable line 8") && linesOf(item).includes("  15: timetable line 15"));
});

test("should name a file once per item with its changed lines beside the path", () => {
  // when
  const text = buildDraftLinesText(DRAFT_LINES, FILES);

  // then
  assert.equal(linesOf(text).filter(line => line === `File: ${TIMETABLE} · Changed lines: 11-12`).length, 1);
  assert.equal(linesOf(text).filter(line => line.startsWith("File: ") && line.includes(TIMETABLE)).length, 2);
});

test("should give every field of an item under its own label", () => {
  // when
  const text = buildDraftLinesText(DRAFT_LINES, FILES);

  // then
  assert.match(text, /^Item: G1 · `FerryTimetable#lastSailingFrom`\nChecks: S2, S5\nTo consider: none\nJudge type: judge-simplicity-method\nIn change: yes · changed quoted lines: ferry\/src\/main\/java\/org\/harbour\/ferry\/FerryTimetable.java:11-12\nBelonging answers: none\nFile: /m);
  assert.match(text, /^Item: G2 · `FerryTimetable#departuresFrom`\nChecks: EB1\nTo consider: EB1\nJudge type: judge-design-entry-boundary\nIn change: no · changed quoted lines: none\nBelonging answers:\n- pier: read by the booking application\n/m);
});

test("should give a caller in another application with its file, its reading line and the lines around it", () => {
  // when
  const text = buildDraftLinesText(DRAFT_LINES, FILES);

  // then
  assert.ok(text.includes(`Caller: application \`booking\`\nFile: ${BOOKING_CLIENT} · Changed lines: none · removed after 30\n  30: Pier pier = trip.pier();\n> 31: ferryClient.departuresFrom(pier)\n`));
});

test("should give a covered path its test, check, outcome and quoted lines", () => {
  // when
  const text = buildDraftLinesText(DRAFT_LINES, FILES);

  // then
  assert.ok(text.includes("Covered path: P1 · `FerryController#departures`\nTest: `FerryControllerTest#shouldListDeparturesWhenThePierIsKnown`\nCheck: CD4\nJudge type: judge-correctness-test-plan\nOutcome: A known pier returns its departures.\nFile: ferry/src/main/java/org/harbour/ferry/FerryController.java\n> 21: return timetable.departuresFrom(pier);\n"));
});

test("should give the rules of each judge type once, before the items", () => {
  // when
  const text = buildDraftLinesText(DRAFT_LINES, FILES);

  // then
  assert.equal(linesOf(text).filter(line => line.startsWith("Rules: ")).length, 2);
  assert.ok(text.indexOf("Rules: judge-simplicity-method\n## Method rules\n") < text.indexOf("Item: G1"));
});

test("should keep a quoted text that differs from the line the file holds beside that line", () => {
  // given
  const quoted = { ...LAST_SAILING_ITEM, quotedLines: [{ file: TIMETABLE, line: 11, text: "sailings.getLast()", context: contextOf(10, 12, timetableLine) }] };

  // when
  const text = buildDraftLinesText({ ...DRAFT_LINES, items: [quoted], coveredPaths: [] }, FILES);

  // then
  assert.ok(text.includes("  11: timetable line 11\n> 11: sailings.getLast()\n  12: timetable line 12"));
});

test("should head the file with its own line and page counts and then hold the draft list before the mode", () => {
  // when
  const text = buildDraftLinesText(DRAFT_LINES, FILES);

  // then
  const total = linesOf(text.replace(/\n$/, "")).length;
  assert.equal(linesOf(text)[0], `Draft lines: ${RUN}/draft-lines.md · ${total} lines · 1 page`);
  assert.deepEqual(linesOf(text).slice(2, 8), ["## Simplicity", "", "1. [G1] Method `lastSailingFrom` in `FerryTimetable`", "", "Mode: REPOSITORY", "Target: /repos/harbour"]);
});

test("should count a page for every started run of the page size", () => {
  // given
  const manyItems = Array.from({ length: DRAFT_PAGE_LINES }, (_, index) => ({ ...LAST_SAILING_ITEM, id: `G${index + 1}` }));

  // when
  const text = buildDraftLinesText({ ...DRAFT_LINES, items: manyItems, coveredPaths: [] }, FILES);

  // then
  const total = linesOf(text.replace(/\n$/, "")).length;
  assert.equal(linesOf(text)[0], `Draft lines: ${RUN}/draft-lines.md · ${total} lines · ${Math.ceil(total / DRAFT_PAGE_LINES)} pages`);
});

test("should list the changed lines of 1 file as spans, the removal after a line, and an added or listed file", () => {
  // given
  const changed = new ChangedLinesText({
    [TIMETABLE]: { lines: [[11, 12]], removedAfter: [20] },
    "ferry/src/main/java/org/harbour/ferry/Pier.java": { lines: [[1, 9]], removedAfter: [], added: true },
    "ferry/src/main/java/org/harbour/ferry/internal/Dock.java": { lines: [[3, 3]], removedAfter: [] },
  });

  // when
  const timetable = changed.formatListedInTheFile(TIMETABLE, [10, 11, 12, 13, 20]);
  const pier = changed.formatListedInTheFile("ferry/src/main/java/org/harbour/ferry/Pier.java", [0]);
  const internal = changed.formatListedInTheFile("ferry/src/main/java/org/harbour/ferry/internal", [0]);
  const untouched = changed.formatListedInTheFile("ferry/src/main/java/org/harbour/ferry/Crew.java", [4]);

  // then
  assert.equal(timetable, "11-12 · removed after 20");
  assert.equal(pier, "added");
  assert.equal(internal, "listed");
  assert.equal(untouched, "none");
});
