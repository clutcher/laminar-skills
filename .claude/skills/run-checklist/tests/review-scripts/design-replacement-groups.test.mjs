import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { readCurrentTree } = await import(path.join(scripts, "migration/CurrentTree.mjs"));
const { listMigrationSteps } = await import(path.join(scripts, "migration/MigrationSteps.mjs"));
const { findGroupOrderDefects } = await import(path.join(scripts, "migration/GroupOrder.mjs"));

const PARCELS = "src/main/java/parcels";

const FILE_STORE_FILE = `${PARCELS}/ParcelStoreUsingFiles.java`;

const SQL_STORE_FILE = `${PARCELS}/ParcelStoreUsingSql.java`;

const WIRING_FILE = `${PARCELS}/ParcelWiring.java`;

const DESK_FILE = `${PARCELS}/ParcelDesk.java`;

const REPLACEMENT_GROUP = 1;

const WIRING_GROUP = 2;

const LAST_GROUP = 3;

const CURRENT_FILES = {
  [`${PARCELS}/ParcelStore.java`]: "interface ParcelStore {\n  void release(String parcelId);\n}\n",
  [FILE_STORE_FILE]: "class ParcelStoreUsingFiles implements ParcelStore {\n  public void release(String parcelId) {\n    files.delete(parcelId);\n  }\n}\n",
  [WIRING_FILE]: "class ParcelWiring {\n  public ParcelStore createParcelStoreUsingFiles(Path folder) {\n    return new ParcelStoreUsingFiles(folder);\n  }\n\n  public ParcelClock createParcelClock() {\n    return new ParcelClock();\n  }\n}\n",
  [DESK_FILE]: "class ParcelDesk {\n  public void releaseParcel(String parcelId) {\n    parcelStore.release(parcelId);\n  }\n}\n",
};

const readParcelTree = () => {
  const repositoryRoot = createTemporaryFolder("design-replacement-groups-");
  for (const [file, text] of Object.entries(CURRENT_FILES)) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return readCurrentTree(repositoryRoot);
};

// A parcel store that moves from files to SQL: group 1 creates the SQL store, group 2 changes the wiring and removes its factory of the file store and its clock, and group 3 changes the desk.
const createParcelModel = (removedFileClasses = []) => createDesignModel({
  version: 1,
  folders: [{ path: PARCELS, kind: "modified", innerAbstractions: [
    { name: "ParcelStore.java", kind: "unchanged" },
    { name: "ParcelStoreUsingFiles.java", kind: "removed" },
    { name: "ParcelStoreUsingSql.java", kind: "created" },
    { name: "ParcelWiring.java", kind: "modified" },
    { name: "ParcelDesk.java", kind: "modified" },
  ] }],
  classes: [
    { file: SQL_STORE_FILE, kindWord: "class", name: "ParcelStoreUsingSql", zone: "out", does: "translates", implements: ["ParcelStore"], group: REPLACEMENT_GROUP,
      methods: [{ visibility: "public", name: "release", parameters: [{ name: "parcelId", type: "String" }], returns: "void", body: "jdbc.update(RELEASE, parcelId);" }] },
    { file: WIRING_FILE, kindWord: "class", name: "ParcelWiring", zone: "config", does: "coordinates", group: WIRING_GROUP, removed: ["createParcelStoreUsingFiles", "createParcelClock"], methods: [] },
    { file: DESK_FILE, kindWord: "class", name: "ParcelDesk", zone: "domain", does: "coordinates", group: LAST_GROUP,
      methods: [{ visibility: "public", name: "releaseParcel", parameters: [{ name: "parcelId", type: "String" }], returns: "void", body: "parcelStore.release(parcelId);\nlog.info(\"released {}\", parcelId);" }] },
    ...removedFileClasses,
  ],
  decisions: {},
});

const describeRemovals = steps => steps.filter(step => step.stage === "removals").map(step => `${step.group} ${step.says}`);

test("should place the removal of a replaced file and of the method that builds it in the group of its replacement when the model gives the removed file no group", () => {
  // given
  const model = createParcelModel();
  const currentTree = readParcelTree();

  // when
  const steps = listMigrationSteps(model, currentTree);

  // then
  assert.deepEqual(describeRemovals(steps), [
    `${REPLACEMENT_GROUP} removes createParcelStoreUsingFiles from ParcelWiring, once no caller uses them`,
    `${REPLACEMENT_GROUP} removes the file ${FILE_STORE_FILE}`,
    `${WIRING_GROUP} removes createParcelClock from ParcelWiring, once no caller uses them`,
  ]);
  assert.deepEqual(findGroupOrderDefects(model, steps, currentTree), []);
});

test("should report a replacement split across groups when the model gives the class of the removed file a later group", () => {
  // given
  const removedFileClass = { file: FILE_STORE_FILE, kindWord: "class", name: "ParcelStoreUsingFiles", zone: "out", does: "translates", implements: ["ParcelStore"], group: LAST_GROUP, methods: [] };
  const model = createParcelModel([removedFileClass]);
  const currentTree = readParcelTree();

  // when
  const defects = findGroupOrderDefects(model, listMigrationSteps(model, currentTree), currentTree);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.path}`), ["replacement-split-across-groups classes[0]"]);
  assert.match(defects[0].sentence, new RegExp(`of migration group ${LAST_GROUP} removes ${FILE_STORE_FILE}, and ParcelStoreUsingSql, which replaces ParcelStoreUsingFiles as ParcelStore, is created in group ${REPLACEMENT_GROUP}`));
});

test("should report each removal of a replacement that a migration places in another group, the method that builds it included, when the steps were planned apart", () => {
  // given
  const model = createParcelModel();
  const currentTree = readParcelTree();
  const steps = [
    { number: 1, stage: "created classes", group: REPLACEMENT_GROUP, says: `creates ${SQL_STORE_FILE} with ParcelStoreUsingSql`, files: [SQL_STORE_FILE] },
    { number: 2, stage: "removals", group: WIRING_GROUP, says: "removes createParcelStoreUsingFiles, createParcelClock from ParcelWiring, once no caller uses them", files: [WIRING_FILE] },
    { number: 3, stage: "removals", group: LAST_GROUP, says: `removes the file ${FILE_STORE_FILE}`, files: [FILE_STORE_FILE] },
  ];

  // when
  const defects = findGroupOrderDefects(model, steps, currentTree);

  // then
  assert.deepEqual(defects.map(defect => defect.sentence.slice(0, defect.sentence.indexOf(", and "))), [
    `step 3 of migration group ${LAST_GROUP} removes ${FILE_STORE_FILE}`,
    `step 2 of migration group ${WIRING_GROUP} removes ParcelWiring#createParcelStoreUsingFiles`,
  ]);
});

test("should leave the removal in the last group and report nothing when no current tree is read", () => {
  // given
  const model = createParcelModel();

  // when
  const steps = listMigrationSteps(model);

  // then
  assert.deepEqual(describeRemovals(steps).filter(removal => removal.includes(FILE_STORE_FILE)), [`${LAST_GROUP} removes the file ${FILE_STORE_FILE}`]);
  assert.deepEqual(findGroupOrderDefects(model, steps), []);
});
