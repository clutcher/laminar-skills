import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createJudgedCode, scripts } from "./judged-code-fixture.mjs";

const { markTheConsideration } = await import(path.join(scripts, "review/findings/marks/Considerations.mjs"));
const { createFixGroups } = await import(path.join(scripts, "review/findings/groups/FixGroups.mjs"));

const RELEASE_PLANNER = "dispatch/src/main/java/com/example/shipping/dispatch/release/ReleasePlanner.java";
const CUSTOMS_POLICY = "tracking/src/main/java/com/example/shipping/tracking/status/CustomsHoldPolicy.java";
const STATUS_CONTROLLER = "tracking/src/main/java/com/example/shipping/tracking/status/ParcelStatusController.java";
const VESSEL = "ferry/src/main/java/com/example/harbourferry/vessel/Vessel.java";
const STATUS_BADGE = "harbour-console/src/app/vessels/vessel-status-badge.component.ts";
const CERTIFICATE_LINK = "harbour-console/src/app/vessels/vessel-certificate-link.component.ts";

const APPLICATION_ROOTS = ["dispatch/pom.xml", "tracking/pom.xml", "ferry/pom.xml", "harbour-console/package.json"];

const THE_CUSTOMS_HOLD = createJudgedCode({ judgeType: "judge-simplicity-decision", scale: "method", name: "isHeldAtCustoms", enclosing: "ReleasePlanner", file: RELEASE_PLANNER, from: 24, to: 26 });
const THE_RELEASE = createJudgedCode({ judgeType: "judge-simplicity-decision", scale: "method", name: "canRelease", enclosing: "ReleasePlanner", file: RELEASE_PLANNER, from: 17, to: 22 });
const THE_SAILING_BAR = createJudgedCode({ judgeType: "judge-simplicity-decision", scale: "method", name: "isBarredFromSailing", enclosing: "Vessel", file: VESSEL, from: 27, to: 29 });

const createRepeatedDecision = places => ({
  check: "S1", confidence: "moderate", summary: "The customs hold rule lives in 2 places.",
  places: places.map(([file, lines, sameDecision = true]) => ({ file, lines, sameDecision })),
});

test("should ask whether the applications must agree when the only same decision place outside its own lines lies in another application", () => {
  // given
  const finding = createRepeatedDecision([[RELEASE_PLANNER, [25]], [CUSTOMS_POLICY, [6]]]);

  // when
  const marked = markTheConsideration(finding, THE_CUSTOMS_HOLD, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked.consider, "Must applications `dispatch` and `tracking` always give the same answer for the system to stay correct, or is the copy kept on purpose, such as to save a remote call or to check the same input on both sides?");
  assert.equal(marked.confidence, "moderate");
});

test("should keep a finding when a same decision place lies in another method of the same file", () => {
  // given
  const finding = createRepeatedDecision([[RELEASE_PLANNER, [24, 25]], [STATUS_CONTROLLER, [21]]]);

  // when
  const marked = markTheConsideration(finding, THE_RELEASE, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked.consider, undefined);
});

test("should ask the question for a backend rule decided again in a frontend application, and count no place that only reads the answer", () => {
  // given
  const finding = createRepeatedDecision([[VESSEL, [27, 28]], [STATUS_BADGE, [5, 6]], [CERTIFICATE_LINK, [5], false]]);

  // when
  const marked = markTheConsideration(finding, THE_SAILING_BAR, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(marked.consider, "Must applications `ferry` and `harbour-console` always give the same answer for the system to stay correct, or is the copy kept on purpose, such as to save a remote call or to check the same input on both sides?");
});

const decisionPossibleFindingOf = ({ id, shownName, line, ownLines, alsoAt, quotedLines, confidence, consider }) => ({
  id, file: RELEASE_PLANNER, shownName, line, ownLines, alsoAt, confidence, ...(consider ? { consider } : {}),
  checkId: "S1", track: "DECISION", judgeType: "judge-simplicity-decision", scale: "method",
  summary: "The customs hold rule lives in 2 places.",
  citedLines: quotedLines.map(([file, quotedLine]) => ({ file, line: quotedLine, text: "return parcel.declaredValueInEuro() > 1000;" })),
});

const THE_CUSTOMS_HOLD_COPY = decisionPossibleFindingOf({
  id: "U3|S1", shownName: "ReleasePlanner#isHeldAtCustoms", line: 25, ownLines: { from: 24, to: 26 }, confidence: "moderate",
  consider: "Must applications `dispatch` and `tracking` always give the same answer?",
  alsoAt: [{ file: CUSTOMS_POLICY, line: 6, shownName: "CustomsHoldPolicy#isHeldAtCustoms" }],
  quotedLines: [[RELEASE_PLANNER, 25], [CUSTOMS_POLICY, 6]],
});

const THE_RELEASE_QUOTING_ITS_CALLEE = decisionPossibleFindingOf({
  id: "U2|S1", shownName: "ReleasePlanner#canRelease", line: 18, ownLines: { from: 17, to: 22 }, confidence: "low",
  alsoAt: [{ file: RELEASE_PLANNER, line: 24, shownName: "ReleasePlanner#isHeldAtCustoms" }, { file: STATUS_CONTROLLER, line: 21, shownName: "ParcelStatusController#statusCodeOf" }],
  quotedLines: [[RELEASE_PLANNER, 18], [RELEASE_PLANNER, 21], [RELEASE_PLANNER, 25], [STATUS_CONTROLLER, 21], [RELEASE_PLANNER, 24]],
});

test("should not name a caller that quotes the lines of its callee among the places of the callee's item", () => {
  // given
  const findings = [THE_CUSTOMS_HOLD_COPY, THE_RELEASE_QUOTING_ITS_CALLEE];

  // when
  const groups = createFixGroups(findings);

  // then
  const customsHoldItem = groups.find(group => group.shownName === "ReleasePlanner#isHeldAtCustoms");
  assert.deepEqual(customsHoldItem.findings[0].alsoAt.map(place => place.shownName), ["CustomsHoldPolicy#isHeldAtCustoms", "ParcelStatusController#statusCodeOf"]);
});
