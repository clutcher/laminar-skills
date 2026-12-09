import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const plugin = path.resolve(here, "../../../../../plugins/laminar");

const { readCheckRules, findAgentFile } = await import(path.join(plugin, "skills/review/scripts/checks/CheckText.mjs"));

const THE_TEST_PLAN_JUDGE = "judge-correctness-test-plan";
const THE_TEST_METHOD_JUDGE = "judge-correctness-simplicity-test-method";

const THE_JUDGE_HEADINGS = ["## What you judge", "## How to work", "## When to report", "## The code under review is your only source", "## Output"];

const bodyOf = agentName => fs.readFileSync(findAgentFile(agentName.replace(/^review-/, "")), "utf8");

const frontmatterValueOf = (body, key) => (body.match(new RegExp(`^${key}: (.*)$`, "m")) || [])[1];

const listHeadingsOf = standards => standards.split("\n").filter(line => line.startsWith("### "));

const judgeHeadingsOf = body => body.split("\n").filter(line => THE_JUDGE_HEADINGS.includes(line));

test("should give the verifier the whole test plan rules when a test plan item is CD5", () => {
  // given
  const raised = ["CD5"];

  // when
  const standards = readCheckRules(THE_TEST_PLAN_JUDGE, raised);

  // then
  assert.match(standards, /^## Test plan rules/);
  assert.deepEqual(listHeadingsOf(standards), ["### Principles", "### Patterns", "### Derived patterns", "### Review conventions"]);
  assert.match(standards, /Unit tests complement both by covering branches that integration tests do not exercise/);
  assert.match(standards, /A controller test that invokes the controller with real services and reaches the database is an integration test/);
});

test("should give the verifier the realistic data shape when a test method item is CD2", () => {
  // given
  const raised = ["CD2"];

  // when
  const standards = readCheckRules(THE_TEST_METHOD_JUDGE, raised);

  // then
  assert.match(standards, /^## Test method rules/);
  assert.match(standards, /Realistic means data that a domain expert would recognize/);
  assert.match(standards, /Values like `foo` or `test123` say nothing about the business case/);
});

test("should hold a test name to should and outcome whatever pattern the repository uses", () => {
  // given
  const standards = readCheckRules(THE_TEST_METHOD_JUDGE, ["S2"]);

  // when
  const nameRule = standards.split("\n").find(line => line.startsWith("- Prediction Failure: a test name with no `should` and outcome form is a prediction failure"));

  // then
  assert.ok(nameRule);
  assert.match(nameRule, /any casing, with any separator between its words and with any prefix before the word `?should`?/);
  assert.doesNotMatch(nameRule, /shouldRejectAnExpiredCard/);
  assert.match(nameRule, /whatever pattern the other tests of the repository use/);
  assert.doesNotMatch(standards, /only where the repository already uses that pattern/);
});

test("should find no rules for the correctness judge type the test plan replaced", () => {
  // given
  const retiredJudgeType = "judge-correctness";

  // when
  const standards = readCheckRules(retiredJudgeType, ["CD2"]);

  // then
  assert.equal(standards, "");
  assert.equal(fs.existsSync(findAgentFile(retiredJudgeType)), false);
});

test("should run the test plan at medium effort and the test method at low effort on Sonnet", () => {
  // given
  const testPlan = bodyOf("review-judge-correctness-test-plan");
  const testMethod = bodyOf("review-judge-correctness-simplicity-test-method");

  // when
  const settings = [testPlan, testMethod].map(body => [frontmatterValueOf(body, "model"), frontmatterValueOf(body, "effort")]);

  // then
  assert.deepEqual(settings, [["sonnet", "medium"], ["sonnet", "low"]]);
});

test("should hold every judge heading in order in both new judge bodies", () => {
  // given
  const bodies = ["review-judge-correctness-test-plan", "review-judge-correctness-simplicity-test-method"].map(bodyOf);

  // when
  const headings = bodies.map(judgeHeadingsOf);

  // then
  headings.forEach(heading => assert.deepEqual(heading, THE_JUDGE_HEADINGS));
});

test("should let the verifier rule only on the refuted possible findings its message names, never raise and rule only keep or reject on a covered path", () => {
  // given
  const reader = bodyOf("review-verifier");

  // when
  const rulingStep = reader.split("\n").find(line => line.startsWith("2. Take the numbers under `Verdicts needed:`"));

  // then
  assert.ok(rulingStep);
  assert.match(rulingStep, /rule exactly 1 of keep, lower, combine or reject on each, under its number\. Rule on no other number\./);
  assert.match(reader, /Never raise: a confidence you write is never above the one its judge wrote\./);
  assert.doesNotMatch(reader, /coveredVerdicts|repoint/);
  assert.match(reader, /Rule only keep or reject on it, under its number/);
});
