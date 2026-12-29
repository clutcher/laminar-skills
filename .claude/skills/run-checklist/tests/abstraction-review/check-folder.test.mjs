import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { readShippedChecks } from "./planFixture.mjs";

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");

const SKILL_FOLDER = path.join(repositoryRoot, "plugins/laminar/skills/review");

const { readChecksOfTheFolder, readEnrichmentDeclarationsOfTheFolder, readRunSlotsOfTheFolder, listStagesOfTheCheck, DEFAULT_MODEL, DEFAULT_EFFORT } = await import(path.join(SKILL_FOLDER, "scripts/checks/CheckFolder.mjs"));
const { CheckDeclarationStop } = await import(path.join(SKILL_FOLDER, "scripts/checks/CheckDeclarationStop.mjs"));

const PART_STEP = `{ ask: "UP1-parts", sees: ["name", "innerAbstractions.name"], answer: { concrete: { type: "yesOrNo" } } }`;

const createCheckText = ({ failure = "Unnamed Part Failure", checkName = "parts", search = "null", extraKey = "", fileKeys = "", needs = "{ name: 1 }", steps = `{ parts: ${PART_STEP} }` } = {}) => `
export const UP = {
  ${fileKeys}
  failure: "${failure}",
  question: "Does each operation belong to what the name describes?",
  checks: {
    ${checkName}: {
      guide: "Any operation that is not a part of what the name describes is a detail to extract.",
      guideSource: "book",
      needs: ${needs},
      steps: ${steps},
      decide: () => undefined,
      ${extraKey}
    },
  },
  search: ${search},
  decideByModel: null,
};
`;

function writeChecksFolder(checkTextByFileMap) {
  const folder = createTemporaryFolder("checks-folder-");
  for (const [fileName, text] of Object.entries(checkTextByFileMap)) {
    const filePath = path.join(folder, fileName);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, text);
  }
  return folder;
}

const writeUpFolder = text => writeChecksFolder({ "UP.mjs": text });

const isStopThatSays = (...words) => error => error instanceof CheckDeclarationStop && words.every(word => error.message.includes(word));

test("should return the 8 checks by failure with their stages when the shipped checks folder is read", async () => {
  // when
  const checks = await readShippedChecks();

  // then
  assert.deepEqual(checks.map(check => [check.id, listStagesOfTheCheck(check).length]), [
    ["FF/failureToldAsSuccess", 3],
    ["IM/decisionInSeveralPlaces", 3],
    ["IM/changeInSeveralPlaces", 4],
    ["LD/ruleInTheWrongPart", 3],
    ["LI/oneRequestForEachItem", 3],
    ["PF/misleadingName", 3],
    ["PF/misplacedInnerPart", 2],
    ["UP/detailsAmongParts", 1],
  ]);
});

const listCodeSpans = text => [...text.matchAll(/`([^`]+)`/g)].map(([, words]) => words);

const listWordsOfTheForm = forms => Object.entries(forms).flatMap(([name, form]) => [name, ...(form.values ?? []), ...listWordsOfTheForm(form.item ?? {})]);

test("should name only fields and fixed values of the answer in the code spans when a shipped question is read", async () => {
  // given
  const checks = await readShippedChecks();
  const steps = checks.flatMap(check => Object.values(check.steps));

  // when
  const spansOutsideTheAnswer = steps.flatMap(step => {
    const words = listWordsOfTheForm(step.answer);
    return listCodeSpans(step.questionText).filter(span => !words.includes(span)).map(span => `${step.ask}: ${span}`);
  });

  // then
  assert.deepEqual(spansOutsideTheAnswer, []);
});

test("should give a step the default model and the default effort when the step names none", async () => {
  // given
  const folder = writeUpFolder(createCheckText());

  // when
  const [check] = await readChecksOfTheFolder(folder);

  // then
  assert.equal(check.steps.parts.model, DEFAULT_MODEL);
  assert.equal(check.steps.parts.effort, DEFAULT_EFFORT);
});

const REFUSED_CHECKS = [
  ["an unknown key of the check", { extraKey: "requires: 1," }, ["requires", "unknown"]],
  ["a text under leavesOutAPassingMention", { extraKey: `leavesOutAPassingMention: "yes",` }, ["leavesOutAPassingMention", "true or false"]],
  ["an unknown field under needs", { needs: "{ internals: 1 }" }, ["needs.internals", "no field"]],
  ["an unknown key of a step", { steps: `{ parts: { ...${PART_STEP}, before: "x" } }` }, ["steps.parts.before", "unknown"]],
  ["an unknown seen field", { steps: `{ parts: { ...${PART_STEP}, sees: ["internals"] } }` }, ["steps.parts.sees", "internals"]],
  ["the possible pairs as a seen field", { steps: `{ parts: { ...${PART_STEP}, sees: ["possiblePairs"] } }` }, ["steps.parts.sees", "possiblePairs"]],
  ["a seen step that is absent", { steps: `{ parts: { ...${PART_STEP}, sees: ["answers.purposes.choice"] } }` }, ["steps.parts.sees", `no step "purposes"`]],
  ["a seen answer field that is absent", { steps: `{ purposes: ${PART_STEP}, parts: { ...${PART_STEP}, sees: ["answers.purposes.choice"] } }` }, ["steps.parts.sees", `no field "choice"`]],
  ["an unknown answer type", { steps: `{ parts: { ...${PART_STEP}, answer: { concrete: { type: "flag" } } } }` }, ["steps.parts.answer.concrete.type", "flag"]],
  ["a number of a field that the step does not see", { steps: `{ parts: { ...${PART_STEP}, answer: { outside: { type: "numbers", of: "statements" } } } }` }, ["steps.parts.answer.outside.of", "statements"]],
  [
    "2 number fields that take their numbers from each other",
    { steps: `{ parts: { ...${PART_STEP}, answer: { first: { type: "number", of: "second" }, second: { type: "number", of: "first" } } } }` },
    ["steps.parts.answer.first.of", "no numbered field bounds them"],
  ],
  [
    "a step about each inner abstraction",
    { steps: `{ parts: { ...${PART_STEP}, about: "each inner abstraction" } }` },
    ["steps.parts.about", "each inner part"],
  ],
  [
    "a list that takes each number once under a field that holds no number",
    { steps: `{ parts: { ...${PART_STEP}, answer: { groups: { type: "list", eachOnce: { field: "part", of: "innerAbstractions" }, item: { part: { type: "text", words: 4 } } } } } }` },
    ["steps.parts.answer.groups.eachOnce.field", "no number field of the item"],
  ],
  [
    "a list that takes each number of a field once that the step does not see",
    { steps: `{ parts: { ...${PART_STEP}, answer: { groups: { type: "list", eachOnce: { field: "members", of: "statements" }, item: { members: { type: "numbers", of: "innerAbstractions" } } } } } }` },
    ["steps.parts.answer.groups.eachOnce.of", "no numbered field"],
  ],
  ["a report with no title", { fileKeys: `report: { position: 1, explanation: "Who waits, waits." },` }, ["report"]],
  ["a report with an unknown key", { fileKeys: `report: { position: 1, title: "Slow doors", explanation: "Who waits, waits.", colour: "red" },` }, ["report", "colour"]],
  [
    "an inner part that a step sees with no about",
    { needs: "{ innerParts: 2 }", steps: `{ parts: { ...${PART_STEP}, sees: ["innerPart"] } }` },
    ["steps.parts.about", "each inner part"],
  ],
  [
    "a later step after a step about each inner part",
    { steps: `{ kind: { ...${PART_STEP}, about: "each inner part", sees: ["innerPart"] }, parts: { ...${PART_STEP}, after: ["kind"] } }` },
    ["steps.parts.about", "only decide reads the answers of such a step"],
  ],
  [
    "a seen step name out of form",
    { steps: `{ last_judge: ${PART_STEP}, parts: { ...${PART_STEP}, sees: ["answers.last_judge.concrete"] } }` },
    ["steps.parts.sees", "letters and digits"],
  ],
  [
    "a cycle",
    { steps: `{ parts: { ...${PART_STEP}, sees: ["answers.kind.concrete"] }, kind: { ...${PART_STEP}, sees: ["answers.parts.concrete"] } }` },
    [`steps.parts" closes a cycle`, "parts, kind, parts"],
  ],
];

for (const [fault, parts, words] of REFUSED_CHECKS) {
  test(`should stop with the file and the key when a check file holds ${fault}`, async () => {
    // given
    const folder = writeUpFolder(createCheckText(parts));

    // when
    const read = () => readChecksOfTheFolder(folder);

    // then
    await assert.rejects(read, isStopThatSays("UP.mjs", ...words));
  });
}

const createStepsWithAnEarlierStep = keysOfTheLaterStep => `{ kind: ${PART_STEP}, parts: { ...${PART_STEP}, ${keysOfTheLaterStep} } }`;

const REFUSED_STEPS_AFTER_ANOTHER = [
  ["a text in place of the list of earlier steps", 'after: "kind", when: () => true', ["steps.parts.after", "takes a list"]],
  ["an earlier step that is absent", 'after: ["purposes"], when: () => true', ["steps.parts.after", 'no step "purposes"']],
  ["an earlier step whose answer the step already sees", 'after: ["kind"], sees: ["answers.kind.concrete"], when: () => true', ["steps.parts.after", "already sees"]],
  ["an earlier step whose answer nothing reads", 'after: ["kind"]', ["steps.parts.after", "nothing reads"]],
  ["a step after itself", 'after: ["parts"], when: () => true', ['steps.parts" closes a cycle', "parts, parts"]],
  ["a text in place of the function that writes the message", 'writeMessage: "Name"', ["steps.parts.writeMessage", "takes a function"]],
  ["a list in place of the function that chooses the statements", 'after: ["kind"], sees: ["statements"], shownStatements: [1]', ["steps.parts.shownStatements", "takes a function"]],
  ["a choice among statements that the step does not see", 'after: ["kind"], shownStatements: () => [1]', ["steps.parts.shownStatements", 'does not see "statements"']],
  ["a choice among other decisions that the step does not see", 'after: ["kind"], shownOtherDecisions: () => [1]', ["steps.parts.shownOtherDecisions", 'does not see "otherDecisions"']],
  ["a choice among checking texts that the step does not see", 'after: ["kind"], shownCheckingTexts: () => [1]', ["steps.parts.shownCheckingTexts", 'does not see "checkingTexts"']],
  ["a choice of statements with no earlier answer to read", 'sees: ["statements"], shownStatements: () => [1]', ["steps.parts.shownStatements", "answers of earlier steps"]],
  ["chosen numbers of a field that the step does not see", 'after: ["kind"], sees: ["name", "chosenNumbers"], chosenNumbers: { of: "statements", choose: () => [1] }', ["steps.parts.chosenNumbers.of", "no numbered field"]],
  ["chosen numbers that no message shows", 'after: ["kind"], sees: ["statements"], chosenNumbers: { of: "statements", choose: () => [1] }', ["steps.parts.chosenNumbers", 'does not see "chosenNumbers"']],
  ["a step that sees chosen numbers and chooses none", 'after: ["kind"], sees: ["chosenNumbers"], when: () => true', ["steps.parts.chosenNumbers", "is missing"]],
  ["a choice of inner parts on a step about the whole abstraction", 'after: ["kind"], askedInnerParts: () => [1]', ["steps.parts.askedInnerParts", "not about each inner part"]],
  ["an answer in place of a field that takes none", 'elseFromAnAnswer: { name: "answers.kind.concrete" }', ["steps.parts.elseFromAnAnswer.name", "takes no value from an answer"]],
  ["an answer in place of a field that the step does not see", 'elseFromAnAnswer: { decider: "answers.kind.concrete" }', ["steps.parts.elseFromAnAnswer.decider", "does not see"]],
  ["a step that asks without an earlier answer and names no earlier step", "asksWithoutAnAnswerBefore: true", ["steps.parts.asksWithoutAnAnswerBefore", 'by "after"']],
  ["a text in place of the flag that asks without an earlier answer", 'after: ["kind"], when: () => true, asksWithoutAnAnswerBefore: "yes"', ["steps.parts.asksWithoutAnAnswerBefore", "takes true"]],
  ["a text in place of the flag of a screen", 'isAScreen: "yes"', ["steps.parts.isAScreen", "takes true"]],
  ["a screen that no other step follows", "isAScreen: true", ["steps.parts.isAScreen", "another step follows"]],
  ["a list in place of the function that chooses the numbers", 'after: ["kind"], sees: ["statements", "chosenNumbers"], chosenNumbers: { of: "statements", choose: [1] }', ["steps.parts.chosenNumbers.choose", "takes a function"]],
  ["a yes or no in place of the text that a field takes from an answer", 'sees: ["decider"], elseFromAnAnswer: { decider: "answers.kind.concrete" }', ["steps.parts.elseFromAnAnswer.decider", "no text on the whole abstraction"]],
  ["a list in place of the function that chooses the inner parts", 'about: "each inner part", sees: ["innerPart"], after: ["kind"], askedInnerParts: [1]', ["steps.parts.askedInnerParts", "takes a function"]],
  ["targets sent together with no message of their own", "batch: { size: 2, readAnswer: () => ({}) }", ["steps.parts.batch", 'only beside "writeMessage"']],
  ["targets sent together on a step about each inner part", 'about: "each inner part", sees: ["innerPart"], writeMessage: () => "Name", batch: { size: 2, readAnswer: () => ({}) }', ["steps.parts.batch", 'never stands beside "about"']],
  ["an answer in 2 forms", 'answerSchema: { type: "object" }', ["steps.parts.answer", "exactly 1 of them"]],
];

for (const [fault, keysOfTheLaterStep, words] of REFUSED_STEPS_AFTER_ANOTHER) {
  test(`should stop with the file and the key when a check file holds ${fault}`, async () => {
    // given
    const folder = writeUpFolder(createCheckText({ steps: createStepsWithAnEarlierStep(keysOfTheLaterStep) }));

    // when
    const read = () => readChecksOfTheFolder(folder);

    // then
    await assert.rejects(read, isStopThatSays("UP.mjs", ...words));
  });
}

test("should put a step in stage 2 when it names the earlier step only in after", async () => {
  // given
  const folder = writeUpFolder(createCheckText({ steps: createStepsWithAnEarlierStep('after: ["kind"], when: () => true') }));

  // when
  const [check] = await readChecksOfTheFolder(folder);

  // then
  assert.deepEqual(listStagesOfTheCheck(check), [["kind"], ["parts"]]);
});

test("should put a step in stage 2 when the step it sees has a digit in its name", async () => {
  // given
  const folder = writeUpFolder(createCheckText({ steps: `{ step2: ${PART_STEP}, parts: { ...${PART_STEP}, sees: ["answers.step2.concrete"] } }` }));

  // when
  const [check] = await readChecksOfTheFolder(folder);

  // then
  assert.deepEqual(listStagesOfTheCheck(check), [["step2"], ["parts"]]);
});

test("should put each step in its own stage when 6 steps follow 1 another", async () => {
  // given
  const steps = `{
    first: ${PART_STEP},
    second: { ...${PART_STEP}, sees: ["answers.first.concrete"] },
    third: { ...${PART_STEP}, sees: ["answers.second.concrete"] },
    fourth: { ...${PART_STEP}, sees: ["answers.third.concrete"] },
    fifth: { ...${PART_STEP}, sees: ["answers.fourth.concrete"] },
    sixth: { ...${PART_STEP}, sees: ["answers.fifth.concrete"] },
  }`;
  const folder = writeUpFolder(createCheckText({ steps }));

  // when
  const [check] = await readChecksOfTheFolder(folder);

  // then
  assert.deepEqual(listStagesOfTheCheck(check), [["first"], ["second"], ["third"], ["fourth"], ["fifth"], ["sixth"]]);
});

const REFUSED_SCRIPTS = [
  ["another failure than its marker names", { failure: "Prediction Failure" }, ["failure", "the failure marker UP names"]],
  ["a check name that starts with a capital letter", { checkName: "Parts" }, ["checks.Parts", "small letter"]],
  ["a question id of another failure", { steps: `{ parts: { ...${PART_STEP}, ask: "PF1-parts" } }` }, ["steps.parts.ask", "starts with the question id"]],
  ["a question with no question id", { steps: `{ parts: { ...${PART_STEP}, ask: "parts" } }` }, ["steps.parts.ask", "starts with the question id"]],
  ["2 questions with 1 question id", { steps: `{ kind: ${PART_STEP}, parts: { ...${PART_STEP}, ask: "UP1-kinds" } }` }, ["steps.parts.ask", "1 question id names 1 question"]],
  ["a step with the name of a slot", { steps: `{ search: ${PART_STEP} }` }, ["steps.search", "the name of a slot"]],
  ["a slot that is no question", { search: "true" }, ["search", "takes an object"]],
  ["no slot", { search: "undefined" }, ["search"]],
  ["an unknown scale under scale", { steps: `{ parts: { ...${PART_STEP}, scale: ["service-scale"] } }` }, ["steps.parts.scale", "service-scale"]],
  ["an entry to join that is no check id and no marker", { extraKey: 'joinsTheEntryOf: ["UP1"],' }, ["joinsTheEntryOf", "UP1"]],
];

for (const [fault, parts, words] of REFUSED_SCRIPTS) {
  test(`should stop with the file and the key when a script holds ${fault}`, async () => {
    // given
    const folder = writeUpFolder(createCheckText(parts));

    // when
    const read = () => readChecksOfTheFolder(folder);

    // then
    await assert.rejects(read, isStopThatSays("UP.mjs", ...words));
  });
}

test("should give a check the id of its marker and its name when the script lies in a folder of its failure with a subfolder", async () => {
  // given
  const folder = writeChecksFolder({ "simplicity/unnamed-part-failure/UP.mjs": createCheckText(), "simplicity/unnamed-part-failure/list-under-review/Words.mjs": "export const WORDS = 1;" });

  // when
  const checks = await readChecksOfTheFolder(folder);

  // then
  assert.deepEqual(checks.map(({ id, failureMarker, questionSource }) => [id, failureMarker, questionSource]), [["UP/parts", "UP", "book"]]);
});

test("should stop when 2 scripts of the folder have 1 marker", async () => {
  // given
  const folder = writeChecksFolder({ "first/UP.mjs": createCheckText(), "second/UP.mjs": createCheckText() });

  // when
  const read = () => readChecksOfTheFolder(folder);

  // then
  await assert.rejects(read, isStopThatSays("each failure has 1 script"));
});

const createRunText = prepare => `export const Run = { answerQuestions: null, refute: null, verify: null, ownSection: null, prepare: ${prepare} };`;

const createRunTextWithTheStep = stepKeys => createRunText(`{ steps: { mark: { ask: "UP1-mark", ${stepKeys} } }, enrichmentNames: ["mark"], createEnrichments: () => [] }`);

const REFUSED_FOLDERS = [
  { fault: "a guide of an unknown source", files: { "UP.mjs": createCheckText({ extraKey: 'guideSource: "a colleague",' }) }, words: ["checks.parts.guideSource", "the review's own"] },
  { fault: "a report with a text in place of a flag", files: { "UP.mjs": createCheckText({ fileKeys: 'report: { position: 1, title: "Slow doors", explanation: "Who waits, waits.", keepsItsOwnEntry: "yes" },' }) }, words: ["report.keepsItsOwnEntry", "true or false"] },
  { fault: "the needs of a passing mention that it does not leave out", files: { "UP.mjs": createCheckText({ extraKey: "needsOfAPassingMention: { statements: 1 }," }) }, words: ["needsOfAPassingMention", "stands only beside"] },
  { fault: "2 ways to choose the targets", files: { "UP.mjs": createCheckText({ extraKey: "listTargets: () => []," }) }, words: ["needs", "exactly 1 of them"] },
  { fault: "a list in place of the function that lists the targets", files: { "UP.mjs": createCheckText({ extraKey: 'needs: undefined, listTargets: ["checkout"],' }) }, words: ["listTargets", "takes a function"] },
  { fault: "a question on the context with no list of targets", files: { "UP.mjs": createCheckText({ extraKey: "asksAboutContextAndRemovals: true," }) }, words: ["asksAboutContextAndRemovals", "stands only beside"] },
  { fault: "a text in place of the function that decides", files: { "UP.mjs": createCheckText({ extraKey: 'decide: "pass",' }) }, words: ["decide", "takes a function"] },
  { fault: "a step of an agent whose question has no id", files: { "UP.mjs": createCheckText({ steps: `{ parts: { ...${PART_STEP}, ask: "parts", agent: "judge" } }` }) }, words: ["steps.parts.ask", "starts with a question id"] },
  { fault: "a script that exports no declaration of its marker", files: { "UP.mjs": "export const PF = {};" }, words: ['the key "UP" is missing'] },
  { fault: "a script of an unknown marker", files: { "ZZ.mjs": "export const ZZ = {};" }, words: ["unknown failure marker ZZ"] },
  { fault: "a new failure under a marker of the review", files: { "UP.mjs": createCheckText(), "Failures.mjs": 'export const Failures = { PF: "Slow Door" };' }, words: ["Failures.mjs", "no new failure marker"] },
  { fault: "no script", files: { "Words.mjs": "export const WORDS = 1;" }, words: ["holds no script of a failure"] },
  { fault: "an enrichment that is no declaration", files: { "Enrichments.mjs": 'export const Enrichments = ["price"];' }, readFolder: readEnrichmentDeclarationsOfTheFolder, words: ["Enrichments.mjs", "a list of enrichment declarations"] },
  { fault: "a preparation that makes no enrichment", files: { "Run.mjs": createRunText("{ steps: {}, enrichmentNames: [], createEnrichments: () => [] }") }, readFolder: readRunSlotsOfTheFolder, words: ["prepare.enrichmentNames", "1 or more names"] },
  { fault: "a preparation with a list in place of the function that makes the enrichments", files: { "Run.mjs": createRunText('{ steps: {}, enrichmentNames: ["mark"], createEnrichments: [] }') }, readFolder: readRunSlotsOfTheFolder, words: ["prepare.createEnrichments", "takes a function"] },
  { fault: "a preparation whose step reads the fields of 1 abstraction", files: { "Run.mjs": createRunTextWithTheStep('sees: ["name"], answer: { holds: { type: "yesOrNo" } }') }, readFolder: readRunSlotsOfTheFolder, words: ["prepare.steps.mark.sees", "has no target"] },
];

for (const { fault, files, readFolder = readChecksOfTheFolder, words } of REFUSED_FOLDERS) {
  test(`should stop with the place of the fault when a checks folder holds ${fault}`, async () => {
    // given
    const folder = writeChecksFolder(files);

    // when
    const read = () => readFolder(folder);

    // then
    await assert.rejects(read, isStopThatSays(...words));
  });
}

test("should stop with the path when there is no checks folder", async () => {
  // given
  const missingFolder = path.join(writeChecksFolder({}), "checks-of-the-shop");

  // when
  const read = () => readChecksOfTheFolder(missingFolder);

  // then
  await assert.rejects(read, isStopThatSays("there is no checks folder", missingFolder));
});
