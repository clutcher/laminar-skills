import test from "node:test";
import assert from "node:assert/strict";
import { PlaceException, PlaceUntruth, findUntruthsOfThePlaces } from "../scripts/place-truths.mjs";

const COPIES = {
  "src/Order.java": ["// The order of a shop.", "class Order {", "  int total;", "}"],
  "folders.txt": ["folder src", "file src/Order.java"],
};

const createPlace = (fromLine, toLine = fromLine) => ({ source: "src/Order.java", fromLine, toLine });

const createOrder = (changes = {}) => ({ id: "A2", scale: "class", name: "Order", namePlace: createPlace(2), places: [createPlace(2, 4)], ...changes });

const createFolder = (changes = {}) => {
  const listed = { source: "folders.txt", heading: "src", fromLine: 1, toLine: 1 };
  return { id: "A1", scale: "module", name: "src", namePlace: listed, places: [listed], ...changes };
};

const createFile = (abstraction, changes = {}, beside = []) => ({
  mode: "REPOSITORY",
  sources: Object.entries(COPIES).map(([path, lines]) => ({ path, lineCount: lines.length })),
  abstractions: [abstraction, ...beside],
  judgedOrder: [abstraction, ...beside].map(({ id }) => ({ judgedId: id })),
  ...changes,
});

const find = (file, copies = COPIES) => findUntruthsOfThePlaces(file, sourcePath => copies[sourcePath] ?? null);

const SHOP_COPIES = { "src/Order.java": ["namespace shop;", "class Order {", "  int summary = 0;", "  int sum = 0;", "}"], "src/prices.py": ["def add(a, b):", "  return a + b"], "folders.txt": ["folder src", "file src/Order.java", "file src/prices.py"] };

const createShopFile = (abstractions, changes = {}) => ({
  mode: "REPOSITORY",
  sources: Object.entries(SHOP_COPIES).map(([path, lines]) => ({ path, lineCount: lines.length })),
  abstractions,
  judgedOrder: abstractions.map(({ id }) => ({ judgedId: id })),
  ...changes,
});

const createPrices = (changes = {}) => ({ id: "A3", scale: "class", name: "prices", namePlace: { source: "folders.txt", heading: "src/prices.py", fromLine: 3, toLine: 3 }, places: [{ source: "src/prices.py", fromLine: 1, toLine: 2 }], isAFileOfFunctions: true, ...changes });

const createSum = (changes = {}) => ({ id: "A4", scale: "variable", name: "sum", namePlace: createPlace(4), places: [createPlace(3, 4)], ...changes });

const createNamespace = (changes = {}) => ({ id: "A5", name: "shop", namePlace: createPlace(1), places: [createPlace(1, 5)], ...changes });

const WHOLE_SHOP = [createFolder(), createNamespace(), createOrder(), createSum(), createPrices()];

const findInTheShop = (file, copies = SHOP_COPIES) => findUntruthsOfThePlaces(file, sourcePath => copies[sourcePath] ?? null);

const withOtherOf = (changed, changes) => createShopFile(WHOLE_SHOP.map(abstraction => (abstraction.id === changed ? { ...abstraction, ...changes } : abstraction)));

const listKinds = found => found.map(({ kind }) => kind);

test("should find nothing when a class and a folder are placed where they stand", () => {
  assert.deepEqual(find(createFile(createOrder(), {}, [createFolder()])), { untruths: [], exceptions: [] });
});

const PLANTED_FAULTS = [
  ["the name is in no place", createFile(createOrder({ namePlace: undefined })), PlaceUntruth.NO_PLACE_OF_THE_NAME],
  ["a place names a source the file does not list", createFile(createOrder({ places: [{ source: "src/Cart.java" }] })), PlaceUntruth.PLACE_IN_NO_SOURCE],
  ["a place has a last line only", createFile(createOrder({ places: [{ source: "src/Order.java", toLine: 4 }] })), PlaceUntruth.LINES_WITH_NO_START],
  ["a place ends past its source", createFile(createOrder({ places: [createPlace(2, 9)] })), PlaceUntruth.LINES_PAST_THE_SOURCE],
  ["a folder is placed outside the listing", createFile(createFolder({ places: [{ source: "src/Order.java" }] })), PlaceUntruth.FOLDER_NOT_IN_THE_LISTING],
  ["the listing names another folder on the line", createFile(createFolder({ namePlace: { source: "folders.txt", heading: "lib", fromLine: 1, toLine: 1 }, places: [{ source: "folders.txt", heading: "lib", fromLine: 1, toLine: 1 }] })), PlaceUntruth.LISTING_LINE_SAYS_OTHER],
  ["the name stands in another source", createFile(createOrder({ places: [{ source: "folders.txt", fromLine: 1, toLine: 1 }] })), PlaceUntruth.NAME_IN_ANOTHER_SOURCE],
  ["the name is outside the lines", createFile(createOrder({ namePlace: createPlace(1), scale: "class" })), PlaceUntruth.NAME_OUTSIDE_THE_PLACE],
  ["the name stands on another line", createFile(createOrder({ namePlace: createPlace(3) })), PlaceUntruth.NAME_NOT_IN_ITS_LINE],
];

for (const [fault, file, untruth] of PLANTED_FAULTS) {
  test(`should report the untruth when ${fault}`, () => {
    assert.ok(listKinds(find(file).untruths).includes(untruth), JSON.stringify(find(file).untruths));
  });
}

test("should find nothing in a file with a namespace, a variable and a file of functions", () => {
  assert.deepEqual(findInTheShop(createShopFile(WHOLE_SHOP)), { untruths: [], exceptions: [] });
});

const PLANTED_FAULTS_OF_THE_SHOP = [
  ["a class has no scale", withOtherOf("A2", { scale: undefined }), PlaceUntruth.NO_SCALE_AND_NO_NAMESPACE],
  ["a namespace is a class", withOtherOf("A5", { scale: "class" }), PlaceUntruth.NAMESPACE_WITH_A_SCALE],
  ["a class that stands in its source is marked as a file of functions", withOtherOf("A2", { isAFileOfFunctions: true }), PlaceUntruth.FILE_OF_FUNCTIONS_OUTSIDE_THE_LISTING],
  ["the mark of a file of functions is missing", withOtherOf("A3", { isAFileOfFunctions: undefined }), PlaceUntruth.LISTED_FILE_WITH_NO_MARK],
  ["the name stands inside a longer word", withOtherOf("A4", { namePlace: createPlace(3) }), PlaceUntruth.NAME_INSIDE_A_LONGER_WORD],
  ["the place of the name has 2 lines", withOtherOf("A4", { namePlace: createPlace(4, 5) }), PlaceUntruth.NAME_PLACE_OF_MORE_LINES],
  ["a place names no line at all", withOtherOf("A4", { places: [{ source: "src/Order.java" }] }), PlaceUntruth.PLACE_WITH_NO_LINE],
  ["no place names a source", createShopFile(WHOLE_SHOP, { sources: [...createShopFile(WHOLE_SHOP).sources, { path: "secret.env", lineCount: 1 }] }), PlaceUntruth.SOURCE_IN_NO_PLACE],
  ["a source is listed 2 times", createShopFile(WHOLE_SHOP, { sources: [...createShopFile(WHOLE_SHOP).sources, createShopFile(WHOLE_SHOP).sources[0]] }), PlaceUntruth.SOURCE_LISTED_TWO_TIMES],
];

for (const [fault, file, untruth] of PLANTED_FAULTS_OF_THE_SHOP) {
  test(`should report the untruth when ${fault}`, () => {
    const copies = { ...SHOP_COPIES, "secret.env": ["KEY=1"] };
    const { untruths } = findInTheShop(file, file.sources.some(source => source.path === "secret.env") ? copies : SHOP_COPIES);

    assert.ok(listKinds(untruths).includes(untruth), JSON.stringify(untruths));
  });
}

const PLANTED_FAULTS_OF_THE_LISTING = [
  ["the listing holds a line too many", ["folder src", "file src/Order.java", "file src/prices.py", "folder ghost"]],
  ["the listing holds its lines in another order", ["folder src", "file src/prices.py", "file src/Order.java"]],
];

for (const [fault, listing] of PLANTED_FAULTS_OF_THE_LISTING) {
  test(`should report the untruth when ${fault}`, () => {
    const file = createShopFile(WHOLE_SHOP, { sources: createShopFile(WHOLE_SHOP).sources.map(source => (source.path === "folders.txt" ? { ...source, lineCount: listing.length } : source)) });

    const { untruths } = findInTheShop(file, { ...SHOP_COPIES, "folders.txt": listing });

    assert.ok(listKinds(untruths).includes(PlaceUntruth.LISTING_HOLDS_OTHER_LINES), JSON.stringify(untruths));
  });
}

test("should report a source with no copy and a copy of another length when a copy is taken or cut", () => {
  // given
  const file = createFile(createOrder(), {}, [createFolder()]);

  // when
  const found = find(file, { "src/Order.java": COPIES["src/Order.java"].slice(0, 3) });

  // then
  assert.deepEqual(listKinds(found.untruths), [PlaceUntruth.SOURCE_OF_ANOTHER_LENGTH, PlaceUntruth.SOURCE_WITH_NO_COPY]);
});

test("should list the known exceptions when a patch holds less text and no line holds the name", () => {
  // given
  const cut = createFile(createOrder({ places: [createPlace(2, 9)] }), { mode: "PATCH" });
  const unnamed = createFile(createOrder({ name: "Companion" }));

  // then
  assert.deepEqual(listKinds(find(cut).exceptions), [PlaceException.LINES_PAST_THE_KNOWN_TEXT]);
  assert.deepEqual(listKinds(find(unnamed).exceptions), [PlaceException.NAME_IN_NO_LINE]);
});

test("should ask no source for a class that the change removes with its file", () => {
  const removed = createOrder({ id: "A9", namePlace: { source: "src/Old.java" }, places: [{ source: "src/Old.java" }] });
  const judgedOrder = [{ judgedId: "A9", changeKind: "REMOVED" }, { judgedId: "A2" }, { judgedId: "A1" }];

  assert.deepEqual(find(createFile(removed, { judgedOrder }, [createOrder(), createFolder()])).untruths, []);
});

test("should list a type with no known lines as known in a patch and as untrue in a repository run", () => {
  const spoken = createOrder({ namePlace: { source: "src/Order.java" }, places: [{ source: "src/Order.java" }] });

  const [ofThePatch, ofTheRepository] = ["PATCH", "REPOSITORY"].map(mode => find(createFile(spoken, { mode }), {}));

  assert.deepEqual([listKinds(ofThePatch.untruths), listKinds(ofThePatch.exceptions)], [[], [PlaceException.TYPE_WITH_NO_KNOWN_LINES]]);
  // The repository run tells the place of the name and the place of the type.
  assert.deepEqual(listKinds(ofTheRepository.untruths), [PlaceUntruth.PLACE_WITH_NO_LINE, PlaceUntruth.PLACE_WITH_NO_LINE]);
});

test("should check no line of a source that the file gives no line count", () => {
  const file = createFile(createOrder({ places: [createPlace(2, 99)] }), { sources: [{ path: "src/Order.java" }, { path: "folders.txt", lineCount: 2 }] });

  assert.deepEqual(find(file, {}).untruths, []);
});
