import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createJudgedCode, scripts } from "./judged-code-fixture.mjs";
import { NO_CHANGE_KINDS } from "./settled-findings-fixture.mjs";

const { TypesOfTheSchema } = await import(path.join(scripts, "review/findings/groups/TypesOfTheSchema.mjs"));
const { DECLARED_BY_THE_SCHEMA } = await import(path.join(scripts, "enrichments/declarations/DeclaredByTheSchema.mjs"));
const { formatItem } = await import(path.join(scripts, "review/render/sections/ItemText.mjs"));
const { buildSarifReport } = await import(path.join(scripts, "review/render/reports/SarifReport.mjs"));

const SCHEMA = "ferry-api/src/main/resources/graphql/seats.graphqls";
const SEAT_REQUEST = "ferry-api/src/main/java/com/example/ferry/in/graphql/SeatRequest.java";
const SAILING_FIELDS = "ferry-api/src/main/java/com/example/ferry/in/graphql/SailingFields.java";

const { abstractionsFile, enrichments } = createJudgedCode({
  judgeType: "judge-design-scoped-parameters", name: "SeatRequest", file: SEAT_REQUEST, from: 3, to: 9,
  enrichments: [[DECLARED_BY_THE_SCHEMA, [{ role: "typeOfTheSchema", name: "ferry-api:SeatRequest", place: { source: SCHEMA, fromLine: 10, toLine: 14 } }]]],
});

const createGroup = given => {
  const place = { file: SEAT_REQUEST, line: 3, shownName: "SeatRequest", scale: "class", ...given };
  return { id: "G1", ...place, findings: [{ ...place, checkId: "D2", confidence: "moderate", summary: "SeatRequest carries the cabin class that no seat count reads", judgeType: "judge-design-scoped-parameters" }] };
};

const addTheType = group => new TypesOfTheSchema({ abstractionsFile, enrichments }).addTheTypeTo(group).findings;

test("should print the type of the schema under an item whose class is only its form in code", () => {
  // when
  const item = formatItem(addTheType(createGroup()), 1);

  // then
  assert.match(item, /\n {3}- Declared by the schema: `ferry-api:SeatRequest`\n/);
});

test("should print no type of the schema under an item on another class", () => {
  // when
  const item = formatItem(addTheType(createGroup({ file: SAILING_FIELDS, line: 4, shownName: "SailingFields" })), 1);

  // then
  assert.equal(item.includes("Declared by the schema"), false);
});

test("should give the type of the schema to a SARIF result as a related place and never as a second finding", () => {
  // when
  const sarif = JSON.parse(buildSarifReport({ kept: addTheType(createGroup()), version: "0.0.0", changeKinds: NO_CHANGE_KINDS }));

  // then
  const { results } = sarif.runs[0];
  assert.equal(results.length, 1);
  assert.equal(results[0].properties.declared_by_schema, "ferry-api:SeatRequest");
  assert.deepEqual(results[0].relatedLocations.map(({ physicalLocation, message }) => `${physicalLocation.artifactLocation.uri}:${physicalLocation.region.startLine} ${message.text}`), [`${SCHEMA}:10 declared by the schema`]);
});
