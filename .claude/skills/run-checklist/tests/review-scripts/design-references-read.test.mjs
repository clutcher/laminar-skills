import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const FINISH_SCRIPT = path.join(scripts, "finishModel.mjs");
const REPAIR_JOBS_MODEL = path.join(here, "fixtures/design/repair-jobs-design-model.json");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findReferencesReadDefects } = await import(path.join(scripts, "check/ReferencesRead.mjs"));

const BAKERY = "src/bakery/orders";

const READ_WHOLE = ["references/naming.md", "references/methods.md", "references/correctness.md", "references/comments.md", "references/performance.md", "references/tests.md"];

const READ_BY_SECTION = ["references/classes.md sections 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12", "references/modules.md sections 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13"];

const TYPESCRIPT_CONVENTIONS = "conventions/typescript.md";

const SCHEDULE_THE_BAKE = { visibility: "public", name: "scheduleBake", parameters: [{ name: "order", type: "CakeOrder" }], returns: "BakeSlot" };

const createTheOvenModel = ({ ovenFileKind = "modified", scheduleBake = SCHEDULE_THE_BAKE, referencesRead } = {}) => createDesignModel({
  version: 1,
  folders: [{ path: BAKERY, kind: "modified", innerAbstractions: [{ name: "OvenPlanner.ts", kind: ovenFileKind }] }],
  classes: [{ file: `${BAKERY}/OvenPlanner.ts`, kindWord: "class", name: "OvenPlanner", exposed: true, does: "computes", fields: [], methods: [scheduleBake] }],
  decisions: referencesRead === undefined ? {} : { referencesRead },
});

const listCodesAndPaths = defects => defects.map(defect => `${defect.code} ${defect.path}`);

test("should report the key missing when a plan that writes a method has no referencesRead", () => {
  // given
  const model = createTheOvenModel();

  // when
  const defects = findReferencesReadDefects(model);

  // then
  assert.deepEqual(listCodesAndPaths(defects), ["key-missing decisions.referencesRead"]);
  assert.match(defects[0].sentence, /^the key referencesRead is required where the plan writes a body, a name or a signature, and is missing/);
});

test("should report nothing when a carried plan writes nothing and has no referencesRead", () => {
  // given
  const model = createTheOvenModel({ scheduleBake: { ...SCHEDULE_THE_BAKE, unchanged: true } });

  // when
  const defects = findReferencesReadDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report the key missing when a carried plan renames a method marked unchanged", () => {
  // given
  const model = createTheOvenModel({ scheduleBake: { ...SCHEDULE_THE_BAKE, unchanged: true, oldName: "planBake" } });

  // when
  const defects = findReferencesReadDefects(model);

  // then
  assert.deepEqual(listCodesAndPaths(defects), ["key-missing decisions.referencesRead"]);
});

test("should report the conventions file not read when the list misses the file of a language the plan creates", () => {
  // given
  const model = createTheOvenModel({ ovenFileKind: "created", referencesRead: [...READ_WHOLE, ...READ_BY_SECTION] });

  // when
  const defects = findReferencesReadDefects(model);

  // then
  assert.deepEqual(listCodesAndPaths(defects), ["code-style-file-not-read decisions.referencesRead"]);
  assert.equal(defects[0].sentence, "the plan writes a body, a name or a signature, and referencesRead does not list conventions/typescript.md, the conventions file of TypeScript, a language of the files the plan creates or modifies; read it and list it, by its path relative to the folder of the skill code-style");
});

test("should report each section not read when the list names a file read by section with too few sections", () => {
  // given
  const model = createTheOvenModel({ referencesRead: [...READ_WHOLE, "references/classes.md sections 1, 2, 4", READ_BY_SECTION[1], TYPESCRIPT_CONVENTIONS] });

  // when
  const defects = findReferencesReadDefects(model);

  // then
  assert.deepEqual(defects.map(defect => defect.sentence), ["the plan writes a body, a name or a signature, and referencesRead does not list the sections 3, 5, 6, 7, 8, 9, 11, 12 of references/classes.md, which SKILL.md, section 7, has the designer read; read it and list it, by its path relative to the folder of the skill code-style"]);
});

test("should report nothing when the list holds every file of section 7 and the conventions file of the language", () => {
  // given
  const model = createTheOvenModel({ referencesRead: [...READ_WHOLE, ...READ_BY_SECTION, TYPESCRIPT_CONVENTIONS] });

  // when
  const defects = findReferencesReadDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should accept a file read whole where section 7 reads it by section and a path that starts from the skill design", () => {
  // given
  const model = createTheOvenModel({ referencesRead: [...READ_WHOLE.map(file => `../code-style/${file}`), "references/classes.md", "references/modules.md", TYPESCRIPT_CONVENTIONS] });

  // when
  const defects = findReferencesReadDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should copy referencesRead of the model into outcome.json when the finish command passes", () => {
  // given
  const resultsFolder = createTemporaryFolder("design-references-read-");
  const modelPath = path.join(resultsFolder, "design-model.json");
  fs.copyFileSync(REPAIR_JOBS_MODEL, modelPath);
  const { referencesRead } = JSON.parse(fs.readFileSync(REPAIR_JOBS_MODEL, "utf8")).decisions;

  // when
  const run = spawnSync(process.execPath, [FINISH_SCRIPT, "--model", modelPath, "--results", resultsFolder], { encoding: "utf8" });

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  const outcome = JSON.parse(fs.readFileSync(path.join(resultsFolder, "plans/1/outcome.json"), "utf8"));
  assert.ok(referencesRead.includes("conventions/java.md"));
  assert.deepEqual(outcome.referencesRead, referencesRead);
});
