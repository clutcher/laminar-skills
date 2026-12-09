import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { findDeclarationsReadByTheLine, MAX_CONDITION_CALLS, MAX_DECLARED_LINES } = await import(path.join(scripts, "review/prepare/abstractions/walks/entryBoundaries/ConditionReading.mjs"));
const { ReferencePlaces } = await import(path.join(scripts, "review/prepare/abstractions/references/ReferencePlaces.mjs"));
const { findMethodRelationFinder } = await import(path.join(scripts, "code/extract/finders/LanguageStrategies.mjs"));
const referencesIn = source => findMethodRelationFinder(source.driver.diffDriver).findReferencesIn(null, source);
const { readDeclarations } = await import(path.join(scripts, "code/extract/walk/SourceWalk.mjs"));
const { AbstractionWalker } = await import(path.join(scripts, "code/extract/walk/AbstractionWalker.mjs"));
const { SourceText } = await import(path.join(scripts, "code/inputs/source/SourceText.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));
const { CodeGraph } = await import(path.join(scripts, "code/graph/CodeGraph.mjs"));

const referencesOfLines = (filePath, lines) => {
  const source = SourceText.createForFile(filePath, lines, findDriver(filePath));
  const graph = new AbstractionWalker(new CodeGraph()).walk([{ path: filePath, declarations: readDeclarations(source), references: referencesIn(source) }]).graph;
  return new ReferencePlaces(graph, () => lines);
};
const { buildEntryBoundaryCodeUnderReview } = await import(path.join(scripts, "review/prepare/relations/EntryBoundaryCodeUnderReview.mjs"));
const { formatEntryBoundaryText } = await import(path.join(scripts, "review/prepare/relations/EntryBoundaryText.mjs"));

test.after(() => removeScratchRepositories());

const SCHEMA = "fleet-api/src/main/resources/graphql/fleet.graphqls";
const BIKE_VIEW = "fleet-api/src/main/java/org/bikes/fleet/web/BikeView.java";
const BIKE_QUERY = "rider-web/src/bike/bikeQuery.graphql";
const BIKE_CARD = "rider-web/src/bike/BikeCard.tsx";

const schemaOf = fields => ["type Query {", "  bike(id: ID!): Bike", "}", "", "type Bike {", "  model: String!", ...fields, "}"];

const bikeViewOf = (fill, helpers) => [
  "package org.bikes.fleet.web;",
  "",
  "public class BikeView {",
  "",
  "    public static BikeView from(BikeRow row, ViewDetails details) {",
  "        return BikeView.builder()",
  "            .model(row.model())",
  ...fill,
  "            .build();",
  "    }",
  "",
  ...helpers,
  "}",
];

const THE_REGION_HELPER = [
  "    static boolean includesAccessories(BikeRow row) {",
  "        return ALPINE_REGION.equals(row.regionCode());",
  "    }",
];

const THE_LONG_HELPER = [
  "    static boolean isRentable(BikeRow row) {",
  "        if (row.retired()) {",
  "            return false;",
  "        }",
  "        boolean docked = row.dockId() != null;",
  "        return docked && row.batteryPercent() > 20;",
  "    }",
];

const bikeCardOf = lines => [
  "const ALPINE_REGION = \"ALP\";",
  "",
  "export function BikeCard({ bike }) {",
  "  const isAlpine = useStationRegion() === ALPINE_REGION;",
  "  const title = bike.model;",
  "  const subtitle = `${bike.model} at the station`;",
  "  const badge = bike.model.slice(0, 1);",
  "  const width = 320;",
  ...lines,
  "}",
];

const THE_BASE = {
  "fleet-api/build.gradle": ["plugins { id 'java' }"],
  [SCHEMA]: schemaOf([]),
  [BIKE_VIEW]: bikeViewOf([], []),
  "rider-web/package.json": ["{ \"name\": \"rider-web\" }"],
  [BIKE_QUERY]: ["query BikeCard($id: ID!) {", "  bike(id: $id) { model }", "}"],
  [BIKE_CARD]: bikeCardOf(["  return <h2>{title}</h2>;"]),
};

const THE_ACCESSORIES_CHANGE = {
  [SCHEMA]: schemaOf(["  accessoryLabels: [String!]!"]),
  [BIKE_VIEW]: bikeViewOf(["            .accessoryLabels(includesAccessories(row) && isRentable(row) ? row.accessoryLabels() : List.of())"], [...THE_REGION_HELPER, "", ...THE_LONG_HELPER]),
  [BIKE_QUERY]: ["query BikeCard($id: ID!) {", "  bike(id: $id) { model accessoryLabels }", "}"],
  [BIKE_CARD]: bikeCardOf([
    "  const labels = isAlpine ? bike.accessoryLabels : [];",
    "  return <h2 title={subtitle}>{title} {labels.join(\", \")}</h2>;",
  ]),
};

const accessoriesOf = (base, change) => {
  const { repository } = scratchChange(base, change);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  step.run();
  return step.relations.entryBoundaries.find(boundary => boundary.displayName === "fleet-api:Bike#accessoryLabels");
};

test("should show the short method the condition of a fill line calls, and leave out a method longer than 6 lines", () => {
  // given
  const change = THE_ACCESSORIES_CHANGE;

  // when
  const accessories = accessoriesOf(THE_BASE, change);

  // then
  const [fill] = accessories.fills;
  assert.deepEqual(fill.conditionCalls.map(conditionCall => `${conditionCall.displayName} ${conditionCall.path}:${conditionCall.from}-${conditionCall.to}`), [`BikeView#includesAccessories ${BIKE_VIEW}:12-14`]);
  assert.equal(fill.conditionCalls[0].lines[1].text, "        return ALPINE_REGION.equals(row.regionCode());");
});

test("should show the short method a condition calls when the sign of the condition starts the next line, with the constant and its literal the method reads", () => {
  // given
  const view = [
    "package org.bikes.fleet.web;",
    "",
    "public class BikeView {",
    "",
    "    static final String ALPINE_REGION = \"ALP\";",
    "",
    "    public static BikeView from(BikeRow row, ViewDetails details) {",
    "        return BikeView.builder()",
    "            .accessoryLabels(details.includesAccessories()",
    "                ? List.copyOf(row.accessoryLabels())",
    "                : List.of())",
    "            .build();",
    "    }",
    "",
    "    record ViewDetails(String regionCode) {",
    "        boolean includesAccessories() { return ALPINE_REGION.equals(regionCode); }",
    "    }",
    "}",
  ];
  const change = { ...THE_ACCESSORIES_CHANGE, [BIKE_VIEW]: view };

  // when
  const accessories = accessoriesOf(THE_BASE, change);

  // then
  const [call] = accessories.fills[0].conditionCalls;
  assert.equal(`${call.displayName} ${call.from}-${call.to}`, "ViewDetails#includesAccessories 16-16");
  assert.deepEqual(call.declaredInTheFile, [{ line: 5, text: "    static final String ALPINE_REGION = \"ALP\";" }]);
});

test("should show the declaration of a local the condition of a caller reads, and the constant with its literal that the declaration reads", () => {
  // given
  const change = THE_ACCESSORIES_CHANGE;

  // when
  const accessories = accessoriesOf(THE_BASE, change);

  // then
  const [read] = accessories.callers[0].readPlaces;
  assert.equal(read.line, 9);
  assert.deepEqual(read.declaredAbove, [
    { line: 1, text: "const ALPINE_REGION = \"ALP\";" },
    { line: 4, text: "  const isAlpine = useStationRegion() === ALPINE_REGION;" },
  ]);
});

test("should show at most 4 declarations for 1 read line, those the line reads itself first", () => {
  // given
  const fileLines = [
    "const CARGO = \"C\";",
    "const first = 1;",
    "const second = 2;",
    "const third = 3;",
    "const fourth = 4;",
    "const fifth = CARGO;",
    "const shown = first + second + third + fourth + fifth > 9;",
  ];

  const references = referencesOfLines("web/src/cargo.ts", fileLines);

  // when
  const declared = findDeclarationsReadByTheLine(references, "web/src/cargo.ts", fileLines, 7, []);

  // then
  assert.equal(declared.length, MAX_DECLARED_LINES);
  assert.deepEqual(declared.map(declaredLine => declaredLine.line), [2, 3, 4, 5]);
});

test("should write the condition call and the declarations above under the labels the judge body names", () => {
  // given
  const boundary = {
    kind: "GraphQL field", application: "fleet-api", displayName: "fleet-api:Bike#accessoryLabels", name: "accessoryLabels",
    enclosingType: { displayName: "fleet-api:Bike", name: "Bike", path: SCHEMA, line: 5 }, path: SCHEMA, line: 7, to: 7, changeKind: "CREATED",
    lines: [{ line: 7, text: "  accessoryLabels: [String!]!" }], sameNameOnOtherTypes: [], notSearched: "", stopped: [], abstractionIds: [],
    fills: [{ displayName: "BikeView#from", path: BIKE_VIEW, from: 8, to: 8, lines: [{ line: 8, text: "            .accessoryLabels(includesAccessories(row) ? row.accessoryLabels() : List.of())" }],
      conditionCalls: [{ displayName: "BikeView#includesAccessories", path: BIKE_VIEW, from: 13, to: 13, lines: [{ line: 13, text: "    static boolean includesAccessories(BikeRow row) { return ALPINE_REGION.equals(row.regionCode()); }" }],
        declaredInTheFile: [{ line: 5, text: "    static final String ALPINE_REGION = \"ALP\";" }] }] }],
    callers: [{ application: "rider-web", reached: [], readPlaces: [{ path: BIKE_CARD, line: 9, text: "  const labels = isAlpine ? bike.accessoryLabels : [];", displayName: "BikeCard", decision: true,
      lines: [{ line: 9, text: "  const labels = isAlpine ? bike.accessoryLabels : [];" }], declaredAbove: [{ line: 4, text: "  const isAlpine = useStationRegion() === ALPINE_REGION;" }] }] }],
  };
  const [call] = buildEntryBoundaryCodeUnderReview({ entryBoundaries: [boundary] }, { keeps: () => true, firstNumber: 1 }).judgeCalls;

  // when
  const blocks = formatEntryBoundaryText(call).split("\n\n");

  // then
  assert.ok(blocks.includes(`Condition call: \`BikeView#includesAccessories\` · ${BIKE_VIEW}:13\n\`\`\`\n13:     static boolean includesAccessories(BikeRow row) { return ALPINE_REGION.equals(row.regionCode()); }\n\`\`\`\nDeclared in the file: ${BIKE_VIEW}\n\`\`\`\n5:     static final String ALPINE_REGION = "ALP";\n\`\`\``));
  assert.ok(blocks.includes(`Read: \`BikeCard\` · ${BIKE_CARD}:9 · decision\n\`\`\`\n9:   const labels = isAlpine ? bike.accessoryLabels : [];\n\`\`\`\nDeclared above: ${BIKE_CARD}\n\`\`\`\n4:   const isAlpine = useStationRegion() === ALPINE_REGION;\n\`\`\``));
  assert.equal(MAX_CONDITION_CALLS, 3);
});
