import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { isAFieldOfTheInputObject } = await import(path.join(scripts, "review/prepare/abstractions/walks/entryBoundaries/EntryBoundaryCallers.mjs"));

test.after(() => removeScratchRepositories());

const SCHEMA = "fleet-api/src/main/resources/graphql/fleet.graphqls";
const RIDE_QUERIES = "rider-web/src/ride/rideQueries.ts";
const RIDE_LIST = "rider-web/src/ride/RideList.tsx";
const RIDE_FILTER = "rider-web/src/ride/rideFilter.ts";
const DOCK_LIST = "rider-web/src/dock/DockList.tsx";

const schemaOf = rideFilterFields => [
  "type Query {",
  "  rides(filter: RideFilter!): [Ride]",
  "  docks(dockCode: String): [Dock]",
  "}",
  "",
  "input RideFilter {",
  "  riderId: ID!",
  ...rideFilterFields,
  "}",
  "",
  "type Ride {",
  "  id: ID!",
  "}",
  "",
  "type Dock {",
  "  id: ID!",
  "}",
];

const RIDE_QUERIES_FILE = [
  "import { gql } from \"@apollo/client\";",
  "",
  "export const RIDES = gql`",
  "  query Rides($filter: RideFilter!) {",
  "    rides(filter: $filter) { id }",
  "  }",
  "`;",
  "",
  "export const DOCKS = gql`",
  "  query Docks($dockCode: String) {",
  "    docks(dockCode: $dockCode) { id }",
  "  }",
  "`;",
];

const RIDE_LIST_FILE = [
  "import { useQuery } from \"@apollo/client\";",
  "import { RIDES } from \"./rideQueries\";",
  "",
  "export function RideList({ rider, home }) {",
  "  const { data } = useQuery(RIDES, { variables: { filter: { riderId: rider.id, dockCode: home === \"north\" ? \"N1\" : \"S1\" } } });",
  "  return <ul>{data.rides.map(ride => <li key={ride.id}>{ride.id}</li>)}</ul>;",
  "}",
];

const RIDE_FILTER_FILE = [
  "import { RideFilter } from \"../generated/graphql\";",
  "",
  "export function rideFilterOf(rider, preferredDock) {",
  "  const filter: RideFilter = {",
  "    riderId: rider.id,",
  "    dockCode: preferredDock,",
  "  };",
  "  return filter;",
  "}",
];

const DOCK_LIST_FILE = [
  "import { useQuery } from \"@apollo/client\";",
  "import { DOCKS } from \"../ride/rideQueries\";",
  "",
  "export function DockList({ selected }) {",
  "  const { data } = useQuery(DOCKS, { variables: { dockCode: selected.dockCode } });",
  "  return <ul>{data.docks.map(dock => <li key={dock.id}>{dock.id}</li>)}</ul>;",
  "}",
];

const THE_BASE = {
  "fleet-api/build.gradle": ["plugins { id 'java' }"],
  [SCHEMA]: schemaOf([]),
  "rider-web/package.json": ["{ \"name\": \"rider-web\" }"],
  [RIDE_QUERIES]: RIDE_QUERIES_FILE,
  [DOCK_LIST]: DOCK_LIST_FILE,
};

const THE_DOCK_CODE_CHANGE = {
  [SCHEMA]: schemaOf(["  dockCode: String"]),
  [RIDE_LIST]: RIDE_LIST_FILE,
  [RIDE_FILTER]: RIDE_FILTER_FILE,
};

const dockCodeBoundaryOf = (base, change) => {
  const { repository } = scratchChange(base, change);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  step.run();
  return step.relations.entryBoundaries.find(boundary => boundary.displayName === "fleet-api:RideFilter#dockCode") || null;
};

const placesOf = places => places.map(place => `${place.path}:${place.line}${place.decision ? " decision" : ""}`);

test("should take as the query of an input field only the query whose variable is typed with that input type", () => {
  // given
  const change = THE_DOCK_CODE_CHANGE;

  // when
  const dockCode = dockCodeBoundaryOf(THE_BASE, change);

  // then
  assert.deepEqual(dockCode.callers.map(caller => caller.application), ["rider-web"]);
  assert.deepEqual(placesOf(dockCode.callers[0].reached), [`${RIDE_QUERIES}:4`]);
});

test("should read an input field where an object passed as that input type's variable sets it, and never where another query's variables use the same name", () => {
  // given
  const change = THE_DOCK_CODE_CHANGE;

  // when
  const dockCode = dockCodeBoundaryOf(THE_BASE, change);

  // then
  assert.deepEqual(placesOf(dockCode.callers[0].readPlaces), [`${RIDE_LIST}:5 decision`, `${RIDE_FILTER}:6`]);
});

test("should list no caller of an input field when the other application only asks another field that takes an argument of the same name", () => {
  // given
  const change = { [SCHEMA]: schemaOf(["  dockCode: String"]) };

  // when
  const dockCode = dockCodeBoundaryOf({ ...THE_BASE, [RIDE_QUERIES]: RIDE_QUERIES_FILE.slice(8) }, change);

  // then
  assert.deepEqual(dockCode.callers, []);
});

test("should not take the declaration of the input type in generated code as an object passed to the query", () => {
  // given
  const generated = ["export type RideFilter = {", "  riderId: string;", "  dockCode: string;", "};"];

  // when
  const isAField = isAFieldOfTheInputObject(generated, 3, "dockCode", "RideFilter", ["filter"]);

  // then
  assert.equal(isAField, false);
});
