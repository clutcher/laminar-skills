import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));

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
