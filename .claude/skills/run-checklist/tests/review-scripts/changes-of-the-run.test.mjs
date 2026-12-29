import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { createChangesOfTheRun } = await import(path.join(scripts, "review/prepare/abstractions/ChangesOfTheRun.mjs"));
const { giveEachFieldItsAbstraction, listFieldGroups } = await import(path.join(scripts, "review/prepare/abstractions/FieldsOfTheGroups.mjs"));

const REPOSITORY_RUN = Object.freeze({ mode: "REPOSITORY", changedPaths: ["src/order/Order.java"] });

const createJudged = given => ({ id: "A1", scale: "CLASS", path: "src/order/Order.java", changeKind: "BOUNDARY_CHANGED", publicChangeKind: "modified", ...given });

const createChange = (given, run = REPOSITORY_RUN) => createChangesOfTheRun([createJudged(given)], run)[0];

test("should say which side changed", () => {
  assert.deepEqual(createChange({}), { abstractionId: "A1", kind: "boundary modified", kindByItsLines: "modified" });
  assert.equal(createChange({ changeKind: "INTERNALS_CHANGED" }).kind, "internals modified");
});

test("should say what happened to a comment and not call it a use when only the comments changed", () => {
  assert.deepEqual(createChange({ changeKind: "REFERENCE", commentsOnly: true, publicChangeKind: "unchanged" }), { abstractionId: "A1", kind: "internals modified", kindByItsLines: "unchanged", limitedTo: ["comments"] });
});

test("should give a use no kind", () => {
  const change = createChange({ changeKind: "REFERENCE", publicChangeKind: "unchanged" });
  assert.equal(change.isReferencedByTheChange, true);
  assert.equal("kind" in change, false);
});

test("should call a file unchanged when it is judged whole and holds no changed line", () => {
  assert.equal(createChange({ path: "src/order/Cart.java", judgedWhole: true, changeKind: "INTERNALS_CHANGED" }).kind, "unchanged");
  assert.equal(createChange({ judgedWhole: true, changeKind: "INTERNALS_CHANGED" }).kind, "internals modified");
});

test("should give no kind by the lines when the change removes a class or a shape plans it", () => {
  assert.deepEqual(createChange({ changeKind: "REMOVED" }), { abstractionId: "A1", kind: "removed" });
  assert.deepEqual(createChange({ changeKind: "CREATED", publicChangeKind: "created" }, { mode: "SHAPE", changedPaths: [] }), { abstractionId: "A1", kind: "created" });
});

test("should name what limits the change of a folder", () => {
  assert.deepEqual(createChange({ scale: "MODULE", path: "src", module: { holdsOnlyCreatedSubfolders: true } }).limitedTo, ["created subfolders"]);
});

test("should give each field its abstraction and its change when 2 groups of 1 class changed differently", () => {
  // given
  const lines = ["class Order {", "  String id;", "  int weight;", "  String note;", "}"];
  const createGroup = (id, changeKind, fields) => ({ id, scale: "VARIABLE", path: "Order.java", changeKind, publicChangeKind: changeKind === "CREATED" ? "created" : "modified", displayName: `Order#${id}`, fields });
  const createField = (name, line) => ({ name, displayName: `Order#${name}`, lines: { from: line, to: line } });
  const judged = [
    { id: "A1", scale: "CLASS", path: "Order.java", displayName: "Order" },
    createGroup("A2", "CREATED", [createField("weight", 3), createField("note", 4)]),
    createGroup("A3", "BOUNDARY_CHANGED", [createField("id", 2)]),
  ];
  const listedGroups = ["A2", "A3"].map(id => ({ id, scale: "variable", name: id, namePlace: { source: "Order.java" }, places: [{ source: "Order.java", fromLine: 2, toLine: 4 }], enclosingAbstractionId: "A1" }));
  const listedClass = { id: "A1", scale: "class", name: "Order", namePlace: { source: "Order.java", fromLine: 1 }, places: [{ source: "Order.java", fromLine: 1, toLine: 5 }] };

  // when
  const abstractions = giveEachFieldItsAbstraction([listedClass, ...listedGroups], judged, () => lines);
  const changes = createChangesOfTheRun(judged.slice(1), REPOSITORY_RUN);

  // then
  assert.deepEqual(abstractions.map(({ id, name, namePlace }) => [id, name, namePlace.fromLine]), [["A1", "Order", 1], ["A2.1", "weight", 3], ["A2.2", "note", 4], ["A3.1", "id", 2]]);
  assert.equal(abstractions.some(abstraction => "shownName" in abstraction), false);
  assert.deepEqual(listFieldGroups(judged), [{ ids: ["A2.1", "A2.2"] }, { ids: ["A3.1"] }]);
  assert.deepEqual(changes.map(({ abstractionId, kind }) => [abstractionId, kind]), [["A2.1", "created"], ["A2.2", "created"], ["A3.1", "boundary modified"]]);
});
