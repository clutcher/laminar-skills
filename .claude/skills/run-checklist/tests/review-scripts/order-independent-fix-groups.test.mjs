import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildFixGroups } = await import(path.join(scripts, "review/merge/draft/FixGroup.mjs"));

const MAPPER = "tide-tables/src/main/java/com/example/tides/harbour/out/soap/TideForecastSoapMapper.java";

const preventionFindingOf = ({ possibleFindingId, displayName, line, quotedLines }) => ({
  possibleFindingId, displayName, line, file: MAPPER, check: "CP7", track: "PREVENTION", judgeType: "judge-correctness-prevention",
  scale: displayName.includes("#") ? "METHOD" : "CLASS", confidence: "moderate",
  summary: "the mapper turns a missing tide value into a default instead of failing at once",
  quotes: quotedLines.map(quotedLine => ({ file: MAPPER, line: quotedLine, text: `line ${quotedLine}` })),
});

const ON_THE_MAPPER = preventionFindingOf({ possibleFindingId: "U41|CP7", displayName: "TideForecastSoapMapper", line: 12, quotedLines: [35, 48, 49, 50, 61, 64, 65] });
const ON_THE_HEIGHTS = preventionFindingOf({ possibleFindingId: "U48|CP7", displayName: "TideForecastSoapMapper#toHeightsByHarbour", line: 30, quotedLines: [33, 34, 35, 36, 37] });
const ON_THE_HARBOUR_CODE = preventionFindingOf({ possibleFindingId: "U55|CP7", displayName: "TideForecastSoapMapper#parseHarbourCode", line: 45, quotedLines: [46, 47, 48, 49, 50, 33] });
const ON_THE_HIGH_WATER_TIME = preventionFindingOf({ possibleFindingId: "U59|CP7", displayName: "TideForecastSoapMapper#parseHighWaterTime", line: 60, quotedLines: [61, 62, 64, 65] });

const listGroupedIds = findings => buildFixGroups(findings).map(group => group.possibleFindings.map(possibleFinding => possibleFinding.possibleFindingId).sort());

test("should print 1 item when a class and 3 of its methods hold the same prevention defect and a method comes first", () => {
  // given
  const findings = [ON_THE_HEIGHTS, ON_THE_MAPPER, ON_THE_HARBOUR_CODE, ON_THE_HIGH_WATER_TIME];

  // when
  const groupedIds = listGroupedIds(findings);

  // then
  assert.deepEqual(groupedIds, [["U41|CP7", "U48|CP7", "U55|CP7", "U59|CP7"]]);
});

test("should print the same items whatever order the possible findings of a class and its methods arrive in", () => {
  // given
  const orders = [
    [ON_THE_HEIGHTS, ON_THE_MAPPER, ON_THE_HARBOUR_CODE, ON_THE_HIGH_WATER_TIME],
    [ON_THE_MAPPER, ON_THE_HEIGHTS, ON_THE_HARBOUR_CODE, ON_THE_HIGH_WATER_TIME],
    [ON_THE_HIGH_WATER_TIME, ON_THE_HARBOUR_CODE, ON_THE_MAPPER, ON_THE_HEIGHTS],
    [ON_THE_HARBOUR_CODE, ON_THE_HIGH_WATER_TIME, ON_THE_HEIGHTS, ON_THE_MAPPER],
  ];

  // when
  const groupedIdsPerOrder = orders.map(listGroupedIds);

  // then
  groupedIdsPerOrder.forEach(groupedIds => assert.deepEqual(groupedIds, groupedIdsPerOrder[0]));
});

test("should keep 2 items when 2 methods of one class share a prevention check but no line and no nesting", () => {
  // given
  const findings = [ON_THE_HEIGHTS, ON_THE_HIGH_WATER_TIME];

  // when
  const groupedIds = listGroupedIds(findings);

  // then
  assert.equal(groupedIds.length, 2);
});
