import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const designScripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { listShapeRunPaths, listFilesOfTheOpenItems, formatShapeRunPathsLine } = await import(path.join(designScripts, "round/ShapeRunPaths.mjs"));

// A bakery change: the order desk calls the oven, and the shelf calls the oven through a method the model marks unchanged.
const ORDER_FOLDER = "src/main/java/org/example/bakery/order";

const OVEN_FOLDER = "src/main/java/org/example/bakery/oven";

const DESK_FILE = `${ORDER_FOLDER}/OrderDesk.java`;

const SHELF_FILE = `${ORDER_FOLDER}/BreadShelf.java`;

const OVEN_FILE = `${OVEN_FOLDER}/Oven.java`;

const TIMER_FILE = `${OVEN_FOLDER}/OvenTimer.java`;

const createOven = bakeMethodName => ({
  file: OVEN_FILE, name: "Oven",
  methods: [{ visibility: "public", name: bakeMethodName, parameters: [{ name: "loaves", type: "int" }], returns: "Batch", body: "Batch bake(int loaves) {\n    return new Batch(loaves);\n}" }],
});

const createDesk = bakeMethodName => ({
  file: DESK_FILE, name: "OrderDesk",
  methods: [{ visibility: "public", name: "takeOrder", parameters: [{ name: "loaves", type: "int" }], returns: "Batch", body: `Batch takeOrder(int loaves) {\n    return oven.${bakeMethodName}(loaves);\n}` }],
});

const SHELF = { file: SHELF_FILE, name: "BreadShelf", methods: [{ visibility: "public", name: "fillShelf", parameters: [], returns: "void", unchanged: true }] };

const TIMER = { file: TIMER_FILE, name: "OvenTimer", methods: [{ visibility: "public", name: "readMinutesLeft", parameters: [], returns: "int", unchanged: true }] };

const createModel = ({ bakeMethodName = "bake", ovenInnerAbstractions = [], timerKind = "unchanged", classes = null, findings = [] } = {}) => ({
  version: 1,
  folders: [
    { path: ORDER_FOLDER, kind: "modified", innerAbstractions: [{ name: "OrderDesk.java", kind: "modified" }, { name: "BreadShelf.java", kind: "unchanged" }] },
    { path: OVEN_FOLDER, kind: "modified", innerAbstractions: [{ name: "Oven.java", kind: "modified" }, { name: "OvenTimer.java", kind: timerKind }, ...ovenInnerAbstractions] },
  ],
  classes: classes || [createOven(bakeMethodName), createDesk(bakeMethodName), SHELF, TIMER],
  decisions: { findings },
});

const SHELF_TEXT_ON_THE_PLAN_COMMIT = "class BreadShelf {\n    void fillShelf() {\n        shelf.add(oven.bake(12));\n    }\n}\n";

const readNoRepositoryFile = () => null;

const readTheShelfFromTheRepository = file => (file === SHELF_FILE ? SHELF_TEXT_ON_THE_PLAN_COMMIT : null);

const listPaths = (modelBefore, modelNow, { openItemFiles = [], readRepositoryFile = readNoRepositoryFile } = {}) => listShapeRunPaths({ modelBefore, modelNow, openItemFiles, readRepositoryFile });

test("should list the file of a renamed method and the file whose body calls it when a round renames a method", () => {
  // given
  const modelBefore = createModel({ bakeMethodName: "bake" });
  const modelNow = createModel({ bakeMethodName: "bakeLoaves" });

  // when
  const shapeRunPaths = listPaths(modelBefore, modelNow);

  // then
  assert.deepEqual(shapeRunPaths, [DESK_FILE, OVEN_FILE]);
});

test("should list a caller whose method the model marks unchanged when the repository file of the change calls the renamed method", () => {
  // given
  const modelBefore = createModel({ bakeMethodName: "bake" });
  const modelNow = createModel({ bakeMethodName: "bakeLoaves" });

  // when
  const shapeRunPaths = listPaths(modelBefore, modelNow, { readRepositoryFile: readTheShelfFromTheRepository });

  // then
  assert.deepEqual(shapeRunPaths, [SHELF_FILE, DESK_FILE, OVEN_FILE].sort());
});

test("should list the folder that gained an inner abstraction and leave the other folders out when a round creates a file", () => {
  // given
  const modelBefore = createModel();
  const modelNow = createModel({ ovenInnerAbstractions: [{ name: "OvenSchedule.java", kind: "created" }] });

  // when
  const shapeRunPaths = listPaths(modelBefore, modelNow);

  // then
  assert.deepEqual(shapeRunPaths, [OVEN_FOLDER]);
});

test("should list the created folder and the folder that is its enclosing abstraction when a round creates a folder", () => {
  // given
  const scheduleFolder = `${OVEN_FOLDER}/schedule`;
  const modelBefore = createModel();
  const modelNow = createModel({ ovenInnerAbstractions: [{ name: "schedule", kind: "created" }] });
  modelNow.folders.push({ path: scheduleFolder, kind: "created", innerAbstractions: [{ name: "BakeSchedule.java", kind: "created" }] });

  // when
  const shapeRunPaths = listPaths(modelBefore, modelNow);

  // then
  assert.deepEqual(shapeRunPaths, [OVEN_FOLDER]);
});

test("should list the folder the file moved to and the folder it left when a round moves a file", () => {
  // given
  const modelBefore = createModel();
  const modelNow = createModel({ timerKind: "moved" });
  modelNow.folders[1].innerAbstractions[1].oldPath = `${ORDER_FOLDER}/OvenTimer.java`;

  // when
  const shapeRunPaths = listPaths(modelBefore, modelNow);

  // then
  assert.deepEqual(shapeRunPaths, [ORDER_FOLDER, OVEN_FOLDER]);
});

test("should list the folder of the new file and leave the folder of the split file out when a round splits a class into a new file", () => {
  // given
  const counterFolder = "src/main/java/org/example/bakery/counter";
  const modelBefore = createModel();
  const loafCounter = { file: `${counterFolder}/LoafCounter.java`, name: "LoafCounter", methods: [{ visibility: "public", name: "countLoaves", parameters: [], returns: "int" }] };
  const modelNow = createModel({ classes: [createOven("bake"), createDesk("bake"), SHELF, TIMER, loafCounter] });
  modelNow.folders.push({ path: counterFolder, kind: "modified", innerAbstractions: [{ name: "LoafCounter.java", kind: "created", oldPath: OVEN_FILE }] });

  // when
  const shapeRunPaths = listPaths(modelBefore, modelNow);

  // then
  assert.deepEqual(shapeRunPaths, [counterFolder]);
});

test("should list the folder that lost an inner abstraction when a round removes a file", () => {
  // given
  const modelBefore = createModel();
  const modelNow = createModel({ timerKind: "removed", classes: [createOven("bake"), createDesk("bake"), SHELF] });

  // when
  const shapeRunPaths = listPaths(modelBefore, modelNow);

  // then
  assert.deepEqual(shapeRunPaths, [OVEN_FOLDER]);
});

test("should list the files of the open items when a round changes no file", () => {
  // given
  const model = createModel();
  const lastRun = { items: [
    { number: 1, findings: [{ check: "S2", places: [{ file: SHELF_FILE, line: 3 }] }] },
    { number: 2, findings: [{ check: "S5", places: [{ file: TIMER_FILE, line: 7 }] }] },
  ] };
  const modelNow = createModel({ findings: [{ run: 1, number: 2, reason: "outside the change", says: "the timer stands in the base commit" }] });

  // when
  const shapeRunPaths = listPaths(model, modelNow, { openItemFiles: listFilesOfTheOpenItems(lastRun, modelNow, 1) });

  // then
  assert.deepEqual(shapeRunPaths, [SHELF_FILE]);
});

test("should print none when a round changes no file and leaves no item open", () => {
  // given
  const model = createModel();

  // when
  const shapeRunPaths = listPaths(model, createModel());

  // then
  assert.equal(formatShapeRunPathsLine(shapeRunPaths), "none");
});

const PLAN_COMMIT = "4f1c2d3e";

const BASE_COMMIT = "9a8b7c6d";

// A results folder whose shape run 1 saved the model of the oven before the rename and kept nothing, with the commits that the carry command of that run wrote.
const createResultsFolderAfterTheFirstRun = ({ commitsOfTheFirstRun = { baseCommit: BASE_COMMIT, planCommit: PLAN_COMMIT } } = {}) => {
  const resultsFolder = createTemporaryFolder("shape-run-paths-");
  fs.writeFileSync(path.join(resultsFolder, "design-model.json"), JSON.stringify(createModel({ bakeMethodName: "bakeLoaves" })));
  fs.writeFileSync(path.join(resultsFolder, "base-commit.txt"), `${BASE_COMMIT}\n`);
  fs.writeFileSync(path.join(resultsFolder, "plan-commit.txt"), `${PLAN_COMMIT}\n`);
  const lastRunFolder = path.join(resultsFolder, "shape-runs", "1");
  fs.mkdirSync(lastRunFolder, { recursive: true });
  fs.writeFileSync(path.join(lastRunFolder, "shape-model.json"), JSON.stringify(createModel({ bakeMethodName: "bake" })));
  fs.writeFileSync(path.join(lastRunFolder, "prepare.json"), JSON.stringify({ codeUnderReview: [] }));
  if (commitsOfTheFirstRun) fs.writeFileSync(path.join(lastRunFolder, "decided-review.json"), JSON.stringify({ plan: null, ...commitsOfTheFirstRun, decided: [] }));
  return resultsFolder;
};

const printTheLineOfTheSecondRun = resultsFolder => execFileSync("node", [path.join(designScripts, "listShapeRunPaths.mjs"), "--run", path.join(resultsFolder, "shape-runs", "2"), "--model", path.join(resultsFolder, "design-model.json")], { encoding: "utf8" }).trim();

test("should print whole when the shape run is the first", () => {
  // given
  const resultsFolder = createTemporaryFolder("shape-run-paths-");
  const modelPath = path.join(resultsFolder, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(createModel()));
  const runFolder = path.join(resultsFolder, "shape-runs", "1");

  // when
  const line = execFileSync("node", [path.join(designScripts, "listShapeRunPaths.mjs"), "--run", runFolder, "--model", modelPath], { encoding: "utf8" }).trim();

  // then
  assert.equal(line, "whole");
});

test("should print the paths when the shape run before belongs to the plan now and kept nothing", () => {
  // given
  const resultsFolder = createResultsFolderAfterTheFirstRun();

  // when
  const line = printTheLineOfTheSecondRun(resultsFolder);

  // then
  assert.equal(line, [DESK_FILE, OVEN_FILE].join(","));
});

test("should print whole when the shape run before belongs to a plan of another plan commit", () => {
  // given
  const resultsFolder = createResultsFolderAfterTheFirstRun({ commitsOfTheFirstRun: { baseCommit: BASE_COMMIT, planCommit: "1e2d3c4b" } });

  // when
  const line = printTheLineOfTheSecondRun(resultsFolder);

  // then
  assert.equal(line, "whole");
});

test("should print whole when the shape run before holds no decided review file", () => {
  // given
  const resultsFolder = createResultsFolderAfterTheFirstRun({ commitsOfTheFirstRun: null });

  // when
  const line = printTheLineOfTheSecondRun(resultsFolder);

  // then
  assert.equal(line, "whole");
});

const createOvenWithAnotherBody = () => {
  const oven = createOven("bake");
  return { ...oven, methods: [{ ...oven.methods[0], body: "Batch bake(int loaves) {\n    return new Batch(loaves + 1);\n}" }] };
};

const listPathsByMember = (modelBefore, modelNow) => listShapeRunPaths({ modelBefore, modelNow, openItemFiles: [], readRepositoryFile: readNoRepositoryFile, scopesToMembers: true });

test("should list the changed method of a file after its name when a round changes only that body and the check scopes to members", () => {
  // given
  const modelBefore = createModel();
  const modelNow = createModel({ classes: [createOvenWithAnotherBody(), createDesk("bake"), SHELF, TIMER] });

  // when
  const shapeRunPaths = listPathsByMember(modelBefore, modelNow);

  // then
  assert.deepEqual(shapeRunPaths, [`${OVEN_FILE}#bake`]);
  assert.deepEqual(listPaths(modelBefore, modelNow), [OVEN_FILE]);
});

test("should list the whole file when a round renames a method, also where the check scopes to members", () => {
  // given
  const modelBefore = createModel({ bakeMethodName: "bake" });
  const modelNow = createModel({ bakeMethodName: "bakeLoaves" });

  // when
  const shapeRunPaths = listPathsByMember(modelBefore, modelNow);

  // then
  assert.deepEqual(shapeRunPaths, [DESK_FILE, OVEN_FILE]);
});
