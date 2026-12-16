import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");
const designScripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { listWhatTheShapeShows, readShapeModel } = await import(path.join(scripts, "code/inputs/shape/ShapeModel.mjs"));
const { ShapeAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/shape/ShapeAbstractions.mjs"));
const { ReviewFilter } = await import(path.join(scripts, "review/prepare/selection/ReviewFilter.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { buildScope, formatScopeLine } = await import(path.join(scripts, "review/render/sections/ScopeLine.mjs"));
const { findDesignModelFormProblems, findUnknownDesignModelKeys } = await import(path.join(designScripts, "model/DesignModelForm.mjs"));

const PARCEL_REPOSITORY = "src/main/java/org/shop/parcels/ParcelRepositoryUsingJdbc.java";

const PARCEL_STATUS = "src/main/java/org/shop/parcels/ParcelStatus.java";

const WAITING_PARCELS_QUERY = "select id from parcels\nwhere handed_over_at is null";

const PARCEL_REPOSITORY_IN_THE_TREE = [
  "package org.shop.parcels;",
  "",
  "public class ParcelRepositoryUsingJdbc {",
  "    private static final String PARCEL_IDS_SQL = \"\"\"",
  "        select id from parcels",
  "        where weight_in_grams > 0",
  "        \"\"\";",
  "}",
  "",
].join("\n");

const createParcelShape = fields => readShapeModel({
  version: 1,
  classes: [{
    file: PARCEL_REPOSITORY, name: "ParcelRepositoryUsingJdbc",
    fields: [...fields, { name: "storeClock", type: "Clock" }],
    methods: [{ name: "findWaitingParcelIds", returns: "List<UUID>", uses: ["createStatement"], body: "List<UUID> parcelIds = createStatement(PARCEL_IDS_SQL).list();\nreturn parcelIds;" }],
  }, {
    file: PARCEL_STATUS, kindWord: "enum", name: "ParcelStatus", fields: [{ name: "HANDED_OVER" }], methods: [],
  }],
});

const createShopRepository = (textByPath = {}) => {
  const repository = createTemporaryFolder("shape-parcels-");
  for (const [filePath, text] of Object.entries(textByPath)) {
    fs.mkdirSync(path.join(repository, path.dirname(filePath)), { recursive: true });
    fs.writeFileSync(path.join(repository, filePath), text);
  }
  return repository;
};

const prepareTheShapeRun = (shapeModel, repository = createShopRepository()) => {
  const reviewAbstractions = new ShapeAbstractions(shapeModel, repository, "parcels.json").buildReviewAbstractions();
  return new PrepareStep(reviewAbstractions, { filter: ReviewFilter.createForAShapeRun({}, listWhatTheShapeShows(shapeModel)), ioCachedRules: null }).run();
};

const findCodeUnderReview = (prepared, judgeType, namePart) => prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.judgeType === judgeType && codeUnderReview.displayName.includes(namePart));

const readSectionLines = (codeUnderReview, sectionName) => (codeUnderReview.slice.sections.find(section => section.section === sectionName) || { lines: [] }).lines;

test("should show the text of the query to the variable judge when the shape model holds its value", () => {
  const prepared = prepareTheShapeRun(createParcelShape([{ name: "PARCEL_IDS_SQL", type: "String", value: WAITING_PARCELS_QUERY }]));

  const fields = findCodeUnderReview(prepared, "judge-simplicity-variable", "PARCEL_IDS_SQL");

  assert.deepEqual(readSectionLines(fields, "shapeOwnConstantValues"), [`${PARCEL_REPOSITORY}:2: PARCEL_IDS_SQL: String = select id from parcels where handed_over_at is null`]);
});

test("should show the text of the query to the method judge and on the variable of the body when the body names its constant", () => {
  const prepared = prepareTheShapeRun(createParcelShape([{ name: "PARCEL_IDS_SQL", type: "String", value: WAITING_PARCELS_QUERY }]));

  const method = findCodeUnderReview(prepared, "judge-simplicity-method", "findWaitingParcelIds");
  const parcelIds = findCodeUnderReview(prepared, "judge-simplicity-variable", "parcelIds");

  assert.match(readSectionLines(method, "shapeOwnConstantValues").join("\n"), /where handed_over_at is null/);
  assert.match(readSectionLines(parcelIds, "shapeOwnConstantValues").join("\n"), /where handed_over_at is null/);
});

test("should show the query of the repository when the shape renames its constant", () => {
  const repository = createShopRepository({ [PARCEL_REPOSITORY]: PARCEL_REPOSITORY_IN_THE_TREE });

  const prepared = prepareTheShapeRun(createParcelShape([{ name: "HEAVY_PARCEL_IDS_SQL", type: "String", oldName: "PARCEL_IDS_SQL" }]), repository);

  const fields = findCodeUnderReview(prepared, "judge-simplicity-variable", "HEAVY_PARCEL_IDS_SQL");
  assert.match(readSectionLines(fields, "shapeOwnConstantValues").join("\n"), /where weight_in_grams > 0/);
});

test("should leave the constant out of the variable judge and name it when nobody holds its value", () => {
  const prepared = prepareTheShapeRun(createParcelShape([{ name: "PARCEL_IDS_SQL", type: "String" }]));

  const method = findCodeUnderReview(prepared, "judge-simplicity-method", "findWaitingParcelIds");

  assert.equal(findCodeUnderReview(prepared, "judge-simplicity-variable", "PARCEL_IDS_SQL"), undefined);
  assert.deepEqual(prepared.buildPreparedFields().constantsWithNoValue, { count: 1, names: ["ParcelRepositoryUsingJdbc#PARCEL_IDS_SQL"] });
  assert.deepEqual(readSectionLines(method, "shapeConstantsWithNoValue"), [`${PARCEL_REPOSITORY}:2: PARCEL_IDS_SQL: String`]);
  assert.match(formatScopeLine(buildScope(prepared.buildPreparedFields(), null, null)), /constants with no value left out: 1 \(ParcelRepositoryUsingJdbc#PARCEL_IDS_SQL\)/);
});

test("should keep judging the name of an enum value and of a field that is no constant", () => {
  const prepared = prepareTheShapeRun(createParcelShape([{ name: "PARCEL_IDS_SQL", type: "String" }]));

  assert.ok(findCodeUnderReview(prepared, "judge-simplicity-variable", "HANDED_OVER"));
  assert.ok(findCodeUnderReview(prepared, "judge-simplicity-variable", "storeClock"));
});

test("should know the value of a field as a key of the design model", () => {
  const designModel = { version: 1, classes: [{ name: "ParcelRepositoryUsingJdbc", fields: [{ name: "PARCEL_IDS_SQL", type: "String", value: WAITING_PARCELS_QUERY }] }] };

  assert.deepEqual(findUnknownDesignModelKeys(designModel), []);
  assert.deepEqual(findDesignModelFormProblems(designModel), []);
});

const prepareTheConstants = ({ filePath, className, kindWord, names, lines }) => {
  const fields = [...names.map(name => ({ name })), { name: "storeClock", type: "Clock" }];
  const shapeModel = readShapeModel({ version: 1, classes: [{ file: filePath, name: className, kindWord, fields, methods: [] }] });
  return prepareTheShapeRun(shapeModel, createShopRepository({ [filePath]: `${lines.join("\n")}\n` }));
};

const readShownValues = (prepared, name) => readSectionLines(findCodeUnderReview(prepared, "judge-simplicity-variable", name), "shapeOwnConstantValues").map(line => line.slice(line.indexOf(" = ") + " = ".length));

const FORMS_WITH_A_VALUE = [
  { form: "members of a TypeScript object", filePath: "src/parcelKeys.ts", className: "ParcelKeys", kindWord: "const", names: ["PARCEL_KEY", "ROUTE_LIMITS", "CARRIER_KEY"], lines: ["export const ParcelKeys = {", "  PARCEL_KEY: 'parcel=id',", "  ROUTE_LIMITS: {", "    stops: 12,", "  },", "  CARRIER_KEY: carrierKey,", "};"], values: ["'parcel=id'", "{ stops: 12, }", "carrierKey"] },
  { form: "Kotlin by lazy", filePath: "src/ParcelLimits.kt", className: "ParcelLimits", kindWord: "object", names: ["HEAVY_PARCEL", "LIGHT_PARCEL"], lines: ["object ParcelLimits {", "    val HEAVY_PARCEL: Int by lazy { 30 }", "    val LIGHT_PARCEL by lazy {", "        readLimit()", "    }", "}"], values: ["lazy { 30 }", "lazy { readLimit() }"] },
  { form: "Go iota", filePath: "src/parcel.go", className: "parcel", kindWord: "struct", names: ["STATUS_NEW", "STATUS_SENT"], lines: ["const (", "\tSTATUS_NEW = iota", "\tSTATUS_SENT // on its way", ")"], values: ["iota", "iota (repeated from STATUS_NEW)"] },
  { form: "C# properties", filePath: "src/ParcelLimits.cs", className: "ParcelLimits", kindWord: "class", names: ["HEAVY_PARCEL", "LIGHT_PARCEL"], lines: ["class ParcelLimits {", "  public static int HEAVY_PARCEL { get; } = 30;", "  public static int LIGHT_PARCEL => 2;", "}"], values: ["30", "2"] },
];

for (const { form, names, values, ...declared } of FORMS_WITH_A_VALUE) {
  test(`should show the value of the constants to the variable judge when the repository declares them as ${form}`, () => {
    const prepared = prepareTheConstants({ ...declared, names });

    assert.deepEqual(readShownValues(prepared, names[0]), values);
    assert.equal(prepared.buildPreparedFields().constantsWithNoValue, undefined);
  });
}

const FORMS_NOT_READ = [
  { form: "a typed member of a TypeScript interface", filePath: "src/parcelQueries.ts", className: "ParcelQueries", kindWord: "interface", lines: ["interface ParcelQueries {", "  PARCEL_SQL: string;", "}"] },
  { form: "a C# property with a getter body", filePath: "src/ParcelQueries.cs", className: "ParcelQueries", kindWord: "class", lines: ["class ParcelQueries {", "  public static string PARCEL_SQL { get { return ReadQuery(); } }", "}"] },
];

for (const { form, ...declared } of FORMS_NOT_READ) {
  test(`should say that the value could not be read, and not that it is missing, when the repository holds ${form}`, () => {
    const prepared = prepareTheConstants({ ...declared, names: ["PARCEL_SQL"] });

    const preparedFields = prepared.buildPreparedFields();
    assert.equal(findCodeUnderReview(prepared, "judge-simplicity-variable", "PARCEL_SQL"), undefined);
    assert.equal(preparedFields.constantsWithNoValue, undefined);
    assert.deepEqual(preparedFields.constantsNotRead, { count: 1, names: ["ParcelQueries#PARCEL_SQL"] });
    assert.match(formatScopeLine(buildScope(preparedFields, null, null)), /constants whose value was not read left out: 1 \(ParcelQueries#PARCEL_SQL\)/);
  });
}

test("should list the constant under the constants not read for the method judge when the repository declares it and its value was not read", () => {
  const repository = createShopRepository({ [PARCEL_REPOSITORY]: "class ParcelRepositoryUsingJdbc {\n  ParcelRepositoryUsingJdbc() { load(PARCEL_IDS_SQL); }\n}\n" });

  const prepared = prepareTheShapeRun(createParcelShape([{ name: "PARCEL_IDS_SQL", type: "String" }]), repository);

  const method = findCodeUnderReview(prepared, "judge-simplicity-method", "findWaitingParcelIds");
  assert.deepEqual(readSectionLines(method, "shapeConstantsNotRead"), [`${PARCEL_REPOSITORY}:2: PARCEL_IDS_SQL: String`]);
  assert.deepEqual(readSectionLines(method, "shapeConstantsWithNoValue"), []);
});
