import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { IoRuleCache } = await import(path.join(scripts, "review/prepare/io/IoRuleCache.mjs"));
const { AbstractionsAtPlaces } = await import(path.join(scripts, "review/merge/abstractions/AbstractionsAtPlaces.mjs"));

const SHELF = "library/src/main/java/org/library/Shelf.java";
const SHELF_TEST = "library/src/test/java/org/library/ShelfTest.java";
const POM = "library/pom.xml";

const POM_LINES = ["<project><dependencies><dependency><groupId>org.junit.jupiter</groupId><artifactId>junit-jupiter</artifactId></dependency></dependencies></project>"];

const shelfSource = capacityCheck => [
  "package org.library;",
  "",
  "public class Shelf {",
  "    private final int capacity;",
  "    private int books;",
  "",
  "    public Shelf(int capacity) {",
  "        this.capacity = capacity;",
  "    }",
  "",
  "    public boolean place(String title) {",
  `        if (${capacityCheck}) {`,
  "            return false;",
  "        }",
  "        books++;",
  "        return true;",
  "    }",
  "}",
];

const SHELF_TESTS = [
  "package org.library;",
  "",
  "import static org.junit.jupiter.api.Assertions.assertFalse;",
  "import static org.junit.jupiter.api.Assertions.assertTrue;",
  "",
  "import org.junit.jupiter.api.BeforeEach;",
  "import org.junit.jupiter.api.Test;",
  "",
  "class ShelfTest {",
  "    private Shelf shelf;",
  "",
  "    @BeforeEach",
  "    void createShelfWithOneSlot() {",
  "        shelf = new Shelf(1);",
  "    }",
  "",
  "    private boolean placeDune() {",
  "        return shelf.place(\"Dune\");",
  "    }",
  "",
  "    @Test",
  "    void shouldPlaceBookWhenShelfHasRoom() {",
  "        assertTrue(placeDune());",
  "    }",
  "",
  "    @Test",
  "    void shouldRejectBookWhenShelfIsFull() {",
  "        placeDune();",
  "        assertFalse(shelf.place(\"Emma\"));",
  "    }",
  "}",
];

const NODE_SHELF = "library/src/shelf.mjs";
const NODE_SHELF_TEST = "library/test/shelf.test.mjs";

const NODE_SHELF_SOURCE = [
  "export function placeBook(shelf, book) {",
  "  if (shelf.books.length >= shelf.capacity) return { ...shelf, rejected: [...shelf.rejected, book] };",
  "  return { ...shelf, books: [...shelf.books, book] };",
  "}",
];

const NODE_SHELF_TESTS = [
  "import { describe, it, beforeEach } from \"node:test\";",
  "import assert from \"node:assert/strict\";",
  "import { placeBook } from \"../src/shelf.mjs\";",
  "",
  "describe(\"shelf\", () => {",
  "  let shelf;",
  "",
  "  beforeEach(() => {",
  "    shelf = { capacity: 1, books: [], rejected: [] };",
  "  });",
  "",
  "  function fillShelf() {",
  "    return placeBook(shelf, \"Dune\");",
  "  }",
  "",
  "  it(\"places a book on a shelf with room\", () => {",
  "    assert.deepEqual(placeBook(shelf, \"Dune\").books, [\"Dune\"]);",
  "  });",
  "",
  "  it(\"rejects a book when the shelf is full\", () => {",
  "    assert.deepEqual(placeBook(fillShelf(), \"Emma\").rejected, [\"Emma\"]);",
  "  });",
  "});",
];

const scratch = prefix => createTemporaryFolder(prefix);

const extractedInto = (runFolder, base, change) => {
  const { repository } = scratchChange(base, change);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  return { repository, extracted: step.writeTo(runFolder, step.run()) };
};

const preparedOf = (base, change) => {
  const { extracted } = extractedInto(scratch("laminar-test-marks-extract-"), base, change);
  return new PrepareStep(extracted, { ruleCache: new IoRuleCache(scratch("laminar-test-marks-rules-")) }).run();
};

const selectedTestCodeOf = prepared => prepared.codeUnderReview
  .filter(codeUnderReview => codeUnderReview.isTest && codeUnderReview.scale === "METHOD")
  .map(codeUnderReview => `${codeUnderReview.track} ${codeUnderReview.displayName} ${codeUnderReview.checks.map(check => check.id).join(",")}`);

const everyAbstractionOf = abstractions => abstractions.flatMap(abstraction => [abstraction, ...everyAbstractionOf(abstraction.children || [])]);

test.after(removeScratchRepositories);

test("should judge only the marked tests as tests when a test class adds a setup hook, a helper and 2 tests", () => {
  // given
  const base = { [POM]: POM_LINES, [SHELF]: shelfSource("books >= capacity") };
  const change = { [SHELF_TEST]: SHELF_TESTS };

  // when
  const prepared = preparedOf(base, change);

  // then
  assert.deepEqual(selectedTestCodeOf(prepared), [
    "SIMPLICITY ShelfTest#placeDune S2,S5",
    "TEST_METHOD ShelfTest#shouldPlaceBookWhenShelfHasRoom S2,S5,CD2",
    "TEST_METHOD ShelfTest#shouldRejectBookWhenShelfIsFull S2,S5,CD2",
  ]);
});

test("should judge only the test calls as tests when a node test file adds a hook, a helper and 2 tests", () => {
  // given
  const base = { "library/package.json": ["{ \"name\": \"library\", \"type\": \"module\" }"], [NODE_SHELF]: NODE_SHELF_SOURCE };
  const change = { [NODE_SHELF_TEST]: NODE_SHELF_TESTS };

  // when
  const prepared = preparedOf(base, change);

  // then
  assert.deepEqual(selectedTestCodeOf(prepared), [
    "SIMPLICITY shelf.test#fillShelf S2,S5",
    "TEST_METHOD shelf.test#places a book on a shelf with room S2,S5,CD2",
    "TEST_METHOD shelf.test#rejects a book when the shelf is full S2,S5,CD2",
  ]);
});

test("should list only the marked tests of a test file that reaches the changed class", () => {
  // given
  const base = { [POM]: POM_LINES, [SHELF]: shelfSource("books >= capacity"), [SHELF_TEST]: SHELF_TESTS };
  const change = { [SHELF]: shelfSource("books + 1 > capacity") };

  // when
  const prepared = preparedOf(base, change);

  // then
  const shelf = everyAbstractionOf(prepared.extracted.abstractions).find(abstraction => abstraction.displayName === "Shelf");
  const shelfTest = shelf.reachingTests.ranked.find(reachingTest => reachingTest.path === SHELF_TEST);
  assert.deepEqual(shelfTest.methods, ["shouldPlaceBookWhenShelfHasRoom", "shouldRejectBookWhenShelfIsFull"]);
});

test("should keep the helper as the covering test with both tests that call it when the covering line lies in a helper of 2 tests", () => {
  // given
  const runFolder = scratch("laminar-test-marks-run-");
  const base = { [POM]: POM_LINES, [SHELF]: shelfSource("books >= capacity"), [SHELF_TEST]: SHELF_TESTS };
  const change = { [SHELF]: shelfSource("books + 1 > capacity") };
  const { repository, extracted } = extractedInto(runFolder, base, change);
  const places = new AbstractionsAtPlaces(runFolder, repository, extracted.abstractionsOfTheChange);

  // when
  const covering = places.resolveCoveringTestPlace({ file: SHELF_TEST, line: 18 });

  // then
  assert.equal(covering.displayName, "ShelfTest#placeDune");
  assert.deepEqual(covering.calledByTests, ["ShelfTest#shouldPlaceBookWhenShelfHasRoom", "ShelfTest#shouldRejectBookWhenShelfIsFull"]);
});
