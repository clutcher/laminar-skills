import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { listWhatTheShapeShows, readShapeModel, SHAPE_SHOWS, ShapeModelStop } = await import(path.join(scripts, "code/inputs/shape/ShapeModel.mjs"));
const { formatTheClassesOfTheFile } = await import(path.join(scripts, "code/inputs/shape/ShapeClassText.mjs"));

const LENDING = "src/lending";

const aLendingFolder = children => ({ path: LENDING, kind: "created", children });

const theLoanClass = methods => ({
  file: `${LENDING}/Loan.kt`, kindWord: "class", name: "Loan",
  fields: [{ name: "copy", type: "CopyId" }, { name: "due", type: "Date" }],
  methods,
});

const extendMethod = { name: "extend", parameters: [{ name: "days", type: "Days" }], returns: "Loan" };

test("should read a shape model with a created folder, a moved child and a class", () => {
  const shapeModel = readShapeModel({
    version: 1,
    folders: [aLendingFolder([{ name: "Loan.kt", kind: "created" }, { name: "LoanPolicy.kt", kind: "moved", oldPath: "src/catalog/LoanPolicy.kt" }])],
    classes: [theLoanClass([extendMethod])],
  });

  assert.equal(shapeModel.folders[0].children[1].oldPath, "src/catalog/LoanPolicy.kt");
  assert.equal(shapeModel.classes[0].methods[0].visibility, "public");
});

test("should stop on a version the scripts do not read", () => {
  assert.throws(() => readShapeModel({ version: 2, folders: [aLendingFolder([])] }), ShapeModelStop);
});

test("should stop on a kind outside the 5 kinds, and name where it stands", () => {
  assert.throws(() => readShapeModel({ version: 1, folders: [aLendingFolder([{ name: "Loan.kt", kind: "renamed" }])] }), /folders\[0\]\.children\[0\]\.kind/);
});

test("should stop on a moved child with no old path", () => {
  assert.throws(() => readShapeModel({ version: 1, folders: [aLendingFolder([{ name: "Loan.kt", kind: "moved" }])] }), /oldPath/);
});

test("should stop on a path that leaves the repository", () => {
  assert.throws(() => readShapeModel({ version: 1, folders: [{ path: "../lending", kind: "created" }] }), ShapeModelStop);
});

test("should stop on a shape model with no folder and no class", () => {
  assert.throws(() => readShapeModel({ version: 1, folders: [], classes: [] }), ShapeModelStop);
});

test("should show folders and classes, and no bodies, when no method holds a body", () => {
  const shapeModel = readShapeModel({ version: 1, folders: [aLendingFolder([])], classes: [theLoanClass([extendMethod])] });

  assert.deepEqual(listWhatTheShapeShows(shapeModel), [SHAPE_SHOWS.FOLDERS, SHAPE_SHOWS.CLASSES]);
});

test("should show bodies when 1 method holds a body", () => {
  const withBody = { ...extendMethod, body: "fun extend(days: Days): Loan {\n    return copy(due = due.plus(days))\n}" };
  const shapeModel = readShapeModel({ version: 1, classes: [theLoanClass([withBody])] });

  assert.deepEqual(listWhatTheShapeShows(shapeModel), [SHAPE_SHOWS.CLASSES, SHAPE_SHOWS.BODIES]);
});

test("should number the signature lines of a class, with the span of each method", () => {
  const shapeModel = readShapeModel({ version: 1, classes: [theLoanClass([extendMethod, { visibility: "private", name: "isOverdue", returns: "Boolean" }])] });

  const formatted = formatTheClassesOfTheFile(shapeModel.classes);

  assert.deepEqual(formatted.lines, ["class Loan {", "    copy: CopyId", "    due: Date", "", "    extend(days: Days): Loan", "", "    private isOverdue(): Boolean", "}"]);
  assert.deepEqual(formatted.placements[0].lines, { from: 1, to: 8 });
  assert.deepEqual(formatted.placements[0].methods.map(placed => placed.lines), [{ from: 5, to: 5 }, { from: 7, to: 7 }]);
});

test("should put a body that holds its own head in place of the signature", () => {
  const withBody = { ...extendMethod, body: "fun extend(days: Days): Loan {\n    return copy(due = due.plus(days))\n}" };
  const shapeModel = readShapeModel({ version: 1, classes: [{ ...theLoanClass([withBody]), fields: [] }] });

  const formatted = formatTheClassesOfTheFile(shapeModel.classes);

  assert.deepEqual(formatted.lines, ["class Loan {", "    fun extend(days: Days): Loan {", "        return copy(due = due.plus(days))", "    }", "}"]);
  assert.deepEqual(formatted.placements[0].methods[0].lines, { from: 2, to: 4 });
});
