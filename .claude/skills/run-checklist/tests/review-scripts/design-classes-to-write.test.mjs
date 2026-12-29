import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const PLAN_MIGRATION = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts/planMigration.mjs");

const PARCELS = "src/main/java/parcels";

const PARCEL_TESTS = "src/test/java/parcels";

const SOURCE_OF_FILE = {
  [`${PARCELS}/ParcelDesk.java`]: "class ParcelDesk {\n  private ParcelShelf shelf;\n  public void acceptParcel(String parcelId) { shelf.store(parcelId); }\n}\n",
  [`${PARCELS}/ApiForParcels.java`]: "interface ApiForParcels {\n  void removeParcel(String parcelId);\n}\n",
  [`${PARCELS}/ParcelLabel.java`]: "class ParcelLabel {\n  public String format() { return \"\"; }\n}\n",
  [`${PARCEL_TESTS}/ParcelDeskTest.java`]: "class ParcelDeskTest {\n  void shouldStoreParcelWhenItIsAccepted() {}\n}\n",
};

const git = (repository, ...args) => execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args], { cwd: repository, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

const createParcelRepository = () => {
  const repository = createTemporaryFolder("design-classes-to-write-tree-");
  git(repository, "init", "--quiet", "--initial-branch=main");
  for (const [file, source] of Object.entries(SOURCE_OF_FILE)) {
    fs.mkdirSync(path.dirname(path.join(repository, file)), { recursive: true });
    fs.writeFileSync(path.join(repository, file), source);
  }
  git(repository, "add", "-A");
  git(repository, "commit", "--quiet", "-m", "accept parcels");
  return { repository, commit: git(repository, "rev-parse", "HEAD") };
};

const PARCEL_ID = { name: "parcelId", type: "String" };

const createParcelDesk = (fieldName = "shelf") => ({
  file: `${PARCELS}/ParcelDesk.java`, kindWord: "class", name: "ParcelDesk", group: 1,
  fields: [{ name: fieldName, type: "ParcelShelf" }],
  methods: [{ visibility: "public", name: "acceptParcel", parameters: [PARCEL_ID], returns: "void", unchanged: true }],
});

const createApiForParcels = (addedMethods = []) => ({
  file: `${PARCELS}/ApiForParcels.java`, kindWord: "interface", name: "ApiForParcels", group: 1,
  methods: [{ visibility: "public", name: "removeParcel", parameters: [PARCEL_ID], returns: "void", unchanged: true }, ...addedMethods],
});

const REMOVE_WHEN_STORED = { visibility: "public", name: "removeParcelWhenStored", parameters: [PARCEL_ID], returns: "boolean" };

const PARCEL_LABEL = {
  file: `${PARCELS}/ParcelLabel.java`, kindWord: "class", name: "ParcelLabel", group: 2,
  methods: [{ visibility: "public", name: "format", parameters: [], returns: "String", body: "return parcelId;" }],
};

const PARCEL_DESK_TEST = {
  file: `${PARCEL_TESTS}/ParcelDeskTest.java`, kindWord: "class", name: "ParcelDeskTest", group: 1,
  methods: [{ visibility: "package-private", name: "shouldStoreParcelWhenItIsAccepted", parameters: [], returns: "void", unchanged: true }],
};

const createParcelModel = (classes, listedClasses = classes) => {
  const folderPaths = [...new Set(listedClasses.map(theClass => path.posix.dirname(theClass.file)))];
  return {
    version: 1,
    folders: folderPaths.map(folderPath => ({ path: folderPath, kind: "modified", innerAbstractions: listedClasses.filter(theClass => path.posix.dirname(theClass.file) === folderPath).map(theClass => ({ name: path.posix.basename(theClass.file), kind: "modified" })) })),
    classes,
    decisions: {},
  };
};

const planTheLaterPlan = (modelBefore, model, words = []) => {
  const { repository, commit } = createParcelRepository();
  const resultsFolder = createTemporaryFolder("design-classes-to-write-results-");
  const planFolderBefore = path.join(resultsFolder, "plans", "1");
  fs.mkdirSync(planFolderBefore, { recursive: true });
  fs.writeFileSync(path.join(planFolderBefore, "design-model.json"), JSON.stringify(modelBefore));
  fs.writeFileSync(path.join(planFolderBefore, "plan-commit.txt"), `${commit}\n`);
  fs.writeFileSync(path.join(resultsFolder, "design-model.json"), JSON.stringify(model));
  const outPath = path.join(resultsFolder, "migration.json");
  const planned = spawnSync(process.execPath, [PLAN_MIGRATION, "--model", path.join(resultsFolder, "design-model.json"), "--repo", repository, "--out", outPath, "--classes", "", "--plan", "2", "--before", path.join(planFolderBefore, "design-model.json"), ...words], { encoding: "utf8" });
  return { ...planned, files: [...new Set(JSON.parse(fs.readFileSync(outPath, "utf8")).flatMap(step => step.files))] };
};

test("should plan an interface with a new method when --classes leaves it out", () => {
  // given
  const modelBefore = createParcelModel([createParcelDesk(), createApiForParcels()]);
  const model = createParcelModel([createParcelDesk(), createApiForParcels([REMOVE_WHEN_STORED])]);

  // when
  const planned = planTheLaterPlan(modelBefore, model);

  // then
  assert.equal(planned.status, 0, planned.stdout + planned.stderr);
  assert.deepEqual(planned.files, [`${PARCELS}/ApiForParcels.java`]);
  assert.match(planned.stdout, /^added class\tApiForParcels\t/m);
});

test("should plan a class with a group when the model of the plan before does not hold it", () => {
  // given
  const modelBefore = createParcelModel([createParcelDesk()]);
  const model = createParcelModel([createParcelDesk(), PARCEL_DESK_TEST]);

  // when
  const planned = planTheLaterPlan(modelBefore, model);

  // then
  assert.equal(planned.status, 0, planned.stdout + planned.stderr);
  assert.deepEqual(planned.files, [`${PARCEL_TESTS}/ParcelDeskTest.java`]);
});

test("should plan no step when the model adds a class with no group and only unchanged methods", () => {
  // given
  const modelBefore = createParcelModel([createParcelDesk()]);
  const { group, ...apiWithNoGroup } = createApiForParcels();
  const model = createParcelModel([createParcelDesk(), apiWithNoGroup]);

  // when
  const planned = planTheLaterPlan(modelBefore, model);

  // then
  assert.equal(planned.status, 0, planned.stdout + planned.stderr);
  assert.deepEqual(planned.files, []);
});

test("should plan no step when the model takes the field name that the writer chose", () => {
  // given
  const modelBefore = createParcelModel([createParcelDesk("parcelShelf")]);
  const model = createParcelModel([createParcelDesk("shelf")]);

  // when
  const planned = planTheLaterPlan(modelBefore, model);

  // then
  assert.equal(planned.status, 0, planned.stdout + planned.stderr);
  assert.deepEqual(planned.files, []);
});

test("should plan a class that no writer wrote when both models hold the same method and the tree lacks it", () => {
  // given
  const model = createParcelModel([createApiForParcels([REMOVE_WHEN_STORED])]);

  // when
  const planned = planTheLaterPlan(model, model);

  // then
  assert.equal(planned.status, 0, planned.stdout + planned.stderr);
  assert.deepEqual(planned.files, [`${PARCELS}/ApiForParcels.java`]);
});

test("should print class-left-out and exit 1 when no step touches the file of a changed class", () => {
  // given
  const modelBefore = createParcelModel([createParcelDesk()]);
  const unlistedApi = createApiForParcels([REMOVE_WHEN_STORED]);
  const model = createParcelModel([createParcelDesk(), unlistedApi], [createParcelDesk()]);

  // when
  const planned = planTheLaterPlan(modelBefore, model);

  // then
  assert.equal(planned.status, 1, planned.stdout + planned.stderr);
  assert.match(planned.stdout, /^defect\tclass-left-out\tApiForParcels of src\/main\/java\/parcels\/ApiForParcels\.java changes in this plan, and no step of the migration writes it;/m);
});

test("should name no added class when its group is planned whole", () => {
  // given
  const modelBefore = createParcelModel([createParcelDesk(), { ...PARCEL_LABEL, methods: [{ ...PARCEL_LABEL.methods[0], body: "return label;" }] }]);
  const model = createParcelModel([createParcelDesk(), PARCEL_LABEL]);

  // when
  const planned = planTheLaterPlan(modelBefore, model, ["--unfinished", "2"]);

  // then
  assert.equal(planned.status, 0, planned.stdout + planned.stderr);
  assert.deepEqual(planned.files, [`${PARCELS}/ParcelLabel.java`]);
  assert.doesNotMatch(planned.stdout, /^added class/m);
});
