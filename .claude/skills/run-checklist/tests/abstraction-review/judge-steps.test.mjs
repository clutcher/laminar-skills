import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { AGENT_OF_THE_PLUGIN, approveTheRun, createClassRecord, createClassRecords, createTargetsRun, PARTS_SCHEMA, planTheRun, readFindings, readGivenFile, readResults, readSentCalls, returnTheAnswers, WORD_SCHEMA, writeCheck, writeCheckScript } from "./targetsRunFixture.mjs";
import { FAILURE_BY_MARKER_MAP } from "../../../../../plugins/laminar/skills/review/scripts/checks/FailureMarkers.mjs";

const targetsOf = (...ids) => `() => ${JSON.stringify(ids.map(id => ({ ids: [id] })))}`;

const JUDGE_STEP = `ask: "CR90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA}`;

const writeJudgeCheck = (name, targets, { extra = "", decide = `answers => answers.judge && { why: answers.judge.word, cites: {} }` } = {}) =>
  writeCheck(name, { targets, steps: `judge: { ${JUDGE_STEP}, writeMessage: (fields, answers, given) => "Judge " + given.target.ids[0] }`, decide }).replace("guide:", `${extra} guide:`);

const createRun = ({ checks, abstractions = createClassRecords(2), helpers, ...more }) => createTargetsRun({ abstractions, scripts: { "PF.mjs": writeCheckScript({ checks, helpers }) }, ...more });

const writeRunFacts = ({ runFolder }, facts = {}) => fs.writeFileSync(path.join(runFolder, "run-facts.json"), JSON.stringify({
  mode: "PATCH", modeReason: "a patch", target: "shop.patch", counts: {}, excluded: [], notParsed: [], dependencies: { identity: "", files: [] }, publicChangeKinds: { kindBase: null, files: [], folders: [] }, ...facts,
}));

test("should report what the script of a check with no step finds and ask nothing", async () => {
  // given
  const checks = writeCheck("script", { targets: targetsOf("A1", "A2"), steps: "", decide: `(answers, fields) => fields.name === "ShopA1" ? { why: "The script found it.", cites: {} } : undefined` }).replace(/steps: .*\n/, "\n")
    + writeJudgeCheck("judge", targetsOf("A2"));
  const run = createRun({ checks });
  await planTheRun(run);
  const sent = readSentCalls(await approveTheRun(run));

  // when
  const { checkResults } = await readResults(run);

  // then
  assert.deepEqual(sent.map(({ message }) => message), ["Judge A2"]);
  const outcomes = checkResults.filter(({ checkId }) => checkId === "PF/script").map(({ target, findings, notCheckedReason }) => [target.ids[0], findings.length, notCheckedReason]);
  assert.deepEqual(outcomes, [["A1", 1, undefined], ["A2", 0, undefined]]);
});

const writeStepWithALongList = writeMessage => writeCheck("judge", {
  targets: targetsOf("A1"),
  steps: `judge: { ${JUDGE_STEP},
    writeFile: (fields, answers, given) => "Places: " + given.writeFileBeside("a long list"),
    writeMessage: (fields, answers, given) => ${writeMessage} }`,
});

test("should write a further file beside the message when a step names it in the file of the message", async () => {
  // given
  const run = createRun({ checks: writeStepWithALongList("given.filePath") });
  await planTheRun(run);

  // when
  const [call] = readSentCalls(await approveTheRun(run));

  // then
  const further = readGivenFile(call.message).replace("Places: ", "");
  assert.equal(fs.readFileSync(further, "utf8"), "a long list");
  assert.match(path.basename(further), /^[0-9a-f]{64}\.md$/);
});

test("should stop the plan when a step writes a further file that no text names", async () => {
  // given
  const step = `judge: { ${JUDGE_STEP}, writeMessage: (fields, answers, given) => { given.writeFileBeside("a long list"); return "Judge"; } }`;
  const run = createRun({ checks: writeCheck("judge", { targets: targetsOf("A1"), steps: step }) });

  // when
  const reading = planTheRun(run).then(() => approveTheRun(run));

  // then
  await assert.rejects(reading, /leaves out the file .*\.md, which the step wrote beside the message/);
});

const SCREEN_HELPERS = `
const SCREEN = { ask: "CR80-screen", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${PARTS_SCHEMA}, isAScreen: true,
  batch: { size: 12, readAnswer: (answer, target) => answer.answers.find(({ id }) => id === target.ids[0]) },
  writeMessage: (fields, answers, given) => given.parts.map(({ target }) => target.ids[0]).join(" ") };
const JUDGE = { ${JUDGE_STEP}, after: ["screen"], asksWithoutAnAnswerBefore: true, when: answers => answers.screen?.word !== "no",
  writeMessage: (fields, answers, given) => "Judge " + given.target.ids[0] };
const STEPS = { screen: SCREEN, judge: JUDGE };
`;

const writeScreenedCheck = (name, ...ids) => writeCheck(name, { targets: targetsOf(...ids), steps: "...STEPS", decide: `answers => answers.judge && { why: answers.judge.word, cites: {} }` });

const readScreenAnswers = message => ({ answers: message.split(" ").filter(id => id !== "A1").map(id => ({ id, word: id === "A2" ? "no" : "yes" })) });

async function returnUntilTheStageOfTheJudges(run) {
  await planTheRun(run);
  let sent = readSentCalls(await approveTheRun(run));
  const screened = sent.map(({ message }) => message);
  for (let round = 0; round < 5 && !sent.some(({ message }) => message.startsWith("Judge")); round++) {
    sent = readSentCalls(await returnTheAnswers(run, sent, ({ message }) => readScreenAnswers(message)));
  }
  return { screened, judged: sent };
}

test("should judge an abstraction for which the screen gives no answer and count it as judged", async () => {
  // given
  const run = createRun({ abstractions: createClassRecords(3), checks: writeScreenedCheck("judge", "A1", "A2", "A3"), helpers: SCREEN_HELPERS });
  const { judged } = await returnUntilTheStageOfTheJudges(run);
  await returnTheAnswers(run, judged, () => ({ word: "bad" }));

  // when
  const { checkResults } = await readResults(run);

  // then
  assert.deepEqual(judged.map(({ message }) => message), ["Judge A1", "Judge A3"]);
  assert.deepEqual(checkResults.map(({ findings, notCheckedReason }) => [findings.length, notCheckedReason]), [[1, undefined], [0, undefined], [1, undefined]]);
});

test("should send 1 screen and 1 judge call for the checks that share both steps", async () => {
  // given
  const run = createRun({ checks: writeScreenedCheck("first", "A1") + writeScreenedCheck("second", "A1", "A3"), abstractions: createClassRecords(3), helpers: SCREEN_HELPERS });

  // when
  const { result } = await planTheRun(run);
  const { screened, judged } = await returnUntilTheStageOfTheJudges(run);

  // then
  assert.deepEqual(screened, ["A1 A3"]);
  assert.deepEqual(judged.map(({ message }) => message), ["Judge A1", "Judge A3"]);
  assert.equal(result.calls, 3);
});

test("should stop the plan when a screen has no step that is asked without its answer", async () => {
  // given
  const checks = writeCheck("judge", { targets: targetsOf("A1"), steps: `screen: { ...SCREEN }` });
  const run = createRun({ checks, helpers: SCREEN_HELPERS });

  // when
  const planning = planTheRun(run);

  // then
  await assert.rejects(planning, /isAScreen.*asksWithoutAnAnswerBefore/s);
});

test("should give the facts of the run to listTargets, a message and decide", async () => {
  // given
  const checks = writeCheck("judge", {
    targets: `(file, enrichments, given) => given.runFacts.filter.paths.map(id => ({ ids: [id] }))`,
    steps: `judge: { ${JUDGE_STEP}, writeMessage: (fields, answers, given) => given.runFacts.mode + " " + given.target.ids[0] }`,
    decide: `(answers, fields, findTheOtherSide, given) => ({ why: given.runFacts.mode, cites: {} })`,
  });
  const run = createRun({ checks });
  writeRunFacts(run, { mode: "DOCUMENT", filter: { paths: ["A2"], scales: [], judges: [] }, isAskedByFailure: true });
  await planTheRun(run);
  const sent = readSentCalls(await approveTheRun(run));
  await returnTheAnswers(run, sent, () => ({ word: "bad" }));

  // when
  await readResults(run);

  // then
  assert.deepEqual(sent.map(({ message }) => message), ["DOCUMENT A2"]);
  assert.deepEqual(readFindings(run).findings.map(({ why }) => why), ["DOCUMENT"]);
});

const CONTEXT_RECORDS = [createClassRecord("A1", 1), createClassRecord("A2", 2, { reviewScope: "context only" })];

for (const [condition, extra, expectedMessages] of [
  ["says that it asks about context", "asksAboutContextAndRemovals: true,", ["Judge A1", "Judge A2"]],
  ["says nothing of context", "", ["Judge A1"]],
]) {
  test(`should ask about a target of only context when the check ${condition}`, async () => {
    // given
    const run = createRun({ abstractions: CONTEXT_RECORDS, checks: writeJudgeCheck("judge", targetsOf("A1", "A2"), { extra }) });
    await planTheRun(run);
    const sent = readSentCalls(await approveTheRun(run));
    await returnTheAnswers(run, sent, () => ({ word: "bad" }));

    // when
    await readResults(run);

    // then
    assert.deepEqual(sent.map(({ message }) => message), expectedMessages);
    assert.equal(readFindings(run).findings.length, expectedMessages.length);
  });
}

test("should stop the plan when a check without listTargets says that it asks about context", async () => {
  // given
  const checks = writeJudgeCheck("judge", targetsOf("A1"), { extra: "asksAboutContextAndRemovals: true," }).replace(/listTargets: .*\n/, "needs: { statements: 1 },\n");
  const run = createRun({ checks });

  // when
  const planning = planTheRun(run);

  // then
  await assert.rejects(planning, /asksAboutContextAndRemovals/);
});

test("should name a failure for each of the 25 markers of the code review", () => {
  // when
  const markers = Object.keys(FAILURE_BY_MARKER_MAP);

  // then
  assert.equal(new Set(Object.values(FAILURE_BY_MARKER_MAP)).size, markers.length);
  for (const marker of ["OE", "SP", "MB", "TV", "IS", "PS", "EC", "HD", "VB", "TB", "IT", "UT", "RT", "PT", "RR", "ER", "RC"]) assert.ok(markers.includes(marker), marker);
});
