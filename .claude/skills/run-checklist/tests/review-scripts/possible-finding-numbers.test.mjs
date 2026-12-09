import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { MergeStep } = await import(path.join(scripts, "review/merge/MergeStep.mjs"));
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));

const BOOKING_RULES = "berths/src/main/java/com/example/berths/booking/BookingRules.java";

const folders = [];

test.after(() => { for (const folder of folders) fs.rmSync(folder, { recursive: true, force: true }); });

const THE_LINES = [
  "public class BookingRules {",
  "    boolean fitsTheBerth(Vessel vessel, Berth berth) {",
  "        return vessel.lengthMetres() <= berth.lengthMetres() - 2;",
  "    }",
  "    boolean isLongStay(Booking booking) {",
  "        return booking.nights() > 14;",
  "    }",
  "    String nameOf(Booking booking) {",
  "        if (booking.nights() > 14) return \"long stay\";",
  "        return \"short stay\";",
  "    }",
  "}",
].map((text, offset) => `${offset + 1}: ${text}`);

const decisionCallOn = (id, abstractionId, name, from, to) => ({
  id, abstractionId, displayName: `BookingRules#${name}`, name, enclosing: "BookingRules", scale: "METHOD", track: "DECISION", judgeType: "judge-simplicity-decision",
  checks: [{ id: "S1", name: "Incomplete Mental Model", fields: [] }], isTest: false, path: BOOKING_RULES, lines: { from, to },
  slice: { sections: [{ section: "ownLines", lines: THE_LINES.slice(from - 1, to) }] },
});

const THE_BERTH_FIT = decisionCallOn("U1", "A2", "fitsTheBerth", 2, 4);
const THE_LONG_STAY = decisionCallOn("U2", "A3", "isLongStay", 5, 7);
const THE_STAY_NAME = decisionCallOn("U3", "A4", "nameOf", 8, 11);

const THE_DECLARATIONS = [
  { path: BOOKING_RULES, from: 1, to: 12, scale: "CLASS", displayName: "BookingRules" },
  { path: BOOKING_RULES, from: 2, to: 4, scale: "METHOD", displayName: "BookingRules#fitsTheBerth" },
  { path: BOOKING_RULES, from: 5, to: 7, scale: "METHOD", displayName: "BookingRules#isLongStay" },
  { path: BOOKING_RULES, from: 8, to: 11, scale: "METHOD", displayName: "BookingRules#nameOf" },
];

const repeatedDecisionOn = (codeUnderReviewId, line, otherLine, summary) => ({
  codeUnderReviewId, check: "S1", confidence: "moderate", summary, direction: "give the rule 1 owner", inChange: true,
  evidence: [{ file: BOOKING_RULES, lines: [line, otherLine] }],
  places: [{ file: BOOKING_RULES, lines: [otherLine], sameDecision: true }],
});

const writeJson = (file, value) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(value, null, 1)); };

const mergeOf = findings => {
  const runFolder = createTemporaryFolder("laminar-numbers-");
  folders.push(runFolder);
  const everyCall = [THE_BERTH_FIT, THE_LONG_STAY, THE_STAY_NAME];
  writeJson(path.join(runFolder, "review-abstractions.json"), {
    mode: "REPOSITORY", modeReason: "the tree holds every path of the change", counts: { files: 1, abstractions: 4 }, excluded: [],
    abstractions: everyCall.map(call => ({ id: call.abstractionId, path: BOOKING_RULES, slice: call.slice, children: [] })),
    abstractionsOfTheChange: THE_DECLARATIONS, changedLines: { [BOOKING_RULES]: { lines: [[1, 12]], removedAfter: [] } },
  });
  writeJson(path.join(runFolder, "prepare.json"), { mode: "REPOSITORY", target: "", counts: { codeUnderReview: everyCall.length }, codeUnderReview: everyCall });
  fs.mkdirSync(path.join(runFolder, "code-under-review"), { recursive: true });
  for (const call of everyCall) fs.writeFileSync(path.join(runFolder, "code-under-review", `${call.id}-${call.judgeType}.md`), formatCodeUnderReviewText(call));
  const judgeReturnFile = path.join(runFolder, "returns", "possible-findings.json");
  writeJson(judgeReturnFile, { findings, notRun: [] });
  return new MergeStep(runFolder, judgeReturnFile).run().writeTo();
};

test("should number every possible finding of the draft from 1 in the order of the items", () => {
  // given
  const findings = [
    repeatedDecisionOn("U2", 6, 9, "The long stay limit of 14 nights is also decided in the stay name."),
    repeatedDecisionOn("U3", 9, 6, "The stay name decides the long stay limit again."),
    repeatedDecisionOn("U1", 3, 3, "The berth margin of 2 metres is a decision of its own."),
  ];

  // when
  const merged = mergeOf(findings);

  // then
  const numbers = merged.groups.flatMap(group => group.possibleFindings.map(possibleFinding => possibleFinding.number));
  assert.deepEqual(numbers, [1, 2, 3]);
  assert.deepEqual(merged.items.map(item => item.id), merged.groups.map(group => group.id));
});
