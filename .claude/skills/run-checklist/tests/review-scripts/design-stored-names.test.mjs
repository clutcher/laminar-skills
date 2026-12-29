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
const { findStoredNameDefects } = await import(path.join(scripts, "check/StoredNames.mjs"));

const PARCELS = "src/main/java/parcels";

const PARCEL_FILE = `${PARCELS}/ParcelLabel.java`;

const STORED_JSON_TEST_FILE = "src/test/java/parcels/ParcelLabelStoredJsonTest.java";

const LABEL_RESOURCE_FILE = "src/main/resources/parcel-labels.json";

const createTheModel = fieldName => createDesignModel({
  version: 1,
  folders: [{ path: PARCELS, kind: "modified", innerAbstractions: [{ name: "ParcelLabel.java", kind: "modified" }] }],
  classes: [{ file: PARCEL_FILE, kindWord: "class", name: "ParcelLabel", fields: [{ visibility: "private", name: fieldName, type: "String", oldName: "text" }] }],
  decisions: {},
});

const readTheTree = files => {
  const repositoryRoot = createTemporaryFolder("design-stored-names-");
  for (const [file, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return readCurrentTree(repositoryRoot);
};

test("should report a recheck case when a test file that names the class quotes the old name of a renamed field", () => {
  // given
  const currentTree = readTheTree({
    [PARCEL_FILE]: "class ParcelLabel {\n  private String text;\n}\n",
    [STORED_JSON_TEST_FILE]: "class ParcelLabelStoredJsonTest {\n  String json = \"{\\\"text\\\": \\\"fragile\\\"}\";\n  ParcelLabel label;\n}\n",
  });

  // when
  const defects = findStoredNameDefects(createTheModel("labelText"), currentTree);

  // then
  assert.equal(defects.length, 1);
  assert.equal(defects[0].code, "renamed-field-has-stored-name");
  assert.equal(defects[0].recheck, true);
  assert.equal(defects[0].path, "classes[0].fields[0].oldName");
  assert.match(defects[0].sentence, /^ParcelLabel\.labelText renames text, which stands quoted in src\/test\/java\/parcels\/ParcelLabelStoredJsonTest\.java, where the file also names ParcelLabel, so text is a stored name, and the rename changes what data already stored or sent under text reads; follow the project's conventions on renames of stored names$/);
});

test("should report a resource file that names the class and quotes the old name", () => {
  // given
  const currentTree = readTheTree({
    [PARCEL_FILE]: "class ParcelLabel {\n  private String text;\n}\n",
    [LABEL_RESOURCE_FILE]: "[{\"type\": \"ParcelLabel\", \"text\": \"fragile\"}]\n",
  });

  // when
  const defects = findStoredNameDefects(createTheModel("labelText"), currentTree);

  // then
  assert.equal(defects.length, 1);
});

test("should not report a quoted old name in a file that does not name the class, or an unquoted one", () => {
  // given
  const currentTree = readTheTree({
    [PARCEL_FILE]: "class ParcelLabel {\n  private String text;\n}\n",
    "src/test/java/parcels/ShelfTest.java": "class ShelfTest {\n  String json = \"{\\\"text\\\": 1}\";\n}\n",
    [STORED_JSON_TEST_FILE]: "class ParcelLabelStoredJsonTest {\n  ParcelLabel label;\n  String text = label.text;\n}\n",
  });

  // when
  const defects = findStoredNameDefects(createTheModel("labelText"), currentTree);

  // then
  assert.deepEqual(defects, []);
});

const SHIPPING_SETTINGS = "src/main/java/shipping";

const SETTINGS_FILE = `${SHIPPING_SETTINGS}/DispatchSettings.java`;

const createTheSettingsModel = (oldName, fieldName) => createDesignModel({
  version: 1,
  folders: [{ path: SHIPPING_SETTINGS, kind: "modified", innerAbstractions: [{ name: "DispatchSettings.java", kind: "modified" }] }],
  classes: [{ file: SETTINGS_FILE, kindWord: "class", name: "DispatchSettings", fields: [{ visibility: "private", name: fieldName, type: "String", oldName }] }],
  decisions: {},
});

test("should report a renamed field when a yml file holds its old name as a kebab key, also where no file names the class", () => {
  // given
  const currentTree = readTheTree({
    [SETTINGS_FILE]: "class DispatchSettings {\n  private String labelFolder;\n}\n",
    "src/main/resources/application.yml": "shipping:\n  dispatch:\n    label-folder: /var/labels\n",
  });

  // when
  const defects = findStoredNameDefects(createTheSettingsModel("labelFolder", "printFolder"), currentTree);

  // then
  assert.equal(defects.length, 1);
  assert.equal(defects[0].code, "renamed-field-has-stored-name");
  assert.equal(defects[0].recheck, true);
  assert.match(defects[0].sentence, /^DispatchSettings\.printFolder renames labelFolder, which stands as a key, label-folder, label_folder, LABEL_FOLDER, in src\/main\/resources\/application\.yml, so labelFolder is a stored name, and the rename changes what data already stored or sent under labelFolder reads;/);
});

test("should report a renamed field when a test sets its old name as an environment variable in upper snake case", () => {
  // given
  const currentTree = readTheTree({
    [SETTINGS_FILE]: "class DispatchSettings {\n  private String labelFolder;\n}\n",
    "src/test/java/shipping/DispatchIntegrationTest.java": "class DispatchIntegrationTest {\n  Map<String, String> environment = Map.of(\"LABEL_FOLDER\", \"/tmp\");\n}\n",
  });

  // when
  const defects = findStoredNameDefects(createTheSettingsModel("labelFolder", "printFolder"), currentTree);

  // then
  assert.equal(defects.length, 1);
  assert.match(defects[0].sentence, /in src\/test\/java\/shipping\/DispatchIntegrationTest\.java, so labelFolder is a stored name/);
});

test("should report nothing when an old name of 1 word stands as a key in a yml file", () => {
  // given
  const currentTree = readTheTree({
    [SETTINGS_FILE]: "class DispatchSettings {\n  private String folder;\n}\n",
    "src/main/resources/application.yml": "shipping:\n  dispatch:\n    folder: /var/labels\n",
  });

  // when
  const defects = findStoredNameDefects(createTheSettingsModel("folder", "printFolder"), currentTree);

  // then
  assert.deepEqual(defects, []);
});

test("should not report a kebab key form that stands inside a longer key with an extra word", () => {
  // given
  const currentTree = readTheTree({
    [SETTINGS_FILE]: "class DispatchSettings {\n  private String labelFolder;\n}\n",
    "src/main/resources/application.yml": "shipping:\n  dispatch:\n    archived-label-folder: /var/old\n    label-folder-size: 10\n",
    "src/test/java/shipping/DispatchSettingsTest.java": "class DispatchSettingsTest {\n  String property = \"shipping.dispatch.archived-label-folder=/tmp\";\n}\n",
  });

  // when
  const defects = findStoredNameDefects(createTheSettingsModel("labelFolder", "printFolder"), currentTree);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when a renamed constant in upper snake case stands unquoted in a test as a reference in code", () => {
  // given
  const currentTree = readTheTree({
    [SETTINGS_FILE]: "class DispatchSettings {\n  static final String LABEL_FOLDER = \"labels\";\n}\n",
    "src/test/java/shipping/DispatchSettingsTest.java": "class DispatchSettingsTest {\n  String folder = DispatchSettings.LABEL_FOLDER;\n}\n",
  });

  // when
  const defects = findStoredNameDefects(createTheSettingsModel("LABEL_FOLDER", "PRINT_FOLDER"), currentTree);

  // then
  assert.deepEqual(defects, []);
});
