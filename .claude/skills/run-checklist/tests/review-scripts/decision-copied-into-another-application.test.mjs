import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { markTheConsiderations } = await import(path.join(scripts, "review/merge/filing/Considerations.mjs"));
const { buildFixGroups } = await import(path.join(scripts, "review/merge/draft/FixGroup.mjs"));

const RELEASE_PLANNER = "dispatch/src/main/java/com/example/shipping/dispatch/release/ReleasePlanner.java";
const CUSTOMS_POLICY = "tracking/src/main/java/com/example/shipping/tracking/status/CustomsHoldPolicy.java";
const STATUS_CONTROLLER = "tracking/src/main/java/com/example/shipping/tracking/status/ParcelStatusController.java";
const VESSEL = "ferry/src/main/java/com/example/harbourferry/vessel/Vessel.java";
const STATUS_BADGE = "harbour-console/src/app/vessels/vessel-status-badge.component.ts";
const CERTIFICATE_LINK = "harbour-console/src/app/vessels/vessel-certificate-link.component.ts";

const APPLICATION_ROOTS = ["dispatch/pom.xml", "tracking/pom.xml", "ferry/pom.xml", "harbour-console/package.json"];

const THE_CUSTOMS_HOLD = { id: "U3", track: "DECISION", path: RELEASE_PLANNER, displayName: "ReleasePlanner#isHeldAtCustoms", name: "isHeldAtCustoms", lines: { from: 24, to: 26 } };
const THE_RELEASE = { id: "U2", track: "DECISION", path: RELEASE_PLANNER, displayName: "ReleasePlanner#canRelease", name: "canRelease", lines: { from: 17, to: 22 } };
const THE_SAILING_BAR = { id: "U1", track: "DECISION", path: VESSEL, displayName: "Vessel#isBarredFromSailing", name: "isBarredFromSailing", lines: { from: 27, to: 29 } };

const EVERY_CODE_UNDER_REVIEW = [THE_CUSTOMS_HOLD, THE_RELEASE, THE_SAILING_BAR];

const repeatedDecisionOn = (codeUnderReviewId, places) => ({
  codeUnderReviewId, check: "S1", confidence: "moderate", summary: "The customs hold rule lives in 2 places.",
  places: places.map(([file, lines, sameDecision = true]) => ({ file, lines, sameDecision })),
});

const markedOn = finding => markTheConsiderations([finding], EVERY_CODE_UNDER_REVIEW, { applicationRoots: APPLICATION_ROOTS })[0];

test("should ask whether the applications must agree when the only same decision place outside its own lines lies in another application", () => {
  // given
  const finding = repeatedDecisionOn("U3", [[RELEASE_PLANNER, [25]], [CUSTOMS_POLICY, [6]]]);

  // when
  const marked = markedOn(finding);

  // then
  assert.equal(marked.consider, "Must applications `dispatch` and `tracking` always give the same answer for the system to stay correct, or is the copy kept on purpose, such as to save a remote call or to check the same input on both sides?");
  assert.equal(marked.confidence, "moderate");
});

test("should keep a finding when a same decision place lies in another method of the same file", () => {
  // given
  const finding = repeatedDecisionOn("U2", [[RELEASE_PLANNER, [24, 25]], [STATUS_CONTROLLER, [21]]]);

  // when
  const marked = markedOn(finding);

  // then
  assert.equal(marked.consider, undefined);
});

test("should ask the question for a backend rule decided again in a frontend application, and count no place that only reads the answer", () => {
  // given
  const finding = repeatedDecisionOn("U1", [[VESSEL, [27, 28]], [STATUS_BADGE, [5, 6]], [CERTIFICATE_LINK, [5], false]]);

  // when
  const marked = markedOn(finding);

  // then
  assert.equal(marked.consider, "Must applications `ferry` and `harbour-console` always give the same answer for the system to stay correct, or is the copy kept on purpose, such as to save a remote call or to check the same input on both sides?");
});

const decisionPossibleFindingOf = ({ possibleFindingId, displayName, line, ownLines, alsoAt, quotedLines, confidence, consider }) => ({
  possibleFindingId, file: RELEASE_PLANNER, displayName, line, ownLines, alsoAt, confidence, ...(consider ? { consider } : {}),
  check: "S1", track: "DECISION", judgeType: "judge-simplicity-decision", scale: "METHOD",
  summary: "The customs hold rule lives in 2 places.",
  quotes: quotedLines.map(([file, quotedLine]) => ({ file, line: quotedLine, text: "return parcel.declaredValueInEuro() > 1000;" })),
});

const THE_CUSTOMS_HOLD_COPY = decisionPossibleFindingOf({
  possibleFindingId: "U3|S1", displayName: "ReleasePlanner#isHeldAtCustoms", line: 25, ownLines: { from: 24, to: 26 }, confidence: "moderate",
  consider: "Must applications `dispatch` and `tracking` always give the same answer?",
  alsoAt: [{ file: CUSTOMS_POLICY, line: 6, displayName: "CustomsHoldPolicy#isHeldAtCustoms" }],
  quotedLines: [[RELEASE_PLANNER, 25], [CUSTOMS_POLICY, 6]],
});

const THE_RELEASE_QUOTING_ITS_CALLEE = decisionPossibleFindingOf({
  possibleFindingId: "U2|S1", displayName: "ReleasePlanner#canRelease", line: 18, ownLines: { from: 17, to: 22 }, confidence: "low",
  alsoAt: [{ file: RELEASE_PLANNER, line: 24, displayName: "ReleasePlanner#isHeldAtCustoms" }, { file: STATUS_CONTROLLER, line: 21, displayName: "ParcelStatusController#statusCodeOf" }],
  quotedLines: [[RELEASE_PLANNER, 18], [RELEASE_PLANNER, 21], [RELEASE_PLANNER, 25], [STATUS_CONTROLLER, 21], [RELEASE_PLANNER, 24]],
});

test("should not name a caller that quotes the lines of its callee among the places of the callee's item", () => {
  // given
  const possibleFindings = [THE_CUSTOMS_HOLD_COPY, THE_RELEASE_QUOTING_ITS_CALLEE];

  // when
  const groups = buildFixGroups(possibleFindings);

  // then
  const customsHoldItem = groups.find(group => group.displayName === "ReleasePlanner#isHeldAtCustoms");
  assert.deepEqual(customsHoldItem.possibleFindings[0].alsoAt.map(place => place.displayName), ["CustomsHoldPolicy#isHeldAtCustoms", "ParcelStatusController#statusCodeOf"]);
});
