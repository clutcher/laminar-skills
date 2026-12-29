import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { createFixGroups } = await import(path.join(scripts, "review/findings/groups/FixGroups.mjs"));

const TICKET = "harbour-ferry/src/main/java/com/example/ferry/ticket/SailingTicket.java";

const ticketLineOf = (file, line, text) => ({ file, line, text });

const boundaryFindingOf = ({ id, shownName, citedLines, alsoAt }) => ({
  id, shownName, citedLines, alsoAt, checkId: "CP6", track: "PREVENTION", judgeType: "judge-correctness-prevention", file: TICKET, line: 7, scale: shownName.includes("#") ? "method" : "class",
  summary: "the ticket trusts the seat count of the booking request without a check at the entry boundary",
});

test("should print 1 item when one judge quotes the shared line as ./path and the other as path", () => {
  // given
  const onTheTicket = boundaryFindingOf({
    id: "U4|CP6", shownName: "SailingTicket",
    citedLines: [ticketLineOf(TICKET, 31, "return new SailingTicket(sailingCode, seatCount == null ? ONE_SEAT : seatCount);")],
  });
  const onTheConversion = boundaryFindingOf({
    id: "U9|CP6", shownName: "SailingTicket#from",
    citedLines: [ticketLineOf(`./${TICKET}`, 31, "return new SailingTicket(sailingCode, seatCount == null ? ONE_SEAT : seatCount);")],
    alsoAt: [{ file: TICKET, line: 7, shownName: "SailingTicket" }],
  });

  // when
  const groups = createFixGroups([onTheTicket, onTheConversion]);

  // then
  assert.equal(groups.length, 1);
  assert.deepEqual(groups[0].findings.map(finding => finding.id).sort(), ["U4|CP6", "U9|CP6"]);
});
