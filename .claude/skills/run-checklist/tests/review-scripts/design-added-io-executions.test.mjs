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
const { findAddedIoExecutionDefects } = await import(path.join(scripts, "check/AddedIoExecutions.mjs"));

const PARCELS = "src/main/java/parcels";

const PARCEL_DESK_FILE = `${PARCELS}/ParcelDesk.java`;

const PARCEL_STORE_FILE = `${PARCELS}/ParcelStore.java`;

const REVIEW_TEXT = "# Review";

const NO_REVIEW = null;

const CURRENT_PARCEL_DESK = `class ParcelDesk {
  private final ParcelStore parcelStore;

  public void releaseParcel(String parcelId) {
    parcelStore.release(parcelId);
  }
}
`;

const CURRENT_PARCEL_STORE = "interface ParcelStore {\n  void release(String parcelId);\n}\n";

// A parcel desk whose fix model gives the release of a parcel a second read of the store, which its current body does not run.
const createParcelModel = (exits, questions = []) => createDesignModel({
  version: 1,
  folders: [{ path: PARCELS, kind: "modified", innerAbstractions: [{ name: "ParcelDesk.java", kind: "modified" }, { name: "ParcelStore.java", kind: "modified" }] }],
  classes: [
    { file: PARCEL_DESK_FILE, kindWord: "class", name: "ParcelDesk", zone: "domain", does: "coordinates", fields: [{ name: "parcelStore", type: "ParcelStore" }],
      methods: [{ visibility: "public", name: "releaseParcel", parameters: [{ name: "parcelId", type: "String" }], returns: "void", body: "Owner owner = parcelStore.findOwner(parcelId);\nparcelStore.release(parcelId);" }] },
    { file: PARCEL_STORE_FILE, kindWord: "interface", name: "ParcelStore", zone: "spi", does: "translates",
      methods: [{ visibility: "public", name: "release", parameters: [{ name: "parcelId", type: "String" }], returns: "void" }, { visibility: "public", name: "findOwner", parameters: [{ name: "parcelId", type: "String" }], returns: "Owner" }] },
  ],
  decisions: { exits, questions },
});

const RELEASE_EXIT = { exit: "ParcelStore#release", from: "ParcelDesk#releaseParcel", does: "marks the parcel released" };

const FIND_OWNER_EXIT = { exit: "ParcelStore#findOwner", from: "ParcelDesk#releaseParcel", does: "reads the owner of the parcel" };

const readParcelTree = () => {
  const repositoryRoot = createTemporaryFolder("design-added-io-executions-");
  for (const [file, text] of [[PARCEL_DESK_FILE, CURRENT_PARCEL_DESK], [PARCEL_STORE_FILE, CURRENT_PARCEL_STORE]]) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return readCurrentTree(repositoryRoot);
};

test("should report a method of the current tree whose fix model runs more I/O executions than its current body when the plan comes from a run folder", () => {
  // given
  const model = createParcelModel([RELEASE_EXIT, FIND_OWNER_EXIT]);

  // when
  const defects = findAddedIoExecutionDefects(model, readParcelTree(), REVIEW_TEXT);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path}`), ["io-executions-added-by-a-fix false classes[0].methods[0]"]);
  assert.match(defects[0].sentence, /gives ParcelDesk#releaseParcel 2 I\/O executions, and its current body runs 1/);
});

test("should report nothing when the plan comes from no run folder, because a feature may add an I/O execution", () => {
  // given
  const model = createParcelModel([RELEASE_EXIT, FIND_OWNER_EXIT]);

  // when
  const defects = findAddedIoExecutionDefects(model, readParcelTree(), NO_REVIEW);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the model keeps the number of I/O executions of the current body", () => {
  // given
  const model = createParcelModel([RELEASE_EXIT]);

  // when
  const defects = findAddedIoExecutionDefects(model, readParcelTree(), REVIEW_TEXT);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when a question of the model names the added exit", () => {
  // given
  const question = { id: "owner-read", fact: "the release needs ParcelStore#findOwner, 1 read more per release", recommendation: "keep 1 statement", autonomous: "stop" };
  const model = createParcelModel([RELEASE_EXIT, FIND_OWNER_EXIT], [question]);

  // when
  const defects = findAddedIoExecutionDefects(model, readParcelTree(), REVIEW_TEXT);

  // then
  assert.deepEqual(defects, []);
});
