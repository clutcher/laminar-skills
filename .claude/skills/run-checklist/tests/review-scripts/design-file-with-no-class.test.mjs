import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { listFindingEntries } = await import(path.join(scripts, "plan/FindingList.mjs"));

const RENTALS_FOLDER = "src/main/java/rentals";
const RETURN_DESK_FILE = `${RENTALS_FOLDER}/ReturnDesk.java`;
const SETTINGS_FOLDER = "src/main/resources";
const SETTINGS_FILE = `${SETTINGS_FOLDER}/application.yml`;
const GUIDE_FOLDER = "docs";
const GUIDE_FILE = `${GUIDE_FOLDER}/return-desk.md`;
const GROUP_OF_THE_LATE_FEE_KEY = 2;

const RETURN_DESK_TEXT = "package rentals;\npublic class ReturnDesk {\n  public int closeRental(int daysLate) { return daysLate * 2; }\n}\n";

// The guide quotes the return desk in a code example, and the example declares a class the tree does not hold.
const GUIDE_TEXT = "# The return desk\n\nCall ReturnDesk#closeRental when a bike comes back.\n\n```java\nclass LateBikeExample {\n  int fee = new ReturnDesk().closeRental(3);\n}\n```\n";

const writeFile = (repositoryRoot, file, text) => {
  fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
  fs.writeFileSync(path.join(repositoryRoot, file), text);
};

const createRentalRepository = () => {
  const repositoryRoot = createTemporaryFolder("design-rental-no-class-repo-");
  writeFile(repositoryRoot, RETURN_DESK_FILE, RETURN_DESK_TEXT);
  writeFile(repositoryRoot, SETTINGS_FILE, "rentals:\n  late-fee: 2\n");
  writeFile(repositoryRoot, GUIDE_FILE, GUIDE_TEXT);
  return repositoryRoot;
};

// The return desk renames closeRental to closeLoan in group 1, and the key of the late fee of the config file goes with the class of group 2.
const createRentalModel = ({ withSettings = true, withGuide = true, settingsGroup = GROUP_OF_THE_LATE_FEE_KEY } = {}) => ({
  version: 1,
  folders: [
    { path: RENTALS_FOLDER, kind: "modified", innerAbstractions: [{ name: "ReturnDesk.java", kind: "modified" }] },
    ...(withSettings ? [{ path: SETTINGS_FOLDER, kind: "modified", innerAbstractions: [{ name: "application.yml", kind: "modified", ...(settingsGroup === null ? {} : { group: settingsGroup }) }] }] : []),
    ...(withGuide ? [{ path: GUIDE_FOLDER, kind: "modified", innerAbstractions: [{ name: "return-desk.md", kind: "modified" }] }] : []),
  ],
  classes: [{
    file: RETURN_DESK_FILE, kindWord: "class", name: "ReturnDesk", group: 1, zone: "domain", exposed: true, does: "computes",
    methods: [{ visibility: "public", name: "closeLoan", oldName: "closeRental", returns: "int", parameters: [{ name: "daysLate", type: "int" }] }],
  }],
  decisions: { stops: [] },
});

// The finding of the run folder on the key of the late fee, which findings.json gives no group because no class holds the key.
const FINDING_ON_THE_LATE_FEE_KEY = { number: 3, check: "S2", displayName: "rentals#late-fee", scale: "variable", file: SETTINGS_FILE, group: null, testCode: false };

const runPlanMigration = model => {
  const repositoryRoot = createRentalRepository();
  const folder = createTemporaryFolder("design-rental-no-class-results-");
  const modelPath = path.join(folder, "design-model.json");
  const findingsPath = path.join(folder, "findings.json");
  const migrationPath = path.join(folder, "migration.json");
  fs.writeFileSync(modelPath, JSON.stringify(model, null, 2));
  fs.writeFileSync(findingsPath, JSON.stringify([FINDING_ON_THE_LATE_FEE_KEY], null, 2));
  const planned = spawnSync(process.execPath, [path.join(scripts, "planMigration.mjs"), "--model", modelPath, "--repo", repositoryRoot, "--findings", findingsPath, "--out", migrationPath], { encoding: "utf8" });
  return { planned, steps: fs.existsSync(migrationPath) ? JSON.parse(fs.readFileSync(migrationPath, "utf8")) : [] };
};

const runDesignCheck = model => {
  const repositoryRoot = createRentalRepository();
  const modelPath = path.join(createTemporaryFolder("design-rental-no-class-check-"), "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(model, null, 2));
  return spawnSync(process.execPath, [path.join(scripts, "checkDesign.mjs"), "--model", modelPath, "--repo", repositoryRoot], { encoding: "utf8" });
};

const listDefectCodes = output => output.split("\n").filter(line => line.startsWith("defect\t")).map(line => line.split("\t")[1]);

test("should give a finding on a key of a config file the group that the inner abstraction of the file gives", () => {
  // when
  const { planned, steps } = runPlanMigration(createRentalModel());

  // then
  assert.equal(planned.status, 0, planned.stdout + planned.stderr);
  const findingStep = steps.find(step => step.says === "fixes finding 3: S2 on rentals#late-fee");
  assert.deepEqual([findingStep.group, findingStep.files], [GROUP_OF_THE_LATE_FEE_KEY, [SETTINGS_FILE]]);
});

test("should give a finding on a key of a config file the group of its folder where the inner abstraction of the file gives none", () => {
  // when
  const { planned, steps } = runPlanMigration(createRentalModel({ settingsGroup: null }));

  // then
  assert.equal(planned.status, 0, planned.stdout + planned.stderr);
  assert.equal(steps.find(step => step.says === "fixes finding 3: S2 on rentals#late-fee").group, 1);
});

test("should report a finding on a key of a config file that the model does not list with the fix of listing the file", () => {
  // when
  const { planned } = runPlanMigration(createRentalModel({ withSettings: false }));

  // then
  assert.equal(planned.status, 1, planned.stdout + planned.stderr);
  assert.match(planned.stdout, /^defect\tfinding-without-group\tfinding 3: S2 on rentals#late-fee stands in src\/main\/resources\/application.yml, .*; list the file as a modified inner abstraction of its folder, with the group of the class whose change goes with it$/m);
});

test("should ask for no listing of a document when a rename leaves its old name in it", () => {
  // when
  const { planned, steps } = runPlanMigration(createRentalModel({ withGuide: false }));

  // then
  assert.doesNotMatch(planned.stdout, /step-on-unlisted-file/);
  assert.deepEqual(steps.filter(step => step.files.includes(GUIDE_FILE)).map(step => step.says.split(":")[0]), ["updates the documents that still hold a name this group renames or removes"]);
});

test("should keep a listed document out of the step of the rename and in the step of the documents", () => {
  // when
  const { planned, steps } = runPlanMigration(createRentalModel());

  // then
  assert.doesNotMatch(planned.stdout, /step-on-unlisted-file/);
  assert.ok(!steps.find(step => step.says.startsWith("renames ReturnDesk#closeRental to closeLoan")).files.includes(GUIDE_FILE));
  assert.ok(steps.find(step => step.says.startsWith("updates the documents that still hold a name")).files.includes(GUIDE_FILE));
});

test("should read no class from the code example of a modified document", () => {
  // when
  const checked = runDesignCheck(createRentalModel());

  // then
  assert.ok(!listDefectCodes(checked.stdout).includes("current-class-unaccounted"), checked.stdout);
});

test("should report a migration group on the inner abstraction of a file that holds a class of the model", () => {
  // given
  const model = createRentalModel();
  model.folders[0].innerAbstractions[0].group = 1;

  // when
  const checked = runDesignCheck(model);

  // then
  const groupLines = checked.stdout.split("\n").filter(line => line.startsWith("defect\tgroup-on-modelled-inner-abstraction\t"));
  assert.equal(groupLines.length, 1, checked.stdout);
  assert.match(groupLines[0], /\tsrc\/main\/java\/rentals\/ReturnDesk.java holds group 1 on its inner abstraction/);
});

test("should write into findings.json the group that the inner abstraction of a config file gives", () => {
  // given
  const model = createDesignModel(createRentalModel());
  const run = {
    items: [{ number: 3, findings: [{ index: 0 }] }],
    findings: [{ index: 0, check: "S2", displayName: "rentals#late-fee", scale: "variable", testCode: false, places: [{ file: SETTINGS_FILE, line: 2 }] }],
  };

  // when
  const entries = listFindingEntries(model, run, new Map());

  // then
  assert.deepEqual(entries.map(entry => [entry.number, entry.group]), [[3, GROUP_OF_THE_LATE_FEE_KEY]]);
});
