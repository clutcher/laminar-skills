import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildFixGroups } = await import(path.join(scripts, "review/merge/draft/FixGroup.mjs"));

const GATE = "harbour-ferry/src/main/java/com/example/ferry/boarding/BoardingGate.java";

const findingOf = ({ possibleFindingId, check, track, judgeType, displayName = "BoardingGate#admits", line = 14, summary }) => ({
  possibleFindingId, check, track, judgeType, displayName, line, summary, file: GATE, scale: "METHOD",
  quotes: [{ file: GATE, line, text: "// check the vessel has free seats and the ticket is for this sailing" }],
});

const METHOD_S5 = findingOf({ possibleFindingId: "U2|S5", check: "S5", track: "SIMPLICITY", judgeType: "judge-simplicity-method", summary: "admits holds an unnamed seat check under a comment" });
const COMMENT_S5 = findingOf({ possibleFindingId: "U7|S5", check: "S5", track: "COMMENT", judgeType: "judge-simplicity-comment", summary: "the comment says what the block does and names a missing part" });

test("should print 1 item with both pieces of evidence when the method judge and the comment judge raise the same check on the same lines", () => {
  // given
  const findings = [METHOD_S5, COMMENT_S5];

  // when
  const groups = buildFixGroups(findings);

  // then
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].possibleFindings.map(possibleFinding => possibleFinding.possibleFindingId), ["U2|S5", "U7|S5"]);
});

test("should keep 2 items when findings on the same abstraction belong to checks of different tracks", () => {
  // given
  const preventionFinding = findingOf({ possibleFindingId: "U3|CP6", check: "CP6", track: "PREVENTION", judgeType: "judge-correctness-prevention", summary: "admits repeats the ticket check the boundary already made" });

  // when
  const groups = buildFixGroups([METHOD_S5, preventionFinding]);

  // then
  assert.deepEqual(groups.map(group => group.possibleFindings.map(possibleFinding => possibleFinding.check)), [["S5"], ["CP6"]]);
});

test("should keep 2 items when the same check lands on 2 different abstractions", () => {
  // given
  const otherMethod = { ...COMMENT_S5, displayName: "BoardingGate#closeGate" };

  // when
  const groups = buildFixGroups([METHOD_S5, otherMethod]);

  // then
  assert.equal(groups.length, 2);
});

const TICKET = "harbour-ferry/src/main/java/com/example/ferry/ticket/SailingTicket.java";

const ticketLineOf = (line, text) => ({ file: TICKET, line, text });

const TICKET_HEAD = ticketLineOf(7, "public record SailingTicket(String sailingCode, int seatCount) {");
const SEAT_DEFAULT = ticketLineOf(31, "return new SailingTicket(sailingCode, seatCount == null ? ONE_SEAT : seatCount);");
const SAILING_CHECK = ticketLineOf(12, "if (sailingCode == null || sailingCode.isBlank()) {");

const boundaryFindingOf = ({ possibleFindingId, displayName, quotes, alsoAt }) => ({
  possibleFindingId, displayName, quotes, alsoAt, check: "CP6", track: "PREVENTION", judgeType: "judge-correctness-prevention", file: TICKET, line: 7, scale: displayName.includes("#") ? "METHOD" : "CLASS",
  summary: "the ticket trusts the seat count of the booking request without a check at the entry boundary",
});

const ON_THE_TICKET = boundaryFindingOf({ possibleFindingId: "U4|CP6", displayName: "SailingTicket", quotes: [TICKET_HEAD, SEAT_DEFAULT] });
const ON_THE_CONVERSION = boundaryFindingOf({
  possibleFindingId: "U9|CP6", displayName: "SailingTicket#from", quotes: [TICKET_HEAD, SEAT_DEFAULT],
  alsoAt: [{ file: TICKET, line: 7, displayName: "SailingTicket" }],
});

test("should print 1 item held by the method when its finding names the class as also at and both rest on the same lines", () => {
  // given
  const findings = [ON_THE_TICKET, ON_THE_CONVERSION];

  // when
  const groups = buildFixGroups(findings);

  // then
  assert.equal(groups.length, 1);
  assert.equal(groups[0].displayName, "SailingTicket#from");
  assert.deepEqual(groups[0].possibleFindings.map(possibleFinding => possibleFinding.possibleFindingId), ["U9|CP6", "U4|CP6"]);
});

test("should keep 2 items when the class and the method each hold a misleading name on the same lines and neither names the other as also at", () => {
  // given
  const nameFindingOf = ({ possibleFindingId, displayName, judgeType }) => ({
    possibleFindingId, displayName, judgeType, check: "S2", track: "SIMPLICITY", file: TICKET, line: 7, scale: displayName.includes("#") ? "METHOD" : "CLASS",
    quotes: [TICKET_HEAD, SEAT_DEFAULT], summary: "the name predicts a plain value but the code also fills a default seat count",
  });
  const ticketName = nameFindingOf({ possibleFindingId: "U4|S2", displayName: "SailingTicket", judgeType: "judge-simplicity-class" });
  const conversionName = nameFindingOf({ possibleFindingId: "U9|S2", displayName: "SailingTicket#from", judgeType: "judge-simplicity-method" });

  // when
  const groups = buildFixGroups([ticketName, conversionName]);

  // then
  assert.deepEqual(groups.map(group => group.displayName).sort(), ["SailingTicket", "SailingTicket#from"]);
});

test("should keep 2 items when the method names the class as also at but their findings rest on different lines", () => {
  // given
  const sailingCodeFinding = { ...ON_THE_TICKET, quotes: [SAILING_CHECK] };

  // when
  const groups = buildFixGroups([sailingCodeFinding, ON_THE_CONVERSION]);

  // then
  assert.equal(groups.length, 2);
});

const CABIN = "harbour-ferry/src/main/java/com/example/ferry/cabin/CabinChoice.java";

const cabinLineOf = (line, text) => ({ file: CABIN, line, text });

const CHOICE_KEY = cabinLineOf(9, "private static final String CHOSEN_CABIN = \"chosenCabin\";");
const FROM_HEAD = cabinLineOf(19, "public static Optional<CabinChoice> from(VoyageSession session) {");
const CABIN_CAST = cabinLineOf(20, "return Optional.ofNullable(session.attribute(CHOSEN_CABIN)).map(CabinChoice.class::cast);");

const castFindingOf = ({ possibleFindingId, file = CABIN, displayName, scale, confidence, quotes }) => ({
  possibleFindingId, file, displayName, scale, confidence, quotes, line: quotes[0].line, check: "CP4", track: "PREVENTION", judgeType: "judge-correctness-prevention",
  summary: "the session value is cast to a cabin choice with no type check, so a value of another type fails the booking",
});

const CAST_ON_THE_CLASS = castFindingOf({ possibleFindingId: "U3|CP4", displayName: "CabinChoice", scale: "CLASS", confidence: "moderate", quotes: [CHOICE_KEY, CABIN_CAST] });
const CAST_ON_THE_METHOD = castFindingOf({ possibleFindingId: "U8|CP4", displayName: "CabinChoice#from", scale: "METHOD", confidence: "high", quotes: [FROM_HEAD, CABIN_CAST] });

test("should print 1 item held by the method with the class as also at when the class and the method raise the same check on the same quoted cast line", () => {
  // given
  const findings = [CAST_ON_THE_CLASS, CAST_ON_THE_METHOD];

  // when
  const groups = buildFixGroups(findings);

  // then
  assert.equal(groups.length, 1);
  assert.equal(groups[0].displayName, "CabinChoice#from");
  assert.deepEqual(groups[0].possibleFindings.map(possibleFinding => possibleFinding.possibleFindingId), ["U8|CP4", "U3|CP4"]);
  assert.deepEqual(groups[0].possibleFindings[0].alsoAt.map(place => place.displayName), ["CabinChoice"]);
});

test("should print 1 item held by the method when a judge of another file quotes only the cast lines of that method", () => {
  // given
  const castSeenFromTheFare = castFindingOf({
    possibleFindingId: "U24|CP4", file: "harbour-ferry/src/main/java/com/example/ferry/cabin/CabinFare.java", displayName: "CabinFare#from", scale: "METHOD", confidence: "moderate",
    quotes: [FROM_HEAD, CABIN_CAST],
  });

  // when
  const groups = buildFixGroups([castSeenFromTheFare, CAST_ON_THE_METHOD]);

  // then
  assert.equal(groups.length, 1);
  assert.equal(groups[0].displayName, "CabinChoice#from");
  assert.deepEqual(groups[0].possibleFindings.map(possibleFinding => possibleFinding.possibleFindingId), ["U8|CP4", "U24|CP4"]);
});

const BOOKING_REQUEST = "harbour-ferry/src/main/java/com/example/ferry/booking/BookingRequest.java";
const BOOKING_DESK = "harbour-ferry/src/main/java/com/example/ferry/booking/BookingDesk.java";

const SEAT_COUNT_READ = { file: BOOKING_REQUEST, line: 14, text: "public Integer getSeatCount() {" };

test("should keep 2 items when the same check lands on the same seat count at 2 separate boundaries", () => {
  // given
  const atTheDesk = {
    ...ON_THE_TICKET, possibleFindingId: "U2|CP6", file: BOOKING_DESK, displayName: "BookingDesk#book", scale: "METHOD", line: 22,
    quotes: [{ file: BOOKING_DESK, line: 22, text: "Booking booking = bookings.open(request.getSailingCode(), request.getSeatCount());" }, SEAT_COUNT_READ],
  };
  const atTheTicket = { ...ON_THE_CONVERSION, alsoAt: [], quotes: [SEAT_DEFAULT, SEAT_COUNT_READ] };

  // when
  const groups = buildFixGroups([atTheDesk, atTheTicket]);

  // then
  assert.deepEqual(groups.map(group => group.displayName).sort(), ["BookingDesk#book", "SailingTicket#from"]);
});

test("should move only the joined check into the method's item and keep the class's other check in an item of its own", () => {
  // given
  const keyCheckOnTheClass = castFindingOf({ possibleFindingId: "U3|CP6", displayName: "CabinChoice", scale: "CLASS", confidence: "high", quotes: [CHOICE_KEY] });
  const findings = [CAST_ON_THE_CLASS, { ...keyCheckOnTheClass, check: "CP6" }, CAST_ON_THE_METHOD];

  // when
  const groups = buildFixGroups(findings);

  // then
  assert.deepEqual(groups.map(group => [group.displayName, group.possibleFindings.map(possibleFinding => possibleFinding.possibleFindingId)]), [
    ["CabinChoice#from", ["U8|CP4", "U3|CP4"]],
    ["CabinChoice", ["U3|CP6"]],
  ]);
  assert.deepEqual(groups[0].possibleFindings[0].alsoAt.map(place => place.displayName), ["CabinChoice"]);
});

test("should give the leading finding of a check the second places of every finding folded into it without repeating one", () => {
  // given
  const methodSeesTheGate = { ...METHOD_S5, alsoAt: [{ file: GATE, line: 30, displayName: "BoardingGate#closeGate" }] };
  const commentSeesTwoPlaces = { ...COMMENT_S5, alsoAt: [{ file: GATE, line: 30, displayName: "BoardingGate#closeGate" }, { file: GATE, line: 44, displayName: "BoardingGate#reopen" }] };

  // when
  const groups = buildFixGroups([methodSeesTheGate, commentSeesTwoPlaces]);

  // then
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].possibleFindings[0].alsoAt.map(place => place.displayName), ["BoardingGate#closeGate", "BoardingGate#reopen"]);
});

const CROSSING = "harbour-ferry/src/main/java/com/example/ferry/crossing/Crossing.java";
const TIMETABLE = "harbour-ferry/src/main/java/com/example/ferry/crossing/Timetable.java";

const crossingLineOf = (line, text) => ({ file: CROSSING, line, text });

const STATUS_FIELD = crossingLineOf(5, "private String status;");
const STATUS_SET = crossingLineOf(9, "this.status = \"BOARDING\";");
const BOARDING_COMPARED = crossingLineOf(13, "return status.equals(\"BOARDING\");");
const DEPARTED_COMPARED = crossingLineOf(17, "return status.equals(\"DEPARTED\") || status.equals(\"ARRIVED\");");
const DEPARTURE_ROUTE = crossingLineOf(20, "@PostMapping(\"/crossings/depart\")");
const DEPARTURE_HEAD = crossingLineOf(21, "public void depart(String status) {");
const DEPARTURE_WRITE = crossingLineOf(22, "this.status = status;");
const TIMETABLE_READ = { file: TIMETABLE, line: 31, text: "crossing.depart(\"DEPARTED\");" };

const CROSSING_LINES = { from: 3, to: 24 };
const CONSTRUCTOR_LINES = { from: 8, to: 10 };
const DEPART_LINES = { from: 21, to: 23 };

const statusFindingOf = ({ possibleFindingId, check = "CP1", displayName, ownLines, quotes }) => ({
  possibleFindingId, check, displayName, ownLines, quotes, file: CROSSING, line: quotes[0].line, track: "PREVENTION", judgeType: "judge-correctness-prevention",
  scale: displayName.includes("#") ? "METHOD" : "CLASS", confidence: "high",
  summary: "the crossing status is a free text compared with literals, so a misspelt status passes unseen",
});

test("should print the item under the class when the defect needs the lines of 2 of its members and a member raised the same check", () => {
  // given
  const onTheClass = statusFindingOf({ possibleFindingId: "U4|CP1", displayName: "Crossing", ownLines: CROSSING_LINES, quotes: [STATUS_FIELD, STATUS_SET, BOARDING_COMPARED, DEPARTED_COMPARED] });
  const onTheConstructor = statusFindingOf({ possibleFindingId: "U8|CP1", displayName: "Crossing#Crossing", ownLines: CONSTRUCTOR_LINES, quotes: [STATUS_SET, BOARDING_COMPARED, DEPARTED_COMPARED] });

  // when
  const groups = buildFixGroups([onTheConstructor, onTheClass]);

  // then
  assert.equal(groups.length, 1);
  assert.equal(groups[0].displayName, "Crossing");
  assert.deepEqual(groups[0].possibleFindings.map(possibleFinding => possibleFinding.possibleFindingId), ["U4|CP1", "U8|CP1"]);
});

test("should print the item under the member when every quoted line of the defect lies inside that member", () => {
  // given
  const onTheClass = statusFindingOf({ possibleFindingId: "U4|CP6", check: "CP6", displayName: "Crossing", ownLines: CROSSING_LINES, quotes: [DEPARTURE_HEAD, DEPARTURE_WRITE] });
  const onTheDeparture = statusFindingOf({ possibleFindingId: "U12|CP6", check: "CP6", displayName: "Crossing#depart", ownLines: DEPART_LINES, quotes: [DEPARTURE_HEAD, DEPARTURE_WRITE] });

  // when
  const groups = buildFixGroups([onTheClass, onTheDeparture]);

  // then
  assert.equal(groups.length, 1);
  assert.equal(groups[0].displayName, "Crossing#depart");
  assert.deepEqual(groups[0].possibleFindings.map(possibleFinding => possibleFinding.possibleFindingId), ["U12|CP6", "U4|CP6"]);
});

test("should print the item under the member when it also quotes a line of another file that calls it", () => {
  // given
  const onTheClass = statusFindingOf({ possibleFindingId: "U4|CP6", check: "CP6", displayName: "Crossing", ownLines: CROSSING_LINES, quotes: [DEPARTURE_HEAD, DEPARTURE_WRITE] });
  const onTheDeparture = statusFindingOf({ possibleFindingId: "U12|CP6", check: "CP6", displayName: "Crossing#depart", ownLines: DEPART_LINES, quotes: [DEPARTURE_HEAD, DEPARTURE_WRITE, TIMETABLE_READ] });

  // when
  const groups = buildFixGroups([onTheClass, onTheDeparture]);

  // then
  assert.equal(groups.length, 1);
  assert.equal(groups[0].displayName, "Crossing#depart");
});

test("should print the item under the member when it also quotes the annotation directly above its declaration", () => {
  // given
  const onTheClass = statusFindingOf({ possibleFindingId: "U4|CP6", check: "CP6", displayName: "Crossing", ownLines: CROSSING_LINES, quotes: [DEPARTURE_HEAD, DEPARTURE_WRITE] });
  const onTheDeparture = statusFindingOf({ possibleFindingId: "U12|CP6", check: "CP6", displayName: "Crossing#depart", ownLines: DEPART_LINES, quotes: [DEPARTURE_ROUTE, DEPARTURE_HEAD, DEPARTURE_WRITE] });

  // when
  const groups = buildFixGroups([onTheClass, onTheDeparture]);

  // then
  assert.equal(groups.length, 1);
  assert.equal(groups[0].displayName, "Crossing#depart");
});
