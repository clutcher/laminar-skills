import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildFixGroups } = await import(path.join(scripts, "review/merge/draft/FixGroup.mjs"));

const TICKET = "harbour-ferry/src/main/java/com/example/ferry/ticket/SailingTicket.java";

const ticketLineOf = (file, line, text) => ({ file, line, text });

const boundaryFindingOf = ({ possibleFindingId, displayName, quotes, alsoAt }) => ({
  possibleFindingId, displayName, quotes, alsoAt, check: "CP6", track: "PREVENTION", judgeType: "judge-correctness-prevention", file: TICKET, line: 7, scale: displayName.includes("#") ? "METHOD" : "CLASS",
  summary: "the ticket trusts the seat count of the booking request without a check at the entry boundary",
});

test("should print 1 item when one judge quotes the shared line as ./path and the other as path", () => {
  // given
  const onTheTicket = boundaryFindingOf({
    possibleFindingId: "U4|CP6", displayName: "SailingTicket",
    quotes: [ticketLineOf(TICKET, 31, "return new SailingTicket(sailingCode, seatCount == null ? ONE_SEAT : seatCount);")],
  });
  const onTheConversion = boundaryFindingOf({
    possibleFindingId: "U9|CP6", displayName: "SailingTicket#from",
    quotes: [ticketLineOf(`./${TICKET}`, 31, "return new SailingTicket(sailingCode, seatCount == null ? ONE_SEAT : seatCount);")],
    alsoAt: [{ file: TICKET, line: 7, displayName: "SailingTicket" }],
  });

  // when
  const groups = buildFixGroups([onTheTicket, onTheConversion]);

  // then
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].possibleFindings.map(possibleFinding => possibleFinding.possibleFindingId).sort(), ["U4|CP6", "U9|CP6"]);
});
