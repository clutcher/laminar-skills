import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { restatesItsType } = await import(path.join(scripts, "code/extract/abstractions/variable/generic/fields/FieldItems.mjs"));
const { MAX_DECLARED_LINES } = await import(path.join(scripts, "review/prepare/abstractions/walks/entryBoundaries/ConditionReading.mjs"));
const { buildEntryBoundaryCodeUnderReview } = await import(path.join(scripts, "review/prepare/relations/EntryBoundaryCodeUnderReview.mjs"));
const { formatEntryBoundaryText } = await import(path.join(scripts, "review/prepare/relations/EntryBoundaryText.mjs"));

const runFolders = [];

test.after(() => {
  removeScratchRepositories();
  for (const runFolder of runFolders) fs.rmSync(runFolder, { recursive: true, force: true });
});

const SCHEMA = "nursery-api/src/main/resources/graphql/nursery.graphqls";
const WEB = "nursery-api/src/main/java/org/nursery/web";
const SEEDLING_FIELDS = `${WEB}/SeedlingFields.java`;
const PLOT_FIELDS = `${WEB}/PlotFields.java`;
const NURSERY_CONSTANTS = "nursery-api/src/main/java/org/nursery/plot/NurseryConstants.java";
const PLOT_QUERY = "grower-web/src/plot/plotQuery.graphql";
const PLOT_CARD = "grower-web/src/plot/PlotCard.tsx";
const GROWER_CONSTANTS = "grower-web/src/shared/constants.ts";

const NURSERY_BUILD = { "nursery-api/build.gradle": ["plugins { id 'java' }"] };
const GROWER_BUILD = { "grower-web/package.json": ["{ \"name\": \"grower-web\" }"] };

const schemaOf = ({ plotFields = [], types = [] }) => [
  "type Query {",
  "  plot(id: ID!): Plot",
  "}",
  "",
  "type Plot {",
  "  id: ID!",
  "  soilType: String!",
  ...plotFields,
  "}",
  ...types,
];

const THE_SEEDLING_TYPE = ["", "type Seedling {", "  qty: Float!", "  tray: String!", "  soilType: String!", "}"];

const javaIn = (packageName, imports, lines) => [`package org.nursery.${packageName};`, "", ...imports, "", ...lines];

const SEEDLING_FIELDS_JAVA = javaIn("web", ["import org.nursery.plot.SeedlingRow;"], [
  "@Controller",
  "public class SeedlingFields {",
  "",
  "    @SchemaMapping(typeName = \"Seedling\", field = \"qty\")",
  "    public int getTrayCount(SeedlingRow seedlingRow) {",
  "        return seedlingRow.trayCount();",
  "    }",
  "",
  "    @SchemaMapping(typeName = \"Seedling\", field = \"tray\")",
  "    public String getPropagationTray(SeedlingRow seedlingRow) {",
  "        return seedlingRow.propagationTrayCode();",
  "    }",
  "}",
]);

const plotFieldsJava = methods => javaIn("web", ["import org.nursery.plot.NurseryConstants;", "import org.nursery.plot.Plot;"], [
  "@Controller",
  "public class PlotFields {",
  "",
  ...methods,
  "}",
]);

const THE_SOWING_ROWS_RESOLVER = [
  "    @SchemaMapping(typeName = \"Plot\", field = \"sowingRows\")",
  "    public List<SowingRow> getSowingRows(Plot plot) {",
  "        return sowingRowRepository.getSowingRows(plot.id());",
  "    }",
];

const THE_FROST_COVERS_RESOLVER = [
  "    public List<String> frostCovers(Plot plot) {",
  "        if (plot.climateZone() != NurseryConstants.FROST_COVER_ZONE) {",
  "            return List.of();",
  "        }",
  "        return plot.coverLabels();",
  "    }",
];

const NURSERY_CONSTANTS_JAVA = javaIn("plot", [], [
  "public final class NurseryConstants {",
  "",
  "    public static final ClimateZone FROST_COVER_ZONE = ClimateZone.UPLAND;",
  "    public static final int SOWING_HOUR = 7;",
  "}",
]);

const SOWING_ROW_TYPE = ["", "type SowingRow {", "  seedsSown: Int!", "  sownOn: String!", "}"];

const plotQueryOf = fields => ["query PlotCard($id: ID!) {", "  plot(id: $id) {", "    soilType", ...fields.map(field => `    ${field}`), "  }", "}"];

const plotCardOf = lines => [
  "import { UPLAND_ZONE } from \"../shared/constants\";",
  "",
  "export function PlotCard({ plot }) {",
  ...lines,
  "}",
];

const GROWER_CONSTANTS_TS = ["export const UPLAND_ZONE = \"UPLAND\";", "export const SUPPORT_EMAIL = \"help@example.org\";"];

const extractedOf = (base, change) => {
  const { repository } = scratchChange(base, change);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const tree = step.run();
  return { step, tree, repository };
};

const abstractionNamed = (tree, displayName) => tree.listEveryAbstraction().find(abstraction => abstraction.path === SCHEMA && abstraction.displayName === displayName) || null;

const sectionOf = (abstraction, sectionName) => (abstraction.slice.sections.find(section => section.section === sectionName) || { lines: [] }).lines;

const preparedTextsOf = (base, change) => {
  const { step, tree } = extractedOf(base, change);
  const runFolder = createTemporaryFolder("laminar-field-readings-run-");
  runFolders.push(runFolder);
  const prepared = new PrepareStep(step.writeTo(runFolder, tree)).run();
  prepared.writeTo(runFolder);
  return prepared.codeUnderReview.map(codeUnderReview => ({ codeUnderReview, text: fs.readFileSync(path.join(runFolder, "code-under-review", `${codeUnderReview.id}-${codeUnderReview.judgeType}.md`), "utf8") }));
};

const THE_SEEDLING_BASE = { ...NURSERY_BUILD, [SCHEMA]: schemaOf({}) };

const THE_SEEDLING_CHANGE = { [SCHEMA]: schemaOf({ types: THE_SEEDLING_TYPE }), [SEEDLING_FIELDS]: SEEDLING_FIELDS_JAVA };

const THE_SOWING_BASE = {
  ...NURSERY_BUILD, ...GROWER_BUILD,
  [SCHEMA]: schemaOf({}),
  [PLOT_FIELDS]: plotFieldsJava([]),
  [PLOT_QUERY]: plotQueryOf([]),
  [PLOT_CARD]: plotCardOf(["  return <h2>{plot.soilType}</h2>;"]),
  [GROWER_CONSTANTS]: GROWER_CONSTANTS_TS,
  [NURSERY_CONSTANTS]: NURSERY_CONSTANTS_JAVA,
};

const sowingChangeWith = cardLines => ({
  [SCHEMA]: schemaOf({ plotFields: ["  sowingRows: [SowingRow!]!"], types: SOWING_ROW_TYPE }),
  [PLOT_FIELDS]: plotFieldsJava(THE_SOWING_ROWS_RESOLVER),
  [PLOT_QUERY]: plotQueryOf(["sowingRows { seedsSown sownOn }"]),
  [PLOT_CARD]: plotCardOf(cardLines),
});

const THE_FROST_COVERS_CHANGE = {
  [SCHEMA]: schemaOf({ plotFields: ["  frostCovers: [String!]!"] }),
  [PLOT_FIELDS]: plotFieldsJava(THE_FROST_COVERS_RESOLVER),
  [PLOT_QUERY]: plotQueryOf(["frostCovers"]),
  [PLOT_CARD]: plotCardOf([
    "  const shownCovers = plot.climateZone === UPLAND_ZONE ? plot.frostCovers : [];",
    "  return <ul>{shownCovers.map(cover => <li key={cover}>{cover}</li>)}</ul>;",
  ]),
};

test("should read no schema field as a field that restates its type, so every changed schema field is judged by its name", () => {
  // given
  const fields = [
    { name: "sowingRows", text: "  sowingRows: [SowingRow!]!" },
    { name: "sowingRow", text: "  sowingRow: SowingRow" },
    { name: "plannedSowings", text: "  plannedSowings: [SowingRow!]!" },
  ];

  // when
  const restating = fields.map(field => restatesItsType(field, "graphql"));

  // then
  assert.deepEqual(restating, [false, false, false]);
});

test("should show a changed schema field no line of the method that fills it or of a caller that reads it, so its name is judged from the schema alone", () => {
  // given
  const change = sowingChangeWith(["  const plannedSowings = plot.sowingRows;", "  return <p>{plannedSowings.length} rows</p>;"]);

  // when
  const sowingRows = abstractionNamed(extractedOf(THE_SOWING_BASE, change).tree, "nursery-api:Plot#sowingRows");

  // then
  assert.notEqual(sowingRows, null);
  assert.deepEqual(sowingRows.slice.sections.map(section => section.section), ["ownLines", "typeHeads"]);
});

test("should show a schema field item no line of the methods that fill its fields in a repository of 1 application", () => {
  // given
  const change = THE_SEEDLING_CHANGE;

  // when
  const seedling = abstractionNamed(extractedOf(THE_SEEDLING_BASE, change).tree, "nursery-api:Seedling#qty, tray, soilType");

  // then
  const shownPaths = seedling.slice.sections.flatMap(section => section.lines).filter(line => line.includes(SEEDLING_FIELDS));
  assert.deepEqual(shownPaths, []);
});

test("should give a changed schema type the other types that hold a field of the same name, with the lines of each", () => {
  // given
  const change = THE_SEEDLING_CHANGE;

  // when
  const seedling = abstractionNamed(extractedOf(THE_SEEDLING_BASE, change).tree, "nursery-api:Seedling");

  // then
  assert.deepEqual(sectionOf(seedling, "sameName"), [
    "Same name on other types of `soilType`: `Plot`",
    "5: type Plot {",
    "6:   id: ID!",
    "7:   soilType: String!",
    "8: }",
  ]);
});

test("should write the same name on other types to the variable judge and the 2 class judges and never to the prevention judge", () => {
  // given
  const change = THE_SEEDLING_CHANGE;

  // when
  const written = preparedTextsOf(THE_SEEDLING_BASE, change);

  // then
  const holdingSameName = written.filter(({ text }) => text.includes("--- sameName")).map(({ codeUnderReview }) => `${codeUnderReview.judgeType} ${codeUnderReview.displayName}`);
  assert.deepEqual(holdingSameName.sort(), [
    "judge-simplicity-class nursery-api:Seedling",
    "judge-simplicity-class-inner-abstractions nursery-api:Seedling",
    "judge-simplicity-variable nursery-api:Seedling#qty, tray, soilType",
  ]);
});

test("should show the constant a fill condition reads from a constants file it imports, and the constant a caller condition imports", () => {
  // given
  const change = THE_FROST_COVERS_CHANGE;

  // when
  const { step } = extractedOf(THE_SOWING_BASE, change);

  // then
  const frostCovers = step.relations.entryBoundaries.find(boundary => boundary.displayName === "nursery-api:Plot#frostCovers");
  assert.deepEqual(frostCovers.fills[0].declaredInAnotherFile, [
    { path: NURSERY_CONSTANTS, lines: [{ line: 6, text: "    public static final ClimateZone FROST_COVER_ZONE = ClimateZone.UPLAND;" }] },
  ]);
  assert.deepEqual(frostCovers.callers[0].readPlaces[0].declaredInAnotherFile, [
    { path: GROWER_CONSTANTS, lines: [{ line: 1, text: "export const UPLAND_ZONE = \"UPLAND\";" }] },
  ]);
});

test("should follow no import to a file whose name the import line does not name", () => {
  // given
  const change = {
    ...THE_FROST_COVERS_CHANGE,
    [PLOT_CARD]: [
      "import { UPLAND_ZONE } from \"../shared/zones\";",
      "",
      "export function PlotCard({ plot }) {",
      "  const shownCovers = plot.climateZone === UPLAND_ZONE ? plot.frostCovers : [];",
      "  return <ul>{shownCovers.map(cover => <li key={cover}>{cover}</li>)}</ul>;",
      "}",
    ],
  };

  // when
  const { step } = extractedOf(THE_SOWING_BASE, change);

  // then
  const frostCovers = step.relations.entryBoundaries.find(boundary => boundary.displayName === "nursery-api:Plot#frostCovers");
  assert.deepEqual(frostCovers.callers[0].readPlaces[0].declaredInAnotherFile, []);
});

test("should write the constant of another file under its own label below the fill and below the read place", () => {
  // given
  const { step } = extractedOf(THE_SOWING_BASE, THE_FROST_COVERS_CHANGE);
  const [entryBoundaryCodeUnderReview] = buildEntryBoundaryCodeUnderReview({ entryBoundaries: step.relations.entryBoundaries }, { keeps: () => true, firstNumber: 1 }).judgeCalls;

  // when
  const text = formatEntryBoundaryText(entryBoundaryCodeUnderReview);

  // then
  assert.ok(text.includes(`    }\n\`\`\`\nDeclared in another file: ${NURSERY_CONSTANTS}\n\`\`\`\n6:     public static final ClimateZone FROST_COVER_ZONE = ClimateZone.UPLAND;\n\`\`\``));
  assert.ok(text.includes(`Declared in another file: ${GROWER_CONSTANTS}\n\`\`\`\n1: export const UPLAND_ZONE = "UPLAND";\n\`\`\``));
  assert.equal(MAX_DECLARED_LINES, 4);
});
