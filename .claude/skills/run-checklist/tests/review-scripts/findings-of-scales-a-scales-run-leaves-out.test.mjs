import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { scratchChange, removeScratchRepositories, scripts } from "./scratch-change.mjs";

const BOOKING = "ferry/src/main/java/org/harbour/ferry/booking";
const SEAT_ALLOCATOR_FILE = `${BOOKING}/SeatAllocator.java`;

const SEAT_ALLOCATOR = [
  "package org.harbour.ferry.booking;",
  "",
  "public class SeatAllocator {",
  "",
  "    private static final int CREW_SEATS = 4;",
  "",
  "    public int freeSeatsOn(int deckCapacity, int bookedSeats) {",
  "        int freeSeats = deckCapacity - bookedSeats - CREW_SEATS;",
  "        return Math.max(0, freeSeats);",
  "    }",
  "}",
];

const SCALES_OF_THE_SCALES_RUN = "application,module,class";

const THE_READER_VERDICT = "The change adds the seat count of a crossing.";

const JUDGED_ITEMS = {
  CLASS: { scale: "CLASS", displayName: "SeatAllocator", judgeType: "judge-simplicity-class", line: 3 },
  METHOD: { scale: "METHOD", displayName: "SeatAllocator#freeSeatsOn", judgeType: "judge-simplicity-method", line: 8 },
  CONSTANT: { scale: "VARIABLE", displayName: "SeatAllocator#CREW_SEATS", judgeType: "judge-simplicity-variable", line: 5 },
  LOCAL: { scale: "VARIABLE", displayName: "freeSeats in SeatAllocator#freeSeatsOn", judgeType: "judge-simplicity-variable", line: 8 },
};

const SUMMARY_OF_THE_CLASS_FINDING = "The class counts free seats while its name promises to allocate them.";
const SUMMARY_OF_THE_METHOD_FINDING = "The method subtracts the crew seats its name does not mention.";
const SUMMARY_OF_THE_CONSTANT_FINDING = "The constant names the crew while it holds a count of seats kept back.";
const SUMMARY_OF_THE_LOCAL_FINDING = "The local holds a count that can fall below zero before the clamp.";

const scratchFolders = [];

test.after(() => {
  removeScratchRepositories();
  for (const folder of scratchFolders) fs.rmSync(folder, { recursive: true, force: true });
});

const findItemOf = (prepared, judged) => prepared.codeUnderReview
  .find(codeUnderReview => codeUnderReview.scale === judged.scale && codeUnderReview.displayName === judged.displayName && codeUnderReview.judgeType === judged.judgeType);

const createPossibleFinding = (prepared, judged, summary) => {
  const item = findItemOf(prepared, judged);
  return {
    codeUnderReviewId: item.id,
    check: item.checks[0].id,
    summary,
    sentence: summary,
    failureScenario: "a reader who trusts the name reads the wrong rule",
    direction: "rename it for what it holds",
    confidence: "high",
    whatWouldConfirm: "",
    evidence: [{ file: SEAT_ALLOCATOR_FILE, lines: [judged.line] }],
  };
};

const createPossibleFindingsOfEveryScale = prepared => [
  createPossibleFinding(prepared, JUDGED_ITEMS.CLASS, SUMMARY_OF_THE_CLASS_FINDING),
  createPossibleFinding(prepared, JUDGED_ITEMS.METHOD, SUMMARY_OF_THE_METHOD_FINDING),
  createPossibleFinding(prepared, JUDGED_ITEMS.CONSTANT, SUMMARY_OF_THE_CONSTANT_FINDING),
  createPossibleFinding(prepared, JUDGED_ITEMS.LOCAL, SUMMARY_OF_THE_LOCAL_FINDING),
];

const renderScalesRunWithFindingsOfEveryScale = () => {
  const { repository } = scratchChange({ "README.md": ["# Ferry"] }, { [SEAT_ALLOCATOR_FILE]: SEAT_ALLOCATOR });
  const runFolder = createTemporaryFolder("laminar-scales-left-out-render-");
  scratchFolders.push(runFolder);
  const review = (...args) => execFileSync("node", [path.join(scripts, "runReview.mjs"), ...args, "--run", runFolder], { encoding: "utf8" });
  const read = name => fs.readFileSync(path.join(runFolder, name), "utf8");
  const returned = name => path.join(runFolder, "returns", name);

  review("extract", "--repo", repository, "--range", "main...change");
  review("prepare");
  fs.mkdirSync(path.join(runFolder, "returns"), { recursive: true });
  fs.writeFileSync(returned("possible-findings.json"), JSON.stringify({ findings: createPossibleFindingsOfEveryScale(JSON.parse(read("prepare.json"))), notRun: [] }));
  review("merge", "--findings", returned("possible-findings.json"));

  review("prepare", "--scales", SCALES_OF_THE_SCALES_RUN);
  fs.writeFileSync(returned("verdicts.json"), JSON.stringify({ verifierVerdict: THE_READER_VERDICT, verdicts: [] }));
  review("render", "--verdicts", returned("verdicts.json"));

  return { merged: JSON.parse(read("merge.json")), review: read("review.md"), sarif: JSON.parse(read("review.sarif")) };
};

test("should print no method or variable finding in a render of a run prepared with the scales application, module and class", () => {
  // given
  const scalesRunWithFindingsOfEveryScale = renderScalesRunWithFindingsOfEveryScale;

  // when
  const run = scalesRunWithFindingsOfEveryScale();

  // then
  const mergedScales = new Set(run.merged.groups.flatMap(group => group.possibleFindings.map(finding => finding.scale)));
  assert.deepEqual([...mergedScales].sort(), ["CLASS", "METHOD", "VARIABLE"]);
  assert.ok(run.review.includes(SUMMARY_OF_THE_CLASS_FINDING));
  assert.match(run.review, /scales: application, module, class · left out: method \d+, variable 2/);
  assert.doesNotMatch(run.review, /freeSeatsOn|CREW_SEATS|freeSeats|subtracts the crew seats|seats kept back|below zero/);
  assert.deepEqual(run.sarif.runs[0].results.map(result => result.properties.scale), ["CLASS"]);
});
