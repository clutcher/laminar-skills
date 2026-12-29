import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { AGENT_OF_THE_PLUGIN, approveTheRun, createClassRecord, createClassRecords, createOutsideDeclaration, createTargetsRun, PARTS_SCHEMA, planTheRun, readGivenFile, readResults, readSentCalls, returnTheAnswers, WORD_SCHEMA, writeCheck, writeCheckScript } from "./targetsRunFixture.mjs";

const HELPERS = `
const targetsOf = count => () => Array.from({ length: count }, (_, index) => ({ ids: ["A" + (index + 1)] }));
const readTheText = (given, id) => given.enrichments.findEnrichment(OUTSIDE_DECLARATION, { ids: [id], createKey: () => JSON.stringify([id]) }).items.listByRole("line")[0].text;
const writeTheFile = (fields, answers, given) => (given.parts ?? [{ target: given.target }]).map(({ target }) => target.ids[0] + " " + readTheText(given, target.ids[0])).join("\\n");
`;

const TEXT_STEP = `judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA}, writeFile: writeTheFile, writeMessage: (fields, answers, given) => given.filePath + "\\n" }`;

const BATCH_STEP = `judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${PARTS_SCHEMA},
  batch: { size: 12, readAnswer: (answer, target) => answer.answers.find(({ id }) => id === target.ids[0]) },
  writeFile: writeTheFile, writeMessage: (fields, answers, given) => given.filePath + "\\n" }`;

const createEnrichments = (abstractions, textOfTheFirst = "text of A1") =>
  abstractions.map(({ id }, index) => createOutsideDeclaration(id, index === 0 ? textOfTheFirst : `text of ${id}`));

function createRun({ abstractions, checks, textOfTheFirst }) {
  return createTargetsRun({ abstractions, enrichments: createEnrichments(abstractions, textOfTheFirst), scripts: { "PF.mjs": writeCheckScript({ checks, helpers: HELPERS }) } });
}

const createRunOfTwoChecks = textOfTheFirst => createRun({
  abstractions: createClassRecords(3),
  checks: writeCheck("first", { targets: "targetsOf(3)", steps: TEXT_STEP, decide: `answers => answers.judge && { why: answers.judge.word, cites: {} }` })
    + writeCheck("second", { targets: "targetsOf(2)", steps: TEXT_STEP, decide: `answers => answers.judge && { why: answers.judge.word, cites: {} }` }),
  textOfTheFirst,
});

const readIdsOfTheSending = call => readGivenFile(call.message).split("\n").map(line => line.split(" ")[0]);

test("should give each call a file of its own class when 2 checks of 1 judge read 3 and 2 classes", async () => {
  // given
  const run = createRunOfTwoChecks();

  // when
  await planTheRun(run);
  const sent = readSentCalls(await approveTheRun(run));

  // then
  assert.deepEqual(sent.map(({ message }) => readGivenFile(message)), ["A1 text of A1", "A2 text of A2", "A3 text of A3"]);
  assert.ok(sent.every(({ message }) => path.basename(message.trim()).endsWith(".md")));
});

test("should name another file and ask a new call when the text of a given file changes", async () => {
  // given
  const run = createRunOfTwoChecks();
  const changedRun = createRunOfTwoChecks("a changed text");

  // when
  await planTheRun(run);
  await planTheRun(changedRun);
  const sent = readSentCalls(await approveTheRun(run));
  const sentAfterTheChange = readSentCalls(await approveTheRun(changedRun));

  // then
  const listFileNames = calls => calls.map(({ message }) => path.basename(message.trim()));
  assert.notEqual(listFileNames(sentAfterTheChange)[0], listFileNames(sent)[0]);
  assert.deepEqual(listFileNames(sentAfterTheChange).slice(1), listFileNames(sent).slice(1));
});

test("should send again together only the targets whose part is missing or names another target", async () => {
  // given
  const abstractions = createClassRecords(25);
  const run = createRun({ abstractions, checks: writeCheck("judge", { targets: "targetsOf(25)", steps: BATCH_STEP, decide: `answers => answers.judge && { why: answers.judge.word, cites: {} }` }) });
  await planTheRun(run);
  const sent = readSentCalls(await approveTheRun(run));
  const createParts = call => ({
    answers: readIdsOfTheSending(call)
      .filter(id => id !== "A1")
      .map(id => ({ id: id === "A14" ? "A99" : id, word: `first word of ${id}` })),
  });

  // when
  const askedAgain = readSentCalls(await returnTheAnswers(run, sent, createParts));
  await returnTheAnswers(run, askedAgain, call => ({ answers: readIdsOfTheSending(call).filter(id => id === "A1").map(id => ({ id, word: "late word" })) }));
  const results = await readResults(run);

  // then
  assert.deepEqual(sent.map(call => readIdsOfTheSending(call).length), [12, 12, 1]);
  assert.deepEqual(askedAgain.map(readIdsOfTheSending), [["A1", "A14"]]);
  const readClaimOrCause = id => {
    const result = results.checkResults.find(({ target }) => target.ids[0] === id);
    return result.findings[0]?.claim ?? result.notCheckedReason.cause;
  };
  assert.deepEqual(["A1", "A2", "A14", "A25"].map(readClaimOrCause), ["late word", "first word of A2", "an answer is missing", "first word of A25"]);
});

test("should ask every call of a sending again when the whole answer is of a wrong form", async () => {
  // given
  const run = createRun({ abstractions: createClassRecords(2), checks: writeCheck("judge", { targets: "targetsOf(2)", steps: BATCH_STEP }) });
  await planTheRun(run);
  const sent = readSentCalls(await approveTheRun(run));

  // when
  const askedAgain = readSentCalls(await returnTheAnswers(run, sent, () => ({ answers: "none" })));

  // then
  assert.deepEqual(askedAgain.map(readIdsOfTheSending), [["A1", "A2"]]);
});

test("should send together the targets whose step runs beside afterAnyOf when 1 branch is not asked", async () => {
  // given
  const branch = (name, isAsked) => `${name}: { ask: "PF9${isAsked ? 1 : 2}-${name}", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA}, when: () => ${isAsked}, writeMessage: (fields, answers, given) => "${name} " + given.target.ids[0] },`;
  const steps = `${branch("taken", true)} ${branch("skipped", false)} ${BATCH_STEP.replace("batch:", 'afterAnyOf: ["taken", "skipped"], batch:')}`;
  const run = createRun({ abstractions: createClassRecords(2), checks: writeCheck("judge", { targets: "targetsOf(2)", steps }) });
  await planTheRun(run);
  const branches = readSentCalls(await approveTheRun(run));

  // when
  const together = readSentCalls(await returnTheAnswers(run, branches, () => ({ word: "yes" })));

  // then
  assert.equal(branches.length, 2);
  assert.deepEqual(together.map(readIdsOfTheSending), [["A1", "A2"]]);
});

const answerWords = call => ({ answers: readIdsOfTheSending(call).map(id => ({ id, word: `word of ${id}` })) });

const createBatchRun = (count, step = BATCH_STEP) => createRun({
  abstractions: createClassRecords(count),
  checks: writeCheck("judge", { targets: `targetsOf(${count})`, steps: step, decide: `answers => answers.judge && { why: answers.judge.word, cites: {} }` }),
});

async function sendTheBatches(run) {
  await planTheRun(run);
  return readSentCalls(await approveTheRun(run));
}

const readClaimsOrCauses = results => results.checkResults.map(({ findings, notCheckedReason }) => findings[0]?.claim ?? notCheckedReason.cause);

for (const [difference, extra] of [
  ["their model", `model: "sonnet",`],
  ["their effort", `effort: "high",`],
  ["their writer", `writeMessage: () => "another question",`],
  ["their answer form", `answerSchema: ${PARTS_SCHEMA.replace('required: ["answers"]', "required: []")},`],
]) {
  test(`should send apart the calls of 2 checks of 1 question that differ in ${difference}`, async () => {
    // given
    const second = BATCH_STEP.replace(/ \}$/, `, ${extra} }`);
    const checks = writeCheck("first", { targets: "targetsOf(1)", steps: BATCH_STEP }) + writeCheck("second", { targets: "targetsOf(2)", steps: second });
    const run = createRun({ abstractions: createClassRecords(2), checks });

    // when
    const { result } = await planTheRun(run);
    const sent = readSentCalls(await approveTheRun(run));

    // then
    assert.equal(sent.length, 2);
    assert.equal(result.calls, 2);
  });
}

test("should keep the answers of the other targets when 1 part is of a wrong form", async () => {
  // given
  const run = createBatchRun(3);
  const sent = await sendTheBatches(run);

  // when
  const next = await returnTheAnswers(run, sent, call => ({ answers: readIdsOfTheSending(call).map(id => (id === "A2" ? { id } : { id, word: "ok" })) }));

  // then
  assert.deepEqual([next.result.answers.saved, next.result.answers.refused], [2, 1]);
  assert.deepEqual(readSentCalls(next).map(readIdsOfTheSending), [["A2"]]);
});

test("should check each part against the shown fields of its own target", async () => {
  // given
  const step = `judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", sees: ["innerAbstractions"],
    answer: { parts: { type: "list", item: { id: { type: "text", words: 1 }, numbers: { type: "numbers", of: "innerAbstractions" } } } },
    batch: { size: 12, readAnswer: (answer, target) => answer.parts.find(({ id }) => id === target.ids[0]) },
    writeMessage: (fields, answers, given) => given.parts.map(({ target }) => target.ids[0]).join(" ") }`;
  const createInnerRecords = (id, count) => Array.from({ length: count }, (_, index) => createClassRecord(`${id}M${index + 1}`, index + 1, { enclosingAbstractionId: id }));
  const abstractions = [...createClassRecords(2), ...createInnerRecords("A1", 1), ...createInnerRecords("A2", 3)];
  const run = createRun({ abstractions, checks: writeCheck("judge", { targets: "targetsOf(2)", steps: step }) });
  const sent = await sendTheBatches(run);

  // when
  const next = await returnTheAnswers(run, sent, () => ({ parts: [{ id: "A1", numbers: [1] }, { id: "A2", numbers: [3] }] }));

  // then
  assert.deepEqual([next.result.done, next.result.answers.saved], [true, 2]);
});

test("should refuse a target that 2 parts name and ask it again", async () => {
  // given
  const run = createBatchRun(2);
  const sent = await sendTheBatches(run);

  // when
  const next = await returnTheAnswers(run, sent, () => ({ answers: [{ id: "A1", word: "yes" }, { id: "A1", word: "no" }, { id: "A2", word: "ok" }] }));

  // then
  assert.deepEqual([next.result.answers.saved, next.result.answers.refused], [1, 1]);
  assert.deepEqual(readSentCalls(next).map(readIdsOfTheSending), [["A1"]]);
  const refusedFolder = path.join(run.runFolder, "answers/refused");
  const [refused] = fs.readdirSync(refusedFolder).map(file => JSON.parse(fs.readFileSync(path.join(refusedFolder, file), "utf8")));
  assert.deepEqual(refused.failedAsks[0].problems, ["the answer holds more than 1 part for this target"]);
});

test("should refuse an old return of another sending and count no ask for it", async () => {
  // given
  const run = createBatchRun(13);
  const sent = await sendTheBatches(run);
  const answerAllButA1 = call => ({ answers: answerWords(call).answers.filter(({ id }) => id !== "A1") });
  const askedAgain = readSentCalls(await returnTheAnswers(run, sent, answerAllButA1));

  // when
  const oldReturn = returnTheAnswers(run, sent, answerAllButA1);

  // then
  await assert.rejects(oldReturn, /which the open stage does not hold/);
  await returnTheAnswers(run, askedAgain, answerWords);
  assert.equal(readClaimsOrCauses(await readResults(run))[0], "word of A1");
});

test("should stop with the file and the key when readAnswer throws on an answer of the right form", async () => {
  // given
  const run = createBatchRun(2, BATCH_STEP.replace("answer.answers.find(({ id }) => id === target.ids[0])", "answer.answers.find(({ id }) => id === target.ids[0]).word.trim()"));
  const sent = await sendTheBatches(run);

  // when
  const returning = returnTheAnswers(run, sent, () => ({ answers: [{ id: "A1", word: "yes" }] }));

  // then
  await assert.rejects(returning, /PF\.mjs.*steps\.judge\.batch\.readAnswer/s);
});

test("should take null as no answer of a part", async () => {
  // given
  const run = createBatchRun(2, BATCH_STEP.replace("id === target.ids[0])", "id === target.ids[0]) ?? null"));
  const sent = await sendTheBatches(run);

  // when
  const next = await returnTheAnswers(run, sent, () => ({ answers: [{ id: "A1", word: "yes" }] }));

  // then
  assert.deepEqual([next.result.answers.saved, next.result.answers.refused], [1, 1]);
});

test("should give the judged ids to a batch and to each of its parts", async () => {
  // given
  const step = BATCH_STEP.replace(/writeMessage: .*\}$/, `writeMessage: (fields, answers, given) => given.filePath + "\\njudged " + given.judgedIds + " parts " + given.parts.map(({ judgedIds }) => judgedIds) }`);
  const run = createBatchRun(2, step);

  // when
  const [call] = await sendTheBatches(run);

  // then
  assert.match(call.message, /\njudged A1,A2 parts A1,A2$/);
});

test("should send together the calls of 2 checks of 1 question that share their writers", async () => {
  // given
  const step = BATCH_STEP.replace(/writeMessage: .*\}$/, "writeMessage: writeThePath }");
  const checks = writeCheck("first", { targets: "targetsOf(1)", steps: step }) + writeCheck("second", { targets: "() => [{ ids: [\"A2\"] }]", steps: step });
  const script = writeCheckScript({ checks, helpers: `${HELPERS}\nconst writeThePath = (fields, answers, given) => given.filePath;` });
  const run = createTargetsRun({ abstractions: createClassRecords(2), enrichments: createEnrichments(createClassRecords(2)), scripts: { "PF.mjs": script } });

  // when
  const { result } = await planTheRun(run);
  const sent = readSentCalls(await approveTheRun(run));

  // then
  assert.equal(result.calls, 1);
  assert.deepEqual(sent.map(readIdsOfTheSending), [["A1", "A2"]]);
});
