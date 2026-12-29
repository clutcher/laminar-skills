import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { runTheReview } from "./commandLineFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createAnswerBook, createPlanFilter } from "./planFixture.mjs";
import { CHECKOUT_FOLDER_ID, createCheckoutFolder, createRunFolder, writeFactsOfADocumentRun } from "./resultsFixture.mjs";

const { readChecksOfTheFolder, listStagesOfTheCheck } = await import(path.join(ASK_SCRIPTS_FOLDER, "../checks/CheckFolder.mjs"));
const { CheckDeclarationStop } = await import(path.join(ASK_SCRIPTS_FOLDER, "../checks/CheckDeclarationStop.mjs"));
const { addQuestionAgents } = await import(path.join(ASK_SCRIPTS_FOLDER, "QuestionAgents.mjs"));
const { StepState, matchChecksToAbstractions, listStepsOfThePair, createCallsOfTheStage, countCallsByStage } = await import("./handBuiltFilesFixture.mjs");

const ASKED_CLASS_ID = `${CHECKOUT_FOLDER_ID}/cartrepository`;

const STEP_NAMES = Object.freeze(["root", "left", "right", "join", "upper", "lower", "joinAgain", "last", "first", "second", "third"]);

const formatAsk = stepName => `UP${STEP_NAMES.indexOf(stepName) + 1}-${stepName.toLowerCase()}`;

const createStepText = (stepName, keys = "", answer = `{ holds: { type: "yesOrNo" } }`) => `${stepName}: { ask: "${formatAsk(stepName)}", sees: ["name"], answer: ${answer}, ${keys} },`;

const ROOT_STEP = createStepText("root", "", `{ left: { type: "yesOrNo" }, right: { type: "yesOrNo" } }`);

const FORK_STEPS = [
  ROOT_STEP,
  createStepText("left", `after: ["root"], when: ({ root }) => root.left`),
  createStepText("right", `after: ["root"], when: ({ root }) => root.right`),
  createStepText("join", `afterAnyOf: ["left", "right"]`),
];

const TREE_OF_6_STAGES = [
  ...FORK_STEPS,
  createStepText("upper", `after: ["join"], when: ({ join }) => join.holds`),
  createStepText("lower", `after: ["join"], when: ({ join }) => !join.holds`),
  createStepText("joinAgain", `afterAnyOf: ["upper", "lower"]`),
  createStepText("last", `after: ["joinAgain"], when: () => true`),
];

const createCheckText = stepTexts => `
export const UP = {
  failure: "Unnamed Part Failure",
  question: "Does each operation belong to what the name describes?",
  checks: {
    tree: {
      guide: "Any operation that is not a part of what the name describes is a detail to extract.",
      guideSource: "book",
      needs: { name: 1 },
      steps: { ${stepTexts.join("\n")} },
      decide: () => undefined,
    },
  },
  search: null,
  decideByModel: null,
};
`;

function writeChecksFolder(stepTexts) {
  const checksFolder = createTemporaryFolder("tree-checks-");
  fs.writeFileSync(path.join(checksFolder, "UP.mjs"), createCheckText(stepTexts));
  return checksFolder;
}

function writeAgentsOfTheTree(checksFolder, workingFolder) {
  const agentsFolder = path.join(workingFolder, ".claude", "agents");
  fs.mkdirSync(agentsFolder, { recursive: true });
  for (const stepName of STEP_NAMES) {
    const agentName = `ab-arm-${path.basename(checksFolder)}-${formatAsk(stepName)}`;
    fs.writeFileSync(path.join(agentsFolder, `${agentName}.md`), `---\nname: ${agentName}\n---\n## The question\n\nIs it the step ${stepName}?\n`);
  }
  return agentsFolder;
}

async function readTree(stepTexts) {
  const checksFolder = writeChecksFolder(stepTexts);
  const agentsFolder = writeAgentsOfTheTree(checksFolder, createTemporaryFolder("tree-session-"));
  const [check] = addQuestionAgents(await readChecksOfTheFolder(checksFolder), checksFolder, agentsFolder);
  return check;
}

function matchTheTree(check) {
  const { abstractionsFile } = createCheckoutFolder();
  const { pairs } = matchChecksToAbstractions(abstractionsFile, [check], [], createPlanFilter({ idPrefixes: [ASKED_CLASS_ID] }));
  return pairs;
}

const findStepName = call => STEP_NAMES[Number(call.label.match(/^UP(\d+) /)[1]) - 1];

function askEveryStage(pairs, answerByStepNameMap) {
  const answerBook = createAnswerBook();
  const askedStepNamesByStage = listStagesOfTheCheck(pairs[0].check).map((stepNames, index) => {
    const calls = createCallsOfTheStage(pairs, answerBook.findAnswerByHash, index + 1);
    const answeredCalls = calls.filter(call => answerByStepNameMap[findStepName(call)] !== undefined);
    answerBook.answerTheCalls(answeredCalls, call => answerByStepNameMap[findStepName(call)]);
    return calls.map(findStepName);
  });
  return { askedStepNamesByStage, stepByNameMap: listStepsOfThePair(pairs[0], answerBook.findAnswerByHash) };
}

const YES = Object.freeze({ holds: true });

for (const [branchCondition, rootAnswer, expectedBranches, expectedJoinCalls, expectedState] of [
  ["only the left branch is taken", { left: true, right: false }, ["left"], ["join"], StepState.ANSWERED],
  ["only the right branch is taken", { left: false, right: true }, ["right"], ["join"], StepState.ANSWERED],
  ["both branches are taken", { left: true, right: true }, ["left", "right"], ["join"], StepState.ANSWERED],
  ["neither branch is taken", { left: false, right: false }, [], [], StepState.NOT_ASKED],
]) {
  test(`should ask the joined step ${expectedJoinCalls.length} time(s) when ${branchCondition}`, async () => {
    // given
    const pairs = matchTheTree(await readTree(FORK_STEPS));

    // when
    const { askedStepNamesByStage, stepByNameMap } = askEveryStage(pairs, { root: rootAnswer, left: YES, right: YES, join: YES });

    // then
    assert.deepEqual(askedStepNamesByStage, [["root"], expectedBranches, expectedJoinCalls]);
    assert.equal(stepByNameMap.get("join").state, expectedState);
  });
}

for (const [answerCondition, answers] of [
  ["1 of 2 taken branches has no answer", { root: { left: true, right: true }, left: YES }],
  ["the only taken branch has no answer", { root: { left: true, right: false } }],
  ["the step before the branches has no answer", {}],
]) {
  test(`should leave the joined step unanswered and without a call when ${answerCondition}`, async () => {
    // given
    const pairs = matchTheTree(await readTree(FORK_STEPS));

    // when
    const { stepByNameMap } = askEveryStage(pairs, answers);

    // then
    const join = stepByNameMap.get("join");
    assert.deepEqual([join.state, join.calls.length], [StepState.UNANSWERED, 0]);
  });
}

test("should not ask a joined step that also follows the root when the root never answers", async () => {
  // given
  const join = createStepText("join", `after: ["root"], afterAnyOf: ["left", "right"], when: () => true, asksWithoutAnAnswerBefore: true`);
  const pairs = matchTheTree(await readTree([...FORK_STEPS.slice(0, 3), join]));

  // when
  const { stepByNameMap } = askEveryStage(pairs, { join: YES });

  // then
  const { state, calls } = stepByNameMap.get("join");
  assert.deepEqual([state, calls.length], [StepState.UNANSWERED, 0]);
});

test("should give the functions of a joined step no answer of a branch that was not asked", async () => {
  // given
  const steps = [...FORK_STEPS.slice(0, 3), createStepText("join", `afterAnyOf: ["left", "right"], when: ({ left, right }) => left === undefined && right.holds`)];
  const pairs = matchTheTree(await readTree(steps));

  // when
  const { askedStepNamesByStage } = askEveryStage(pairs, { root: { left: false, right: true }, right: YES });

  // then
  assert.deepEqual(askedStepNamesByStage[2], ["join"]);
});

for (const [functionName, stepTexts] of [
  ["when", [...FORK_STEPS.slice(0, 3), createStepText("join", `afterAnyOf: ["left", "right"], when: ({ left }) => left.holds`)]],
  ["writeMessage", [...FORK_STEPS.slice(0, 3), createStepText("join", `afterAnyOf: ["left", "right"], writeMessage: (fields, { left }) => String(left.holds)`)]],
]) {
  test(`should stop with the file, the check and the step when ${functionName} of a step reads a branch that was not asked`, async () => {
    // given
    const pairs = matchTheTree(await readTree(stepTexts));

    // when
    const ask = () => askEveryStage(pairs, { root: { left: false, right: true }, right: YES });

    // then
    assert.throws(ask, error => error instanceof CheckDeclarationStop && error.cause instanceof TypeError
      && error.message.includes("UP.mjs") && error.message.includes(`checks.tree.steps.join.${functionName}`));
  });
}

test("should ask each step of a tree of 6 stages 1 time when a join follows a join", async () => {
  // given
  const pairs = matchTheTree(await readTree(TREE_OF_6_STAGES));

  // when
  const { askedStepNamesByStage } = askEveryStage(pairs, { root: { left: true, right: true }, left: YES, right: YES, join: YES, upper: YES, joinAgain: YES, last: YES });

  // then
  assert.deepEqual(askedStepNamesByStage, [["root"], ["left", "right"], ["join"], ["upper"], ["joinAgain"], ["last"]]);
});

for (const [rootCondition, leftTaken, rightTaken, expectedCallCounts] of [
  ["1 root branch can be asked", false, true, [1, 1]],
  ["no root branch can be asked", false, false, [0, 0]],
]) {
  test(`should plan ${expectedCallCounts.join(" and ")} call(s) for the 2 stages when ${rootCondition}`, async () => {
    // given
    const pairs = matchTheTree(await readTree([
      createStepText("left", `when: () => ${leftTaken}`),
      createStepText("right", `when: () => ${rightTaken}`),
      createStepText("join", `afterAnyOf: ["left", "right"]`),
    ]));

    // when
    const callCounts = countCallsByStage(pairs);

    // then
    assert.deepEqual(callCounts.map(({ callCountByModelMap }) => callCountByModelMap.haiku ?? 0), expectedCallCounts);
  });
}

test("should count the calls of a tree with many joins one after another without walking every path", async () => {
  // given
  const joinCount = 40;
  const stepTexts = Array.from({ length: joinCount }, (_, index) => {
    const after = index === 0 ? "" : `after: ["join${index - 1}"], when: () => true`;
    return [
      `left${index}: { ask: "UP1-root", sees: ["name"], answer: { holds: { type: "yesOrNo" } }, ${after} },`,
      `right${index}: { ask: "UP1-root", sees: ["name"], answer: { holds: { type: "yesOrNo" } }, ${after} },`,
      `join${index}: { ask: "UP1-root", sees: ["name"], answer: { holds: { type: "yesOrNo" } }, after: ["left${index}", "right${index}"], when: () => true },`,
    ].join("\n");
  });

  // when
  const pairs = matchTheTree(await readTree(stepTexts));

  // then
  assert.equal(countCallsByStage(pairs).length, 2 * joinCount);
});

for (const [cycle, stepTexts, namedSteps] of [
  ["2 steps", [createStepText("first", `after: ["second"], when: () => true`), createStepText("second", `after: ["first"], when: () => true`)], "first, second, first"],
  [
    "3 steps",
    [createStepText("first", `after: ["third"], when: () => true`), createStepText("second", `after: ["first"], when: () => true`), createStepText("third", `after: ["second"], when: () => true`)],
    "first, third, second, first",
  ],
  ["1 step that waits for itself", [createStepText("first", `after: ["first"], when: () => true`)], "first, first"],
  [
    "a joined step and a branch behind it",
    [createStepText("root", `when: () => true`), createStepText("join", `afterAnyOf: ["root", "last"]`), createStepText("last", `after: ["join"], when: () => true`)],
    "join, last, join",
  ],
  [
    "2 steps behind a step that is outside the cycle",
    [createStepText("root", `after: ["first"], when: () => true`), createStepText("first", `after: ["second"], when: () => true`), createStepText("second", `after: ["first"], when: () => true`)],
    "first, second, first",
  ],
]) {
  test(`should stop and name the steps when the check file holds a cycle of ${cycle}`, async () => {
    // given
    const checksFolder = writeChecksFolder(stepTexts);

    // when
    const read = () => readChecksOfTheFolder(checksFolder);

    // then
    await assert.rejects(read, error => error instanceof CheckDeclarationStop && error.message.includes(`closes a cycle of the steps ${namedSteps} by`));
  });
}

for (const [fault, keys, words] of [
  ["1 branch", `afterAnyOf: ["left"]`, "fewer than 2 steps"],
  ["1 branch 2 times", `afterAnyOf: ["left", "left"]`, `names "left" 2 times`],
  ["1 branch 2 times beside another one", `afterAnyOf: ["left", "right", "left"]`, `names "left" 2 times`],
  ["an unknown branch", `afterAnyOf: ["left", "middle"]`, `no step "middle"`],
  ["a text in place of the branches", `afterAnyOf: "left"`, "takes a list"],
  ["a branch that the step also follows", `afterAnyOf: ["left", "right"], after: ["left"], when: () => true`, "also names"],
]) {
  test(`should stop with the key when a joined step names ${fault}`, async () => {
    // given
    const checksFolder = writeChecksFolder([...FORK_STEPS.slice(0, 3), createStepText("join", keys)]);

    // when
    const read = () => readChecksOfTheFolder(checksFolder);

    // then
    await assert.rejects(read, error => error instanceof CheckDeclarationStop && error.message.includes("steps.join.afterAnyOf") && error.message.includes(words));
  });
}

const holdsTheLine = (lines, start) => lines.some(line => line.split("\n").some(part => part.startsWith(start)));

const listCallsOfTheStageFile = stageFile => fs.readFileSync(stageFile, "utf8").split("\n").filter(line => line.startsWith("{\"")).map(line => JSON.parse(line.replace(/,$/, "")));

async function answerTheStage(runFolder, stage, workingFolder, answerByStepNameMap) {
  const calls = listCallsOfTheStageFile(path.join(runFolder, "stages", `${stage}.1.workflow.js`));
  const answers = calls.map(call => ({ callHash: call.callHash, answer: answerByStepNameMap[findStepName(call)] }));
  const returnFile = path.join(workingFolder, `return-${stage}.json`);
  fs.writeFileSync(returnFile, JSON.stringify({ answers }));
  return runTheReview(["next", "--run", runFolder, "--return", returnFile], workingFolder);
}

for (const [keys, expectedWords] of [
  [`afterAnyOf: ["left"]`, `names it in "after", beside 1 of when`],
  [`sees: ["statements"], shownStatements: () => [1]`, `none of "sees", "after", "afterAnyOf" and "elseFromAnAnswer" names one`],
]) {
  test(`should give advice that the next read takes when a step holds ${keys}`, async () => {
    // given
    const checksFolder = writeChecksFolder([...FORK_STEPS.slice(0, 3), `join: { ask: "${formatAsk("join")}", answer: { holds: { type: "yesOrNo" } }, ${keys.includes("sees:") ? "" : `sees: ["name"], `}${keys} },`]);

    // when
    const read = () => readChecksOfTheFolder(checksFolder);

    // then
    await assert.rejects(read, error => error instanceof CheckDeclarationStop && error.message.includes(expectedWords));
  });
}

test("should plan, ask and finish a tree of 6 stages on the command line", async () => {
  // given
  const checksFolder = writeChecksFolder(TREE_OF_6_STAGES);
  const workingFolder = createTemporaryFolder("tree-working-");
  writeAgentsOfTheTree(checksFolder, workingFolder);
  const { runFolder } = createRunFolder(createCheckoutFolder(), []);
  writeFactsOfADocumentRun(runFolder);
  for (const coverageFile of ["coverage.json", "coverage.md"]) fs.writeFileSync(path.join(runFolder, coverageFile), "{}");
  const answers = { root: { left: true, right: true }, left: YES, right: YES, join: YES, upper: YES, joinAgain: YES, last: YES };

  // when
  const planned = await runTheReview(["plan", "--run", runFolder, "--checks-folder", checksFolder, "--under", ASKED_CLASS_ID], workingFolder);
  const approved = await runTheReview(["next", "--run", runFolder, "--approved"], workingFolder);
  const laterStages = [];
  for (let stage = 1; stage <= 6; stage += 1) laterStages.push(await answerTheStage(runFolder, stage, workingFolder, answers));
  const results = await runTheReview(["results", "--run", runFolder], workingFolder);

  // then
  assert.ok(holdsTheLine(planned.lines, "stage 6: 1 calls"), planned.lines.join("\n"));
  assert.ok(holdsTheLine(approved.lines, "next: stage 1 is open with 1 call(s)"), approved.lines.join("\n"));
  const expectedLines = ["2 is open with 2", "3 is open with 1", "4 is open with 1", "5 is open with 1", "6 is open with 1"];
  expectedLines.forEach((expected, index) => assert.ok(holdsTheLine(laterStages[index].lines, `next: stage ${expected} call(s)`), laterStages[index].lines.join("\n")));
  assert.ok(holdsTheLine(laterStages[5].lines, "next: all stages are done"), laterStages[5].lines.join("\n"));
  assert.ok(holdsTheLine(results.lines, "results: 0 finding(s)"), results.errorLines.join("\n"));
});
