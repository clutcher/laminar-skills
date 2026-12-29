import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { createFixGroups } = await import(path.join(scripts, "review/findings/groups/FixGroups.mjs"));

const DRAFTING = "yard/src/main/java/com/example/freightyard/quotes/QuoteDrafting.java";
const ESTIMATION = "yard/src/main/java/com/example/freightyard/slots/app/PickupEstimationService.java";

const KEY_QUOTES = [
  { file: DRAFTING, line: 23, text: "String requestKey = String.valueOf(shipmentsByKey.size());" },
  { file: DRAFTING, line: 25, text: "requests.add(new PickupRequest(requestKey, shipment.parcelCode(), shipment.customerCode(), shipment.crateCount()));" },
  { file: ESTIMATION, line: 31, text: "estimates.add(new PickupEstimate(request.requestKey(), slot));" },
  { file: DRAFTING, line: 29, text: "slotsByShipment.put(shipmentsByKey.get(estimate.requestKey()), estimate.slot());" },
];

const decisionFindingOf = ({ judgeCallId, file, line, ownLines, shownName, name, enclosing, alsoAt }) => ({
  id: `${judgeCallId}|S1`, judgeCallId, checkId: "S1", track: "DECISION", judgeType: "judge-simplicity-decision",
  file, line, ownLines, shownName, scale: "method", confidence: "high", inChange: true,
  abstraction: { scale: "method", name, shownName, enclosing, usedIn: "" },
  summary: "Pickup slot results find their shipments by a list-size key made in the drafting and read back after the service copies it",
  citedLines: KEY_QUOTES,
  alsoAt: [alsoAt],
});

const ON_THE_CALLER = decisionFindingOf({
  judgeCallId: "U2", file: DRAFTING, line: 23, ownLines: { from: 19, to: 32 },
  shownName: "QuoteDrafting#draftPickupSlots", name: "draftPickupSlots", enclosing: "QuoteDrafting",
  alsoAt: { file: ESTIMATION, line: 24, shownName: "PickupEstimationService#estimate" },
});

const ON_THE_OPERATION_THAT_TAKES_THE_REQUEST = decisionFindingOf({
  judgeCallId: "U4", file: ESTIMATION, line: 24, ownLines: { from: 21, to: 34 },
  shownName: "PickupEstimationService#estimate", name: "estimate", enclosing: "PickupEstimationService",
  alsoAt: { file: DRAFTING, line: 23, shownName: "QuoteDrafting#draftPickupSlots" },
});

const keyPlaceOf = (file, line, role) => ({ path: file, line, role, member: "requestKey", moduleRoot: "" });

const REQUEST_KEY_PLACES = [
  keyPlaceOf(DRAFTING, 23, "made"),
  keyPlaceOf(DRAFTING, 25, "made"),
  keyPlaceOf(ESTIMATION, 31, "carried"),
  keyPlaceOf(DRAFTING, 29, "matched"),
];

const ONLY_CARRIED_PLACES = [keyPlaceOf(DRAFTING, 28, "carried"), keyPlaceOf(ESTIMATION, 31, "carried")];

const matchingKeyPlacesOn = (judgeCallId, places) => id => (id === judgeCallId ? places : []);

const leadAndAlsoInOf = group => ({
  lead: group.shownName,
  alsoIn: group.findings[0].alsoAt.map(place => place.shownName),
});

test("should lead the item on the operation that takes the request when the caller makes and matches its key", () => {
  // given
  const matchingKeyPlacesOf = matchingKeyPlacesOn("U4", REQUEST_KEY_PLACES);

  // when
  const groups = createFixGroups([ON_THE_CALLER, ON_THE_OPERATION_THAT_TAKES_THE_REQUEST], { matchingKeyPlacesOf });

  // then
  assert.equal(groups.length, 1);
  assert.deepEqual(leadAndAlsoInOf(groups[0]), { lead: "PickupEstimationService#estimate", alsoIn: ["QuoteDrafting#draftPickupSlots"] });
});

test("should lead the item on the operation that takes the request whichever judge call returned first", () => {
  // given
  const matchingKeyPlacesOf = matchingKeyPlacesOn("U4", REQUEST_KEY_PLACES);

  // when
  const groups = createFixGroups([ON_THE_OPERATION_THAT_TAKES_THE_REQUEST, ON_THE_CALLER], { matchingKeyPlacesOf });

  // then
  assert.deepEqual(leadAndAlsoInOf(groups[0]), { lead: "PickupEstimationService#estimate", alsoIn: ["QuoteDrafting#draftPickupSlots"] });
});

test("should keep the lead of the file order when no code under review lists a matching key", () => {
  // given
  const findings = [ON_THE_CALLER, ON_THE_OPERATION_THAT_TAKES_THE_REQUEST];

  // when
  const groups = createFixGroups(findings);

  // then
  assert.deepEqual(leadAndAlsoInOf(groups[0]), { lead: "QuoteDrafting#draftPickupSlots", alsoIn: ["PickupEstimationService#estimate"] });
});

test("should keep the lead of the file order when the other abstraction only carries the key", () => {
  // given
  const matchingKeyPlacesOf = matchingKeyPlacesOn("U4", ONLY_CARRIED_PLACES);

  // when
  const groups = createFixGroups([ON_THE_OPERATION_THAT_TAKES_THE_REQUEST, ON_THE_CALLER], { matchingKeyPlacesOf });

  // then
  assert.deepEqual(leadAndAlsoInOf(groups[0]), { lead: "QuoteDrafting#draftPickupSlots", alsoIn: ["PickupEstimationService#estimate"] });
});
