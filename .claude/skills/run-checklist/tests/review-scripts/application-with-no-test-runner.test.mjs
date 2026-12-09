import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { removeScratchRepositories, scratchChange, scripts, WalkedExtract } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { IoRuleCache } = await import(path.join(scripts, "review/prepare/io/IoRuleCache.mjs"));
const { ReviewFilter, NO_FILTER } = await import(path.join(scripts, "review/prepare/selection/ReviewFilter.mjs"));
const { MergeStep } = await import(path.join(scripts, "review/merge/MergeStep.mjs"));
const { RenderStep } = await import(path.join(scripts, "review/render/RenderStep.mjs"));

test.after(removeScratchRepositories);

const packageJson = fields => JSON.stringify({ name: "orchard", version: "1.0.0", ...fields }, null, 2).split("\n");

const NPM_INIT_SCRIPTS = { scripts: { test: "echo \"Error: no test specified\" && exit 1" } };

const JEST_SETUP = { scripts: { test: "jest" }, devDependencies: { jest: "29.7.0" } };

const harvestPlanner = days => [
  "export function countPickingDays(rows: number): number {",
  `  return rows * ${days};`,
  "}",
];

const harvestPlannerSpec = () => [
  "import { countPickingDays } from \"./harvest-planner\";",
  "",
  "it(\"should plan two picking days when the orchard has one row\", () => {",
  "  expect(countPickingDays(1)).toBe(2);",
  "});",
];

const crateLabel = weight => [
  "export function formatCrateLabel(variety: string): string {",
  `  return \`\${variety} ${weight} kg\`;`,
  "}",
];

const ORCHARD_BASE = {
  "orchard-web/package.json": packageJson(NPM_INIT_SCRIPTS),
  "orchard-web/src/crate-label.ts": crateLabel(12),
  "orchard-api/package.json": packageJson(JEST_SETUP),
  "orchard-api/src/harvest-planner.ts": harvestPlanner(2),
  "orchard-api/src/harvest-planner.spec.ts": harvestPlannerSpec(),
};

const BOTH_APPLICATIONS_CHANGED = {
  "orchard-web/src/crate-label.ts": crateLabel(15),
  "orchard-api/src/harvest-planner.ts": harvestPlanner(3),
};

const reviewedWithNoJudgeFinding = (base, change, filter = NO_FILTER) => {
  const { repository } = scratchChange(base, change);
  const runFolder = createTemporaryFolder("laminar-no-test-runner-run-");
  const walked = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  walked.run();
  const written = walked.writeTo(runFolder);
  const prepared = new PrepareStep(written, { ruleCache: new IoRuleCache(path.join(runFolder, "rules")), filter }).run();
  prepared.writeTo(runFolder);
  fs.writeFileSync(path.join(runFolder, "returns", "possible-findings.json"), JSON.stringify({ findings: [], covered: [], notRun: [] }));
  fs.writeFileSync(path.join(runFolder, "returns", "verdicts.json"), JSON.stringify({ verifierVerdict: "", verdicts: [] }));
  const merged = new MergeStep(runFolder, path.join(runFolder, "returns", "possible-findings.json"), { ruleCache: new IoRuleCache(path.join(runFolder, "rules")) }).run();
  merged.writeTo();
  new RenderStep(runFolder, path.join(runFolder, "returns", "verdicts.json")).run().writeTo();
  const read = name => fs.readFileSync(path.join(runFolder, name), "utf8");
  const reported = { review: read("review.md"), sarif: JSON.parse(read("review.sarif")), itemsForTheRefuter: merged.items.length, testPlans: prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.track === "TEST_PLAN").map(codeUnderReview => codeUnderReview.name) };
  fs.rmSync(runFolder, { recursive: true, force: true });
  return reported;
};

const listIntegrationTestResults = sarif => sarif.runs[0].results.filter(result => result.ruleId === "CD4");

const NO_TEST_RUNNER_PATTERN = /has no test runner and no test/g;

const countNoTestRunnerFindings = review => (review.match(NO_TEST_RUNNER_PATTERN) || []).length;

test("should report the frontend application once at application scale when it has no test runner and no test", () => {
  // given
  const base = ORCHARD_BASE;

  // when
  const reported = reviewedWithNoJudgeFinding(base, BOTH_APPLICATIONS_CHANGED);

  // then
  assert.equal(countNoTestRunnerFindings(reported.review), 1);
  assert.match(reported.review, /## Correctness · Detection\n\n### Production code\n\n1\. Application `orchard-web`\n {3}- Integration Test Needed: `orchard-web` has no test runner and no test, so no test can show that its main paths work\./);
  const results = listIntegrationTestResults(reported.sarif);
  assert.equal(results.length, 1);
  assert.equal(results[0].level, "warning");
  assert.equal(results[0].properties.scale, "APPLICATION");
  assert.equal(results[0].properties.test_code, false);
  assert.equal(results[0].baselineState, "new");
  assert.equal(results[0].locations[0].physicalLocation.artifactLocation.uri, "orchard-web");
  assert.equal(reported.itemsForTheRefuter, 0);
});

test("should plan no test plan for the application with no test runner while it plans one for the application with tests", () => {
  // given
  const base = ORCHARD_BASE;

  // when
  const reported = reviewedWithNoJudgeFinding(base, BOTH_APPLICATIONS_CHANGED);

  // then
  assert.deepEqual(reported.testPlans, ["orchard-api"]);
});

test("should not report an npm application with a test runner when it holds no test file yet", () => {
  // given
  const base = { "orchard-web/package.json": packageJson(JEST_SETUP), "orchard-web/src/crate-label.ts": crateLabel(12) };

  // when
  const reported = reviewedWithNoJudgeFinding(base, { "orchard-web/src/crate-label.ts": crateLabel(15) });

  // then
  assert.equal(countNoTestRunnerFindings(reported.review), 0);
});

test("should not report an application with no declared test runner when it holds a test file", () => {
  // given
  const base = {
    "orchard-web/package.json": packageJson(NPM_INIT_SCRIPTS),
    "orchard-web/src/crate-label.ts": crateLabel(12),
    "orchard-web/src/crate-label.spec.ts": ["import { formatCrateLabel } from \"./crate-label\";", "", "it(\"should name the weight when the crate is labelled\", () => {", "  expect(formatCrateLabel(\"gala\")).toBe(\"gala 12 kg\");", "});"],
  };

  // when
  const reported = reviewedWithNoJudgeFinding(base, { "orchard-web/src/crate-label.ts": crateLabel(15) });

  // then
  assert.equal(countNoTestRunnerFindings(reported.review), 0);
});

test("should not report an npm application whose test script runs the tests of the platform when it holds no test file", () => {
  // given
  const base = { "orchard-web/package.json": packageJson({ scripts: { test: "node --test" } }), "orchard-web/src/crate-label.ts": crateLabel(12) };

  // when
  const reported = reviewedWithNoJudgeFinding(base, { "orchard-web/src/crate-label.ts": crateLabel(15) });

  // then
  assert.equal(countNoTestRunnerFindings(reported.review), 0);
});

const pickingRoster = hours => [
  "package org.orchard.roster;",
  "",
  "public class PickingRoster {",
  "",
  "    public int countShiftHours() {",
  `        return ${hours};`,
  "    }",
  "}",
];

const PICKING_ROSTER = "orchard-roster/src/main/java/org/orchard/roster/PickingRoster.java";

const pomXml = dependencies => ["<project>", "  <artifactId>orchard-roster</artifactId>", "  <dependencies>", ...dependencies, "  </dependencies>", "</project>"];

const JUNIT_DEPENDENCY = ["    <dependency>", "      <groupId>org.junit.jupiter</groupId>", "      <artifactId>junit-jupiter</artifactId>", "      <scope>test</scope>", "    </dependency>"];

test("should report a Maven application when its build file declares no test dependency and it holds no test file", () => {
  // given
  const base = { "orchard-roster/pom.xml": pomXml([]), [PICKING_ROSTER]: pickingRoster(8) };

  // when
  const reported = reviewedWithNoJudgeFinding(base, { [PICKING_ROSTER]: pickingRoster(9) });

  // then
  assert.match(reported.review, /`orchard-roster` has no test runner and no test/);
});

test("should not report a Maven application when its build file declares JUnit and it holds no test file yet", () => {
  // given
  const base = { "orchard-roster/pom.xml": pomXml(JUNIT_DEPENDENCY), [PICKING_ROSTER]: pickingRoster(8) };

  // when
  const reported = reviewedWithNoJudgeFinding(base, { [PICKING_ROSTER]: pickingRoster(9) });

  // then
  assert.equal(countNoTestRunnerFindings(reported.review), 0);
});

test("should not report a Go application with no test file because its language runs tests with no declared runner", () => {
  // given
  const base = {
    "orchard-ledger/go.mod": ["module example.com/orchard/ledger", "", "go 1.22"],
    "orchard-ledger/ledger/crates.go": ["package ledger", "", "func CountCrates(rows int) int {", "\treturn rows * 4", "}"],
  };

  // when
  const reported = reviewedWithNoJudgeFinding(base, { "orchard-ledger/ledger/crates.go": ["package ledger", "", "func CountCrates(rows int) int {", "\treturn rows * 5", "}"] });

  // then
  assert.equal(countNoTestRunnerFindings(reported.review), 0);
});

test("should not report the application with no test runner when the change does not touch it", () => {
  // given
  const base = ORCHARD_BASE;

  // when
  const reported = reviewedWithNoJudgeFinding(base, { "orchard-api/src/harvest-planner.ts": harvestPlanner(3) });

  // then
  assert.equal(countNoTestRunnerFindings(reported.review), 0);
});

test("should not report the application with no test runner when the run leaves out the application scale", () => {
  // given
  const filter = new ReviewFilter({ scales: ["module", "class"] });

  // when
  const reported = reviewedWithNoJudgeFinding(ORCHARD_BASE, BOTH_APPLICATIONS_CHANGED, filter);

  // then
  assert.equal(countNoTestRunnerFindings(reported.review), 0);
});

test("should not report the application with no test runner when the run leaves out the test plan judge", () => {
  // given
  const filter = new ReviewFilter({ judges: ["judge-simplicity-method"] });

  // when
  const reported = reviewedWithNoJudgeFinding(ORCHARD_BASE, BOTH_APPLICATIONS_CHANGED, filter);

  // then
  assert.equal(countNoTestRunnerFindings(reported.review), 0);
});

test("should report the application with no test runner when the run keeps only the test plan judge", () => {
  // given
  const filter = new ReviewFilter({ judges: ["judge-correctness-test-plan"] });

  // when
  const reported = reviewedWithNoJudgeFinding(ORCHARD_BASE, BOTH_APPLICATIONS_CHANGED, filter);

  // then
  assert.equal(countNoTestRunnerFindings(reported.review), 1);
});

test("should not report the application with no test runner when the run keeps only the folder of another application", () => {
  // given
  const filter = new ReviewFilter({ paths: ["orchard-api"] });

  // when
  const reported = reviewedWithNoJudgeFinding(ORCHARD_BASE, BOTH_APPLICATIONS_CHANGED, filter);

  // then
  assert.equal(countNoTestRunnerFindings(reported.review), 0);
});
