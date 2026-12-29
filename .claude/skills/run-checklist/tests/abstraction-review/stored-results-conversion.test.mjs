import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { createNarrowing } from "./matchFixture.mjs";
import {
  BOTH_OTHERS_BY_RULE_ID_MAP,
  CHECKOUT_FOLDER_ID,
  BASKET_NOTE_ID,
  CHECKS_OF_THE_COGNITIVE_FAILURES,
  FREE_SHIPPING_ID,
  SHIPPING_BANNER_ID,
  answerTheStages,
  createAnswerOfTheCheckout,
  createCheckoutFolder,
  createDecision,
  createRunFolder,
  createSameDecisionAnswer,
  createShippingRules,
  writeDecidedFindingsFile,
  writeResults,
} from "./resultsFixture.mjs";

const { createCallsOfTheStage } = await import("./handBuiltFilesFixture.mjs");
const {
  convertCallToTheFormerForm,
  convertCallToTheNewForm,
  convertPlanToVersion1,
  convertPlanToVersion2,
  convertResultsToVersion4,
  convertResultsToVersion5,
} = await import(path.resolve(import.meta.dirname, "../../../run-eval/scripts/version-5/convert-stored-results.mjs"));
const { convertStoredRunFolder } = await import(path.resolve(import.meta.dirname, "../../../run-eval/scripts/version-5/convert-stored-run.mjs"));

const toStoredForm = value => JSON.parse(JSON.stringify(value));

function createResultsOfTheRules() {
  const fixture = createShippingRules();
  const run = createRunFolder(fixture);
  answerTheStages(run, createSameDecisionAnswer(BOTH_OTHERS_BY_RULE_ID_MAP));
  const decidedFile = writeDecidedFindingsFile(run.runFolder, [createDecision()]);
  return { ...fixture, content: toStoredForm(writeResults(run, decidedFile)) };
}

function createResultsOfTheCheckout() {
  const fixture = createCheckoutFolder();
  const run = createRunFolder(fixture, CHECKS_OF_THE_COGNITIVE_FAILURES, [createNarrowing("PF/misleadingName", CHECKOUT_FOLDER_ID)]);
  answerTheStages(run, call => (call.label.startsWith("UP2 ") ? undefined : createAnswerOfTheCheckout(call)));
  return { ...fixture, content: toStoredForm(writeResults(run)) };
}

for (const [run, createResults] of [["a run with joined and decided findings", createResultsOfTheRules], ["a run with a narrowed and a not judged pair", createResultsOfTheCheckout]]) {
  test(`should give the results of version 5 back when ${run} is converted to version 4 and back`, () => {
    // given
    const { abstractionsFile, content } = createResults();

    // when
    const former = convertResultsToVersion4(content, abstractionsFile);
    const converted = convertResultsToVersion5(former, { abstractionsFile, checks: CHECKS_OF_THE_COGNITIVE_FAILURES });

    // then
    assert.equal(former.version, 4);
    assert.deepEqual(converted, content);
  });
}

test("should write the joins of 1 decision in 3 places when the results are converted to version 4", () => {
  // given
  const { abstractionsFile, content } = createResultsOfTheRules();

  // when
  const former = convertResultsToVersion4(content, abstractionsFile);

  // then
  assert.deepEqual(former.findings.map(finding => finding.abstractionId), [FREE_SHIPPING_ID]);
  assert.equal(former.results.filter(result => result.joinedInto?.abstractionId === FREE_SHIPPING_ID).length, 2);
  assert.equal(former.decidedFindings.length, 1);
});

test("should stop the way to version 4 when the second look rejected a finding", () => {
  // given
  const { abstractionsFile, content } = createResultsOfTheRules();

  // when
  const convert = () => convertResultsToVersion4({ ...content, verdicts: [{ resultId: "F1", ruling: "reject" }] }, abstractionsFile);

  // then
  assert.throws(convert, /hold verdicts/);
});

test("should stop the way to version 5 when a finding of the list is in no result", () => {
  // given
  const { abstractionsFile, content } = createResultsOfTheRules();
  const former = convertResultsToVersion4(content, abstractionsFile);
  const changed = { ...former, findings: former.findings.map(finding => ({ ...finding, why: "another claim" })), decidedFindings: [] };

  // when
  const convert = () => convertResultsToVersion5(changed, { abstractionsFile, checks: CHECKS_OF_THE_COGNITIVE_FAILURES });

  // then
  assert.throws(convert, /"findings" differs on the way back/);
});

const findJoined = content => content.joinedFindings[0];

const findChecked = content => content.checkResults.find(({ findings }) => findings.length > 0);

for (const [condition, change, words] of [
  ["a check result holds covered paths", content => (findChecked(content).coveredPaths = [{ id: "P1" }]), /holds the key "coveredPaths"/],
  ["a finding holds an unknown key", content => (findChecked(content).findings[0].other = 1), /holds the key "other"/],
  ["a joined finding holds a keeper", content => (findJoined(content).keeper = SHIPPING_BANNER_ID), /holds the key "keeper"/],
  ["a joined finding holds a second id in its target", content => findJoined(content).target.ids.push(BASKET_NOTE_ID), /the target of the finding/],
  ["a joined finding holds another target than its first member", content => (findJoined(content).target.ids = [BASKET_NOTE_ID]), /the target of the finding/],
  ["a finding holds another target than its check result", content => (findChecked(content).findings[0].target.ids = [BASKET_NOTE_ID]), /the target of the finding/],
  ["a line holds an unknown key", content => (findJoined(content).lines = [{ name: "a", text: "b", citations: [], extra: 1 }]), /holds the key "extra"/],
  ["a decided finding holds an unknown key", content => (content.decidedFindings[0].note = "x"), /holds the key "note"/],
]) {
  test(`should stop the way to version 4 when ${condition}`, () => {
    // given
    const { abstractionsFile, content } = createResultsOfTheRules();
    change(content);

    // when
    const convert = () => convertResultsToVersion4(content, abstractionsFile);

    // then
    assert.throws(convert, words);
  });
}

test("should write no file of a run folder when 1 of its files cannot be converted", async () => {
  // given
  const runFolder = createTemporaryFolder("convert-stored-run-");
  const abstractionsFile = { version: 4, sourceRoot: ".", sources: [], abstractions: [], relations: [], checkingTexts: [], possiblePairs: [] };
  fs.writeFileSync(path.join(runFolder, "abstractions.json"), JSON.stringify(abstractionsFile));
  fs.writeFileSync(path.join(runFolder, "results.json"), JSON.stringify({ version: 4, source: "another.md", results: [] }));

  // when
  const convert = () => convertStoredRunFolder(runFolder);

  // then
  await assert.rejects(convert, /the results are of the sources "another.md"/);
  assert.deepEqual([fs.readdirSync(runFolder).sort(), JSON.parse(fs.readFileSync(path.join(runFolder, "abstractions.json"), "utf8"))], [["abstractions.json", "results.json"], abstractionsFile]);
});

const FORMER_PLAN = Object.freeze({
  version: 1,
  planHash: "shop",
  pairs: [{ checkId: "PF/misleadingName", abstractionId: "design:/order" }],
  unsent: [
    { abstractionId: "design:/cart", checkId: "PF/misleadingName", reason: "a standard gives the name, and not the writer" },
    { abstractionId: "design:/basket", checkId: "PF/misleadingName", reason: "narrowed by the project", conventionsFile: "names.md", conventionsLine: "no names of baskets" },
  ],
});

test("should give the plan of version 1 back when a plan with a narrowed pair is converted to version 2 and back", () => {
  // when
  const plan = convertPlanToVersion2(FORMER_PLAN);

  // then
  assert.deepEqual(plan.unsent.map(({ notCheckedReason }) => notCheckedReason.cause), ["named by a standard", "narrowed by the project"]);
  assert.deepEqual(convertPlanToVersion1(plan), FORMER_PLAN);
});

test("should give a call of the new form back when it is converted to the former form and back", () => {
  // given
  const { pairs } = createRunFolder(createCheckoutFolder());
  const calls = toStoredForm(createCallsOfTheStage(pairs, () => undefined, 1));

  // when
  const converted = calls.map(call => convertCallToTheNewForm(convertCallToTheFormerForm(call)));

  // then
  assert.deepEqual(converted, calls);
});

test("should keep the number of the inner part when a call of 1 inner part is converted", () => {
  // given
  const former = { callHash: "h", label: "PF6 document:/tickets inner part 2", target: "document:/tickets inner part 2", agentType: "a", model: "haiku", effort: "low", message: "m", answerForm: { leads: { type: "yesOrNo" } }, fields: {} };
  const schema = { type: "object", properties: { leads: { type: "boolean" } }, required: ["leads"], additionalProperties: false };

  // when
  const convert = () => convertCallToTheNewForm({ ...former, schema });
  const call = convert();

  // then
  assert.deepEqual([call.target.ids, call.partNumber], [["document:/tickets"], 2]);
});

test("should stop when a stored call holds a schema that its answer form does not give", () => {
  // given
  const call = { callHash: "h", label: "PF1 design:/order", target: "design:/order", schema: { type: "string" }, answerForm: { leads: { type: "yesOrNo" } }, fields: {} };

  // when
  const convert = () => convertCallToTheNewForm(call);

  // then
  assert.throws(convert, /holds a schema that its answer form does not give/);
});
