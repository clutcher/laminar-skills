import { createTemporaryFolder } from "../../../run-checklist/tests/review-scripts/temporary-folders.mjs";
import { findMainWorktreeRoot, findRepositoryRoot } from "../../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const SCRIPTS = path.resolve(here, "../../scripts/one-shot");
const ROUND_2_DECIDED = path.join(SCRIPTS, "round-2-decided.mjs");
const UNION_WRITER = path.join(SCRIPTS, "write-union-review.mjs");
const PLUGIN_ROOT = path.resolve(findRepositoryRoot(here), "plugins/laminar");
const STORED_ROUND_1 = path.join(findMainWorktreeRoot(findRepositoryRoot(here)), ".workspace/eval-runs/one-shot/run-027");

const DESIGNER = "designer list";
const GRADER_ONLY = "grader only, round 1";

const createEntry = (displayName, check, list) => ({ displayName, check, reason: "fix apart", says: "decided in round 1", ...(list ? { list } : {}) });

const writeJson = (folder, name, value) => {
  const filePath = path.join(folder, name);
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`);
  return filePath;
};

const readJson = filePath => JSON.parse(fs.readFileSync(filePath, "utf8"));

const runRound2Decided = (...args) => execFileSync("node", [ROUND_2_DECIDED, ...args], { encoding: "utf8" });

const createResult = ({ displayName, check, scale, file, line, accepted }) => ({
  ruleId: check,
  level: "warning",
  properties: { abstraction: displayName, check, scale },
  locations: [{ physicalLocation: { artifactLocation: { uri: file }, region: { startLine: line } } }],
  ...(accepted ? { suppressions: [{ kind: "external", status: "accepted" }] } : {}),
});

test("should give the grader only the grader-only keys of round 1 and the case, each once, when the merged list is written", () => {
  const folder = createTemporaryFolder("round-2-merge-");
  const graderFile = writeJson(folder, "grader-decided.json", [
    createEntry("Desk", "S1", DESIGNER),
    createEntry("Policy", "S1", GRADER_ONLY),
    createEntry("Desk#renew", "S5", GRADER_ONLY),
  ]);
  const caseFile = writeJson(folder, "decided-by-the-case.json", [createEntry("Members#getMember", "CP4"), createEntry("Policy", "S1")]);
  const mergedFile = path.join(folder, "merged.json");

  runRound2Decided("merge", graderFile, mergedFile, caseFile);

  const keys = readJson(mergedFile).map(entry => `${entry.check} ${entry.displayName}`);
  assert.deepEqual(keys, ["S1 Policy", "S5 Desk#renew", "CP4 Members#getMember"]);
});

test("should mark each decided line with its list when the grade of round 2 is marked", () => {
  const folder = createTemporaryFolder("round-2-mark-");
  const graderFile = writeJson(folder, "grader-decided.json", [createEntry("Desk", "S2", DESIGNER), createEntry("Policy", "S1", GRADER_ONLY), createEntry("Policy#check", "S1", GRADER_ONLY)]);
  const sarifFile = writeJson(folder, "review.sarif", { runs: [{ results: [
    createResult({ displayName: "Desk", check: "S2", scale: "Class", file: "src/Desk.java", line: 3, accepted: true }),
    createResult({ displayName: "Policy", check: "S1", scale: "Class", file: "src/Policy.java", line: 1 }),
  ] }] });
  const gradeFile = path.join(folder, "grade.txt");
  fs.writeFileSync(gradeFile, [
    "kept on the change: class 0",
    "to consider on the change: 0",
    "  decided by the case: class S1 Policy src/Policy.java:1",
    "  decided by the case: method CP4 Members#getMember src/Members.java:9",
    "apart, not graded: decided by the design 1 · decided by the case 2",
    "",
  ].join("\n"));
  const gradeJsonFile = writeJson(folder, "grade.json", { gradeLine: "one shot: yes" });

  runRound2Decided("mark", gradeFile, gradeJsonFile, graderFile, sarifFile);

  assert.deepEqual(fs.readFileSync(gradeFile, "utf8").split("\n"), [
    "kept on the change: class 0",
    "to consider on the change: 0",
    "  decided (grader only, round 1): class S1 Policy src/Policy.java:1",
    "  decided by the case: method CP4 Members#getMember src/Members.java:9",
    "  decided (designer list): class S2 Desk src/Desk.java:3",
    "apart, not graded: decided by the design 1 · decided by the case 2",
    "round 2 decided lines: designer list 1 · grader only, round 1 1 · by the case 1",
    "",
  ]);
  assert.deepEqual(readJson(gradeJsonFile).round2Decided.map(decided => `${decided.list} ${decided.check} ${decided.displayName || decided.text}`), ["grader only, round 1 S1 Policy", "the case CP4 Members#getMember src/Members.java:9", "designer list S2 Desk"]);
});

test("should list every decided key of round 1 for the grader, the carried ones as the designer list, when the union of round 2 is written", { skip: !fs.existsSync(path.join(STORED_ROUND_1, "review", "review.sarif")) && "the stored run-027 is absent" }, () => {
  const folder = createTemporaryFolder("round-2-union-");
  const inputFolder = path.join(folder, "input-review");
  const graderCaseFile = writeJson(folder, "decided-by-the-case.json", [createEntry("Members#getMember", "CP4")]);
  const review = path.join(STORED_ROUND_1, "review");

  execFileSync("node", [UNION_WRITER, PLUGIN_ROOT, review, review, inputFolder, "--decided-review", path.join(STORED_ROUND_1, "results/plans/1/decided-review.json"), "--grader-case-decided", graderCaseFile], { encoding: "utf8" });

  const carried = new Set(readJson(path.join(inputFolder, "decided.json")).map(entry => `${entry.check} ${entry.displayName}`));
  const graderList = readJson(path.join(inputFolder, "grader-decided.json"));
  const keys = graderList.map(entry => `${entry.check} ${entry.displayName}`);
  assert.equal(new Set(keys).size, keys.length);
  for (const entry of graderList) assert.equal(entry.list, carried.has(`${entry.check} ${entry.displayName}`) ? DESIGNER : GRADER_ONLY);
  assert.equal(graderList.filter(entry => entry.list === DESIGNER).length, carried.size);
  assert.ok(keys.includes("CP4 Members#getMember"));
  assert.ok(graderList.some(entry => entry.list === GRADER_ONLY && entry.source === "plan 1 of round 1"));
});
