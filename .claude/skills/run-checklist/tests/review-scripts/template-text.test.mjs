import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WalkedExtract, fileReadingOf } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { readDeclarations } = await import(path.join(scripts, "code/extract/walk/SourceWalk.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));
const { numberFileLines, SourceText } = await import(path.join(scripts, "code/inputs/source/SourceText.mjs"));
const { collectComments } = await import(path.join(scripts, "code/inputs/source/lines/CommentLines.mjs"));

const QUERIES = "lockers/src/parcel/parcelQueries.ts";
const COURIER_COMMENT = "The courier widget is scoped by a depot id, which the browser resolves itself. Only the token comes from the server.";

const queriesWith = ({ parcelFields = [], tokenFields = [] } = {}) => [
  "import { gql } from \"@apollo/client\";",
  "",
  "export const GetParcelDetails = gql(/* GraphQL */ `",
  "  query GetParcelDetails($filter: ParcelFilter!, $lockerInput: LockerInput!) {",
  "    parcels(filter: $filter) {",
  "      parcels {",
  "        id",
  "        description",
  "        size(input: $lockerInput)",
  ...parcelFields,
  "        note(input: $lockerInput) {",
  "          type",
  "          text",
  "        }",
  "        availability(input: $lockerInput) {",
  "          # only the free slots, see https://lockers.example/slots",
  "          slots { free }",
  "        }",
  "      }",
  "    }",
  "  }",
  "`);",
  "",
  `// ${COURIER_COMMENT}`,
  "export const GetCourierToken = gql(/* GraphQL */ `",
  "  query GetCourierToken {",
  "    accessToken(type: COURIER) {",
  "      value",
  ...tokenFields,
  "    }",
  "  }",
  "`);",
];

const WEIGHT_FIELD = "        weight(input: $lockerInput)";
const EXPIRY_FIELD = "      expiresAt";

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositories = [];

const extractedChange = (base, change) => {
  const repository = createTemporaryFolder("laminar-template-text-");
  repositories.push(repository);
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, base);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, change);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  return new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], [])).run();
};

test.after(() => {
  for (const repository of repositories) fs.rmSync(repository, { recursive: true, force: true });
});

const abstractionsOf = (tree, filePath) => tree.listEveryAbstraction().filter(abstraction => abstraction.path === filePath && abstraction.scale !== "MODULE" && abstraction.scale !== "APPLICATION");

const asText = abstraction => `${abstraction.scale} ${abstraction.displayName} ${abstraction.changeKind} ${abstraction.lines.from}-${abstraction.lines.to}`;

test("should give a change inside the query of a named value to that value, with a range that ends at the line that closes the value", () => {
  // given
  const base = { [QUERIES]: queriesWith() };
  const change = { [QUERIES]: queriesWith({ parcelFields: [WEIGHT_FIELD] }) };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(abstractionsOf(tree, QUERIES).map(asText), [
    "CLASS parcelQueries INTERNALS_CHANGED 1-32",
    "VARIABLE parcelQueries#GetParcelDetails BOUNDARY_CHANGED 3-22",
  ]);
});

test("should keep the comment above the next named value out of the value the change touched", () => {
  // given
  const base = { [QUERIES]: queriesWith() };
  const change = { [QUERIES]: queriesWith({ parcelFields: [WEIGHT_FIELD] }) };

  // when
  const tree = extractedChange(base, change);

  // then
  const value = abstractionsOf(tree, QUERIES).find(abstraction => abstraction.name === "GetParcelDetails");
  assert.deepEqual(value.comments.map(comment => comment.text), []);
});

test("should give the comment above a named value to that value when the change touches its query", () => {
  // given
  const base = { [QUERIES]: queriesWith() };
  const change = { [QUERIES]: queriesWith({ tokenFields: [EXPIRY_FIELD] }) };

  // when
  const tree = extractedChange(base, change);

  // then
  const value = abstractionsOf(tree, QUERIES).find(abstraction => abstraction.name === "GetCourierToken");
  assert.equal(asText(value), "VARIABLE parcelQueries#GetCourierToken BOUNDARY_CHANGED 24-31");
  assert.deepEqual(value.comments.map(comment => comment.text), [COURIER_COMMENT]);
});

test("should read no selection inside a query as a declaration, neither in the file under review nor in the search index", () => {
  // given
  const lines = queriesWith();

  // when
  const reading = fileReadingOf(QUERIES, lines);
  const indexed = readDeclarations(SourceText.createForFile(QUERIES, lines, findDriver(QUERIES))).map(found => `${found.line} ${found.scale} ${found.name}`);

  // then
  assert.deepEqual(reading.tags.map(tag => `${tag.line} ${tag.scale} ${tag.name}`), [
    "3 VARIABLE GetParcelDetails",
    "24 VARIABLE GetCourierToken",
  ]);
  assert.deepEqual(reading.tags.map(tag => reading.readSpan(tag)), [{ from: 3, to: 21 }, { from: 24, to: 30 }]);
  assert.deepEqual(indexed, ["3 VARIABLE GetParcelDetails", "24 VARIABLE GetCourierToken"]);
});

test("should read neither a hash line nor an address inside a query as a comment of the code", () => {
  // given
  const lines = queriesWith();

  // when
  const comments = collectComments(numberFileLines(lines), findDriver(QUERIES));

  // then
  assert.deepEqual(comments.map(comment => `${comment.from} ${comment.text}`), [
    "3 GraphQL",
    `23 ${COURIER_COMMENT}`,
    "24 GraphQL",
  ]);
});

const LOCKER_BANK_TS = [
  "export function freeSlotsOf(bank: LockerBank): number {",
  "  return bank.slots.filter(slot => slot.free).length;",
  "}",
  "",
  "// A bank is full when no slot is free, even while a courier holds a slot open.",
  "export function isFull(bank: LockerBank): boolean {",
  "  return freeSlotsOf(bank) === 0;",
  "}",
  "",
  "export class LockerBank {",
  "  slots: Slot[] = [];",
  "",
  "  reserve(size: SlotSize): Slot | undefined {",
  "    return this.slots.find(slot => slot.free && slot.size === size);",
  "  }",
  "",
  "  // Releasing a slot that is already free does nothing.",
  "  release(slot: Slot): void {",
  "    slot.free = true;",
  "  }",
  "}",
];

test("should read a plain function and a class method as before, and end a range at its closing line rather than at the comment above the next declaration", () => {
  // given
  const lines = LOCKER_BANK_TS;

  // when
  const reading = fileReadingOf("lockers/src/bank/lockerBank.ts", lines);

  // then
  assert.deepEqual(reading.tags.map(tag => `${tag.scale} ${tag.scope || "-"} ${tag.name} ${reading.readSpan(tag).from}-${reading.readSpan(tag).to}`), [
    "METHOD - freeSlotsOf 1-3",
    "METHOD - isFull 6-8",
    "CLASS - LockerBank 10-21",
    "METHOD LockerBank reserve 13-15",
    "METHOD LockerBank release 18-20",
  ]);
});

test("should keep the comment above an unchanged method out of the method before it whose body the change touched", () => {
  // given
  const filePath = "lockers/src/bank/lockerBank.ts";
  const changed = LOCKER_BANK_TS.map(line => line.replace("slot.free && slot.size === size", "slot.free && slot.size >= size"));

  // when
  const tree = extractedChange({ [filePath]: LOCKER_BANK_TS }, { [filePath]: changed });

  // then
  const reserve = abstractionsOf(tree, filePath).find(abstraction => abstraction.name === "reserve");
  assert.deepEqual(reserve.lines, { from: 13, to: 15 });
  assert.deepEqual(reserve.comments, []);
});

const LOCKER_SCHEMA = [
  "type Locker @key(fields: \"id\") {",
  "  id: ID!",
  "  # the depot that empties this locker",
  "  depot: Depot",
  "}",
  "",
  "# a slot is free until a parcel is dropped in",
  "type Slot {",
  "  number: Int!",
  "  free: Boolean!",
  "}",
];

test("should read a schema file by its own driver as before, each type as a class and each field as its member", () => {
  // given
  const lines = LOCKER_SCHEMA;

  // when
  const reading = fileReadingOf("lockers/src/main/resources/graphql/locker.graphqls", lines);

  // then
  assert.deepEqual(reading.tags.map(tag => `${tag.line} ${tag.scale} ${tag.scope || "-"} ${tag.name}`), [
    "1 CLASS - Locker",
    "2 VARIABLE Locker id",
    "4 VARIABLE Locker depot",
    "8 CLASS - Slot",
    "9 VARIABLE Slot number",
    "10 VARIABLE Slot free",
  ]);
  assert.deepEqual(reading.readSpan(reading.tags[0]), { from: 1, to: 5 });
});
