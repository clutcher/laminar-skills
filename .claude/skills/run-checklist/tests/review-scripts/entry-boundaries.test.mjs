import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { readGraphQlFileKind } = await import(path.join(scripts, "code/inputs/source/languages/graphql/GraphQLSourceText.mjs"));
const { findQueryLines } = await import(path.join(scripts, "code/extract/abstractions/method/generic/references/QueryReferences.mjs"));
const { callsTheRoute, isAReliableRoute } = await import(path.join(scripts, "code/extract/abstractions/method/generic/routes/Route.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));
const { MAX_QUERY_PLACES, MAX_READ_PLACES, NOT_SEARCHED } = await import(path.join(scripts, "review/prepare/abstractions/walks/entryBoundaries/EntryBoundaryCallers.mjs"));

const patchFolders = [];

test.after(() => {
  removeScratchRepositories();
  for (const folder of patchFolders) fs.rmSync(folder, { recursive: true, force: true });
});

const SCHEMA = "fleet-api/src/main/resources/graphql/fleet.graphqls";
const FLEET = "fleet-api/src/main/java/org/bikes/fleet";
const BIKE_FIELDS = `${FLEET}/web/BikeFields.java`;
const DOCK_CONTROLLER = `${FLEET}/web/DockController.java`;
const BIKE_QUERY = "rider-web/src/bike/bikeQuery.graphql";
const BIKE_CARD = "rider-web/src/bike/BikeCard.tsx";
const DOCK_CLIENT = "rider-web/src/dock/dockClient.ts";

const java = (packageName, lines) => [`package org.bikes.fleet.${packageName};`, "", ...lines];

const schemaOf = bikeFields => [
  "type Query {",
  "  bike(id: ID!): Bike",
  "}",
  "",
  "type Bike {",
  "  model: String!",
  ...bikeFields,
  "}",
  "",
  "type Station {",
  "  regionCode: String!",
  "  label: String",
  "}",
];

const bikeFieldsOf = methods => java("web", ["@Controller", "public class BikeFields {", "", ...methods, "}"]);

const THE_FRAME_CLASS_RESOLVER = [
  "    @SchemaMapping",
  "    public String frameClass(Bike bike) {",
  "        return bike.supplierRow().frameCode();",
  "    }",
];

const THE_FRAME_CLASS_RESOLVER_TRIMMED = [
  "    @SchemaMapping",
  "    public String frameClass(Bike bike) {",
  "        return bike.supplierRow().frameCode().trim();",
  "    }",
];

const queryOf = fields => ["query BikeCard($id: ID!) {", "  bike(id: $id) {", "    model", ...fields.map(field => `    ${field}`), "  }", "}"];

const bikeCardOf = lines => ["const CARGO_FRAME = \"C\";", "", "export function BikeCard({ bike }) {", ...lines, "}"];

const THE_BASE = {
  "fleet-api/build.gradle": ["plugins { id 'java' }"],
  [SCHEMA]: schemaOf([]),
  [BIKE_FIELDS]: bikeFieldsOf([]),
  "rider-web/package.json": ["{ \"name\": \"rider-web\" }"],
  [BIKE_QUERY]: queryOf([]),
  [BIKE_CARD]: bikeCardOf(["  return <h2>{bike.model}</h2>;"]),
};

const THE_FRAME_CLASS_CHANGE = {
  [SCHEMA]: schemaOf(["  frameClass: String"]),
  [BIKE_FIELDS]: bikeFieldsOf(THE_FRAME_CLASS_RESOLVER),
  [BIKE_QUERY]: queryOf(["frameClass"]),
  [BIKE_CARD]: bikeCardOf(["  const isCargo = bike.frameClass === CARGO_FRAME;", "  return <h2>{isCargo ? \"Cargo\" : bike.model}</h2>;"]),
};

const entryBoundariesOf = (base, change) => {
  const { repository } = scratchChange(base, change);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  step.run();
  return step.relations.entryBoundaries;
};

const boundaryNamed = (boundaries, displayName) => boundaries.find(boundary => boundary.displayName === displayName) || null;

const placesOf = places => places.map(place => `${place.path}:${place.line}${place.decision ? " decision" : ""}`);

test("should find the query and the decision of another application when it asks for a field the change adds to the schema", () => {
  // given
  const change = THE_FRAME_CLASS_CHANGE;

  // when
  const frameClass = boundaryNamed(entryBoundariesOf(THE_BASE, change), "fleet-api:Bike#frameClass");

  // then
  assert.equal(frameClass.kind, "GraphQL field");
  assert.equal(frameClass.changeKind, "CREATED");
  assert.deepEqual(frameClass.fills.map(fill => `${fill.displayName} ${fill.path}:${fill.from}-${fill.to}`), [`BikeFields#frameClass ${BIKE_FIELDS}:7-9`]);
  assert.deepEqual(frameClass.callers.map(caller => caller.application), ["rider-web"]);
  assert.deepEqual(placesOf(frameClass.callers[0].reached), [`${BIKE_QUERY}:4`]);
  assert.deepEqual(placesOf(frameClass.callers[0].readPlaces), [`${BIKE_CARD}:4 decision`]);
});

test("should never count a read of the field as a caller when it sits in the application that serves the field", () => {
  // given
  const change = {
    ...THE_FRAME_CLASS_CHANGE,
    [`${FLEET}/report/FrameReport.java`]: java("report", ["public class FrameReport {", "    boolean isCargo(BikeView bike) {", "        return bike.frameClass.equals(\"C\");", "    }", "}"]),
  };

  // when
  const frameClass = boundaryNamed(entryBoundariesOf(THE_BASE, change), "fleet-api:Bike#frameClass");

  // then
  const everyPlace = frameClass.callers.flatMap(caller => [...caller.reached, ...caller.readPlaces]);
  assert.deepEqual(frameClass.callers.map(caller => caller.application), ["rider-web"]);
  assert.equal(everyPlace.some(place => place.path.startsWith("fleet-api/")), false);
});

test("should take a query document as a query and a schema as no query when both name the field", () => {
  // given
  const queryDocument = ["# the card of 1 bike", "query BikeCard($id: ID!) {", "  bike(id: $id) { frameClass }", "}"];
  const schema = ["type Bike {", "  frameClass: String", "}"];

  // when
  const kinds = [readGraphQlFileKind(queryDocument), readGraphQlFileKind(schema)];
  const queryLines = [findQueryLines(findDriver(BIKE_QUERY), queryDocument).size, findQueryLines(findDriver("rider-web/src/schema/bike.graphqls"), schema).size];

  // then
  assert.deepEqual(kinds, ["query", "schema"]);
  assert.deepEqual(queryLines, [4, 0]);
});

test("should find a query that another application holds in a string of a source file", () => {
  // given
  const change = {
    ...THE_FRAME_CLASS_CHANGE,
    [BIKE_QUERY]: queryOf([]),
    "rider-web/src/bike/bikeQueries.ts": [
      "import { gql } from \"@apollo/client\";",
      "",
      "export const BIKE_FRAME = gql`",
      "  query BikeFrame($id: ID!) {",
      "    bike(id: $id) { frameClass }",
      "  }",
      "`;",
    ],
  };

  // when
  const frameClass = boundaryNamed(entryBoundariesOf(THE_BASE, change), "fleet-api:Bike#frameClass");

  // then
  assert.deepEqual(placesOf(frameClass.callers[0].reached), ["rider-web/src/bike/bikeQueries.ts:5"]);
});

test("should not search a field whose name is a common word, because a read of it cannot say which field it reads", () => {
  // given
  const change = { ...THE_FRAME_CLASS_CHANGE, [SCHEMA]: schemaOf(["  frameClass: String", "  name: String"]) };

  // when
  const name = boundaryNamed(entryBoundariesOf(THE_BASE, change), "fleet-api:Bike#name");

  // then
  assert.deepEqual(name.callers, []);
  assert.equal(name.notSearched, NOT_SEARCHED.COMMON_NAME);
});

test("should name the other types of the schema that declare the same field name, so a read of it may read either", () => {
  // given
  const change = { ...THE_FRAME_CLASS_CHANGE, [SCHEMA]: schemaOf(["  frameClass: String", "  label: String"]) };

  // when
  const label = boundaryNamed(entryBoundariesOf(THE_BASE, change), "fleet-api:Bike#label");

  // then
  assert.deepEqual(label.sameNameOnOtherTypes, ["Station"]);
});

test("should schedule a field when the change alters only the code that fills it", () => {
  // given
  const base = { ...THE_BASE, ...THE_FRAME_CLASS_CHANGE };
  const change = { [BIKE_FIELDS]: bikeFieldsOf(THE_FRAME_CLASS_RESOLVER_TRIMMED) };

  // when
  const frameClass = boundaryNamed(entryBoundariesOf(base, change), "fleet-api:Bike#frameClass");

  // then
  assert.equal(frameClass.changeKind, "INTERNALS_CHANGED");
  assert.deepEqual(frameClass.callers.map(caller => caller.application), ["rider-web"]);
});

test("should schedule no entry boundary when the change alters only a caller in another application", () => {
  // given
  const base = { ...THE_BASE, ...THE_FRAME_CLASS_CHANGE };
  const change = { [BIKE_CARD]: bikeCardOf(["  const isCargo = bike.frameClass === CARGO_FRAME || bike.frameClass === \"K\";", "  return <h2>{isCargo ? \"Cargo\" : bike.model}</h2>;"]) };

  // when
  const boundaries = entryBoundariesOf(base, change);

  // then
  assert.deepEqual(boundaries, []);
});

test("should build no entry boundary when the repository holds 1 application", () => {
  // given
  const base = Object.fromEntries(Object.entries(THE_BASE).filter(([given]) => !given.startsWith("rider-web/")));
  const change = { [SCHEMA]: THE_FRAME_CLASS_CHANGE[SCHEMA], [BIKE_FIELDS]: THE_FRAME_CLASS_CHANGE[BIKE_FIELDS] };

  // when
  const boundaries = entryBoundariesOf(base, change);

  // then
  assert.deepEqual(boundaries, []);
});

test("should build no entry boundary when only a patch is given, because the callers outside the patch are unknown", () => {
  // given
  const { diff } = scratchChange(THE_BASE, THE_FRAME_CLASS_CHANGE);
  const folder = createTemporaryFolder("laminar-entry-patch-");
  patchFolders.push(folder);
  const patchFile = path.join(folder, "change.diff");
  fs.writeFileSync(patchFile, diff);

  // when
  const step = new WalkedExtract(ChangeReader.createFromPatch(patchFile, null, []));
  step.run();

  // then
  assert.deepEqual(step.relations.entryBoundaries || [], []);
});

test("should keep at most 3 query places and 6 read places of 1 application, the decisions first, and name each limit it reached", () => {
  // given
  const queries = Object.fromEntries([1, 2, 3, 4].map(number => [`rider-web/src/bike/frame${number}.graphql`, ["query BikeFrame($id: ID!) {", "  bike(id: $id) { frameClass }", "}"]]));
  const reads = [
    "  const shown = bike.frameClass;",
    "  const again = bike.frameClass;",
    "  const kept = bike.frameClass;",
    "  const also = bike.frameClass;",
    "  const more = bike.frameClass;",
    "  const isCargo = bike.frameClass === CARGO_FRAME;",
    "  const isTouring = bike.frameClass === \"T\";",
    "  return <h2>{shown}</h2>;",
  ];
  const change = { ...THE_FRAME_CLASS_CHANGE, ...queries, [BIKE_CARD]: bikeCardOf(reads) };

  // when
  const frameClass = boundaryNamed(entryBoundariesOf(THE_BASE, change), "fleet-api:Bike#frameClass");

  // then
  const [caller] = frameClass.callers;
  assert.equal(caller.reached.length, MAX_QUERY_PLACES);
  assert.equal(caller.readPlaces.length, MAX_READ_PLACES);
  assert.deepEqual(caller.readPlaces.slice(0, 2).map(place => place.decision), [true, true]);
  assert.deepEqual(frameClass.stopped, ["query place limit in rider-web", "read place limit in rider-web"]);
});

test("should find the caller of an endpoint when another application holds its path with a parameter in it", () => {
  // given
  const base = {
    ...THE_BASE,
    [DOCK_CONTROLLER]: java("web", [
      "@RestController",
      "@RequestMapping(\"/api/fleet\")",
      "public class DockController {",
      "",
      "    @GetMapping(\"/bikes/{id}/dock\")",
      "    public DockView dockOf(@PathVariable String id) {",
      "        return docks.dockOf(id);",
      "    }",
      "}",
    ]),
    [DOCK_CLIENT]: ["export async function dockOf(bikeId) {", "  const response = await fetch(`/api/fleet/bikes/${bikeId}/dock`);", "  return response.json();", "}"],
  };
  const change = {
    [DOCK_CONTROLLER]: base[DOCK_CONTROLLER].map(line => line.replace("return docks.dockOf(id);", "return docks.dockOf(id).orClosed();")),
    [DOCK_CLIENT]: ["export async function dockOf(bikeId) {", "  const response = await fetch(`/api/fleet/bikes/${bikeId}/dock`);", "  if (!response.ok) return null;", "  return response.json();", "}"],
  };

  // when
  const dock = boundaryNamed(entryBoundariesOf(base, change), "DockController#dockOf");

  // then
  assert.equal(dock.kind, "REST endpoint");
  assert.equal(`${dock.verb} ${dock.route}`, "GET /api/fleet/bikes/{id}/dock");
  assert.deepEqual(placesOf(dock.callers[0].reached), [`${DOCK_CLIENT}:2`]);
  assert.deepEqual(placesOf(dock.callers[0].readPlaces), [`${DOCK_CLIENT}:3 decision`]);
});

test("should match a path of a caller by its segments, where a parameter matches any segment and a path of prefix words alone is not searched", () => {
  // given
  const route = "/api/fleet/bikes/{id}/dock";

  // when
  const matches = [
    callsTheRoute("fetch(`/api/fleet/bikes/${bikeId}/dock`)", route),
    callsTheRoute("get(\"/bikes/\" + bikeId + \"/dock\")", route),
    callsTheRoute("fetch(`/api/fleet/stations/${stationId}/dock`)", route),
    isAReliableRoute("/api/v1/{id}"),
  ];

  // then
  assert.deepEqual(matches, [true, true, false, false]);
});
