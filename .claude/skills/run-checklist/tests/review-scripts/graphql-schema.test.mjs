import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WalkedExtract, extractedChange, abstractionsOf, removeScratchRepositories } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { readApplicationName, readDeclaredAbstractions, findDeployableRoots, findNamedPlaces } = await import(path.join(scripts, "code/index.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));

const TIMETABLE_SCHEMA = "services/timetable/src/main/resources/graphql/schema.graphqls";
const TICKETING_SCHEMA = "services/ticketing/src/main/resources/graphql/schema.graphqls";
const HARBOUR_SCHEMA = "services/harbour/src/main/resources/graphql/schema.graphqls";

const BUILD_FILES = {
  "services/timetable/build.gradle": ["plugins { id 'java' }"],
  "services/ticketing/build.gradle": ["plugins { id 'java' }"],
  "services/harbour/build.gradle": ["plugins { id 'java' }"],
  ".gitignore": ["build/", "supergraph.graphql"],
};

const TIMETABLE_BEFORE = [
  "type Query {",
  "  sailing(id: ID!): Sailing",
  "}",
  "",
  "type Sailing @key(fields: \"id\") {",
  "  id: ID!",
  "  departsAt: String!",
  "}",
];

const TIMETABLE_AFTER = [
  "type Query {",
  "  sailing(id: ID!): Sailing",
  "}",
  "",
  "type Sailing @key(fields: \"id\") {",
  "  id: ID!",
  "  departsAt: String!",
  "  \"\"\"",
  "  The berth the ferry leaves from { as painted on the quay }.",
  "  \"\"\"",
  "  berth: String",
  "}",
];

const TICKETING_BEFORE = [
  "type Query {",
  "  fareOf(sailingId: ID!): Money",
  "}",
  "",
  "extend type Sailing @key(fields: \"id\") {",
  "  id: ID! @external",
  "  fare: Money",
  "  seatsLeft: Int",
  "}",
  "",
  "type Money {",
  "  amount: Float!",
  "}",
];

const TICKETING_AFTER = [
  "type Query {",
  "  fareOf(sailingId: ID!): Money",
  "  # Seats summed over every deck.",
  "  seatsLeftOn(",
  "    sailingId: ID!",
  "    deck: Int = 1",
  "  ): Int!",
  "}",
  "",
  "extend type Sailing @key(fields: \"id\") {",
  "  id: ID! @external",
  "  fare: Money",
  "  boardingClosed: Boolean!",
  "}",
  "",
  "type Money {",
  "  amount: Float!",
  "}",
];

const HARBOUR_CREATED = [
  "type Query {",
  "  mooringBerths: [Berth!]!",
  "}",
  "",
  "type Berth {",
  "  number: Int!",
  "  side: QuaySide!",
  "}",
  "",
  "enum QuaySide {",
  "  NORTH",
  "  SOUTH",
  "}",
];

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const foldersToRemove = [];

test.after(() => {
  removeScratchRepositories();
  for (const folder of foldersToRemove) fs.rmSync(folder, { recursive: true, force: true });
});

const repositoryOf = () => {
  const repository = createTemporaryFolder("laminar-graphql-");
  foldersToRemove.push(repository);
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, { ...BUILD_FILES, [TIMETABLE_SCHEMA]: TIMETABLE_BEFORE, [TICKETING_SCHEMA]: TICKETING_BEFORE });
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, { [TIMETABLE_SCHEMA]: TIMETABLE_AFTER, [TICKETING_SCHEMA]: TICKETING_AFTER, [HARBOUR_SCHEMA]: HARBOUR_CREATED });
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  writeAll(repository, {
    "supergraph.graphql": [...TIMETABLE_AFTER, ...TICKETING_AFTER],
    "services/ticketing/build/resources/schema.graphqls": TICKETING_AFTER,
  });
  return repository;
};

const reviewOf = () => {
  const repository = repositoryOf();
  const runFolder = createTemporaryFolder("laminar-graphql-run-");
  foldersToRemove.push(runFolder);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const extracted = step.writeTo(runFolder, step.run());
  const prepared = new PrepareStep(extracted).run();
  prepared.writeTo(runFolder);
  return { repository, runFolder, step, prepared };
};

const treeAbstractionsOf = review => review.step.tree.listEveryAbstraction()
  .filter(abstraction => abstraction.scale === "CLASS" || abstraction.scale === "METHOD" || abstraction.scale === "VARIABLE")
  .map(abstraction => `${abstraction.scale} ${abstraction.displayName} · ${abstraction.changeKind}`);

const abstractionAt = (review, displayName) => review.step.tree.listEveryAbstraction().find(abstraction => abstraction.displayName === displayName);

test("should read each type of a schema as a class, each field and each enum value as its member and a field that takes arguments as its method, and skip descriptions, arguments on their own lines and blocks that declare no type", () => {
  // given
  const schema = [
    "schema { query: Query }",
    "directive @audited(",
    "  reason: String",
    ") on FIELD_DEFINITION",
    "\"\"\"",
    "type NotAType { inside: Description }",
    "\"\"\"",
    "type Query {",
    "  \"The sailings of 1 day.\"",
    "  sailings(",
    "    day: String!",
    "    limit: Int = 10",
    "  ): [Sailing!]!",
    "}",
    "input SailingFilter {",
    "  harbour: String",
    "}",
    "enum Deck {",
    "  LOWER",
    "  UPPER @deprecated(reason: \"closed\")",
    "}",
    "union Vessel = Ferry | Barge",
    "scalar Knots",
    "extend type Sailing {",
    "  # the minutes late",
    "  delay: Int",
    "}",
  ];

  // when
  const driver = findDriver("services/timetable/schema.graphqls");
  const heads = driver.findDeclarationHeads(schema).map(({ line }) => {
    const read = driver.readDeclaration(schema[line - 1]);
    return `${line} ${read.scale} ${read.name}`;
  });

  // then
  assert.deepEqual(heads, [
    "8 CLASS Query", "10 METHOD sailings",
    "15 CLASS SailingFilter", "16 VARIABLE harbour",
    "18 CLASS Deck", "19 VARIABLE LOWER", "20 VARIABLE UPPER",
    "22 CLASS Vessel", "23 CLASS Knots",
    "24 CLASS Sailing", "26 VARIABLE delay",
  ]);
});

test("should name each changed type by its service and each changed field by its type, and mark the block that extends another service's type", () => {
  // given
  const review = reviewOf();

  // when
  const abstractions = treeAbstractionsOf(review);

  // then
  assert.deepEqual(abstractions.filter(line => !line.includes("harbour")), [
    "CLASS ticketing:Query · BOUNDARY_CHANGED",
    "METHOD ticketing:Query#seatsLeftOn · CREATED",
    "CLASS ticketing:Sailing (extended) · BOUNDARY_CHANGED",
    "VARIABLE ticketing:Sailing (extended)#boardingClosed · CREATED",
    "CLASS timetable:Sailing · BOUNDARY_CHANGED",
    "VARIABLE timetable:Sailing#berth · CREATED",
  ]);
});

test("should read every type of a schema file the change creates as created, with the fields of each type as 1 item", () => {
  // given
  const review = reviewOf();

  // when
  const abstractions = treeAbstractionsOf(review);

  // then
  assert.deepEqual(abstractions.filter(line => line.includes("harbour")), [
    "CLASS harbour:Query · CREATED",
    "VARIABLE harbour:Query#mooringBerths · CREATED",
    "CLASS harbour:Berth · CREATED",
    "VARIABLE harbour:Berth#number, side · CREATED",
    "CLASS harbour:QuaySide · CREATED",
    "VARIABLE harbour:QuaySide#NORTH, SOUTH · CREATED",
  ]);
});

test("should keep the service and the extended mark on the head line of the class judge's input", () => {
  // given
  const review = reviewOf();
  const classCodeUnderReview = review.prepared.codeUnderReview.find(codeUnderReview => codeUnderReview.displayName === "ticketing:Sailing (extended)" && codeUnderReview.judgeType === "judge-simplicity-class");

  // when
  const input = fs.readFileSync(path.join(review.runFolder, "code-under-review", `${classCodeUnderReview.id}-judge-simplicity-class.md`), "utf8");

  // then
  assert.equal(input.split("\n")[0], `### ${classCodeUnderReview.id} · class \`ticketing:Sailing (extended)\``);
});

test("should name a type and each of its fields in a schema outside the change by its service, so a place in another service never reads as the type of this one", () => {
  // given
  const review = reviewOf();

  // when
  const places = findNamedPlaces(review.step.codeGraphOf(), TICKETING_SCHEMA, readApplicationName(TICKETING_SCHEMA, findDeployableRoots(review.repository))).map(place => `${place.from} ${place.displayName}`);

  // then
  assert.deepEqual(places, [
    "1 ticketing:Query", "2 ticketing:Query#fareOf", "4 ticketing:Query#seatsLeftOn",
    "10 ticketing:Sailing (extended)", "11 ticketing:Sailing (extended)#id", "12 ticketing:Sailing (extended)#fare", "13 ticketing:Sailing (extended)#boardingClosed",
    "16 ticketing:Money", "17 ticketing:Money#amount",
  ]);
});

test("should count a hash comment in a schema as a comment of the field below it and a description as part of the schema", () => {
  // given
  const review = reviewOf();

  // when
  const comments = ["timetable:Sailing", "ticketing:Query", "ticketing:Query#seatsLeftOn"]
    .flatMap(displayName => abstractionAt(review, displayName).comments.map(comment => `${displayName}: ${comment.text}`));

  // then
  assert.deepEqual(comments, ["ticketing:Query#seatsLeftOn: Seats summed over every deck."]);
});

test("should read no schema that the git index does not hold, neither a generated supergraph nor a copy under a build folder", () => {
  // given
  const review = reviewOf();

  // when
  const scannedPaths = [...new Set(readDeclaredAbstractions(review.step.walks.codeGraph, filePath => review.step.repositoryText.readFileLines(filePath)).map(declaration => declaration.path))].sort();

  // then
  assert.deepEqual(scannedPaths, [HARBOUR_SCHEMA, TICKETING_SCHEMA, TIMETABLE_SCHEMA]);
});

test("should give no field of a schema its own abstraction when the change only removes it, and still mark its type as changed at the boundary", () => {
  // given
  const review = reviewOf();

  // when
  const extended = abstractionAt(review, "ticketing:Sailing (extended)");

  // then
  assert.deepEqual(extended.children.map(child => child.name), ["boardingClosed"]);
  assert.equal(extended.changeKind, "BOUNDARY_CHANGED");
});

test("should find the type of a changed field from the lines a patch shows above it, and name it without a service when no repository is given", () => {
  // given
  const repository = repositoryOf();
  const patchFile = path.join(repository, "..", `${path.basename(repository)}.diff`);
  fs.writeFileSync(patchFile, execFileSync("git", ["diff", "main...change", "--", TICKETING_SCHEMA], { cwd: repository, encoding: "utf8" }));
  foldersToRemove.push(patchFile);

  // when
  const step = new WalkedExtract(ChangeReader.createFromPatch(patchFile, null, []));
  step.run();

  // then
  assert.deepEqual(treeAbstractionsOf({ step }), [
    "CLASS Query · BOUNDARY_CHANGED",
    "METHOD Query#seatsLeftOn · CREATED",
    "CLASS Sailing (extended) · BOUNDARY_CHANGED",
    "VARIABLE Sailing (extended)#boardingClosed · CREATED",
  ]);
});

test("should give a field that takes arguments over several lines the lines up to its closing parenthesis and no more", () => {
  // given
  const review = reviewOf();

  // when
  const seatsLeftOn = abstractionAt(review, "ticketing:Query#seatsLeftOn");

  // then
  assert.deepEqual(seatsLeftOn.lines, { from: 4, to: 7 });
});

test("should judge a schema field that takes arguments by its head alone and its comment by the comment judge, with no unnamed part check, no prevention check, no waste check and no test plan", () => {
  // given
  const review = reviewOf();

  // when
  const judged = review.prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.displayName === "ticketing:Query#seatsLeftOn").map(codeUnderReview => `${codeUnderReview.judgeType} ${codeUnderReview.checks.map(check => check.id).join(",")}`);
  const testPlans = review.prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.judgeType === "judge-correctness-test-plan");

  // then
  assert.deepEqual(judged, ["judge-simplicity-method S2", "judge-simplicity-comment S2,S5"]);
  assert.deepEqual(testPlans, []);
});

const CATALOGUE_SCHEMA = "services/catalogue/src/main/resources/graphql/schema.graphqls";
const STOCK_SCHEMA = "services/catalogue/src/main/resources/graphql/stock.graphqls";

const catalogueSchema = productFields => [
  "scalar Date",
  "scalar Money",
  "",
  "type Query {",
  "  product(id: ID!): Product",
  "  harbours: [Harbour!]!",
  "}",
  "",
  "type Mutation {",
  "  renameHarbour(id: ID!, name: String!): Harbour",
  "}",
  "",
  "type Harbour {",
  "  id: ID!",
  "  name: String!",
  "}",
  "",
  "type Product {",
  "  id: ID!",
  ...productFields,
  "}",
  "",
  "type ProductPrice {",
  "  amount: Money!",
  "  validFrom: Date",
  "}",
];

const stockSchema = [
  "input StockInput {",
  "  warehouse: String!",
  "}",
];

test("should give a schema type the heads of the types its fields use and none of the unrelated types at the top of the file", () => {
  // given
  const base = { [CATALOGUE_SCHEMA]: catalogueSchema([]), "services/catalogue/build.gradle": ["plugins { id 'java' }"] };
  const change = {
    [CATALOGUE_SCHEMA]: catalogueSchema(["  price: ProductPrice", "  inStock(input: StockInput!): Boolean"]),
    [STOCK_SCHEMA]: stockSchema,
  };

  // when
  const product = abstractionsOf(extractedChange(base, change), CATALOGUE_SCHEMA).find(abstraction => abstraction.scale === "CLASS" && abstraction.name === "Product");

  // then
  assert.deepEqual(product.slice.sections.find(section => section.section === "typeHeads").lines, [
    "24: type ProductPrice {",
    "25: amount: Money!",
    "26: validFrom: Date",
    `${STOCK_SCHEMA}:1: input StockInput {`,
    `${STOCK_SCHEMA}:2: warehouse: String!`,
  ]);
});
