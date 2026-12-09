import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { CodeFormMarker } = await import(path.join(scripts, "review/merge/draft/CodeFormMarker.mjs"));
const { formatItem } = await import(path.join(scripts, "review/render/sections/ItemText.mjs"));
const { buildSarifReport } = await import(path.join(scripts, "review/render/reports/SarifReport.mjs"));

test.after(() => removeScratchRepositories());

const SCHEMA = "ferry-api/src/main/resources/graphql/sailing.graphqls";
const SAILING = "ferry-api/src/main/java/org/harbour/ferry/sailing";
const SEAT_REQUEST = `${SAILING}/SeatRequest.java`;
const SAILING_FIELDS = `${SAILING}/SailingFields.java`;

const THE_SCHEMA = [
  "type Query {",
  "  sailing(id: ID!): Sailing",
  "}",
  "",
  "type Sailing {",
  "  id: ID!",
  "  freeSeats(request: SeatRequest!): Int",
  "}",
  "",
  "input SeatRequest {",
  "  passengers: Int!",
  "  cabinClass: String",
  "}",
];

const java = lines => ["package org.harbour.ferry.sailing;", "", ...lines];

const seatRequestOf = components => java([`public record SeatRequest(${components}) {`, "}"]);

const sailingFieldsOf = parameter => java([
  "@Controller",
  "public class SailingFields {",
  "",
  "    @SchemaMapping",
  `    public int freeSeats(Sailing sailing, ${parameter}) {`,
  "        return sailing.capacity() - sailing.bookedSeats();",
  "    }",
  "}",
]);

const THE_BASE = {
  "ferry-api/build.gradle": ["plugins { id 'java' }"],
  [SCHEMA]: THE_SCHEMA,
  [SEAT_REQUEST]: seatRequestOf("int passengers"),
};

const codeFormsOf = change => {
  const { repository } = scratchChange(THE_BASE, change);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  step.run();
  return step.walks.buildReviewAbstractions().codeForms || [];
};

const THE_SEAT_REQUEST_FORM = {
  file: SEAT_REQUEST,
  line: 3,
  to: 4,
  name: "SeatRequest",
  declaredBySchema: { displayName: "ferry-api:SeatRequest", file: SCHEMA, line: 10 },
};

test("should name the schema input as the one that declares a record when a resolver argument binds the record to it", () => {
  // given
  const change = {
    [SEAT_REQUEST]: seatRequestOf("int passengers, String cabinClass"),
    [SAILING_FIELDS]: sailingFieldsOf("@Argument SeatRequest request"),
  };

  // when
  const codeForms = codeFormsOf(change);

  // then
  assert.deepEqual(codeForms, [THE_SEAT_REQUEST_FORM]);
});

test("should name the schema input when the resolver argument names the schema argument in its mark", () => {
  // given
  const change = {
    [SEAT_REQUEST]: seatRequestOf("int passengers, String cabinClass"),
    [SAILING_FIELDS]: sailingFieldsOf("@Argument(\"request\") SeatRequest seats"),
  };

  // when
  const codeForms = codeFormsOf(change);

  // then
  assert.deepEqual(codeForms, [THE_SEAT_REQUEST_FORM]);
});

test("should name no schema type for a record when no resolver of the schema takes it", () => {
  // given
  const change = {
    [SEAT_REQUEST]: seatRequestOf("int passengers, String cabinClass"),
    [`${SAILING}/SeatPlanner.java`]: java(["public class SeatPlanner {", "    public int seatsFor(SeatRequest request) {", "        return request.passengers();", "    }", "}"]),
  };

  // when
  const codeForms = codeFormsOf(change);

  // then
  assert.deepEqual(codeForms, []);
});

test("should name no schema type for a record that only shares its name with a schema input the resolver does not bind", () => {
  // given
  const change = {
    [SEAT_REQUEST]: seatRequestOf("int passengers, String cabinClass"),
    [SAILING_FIELDS]: sailingFieldsOf("SeatRequest request"),
  };

  // when
  const codeForms = codeFormsOf(change);

  // then
  assert.deepEqual(codeForms, []);
});

const aGroup = given => ({
  id: "G1", file: SEAT_REQUEST, line: 3, displayName: "SeatRequest", scale: "CLASS",
  possibleFindings: [{ check: "D2", confidence: "moderate", summary: "SeatRequest carries the cabin class that no seat count reads", file: SEAT_REQUEST, line: 3, displayName: "SeatRequest", scale: "CLASS", judgeType: "judge-design-scoped-parameters" }],
  ...given,
});

const readItemOf = group => formatItem(group.possibleFindings, 1);

test("should print the schema type under an item whose abstraction is the code form of that schema type", () => {
  // given
  const group = aGroup();

  // when
  const item = readItemOf(new CodeFormMarker([THE_SEAT_REQUEST_FORM]).markGroups([group])[0]);

  // then
  assert.match(item, /\n {3}- Declared by the schema: `ferry-api:SeatRequest`\n/);
});

test("should print no schema type under an item whose abstraction is no code form", () => {
  // given
  const group = aGroup({ file: SAILING_FIELDS, line: 4, displayName: "SailingFields" });

  // when
  const item = readItemOf(new CodeFormMarker([THE_SEAT_REQUEST_FORM]).markGroups([group])[0]);

  // then
  assert.equal(item.includes("Declared by the schema"), false);
});

test("should give the schema type to a SARIF result as a related place and never as a second finding", () => {
  // given
  const marked = new CodeFormMarker([THE_SEAT_REQUEST_FORM]).markGroups([aGroup()])[0].possibleFindings;

  // when
  const sarif = JSON.parse(buildSarifReport(marked, "0.0.0"));

  // then
  const results = sarif.runs[0].results;
  assert.equal(results.length, 1);
  assert.equal(results[0].properties.declared_by_schema, "ferry-api:SeatRequest");
  assert.deepEqual(results[0].relatedLocations.map(location => `${location.physicalLocation.artifactLocation.uri}:${location.physicalLocation.region.startLine} ${location.message.text}`), [`${SCHEMA}:10 declared by the schema`]);
});
