import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { IoRuleCache } = await import(path.join(scripts, "review/prepare/io/IoRuleCache.mjs"));
const { buildFixGroups } = await import(path.join(scripts, "review/merge/draft/FixGroup.mjs"));
const { formatHead } = await import(path.join(scripts, "review/render/sections/ItemText.mjs"));

const SHELF = "library/src/shelf.mjs";
const SHELF_TEST = "library/test/shelf.test.mjs";

const PACKAGE = ["{ \"name\": \"library\", \"type\": \"module\", \"scripts\": { \"test\": \"node --test\" } }"];

const SHELF_SOURCE = [
  "export function placeBook(shelf, book) {",
  "  if (shelf.books.length >= shelf.capacity) return { ...shelf, rejected: [...shelf.rejected, book] };",
  "  return { ...shelf, books: [...shelf.books, book] };",
  "}",
];

const SHELF_TESTS = [
  "import test from \"node:test\";",
  "import assert from \"node:assert/strict\";",
  "import { placeBook } from \"../src/shelf.mjs\";",
  "",
  "test(\"places a book on a shelf with room\", () => {",
  "  const shelf = placeBook({ capacity: 1, books: [], rejected: [] }, \"Dune\");",
  "  assert.deepEqual(shelf.books, [\"Dune\"]);",
  "});",
  "",
  "test(\"rejects a book when the shelf is full\", () => {",
  "  const full = placeBook({ capacity: 1, books: [], rejected: [] }, \"Dune\");",
  "  assert.deepEqual(placeBook(full, \"Emma\").rejected, [\"Emma\"]);",
  "});",
  "",
  "test(\"keeps the rejected list empty while the shelf has room\", () => {",
  "  const shelf = placeBook({ capacity: 2, books: [], rejected: [] }, \"Dune\");",
  "  assert.deepEqual(shelf.rejected, []);",
  "});",
];

const scratch = prefix => createTemporaryFolder(prefix);

const preparedOf = (base, change) => {
  const { repository } = scratchChange(base, change);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const extracted = step.writeTo(scratch("laminar-test-calls-extract-"), step.run());
  return new PrepareStep(extracted, { ruleCache: new IoRuleCache(scratch("laminar-test-calls-rules-")) }).run();
};

const testMethodsOf = prepared => prepared.codeUnderReview
  .filter(codeUnderReview => codeUnderReview.track === "TEST_METHOD")
  .map(codeUnderReview => codeUnderReview.displayName);

const nameFindingOf = (displayName, from, to) => ({
  possibleFindingId: `${displayName}|S2`, check: "S2", track: "TEST_METHOD", judgeType: "judge-correctness-simplicity-test-method",
  summary: "the test name states no expected outcome", direction: "name the outcome the test expects",
  displayName, line: from, file: SHELF_TEST, scale: "METHOD", confidence: "moderate",
  ownLines: { from, to }, abstraction: { enclosing: "shelf.test" },
  quotes: [{ file: SHELF_TEST, line: from, text: SHELF_TESTS[from - 1] }],
});

test.after(removeScratchRepositories);

test("should review each test written as a call under its own description when 3 tests are added to a file", () => {
  // given
  const base = { "library/package.json": PACKAGE, [SHELF]: SHELF_SOURCE };
  const change = { [SHELF_TEST]: SHELF_TESTS };

  // when
  const prepared = preparedOf(base, change);

  // then
  assert.deepEqual(testMethodsOf(prepared), [
    "shelf.test#places a book on a shelf with room",
    "shelf.test#rejects a book when the shelf is full",
    "shelf.test#keeps the rejected list empty while the shelf has room",
  ]);
});

test("should keep one item per test when 3 tests written as calls each get a naming finding", () => {
  // given
  const findings = [
    nameFindingOf("shelf.test#places a book on a shelf with room", 5, 8),
    nameFindingOf("shelf.test#rejects a book when the shelf is full", 10, 13),
    nameFindingOf("shelf.test#keeps the rejected list empty while the shelf has room", 15, 18),
  ];

  // when
  const groups = buildFixGroups(findings);

  // then
  assert.equal(groups.length, 3);
});

test("should keep one item per test when 2 tests share 1 description in 1 file", () => {
  // given
  const findings = [
    nameFindingOf("shelf.test#rejects a book when the shelf is full", 5, 8),
    nameFindingOf("shelf.test#rejects a book when the shelf is full", 10, 13),
  ];

  // when
  const groups = buildFixGroups(findings);

  // then
  assert.equal(groups.length, 2);
});

test("should name the test by its whole description when the description holds the word in", () => {
  // given
  const finding = { scale: "METHOD", displayName: "shelf.test#rejects a book in a full shelf", abstraction: { enclosing: "" } };

  // when
  const head = formatHead(finding);

  // then
  assert.equal(head, "Method `rejects a book in a full shelf` in `shelf.test`");
});
