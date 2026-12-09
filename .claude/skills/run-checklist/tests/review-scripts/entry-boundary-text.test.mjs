import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { buildEntryBoundaryCodeUnderReview, MAX_ENTRY_BOUNDARIES_PER_JUDGE_CALL, MAX_ENTRY_BOUNDARY_JUDGE_CALLS } = await import(path.join(scripts, "review/prepare/relations/EntryBoundaryCodeUnderReview.mjs"));
const { formatEntryBoundaryText } = await import(path.join(scripts, "review/prepare/relations/EntryBoundaryText.mjs"));
const { ChangedLinesText } = await import(path.join(scripts, "review/prepare/formats/ChangedLinesText.mjs"));
const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));

test.after(() => removeScratchRepositories());

const SCHEMA = "fleet-api/src/main/resources/graphql/fleet.graphqls";
const BIKE_FIELDS = "fleet-api/src/main/java/org/bikes/fleet/web/BikeFields.java";
const BIKE_QUERY = "rider-web/src/bike/bikeQuery.graphql";
const BIKE_CARD = "rider-web/src/bike/BikeCard.tsx";
const DOCK_CONTROLLER = "fleet-api/src/main/java/org/bikes/fleet/web/DockController.java";
const DOCK_CLIENT = "rider-web/src/dock/dockClient.ts";

const numbered = (from, texts) => texts.map((text, offset) => ({ line: from + offset, text }));

const aPlace = (filePath, line, text, displayName, decision) => ({ path: filePath, line, text, displayName, decision, lines: numbered(line, [text]) });

const aField = (typeName, name, line, given) => ({
  kind: "GraphQL field", application: "fleet-api", displayName: `fleet-api:${typeName}#${name}`, name,
  enclosingType: { displayName: `fleet-api:${typeName}`, name: typeName, path: SCHEMA, line: 1 },
  path: SCHEMA, line, to: line, changeKind: "CREATED", lines: numbered(line, [`  ${name}: String`]),
  sameNameOnOtherTypes: [], fills: [], notSearched: "", stopped: [], abstractionIds: [`A${line}`],
  callers: [{ application: "rider-web", reached: [aPlace(BIKE_QUERY, 4, `    ${name}`, "", false)], readPlaces: [] }],
  ...given,
});

const KEEP_EVERY_PATH = () => true;

const codeUnderReviewBuiltFrom = (entryBoundaries, given) => buildEntryBoundaryCodeUnderReview({ entryBoundaries }, { keeps: KEEP_EVERY_PATH, firstNumber: 1, ...given });

test("should put the fields of 1 schema type into 1 call and start a second call past the limit of fields", () => {
  // given
  const fields = Array.from({ length: MAX_ENTRY_BOUNDARIES_PER_JUDGE_CALL + 1 }, (unused, at) => aField("Bike", `frameField${at}`, at + 2));

  // when
  const { judgeCalls: everyCodeUnderReview } = codeUnderReviewBuiltFrom(fields);

  // then
  assert.deepEqual(everyCodeUnderReview.map(codeUnderReview => codeUnderReview.boundaries.length), [MAX_ENTRY_BOUNDARIES_PER_JUDGE_CALL, 1]);
  assert.deepEqual(everyCodeUnderReview.map(codeUnderReview => codeUnderReview.id), ["U1", "U2"]);
  assert.deepEqual(everyCodeUnderReview.map(codeUnderReview => codeUnderReview.judgeType), ["judge-design-entry-boundary", "judge-design-entry-boundary"]);
  assert.deepEqual(everyCodeUnderReview[0].checks.map(check => check.id), ["S1", "CP1", "D3"]);
});

test("should ask the entry boundary judge for a business rule its caller decides on a value it receives, beside the copy and the closed set", () => {
  // given
  const fields = [aField("Bike", "frameClass", 2)];

  // when
  const [entryBoundaryCodeUnderReview] = codeUnderReviewBuiltFrom(fields).judgeCalls;

  // then
  assert.deepEqual(entryBoundaryCodeUnderReview.checks.map(check => `${check.id} ${check.name}`), ["S1 Incomplete Mental Model", "CP1 Exclude Illegal States", "D3 Leaked Details"]);
});

test("should make no call for an entry boundary with no caller and count it apart", () => {
  // given
  const fields = [aField("Bike", "frameClass", 2), aField("Bike", "serialCode", 3, { callers: [] })];

  // when
  const { judgeCalls: everyCodeUnderReview, counts } = codeUnderReviewBuiltFrom(fields);

  // then
  assert.deepEqual(everyCodeUnderReview.map(codeUnderReview => codeUnderReview.boundaries.map(boundary => boundary.name)), [["frameClass"]]);
  assert.deepEqual(counts, { boundaries: 2, applications: 2, judged: 1, noCaller: 1, notJudged: 0 });
});

test("should keep at most 12 calls in a run, the entry boundaries with the most caller applications first", () => {
  // given
  const types = Array.from({ length: MAX_ENTRY_BOUNDARY_JUDGE_CALLS + 1 }, (unused, at) => `Station${String(at).padStart(2, "0")}`);
  const fields = types.map((typeName, at) => ({ ...aField(typeName, "dockCount", at + 2), enclosingType: { displayName: `fleet-api:${typeName}`, name: typeName, path: SCHEMA, line: at + 2 } }));
  const widelyCalled = { ...fields[MAX_ENTRY_BOUNDARY_JUDGE_CALLS], callers: [...fields[0].callers, { application: "staff-app", reached: [aPlace("staff-app/src/dock.graphql", 3, "dockCount", "", false)], readPlaces: [] }] };

  // when
  const { judgeCalls: everyCodeUnderReview, counts } = codeUnderReviewBuiltFrom([...fields.slice(0, MAX_ENTRY_BOUNDARY_JUDGE_CALLS), widelyCalled]);

  // then
  assert.equal(everyCodeUnderReview.length, MAX_ENTRY_BOUNDARY_JUDGE_CALLS);
  assert.deepEqual(everyCodeUnderReview[0].callerApplications, ["rider-web", "staff-app"]);
  assert.equal(counts.notJudged, 1);
});

test("should make no call and count every entry boundary as not judged when the filter leaves out the entry boundary judge", () => {
  // given
  const fields = [aField("Bike", "frameClass", 2)];

  // when
  const { judgeCalls: everyCodeUnderReview, counts } = codeUnderReviewBuiltFrom(fields, { judged: false });

  // then
  assert.deepEqual(everyCodeUnderReview, []);
  assert.deepEqual(counts, { boundaries: 1, applications: 2, judged: 0, noCaller: 0, notJudged: 1 });
});

test("should write a GraphQL field with its fill, its callers and the lines the change touched under the labels the judge body names", () => {
  // given
  const frameClass = aField("Bike", "frameClass", 10, {
    sameNameOnOtherTypes: ["Frame"],
    fills: [{ displayName: "BikeFields#frameClass", path: BIKE_FIELDS, from: 20, to: 21, lines: numbered(20, ["    public String frameClass(Bike bike) {", "        return bike.supplierRow().frameCode();"]) }],
    callers: [{ application: "rider-web", reached: [aPlace(BIKE_QUERY, 4, "    frameClass", "", false)], readPlaces: [aPlace(BIKE_CARD, 5, "  const isCargo = bike.frameClass === CARGO_FRAME;", "BikeCard", true)] }],
    stopped: ["read place limit in rider-web"],
  });
  const station = aField("Bike", "station", 11, { changeKind: "INTERNALS_CHANGED" });
  const [entryBoundaryCodeUnderReview] = codeUnderReviewBuiltFrom([frameClass, station]).judgeCalls;
  const changedLines = new ChangedLinesText({ [SCHEMA]: { lines: [[10, 10]], removedAfter: [] }, [BIKE_CARD]: { lines: [[5, 5]], removedAfter: [] } });

  // when
  const text = formatEntryBoundaryText(entryBoundaryCodeUnderReview, { repositoryRoot: "/repositories/bike-rental", changedLines });

  // then
  assert.deepEqual(text.split("\n\n"), [
    "### U1 · entry boundary `fleet-api:Bike`\nRepository root: /repositories/bike-rental\nKind: GraphQL field · Application: fleet-api · Fields: 2",
    `Entry boundary: \`fleet-api:Bike#frameClass\` · ${SCHEMA}:10 · created\nSame name on other types: \`Frame\`\n\`\`\`\n10:   frameClass: String\n\`\`\``,
    `Fill: \`BikeFields#frameClass\` · ${BIKE_FIELDS}:20-21\n\`\`\`\n20:     public String frameClass(Bike bike) {\n21:         return bike.supplierRow().frameCode();\n\`\`\``,
    "Caller application: rider-web · query places: 1 · read places: 1",
    `Query: ${BIKE_QUERY}:4\n\`\`\`\n4:     frameClass\n\`\`\``,
    `Read: \`BikeCard\` · ${BIKE_CARD}:5 · decision\n\`\`\`\n5:   const isCargo = bike.frameClass === CARGO_FRAME;\n\`\`\``,
    "Stopped: read place limit in rider-web",
    `Entry boundary: \`fleet-api:Bike#station\` · ${SCHEMA}:11 · internals changed\nSame name on other types: none\n\`\`\`\n11:   station: String\n\`\`\``,
    "Fill: none found",
    "Caller application: rider-web · query places: 1 · read places: 0",
    `Query: ${BIKE_QUERY}:4\n\`\`\`\n4:     station\n\`\`\``,
    "Stopped: none",
    `Changed lines: ${SCHEMA}:10, ${BIKE_CARD}:5\n`,
  ]);
});

test("should write a REST endpoint with the method and the path it serves, what serves it and the call places of its callers", () => {
  // given
  const dock = {
    kind: "REST endpoint", application: "fleet-api", displayName: "DockController#dockOf", name: "dockOf",
    enclosingType: { displayName: "DockController", name: "DockController", path: DOCK_CONTROLLER, line: 5 },
    path: DOCK_CONTROLLER, line: 7, to: 8, changeKind: "INTERNALS_CHANGED", verb: "GET", route: "/api/fleet/bikes/{id}/dock",
    lines: numbered(7, ["    @GetMapping(\"/bikes/{id}/dock\")", "    public DockView dockOf(@PathVariable String id) {"]), sameNameOnOtherTypes: [],
    fills: [{ displayName: "DockController#dockOf", path: DOCK_CONTROLLER, from: 7, to: 8, lines: numbered(7, ["    @GetMapping(\"/bikes/{id}/dock\")", "    public DockView dockOf(@PathVariable String id) {"]) }],
    callers: [{ application: "rider-web", reached: [aPlace(DOCK_CLIENT, 2, "  const response = await fetch(`/api/fleet/bikes/${bikeId}/dock`);", "dockOf", false)], readPlaces: [] }],
    notSearched: "", stopped: [], abstractionIds: ["A7"],
  };
  const [entryBoundaryCodeUnderReview] = codeUnderReviewBuiltFrom([dock]).judgeCalls;

  // when
  const text = formatEntryBoundaryText(entryBoundaryCodeUnderReview, { repositoryRoot: "/repositories/bike-rental" });

  // then
  const lines = text.split("\n");
  assert.equal(lines[2], "Kind: REST endpoint · Application: fleet-api · Endpoints: 1");
  assert.equal(lines[4], `Entry boundary: \`DockController#dockOf\` · GET /api/fleet/bikes/{id}/dock · ${DOCK_CONTROLLER}:7 · internals changed`);
  assert.ok(lines.includes(`Served by: \`DockController#dockOf\` · ${DOCK_CONTROLLER}:7-8`));
  assert.ok(lines.includes("Caller application: rider-web · call places: 1 · read places: 0"));
  assert.ok(lines.includes(`Call: ${DOCK_CLIENT}:2`));
  assert.equal(lines.some(line => line.startsWith("Same name on other types")), false);
});

const STATION_REGION = {
  displayName: "fleet-api:Station#region", path: SCHEMA, line: 17, typeText: "Region!", lines: numbered(17, ["  region: Region!"]),
  declaredType: { name: "Region", kind: "enum", path: SCHEMA, line: 20, to: 24, lines: numbered(20, ["enum Region {", "  ALPINE", "  COASTAL", "  URBAN", "}"]) },
};

test("should write the schema type of a field the caller compares, with the enum that declares its values, under the boundary it belongs to", () => {
  // given
  const accessories = aField("Bike", "accessories", 9, {
    lines: numbered(9, ["  accessories: [Accessory!]!"]),
    callers: [{ application: "rider-web", reached: [], readPlaces: [aPlace(BIKE_CARD, 7, "  const shownAccessories = bike.station.region === ALPINE_REGION ? bike.accessories : [];", "BikeCard", true)] }],
    comparedFields: [STATION_REGION],
  });
  const [entryBoundaryCodeUnderReview] = codeUnderReviewBuiltFrom([accessories]).judgeCalls;
  const changedLines = new ChangedLinesText({ [SCHEMA]: { lines: [[20, 24]], removedAfter: [] } });

  // when
  const blocks = formatEntryBoundaryText(entryBoundaryCodeUnderReview, { repositoryRoot: "/repositories/bike-rental", changedLines }).split("\n\n");

  // then
  assert.equal(blocks[2], `Schema type: \`fleet-api:Station#region\` · \`Region!\` · ${SCHEMA}:17\n\`\`\`\n17:   region: Region!\n\`\`\`\nDeclared type: enum \`Region\` · ${SCHEMA}:20-24\n\`\`\`\n20: enum Region {\n21:   ALPINE\n22:   COASTAL\n23:   URBAN\n24: }\n\`\`\``);
  assert.equal(blocks[blocks.length - 1], `Changed lines: ${SCHEMA}:20-24\n`);
});

const FLEET_SCHEMA = [
  "type Query {",
  "  bikesAtStation(stationId: ID!): [Bike!]!",
  "}",
  "",
  "type Bike {",
  "  id: ID!",
  "  station: Station!",
  "}",
  "",
  "type Station {",
  "  id: ID!",
  "  region: Region!",
  "}",
  "",
  "enum Region {",
  "  ALPINE",
  "  COASTAL",
  "}",
];

const BIKE_FIELDS_OF = fields => [
  "package org.bikes.fleet.web;",
  "",
  "public class BikeFields {",
  "",
  ...fields,
  "}",
];

const THE_ACCESSORIES_FILL = [
  "    public List<Accessory> accessories(Bike bike) {",
  "        if (bike.station().region() != Region.ALPINE) {",
  "            return List.of();",
  "        }",
  "        return catalogue.accessoriesOf(bike.id());",
  "    }",
];

const FLEET_BASE = {
  "fleet-api/build.gradle": ["plugins { id 'java' }"],
  [SCHEMA]: FLEET_SCHEMA,
  [BIKE_FIELDS]: BIKE_FIELDS_OF([]),
  "rider-web/package.json": ["{ \"name\": \"rider-web\" }"],
  [BIKE_QUERY]: ["query BikesAtStation($stationId: ID!) {", "  bikesAtStation(stationId: $stationId) { id station { region } }", "}"],
  [BIKE_CARD]: ["export function BikeCard({ bike }) {", "  return <h2>{bike.id}</h2>;", "}"],
};

const FLEET_CHANGE = {
  [SCHEMA]: [...FLEET_SCHEMA.slice(0, 7), "  accessories: [Accessory!]!", ...FLEET_SCHEMA.slice(7), "", "type Accessory {", "  label: String!", "}"],
  [BIKE_FIELDS]: BIKE_FIELDS_OF(THE_ACCESSORIES_FILL),
  [BIKE_QUERY]: ["query BikesAtStation($stationId: ID!) {", "  bikesAtStation(stationId: $stationId) { id station { region } accessories { label } }", "}"],
  [BIKE_CARD]: [
    "const ALPINE_REGION = \"ALPINE\";",
    "",
    "export function BikeCard({ bike }) {",
    "  const shownAccessories = bike.station.region === ALPINE_REGION ? bike.accessories : [];",
    "  return <h2>{bike.id} {shownAccessories.length}</h2>;",
    "}",
  ],
};

const boundaryOfTheChange = displayName => {
  const { repository } = scratchChange(FLEET_BASE, FLEET_CHANGE);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  step.run();
  return step.relations.entryBoundaries.find(boundary => boundary.displayName === displayName);
};

test("should find the schema field the caller and the fill compare, with the enum the schema declares for it", () => {
  // given
  const displayName = "fleet-api:Bike#accessories";

  // when
  const accessories = boundaryOfTheChange(displayName);

  // then
  assert.deepEqual(accessories.comparedFields.map(comparedField => `${comparedField.displayName} ${comparedField.typeText} ${comparedField.line}`), ["fleet-api:Station#region Region! 13"]);
  assert.deepEqual(accessories.comparedFields[0].declaredType, {
    name: "Region", kind: "enum", path: SCHEMA, line: 16, to: 19,
    lines: numbered(16, ["enum Region {", "  ALPINE", "  COASTAL", "}"]),
  });
});
