import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CodeCaseRun } from "../scripts/headless/CodeCaseRun.mjs";
import { formatTheReview } from "../scripts/write-engine-review.mjs";

const COMPARE = fileURLToPath(new URL("../scripts/compare-engines.mjs", import.meta.url));

const REPOSITORY = fileURLToPath(new URL("../../../../", import.meta.url));

const CASE_NAME = "bale-store-adds-and-takes-bales";

const scratch = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "compare-engines-")));

const caseFolder = path.join(scratch, "cases", CASE_NAME);

const runRoot = path.join(scratch, "new");

const reviewFolder = path.join(runRoot, "run-001", "run");

const suite = path.join(scratch, "suite");

const writeText = (file, text) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};

const writeJson = (file, content) => writeText(file, JSON.stringify(content));

const CLASS_LINES = [
  "public class BaleStore {",
  "",
  "    private int bales;",
  "",
  "    public int addBales(int added) {",
  "        bales = bales + added;",
  "        return bales;",
  "    }",
  "",
  "    public int countBales(int removed) {",
  "        bales = bales - removed;",
  "        return bales;",
  "    }",
  "}",
];

const CHANGE = [
  "diff --git a/farm/BaleStore.java b/farm/BaleStore.java",
  "new file mode 100644",
  "index 0000000..1111111",
  "--- /dev/null",
  "+++ b/farm/BaleStore.java",
  `@@ -0,0 +1,${CLASS_LINES.length} @@`,
  ...CLASS_LINES.map(line => `+${line}`),
  "",
].join("\n");

const EXPECTATION = [
  `# ${CASE_NAME}`, "", "## Simplicity", "",
  "1. Method `BaleStore#countBales`", "   - Prediction Failure", "",
  "2. Class `BaleStore`", "   - Over-Extraction", "",
  "## Must not appear", "",
  "Method `addBales` in `BaleStore`, Prediction Failure, because the name says what it does", "",
].join("\n");

const PRESENT_REVIEW = [
  "## Simplicity", "",
  "1. Method `addBales` in `BaleStore`", "   - Prediction Failure", "",
].join("\n");

function findId(abstractions, name) {
  return abstractions.find(abstraction => abstraction.name === name).id;
}

before(async () => {
  writeText(path.join(caseFolder, "change.diff"), CHANGE);
  writeText(path.join(caseFolder, "expected.md"), EXPECTATION);

  await new CodeCaseRun({ run: { folder: "run-001", caseFolder, repeat: 1 }, runRoot, versionFolder: REPOSITORY, asksWholeCases: true }).prepare();
  const { abstractions } = JSON.parse(fs.readFileSync(path.join(reviewFolder, "abstractions.json"), "utf8"));
  const [countResult, addResult] = ["countBales", "addBales"].map(name => ({ target: { ids: [findId(abstractions, name)] }, checkId: "PF/misleadingName", failure: "Prediction Failure", findings: [] }));
  const recordId = countResult.target.ids[0];
  countResult.findings = [{
    ...countResult,
    id: "F1",
    reportedAt: { recordId },
    state: "fail",
    claim: "the name counts and the body takes bales away",
    citations: [{ field: "text", recordId, place: { source: "farm/BaleStore.java", fromLine: 11, toLine: 11 } }],
    joinedRecordIds: [],
  }];
  writeJson(path.join(reviewFolder, "results.json"), { version: 5, checkResults: [countResult, addResult], joinedFindings: [] });
  writeJson(path.join(runRoot, "run-001", "done.json"), { repeat: 1 });
  writeJson(path.join(runRoot, "round.json"), { runs: [{ folder: "run-001", repeat: 1, caseFolder, isACodeCase: true }] });

  writeText(path.join(suite, "cases.txt"), `${CASE_NAME}\n`);
  writeJson(path.join(suite, "case-map.json"), { "case-01": CASE_NAME });
  writeText(path.join(suite, "runs", "rep-1", "case-01", "review.md"), PRESENT_REVIEW);
  writeJson(path.join(scratch, "present-usage.json"), { dollars: 4.5, wall_seconds: 300 });
});

after(() => fs.rmSync(scratch, { recursive: true, force: true }));

const runCompare = (...extra) => spawnSync(process.execPath, [COMPARE, "--present", suite, "--new", runRoot, "--cases", path.join(scratch, "cases"), ...extra], { encoding: "utf8" });

test("should print the findings of both engines and leave out the failure that the new engine does not check when both have run", () => {
  const compared = runCompare("--present-usage", path.join(scratch, "present-usage.json"));

  assert.equal(compared.status, 0, compared.stderr);
  assert.match(compared.stdout, /2 line\(s\) of 1 case\(s\) compared/);
  assert.match(compared.stdout, /found, of 1 expected +0 +1\n/);
  assert.match(compared.stdout, /missed +1 +0\n/);
  assert.match(compared.stdout, /wrong, of 1 forbidden +1 +0\n/);
  assert.match(compared.stdout, /cost in dollars +4\.50 +not measured\n/);
  assert.match(compared.stdout, /NOT CHECKED[^\n]*\n {2}Over-Extraction: 1 line\(s\)\n/);
});

test("should write the review with the paths of the repository when it compares a run", () => {
  runCompare();

  const review = fs.readFileSync(path.join(reviewFolder, "review.md"), "utf8");
  assert.match(review, /1\. Method `countBales` in `BaleStore`\n {3}- Prediction Failure\n/);
  assert.match(review, /- Place: `farm\/BaleStore\.java:11`/);
  assert.ok(!review.includes(scratch));
});

test("should name the joined places and put a question under To consider when results hold them", () => {
  const abstractionsFile = {
    abstractions: [
      { id: "shop", scale: "module", name: "shop/order" },
      { id: "order", scale: "class", name: "Order", enclosingAbstractionId: "shop" },
      { id: "cancel", scale: "method", name: "cancel", enclosingAbstractionId: "order" },
      { id: "step", name: "a step", enclosingAbstractionId: "cancel" },
    ],
  };
  const question = { reportedAt: { recordId: "step" }, state: "to consider", failure: "Fail Fast", claim: "is the failure told?", citations: [], joinedRecordIds: ["shop", "order"] };

  const review = formatTheReview({ standingFindings: [question] }, abstractionsFile);

  assert.match(review, /## To consider\n\n1\. Method `cancel` in `Order`\n {3}- Fail Fast\n/);
  assert.match(review, /- Also in `shop\/order`; `Order`\n/);
});
