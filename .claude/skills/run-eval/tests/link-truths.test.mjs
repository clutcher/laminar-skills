import test from "node:test";
import assert from "node:assert/strict";
import { LinkUntruth, findUntruthsOfTheLinks } from "../scripts/link-truths.mjs";

const createFolder = ({ id, scale = "module", folderPath, name = folderPath.split("/").at(-1), ...rest }) => {
  const place = { source: "folders.txt", heading: folderPath || ".", fromLine: 1, toLine: 1 };
  return { id, scale, name, namePlace: place, places: [place], ...rest };
};

const createClass = ({ id, name, source = "shop/order/Order.java", ...rest }) => ({ id, scale: "class", name, namePlace: { source, fromLine: 1 }, places: [{ source, fromLine: 1, toLine: 9 }], ...rest });

const createContextFile = ({ id, source, name = source.split("/").at(-1), ...rest }) => ({ id, scale: "class", name, namePlace: { source: "folders.txt", heading: source, fromLine: 2, toLine: 2 }, places: [{ source }], reviewScope: "context only", ...rest });

const createFile = (abstractions, judgedOrder = []) => ({ abstractions, judgedOrder });

const listKinds = file => findUntruthsOfTheLinks(file).untruths.map(({ kind, abstractionId }) => [kind, abstractionId]);

const createShop = () => createFolder({ id: "A1", folderPath: "shop" });

const createOrderFolder = () => createFolder({ id: "A2", folderPath: "shop/order", enclosingAbstractionId: "A1" });

test("should find nothing when each folder stands right in its enclosing folder and each shown name adds to the link", () => {
  // given
  const system = createFolder({ id: "A0", scale: "system", folderPath: "" });
  const top = createFolder({ id: "A1", folderPath: "shop" });
  const order = createClass({ id: "A3", name: "Order", enclosingAbstractionId: "A2" });
  const beside = createContextFile({ id: "context:shop/order/Order.java:shop/order/Order.java", source: "shop/order/Order.java", enclosingAbstractionId: "A2" });
  const second = createClass({ id: "A4", name: "Line", shownName: "Basket.Line", enclosingAbstractionId: beside.id });
  const file = createFile([system, top, createOrderFolder(), order, beside, second], [{ judgedId: "A3" }, { judgedId: "A4", listedUnderAbstractionId: "A3" }]);

  // when
  const kinds = listKinds(file);

  // then
  assert.deepEqual(kinds, []);
});

const PLANTED_FAULTS = [
  ["a context abstraction has an entry of judgedOrder", LinkUntruth.CONTEXT_ABSTRACTION_IS_JUDGED, createFile([createFolder({ id: "A1", folderPath: "shop", reviewScope: "context only" })], [{ judgedId: "A1" }])],
  ["a system has an enclosing abstraction", LinkUntruth.SYSTEM_IS_ENCLOSED, createFile([createShop(), createFolder({ id: "A2", scale: "system", folderPath: "shop/order", enclosingAbstractionId: "A1" })])],
  ["a folder is enclosed by a folder that is not the one right above it", LinkUntruth.FOLDER_NOT_RIGHT_IN_ITS_ENCLOSING, createFile([createShop(), createFolder({ id: "A2", folderPath: "shop/order/line", enclosingAbstractionId: "A1" })])],
  ["a folder below a folder of the run has no enclosing id", LinkUntruth.FOLDER_MISSES_ITS_ENCLOSING, createFile([createShop(), createFolder({ id: "A2", folderPath: "shop/order/line" })])],
  ["2 records stand for 1 folder", LinkUntruth.FOLDER_STANDS_TWO_TIMES, createFile([createShop(), createOrderFolder(), createFolder({ id: "context:folders.txt:shop/order", folderPath: "shop/order", enclosingAbstractionId: "A1", reviewScope: "context only" })])],
  ["a class is enclosed by a folder that does not hold its file", LinkUntruth.OUTSIDE_THE_ENCLOSING_FOLDER, createFile([createShop(), createOrderFolder(), createClass({ id: "A3", name: "Parcel", source: "dock/Parcel.java", enclosingAbstractionId: "A2" })])],
  ["a context folder has another name than its path", LinkUntruth.CONTEXT_WITH_ANOTHER_NAME, createFile([createFolder({ id: "A1", folderPath: "shop", name: "store", reviewScope: "context only" })])],
  ["a context file stands beside the file of functions of its path", LinkUntruth.CONTEXT_FILE_STANDS_TWO_TIMES, createFile([createClass({ id: "A1", name: "Order", isAFileOfFunctions: true }), createContextFile({ id: "context:1", source: "shop/order/Order.java" })])],
  ["a shown name holds another name", LinkUntruth.SHOWN_NAME_WITHOUT_THE_NAME, createFile([createClass({ id: "A1", name: "Order", shownName: "Parcel" })])],
  ["a shown name says what the link says", LinkUntruth.SHOWN_NAME_SAYS_THE_LINK, createFile([createClass({ id: "A1", name: "Order" }), createClass({ id: "A2", name: "Line", shownName: "Order.Line", enclosingAbstractionId: "A1" })])],
  ["a listed-under id says what the link says", LinkUntruth.LISTED_UNDER_SAYS_THE_LINK, createFile([createClass({ id: "A1", name: "Order" }), createClass({ id: "A2", name: "Line", enclosingAbstractionId: "A1" })], [{ judgedId: "A1" }, { judgedId: "A2", listedUnderAbstractionId: "A1" }])],
];

for (const [fault, kind, file] of PLANTED_FAULTS) {
  test(`should report it when ${fault}`, () => {
    const kinds = listKinds(file);

    assert.deepEqual(kinds.map(([found]) => found), [kind]);
  });
}
