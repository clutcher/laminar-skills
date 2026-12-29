import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { AGENT_OF_THE_PLUGIN, approveTheRun, createClassRecord, createClassRecords, createTargetsRun, planTheRun, readFindings, readResults, readSentCalls, returnTheAnswers, WORD_SCHEMA, writeCheck, writeCheckScript } from "./targetsRunFixture.mjs";

const CONTEXT_ONLY = Object.freeze({ reviewScope: "context only" });

const RECORDS = [createClassRecord("A1", 1), createClassRecord("A2", 2, CONTEXT_ONLY), createClassRecord("A3", 3, CONTEXT_ONLY), createClassRecord("A4", 4)];

const targetsOf = (...targets) => `() => ${JSON.stringify(targets.map(ids => ({ ids })))}`;

const createStep = (extra = "") => `judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA}, ${extra} writeMessage: (fields, answers, given) => "Targets: " + given.target.ids.join(" ") + "\\n" }`;

const createRun = ({ targets, step = createStep(), decide, abstractions = RECORDS }) =>
  createTargetsRun({ abstractions, scripts: { "PF.mjs": writeCheckScript({ checks: writeCheck("judge", { targets, steps: step, decide }) }) } });

test("should leave a target out only when every record of it is context only", async () => {
  // given
  const run = createRun({ targets: targetsOf(["A1", "A2"], ["A2", "A3"], ["A4"]) });

  // when
  await planTheRun(run);
  const sent = readSentCalls(await approveTheRun(run));
  const results = await readResults(run);

  // then
  assert.deepEqual(sent.map(({ label, message }) => [label, message]), [["PF90 A1, A2", "Targets: A1 A2\n"], ["PF90 A4", "Targets: A4\n"]]);
  const leftOut = results.checkResults.find(({ target }) => target.ids.join() === "A2,A3");
  assert.equal(leftOut.notCheckedReason.cause, "given as context");
});

test("should give decide the judged records of a target of several ids so it can report on one of them", async () => {
  // given
  const decide = `(answers, fields, findTheOtherSide, given) => ({
    why: "The lines hide a part.",
    citations: given.target.ids.map(recordId => ({ field: "place", recordId, place: given.abstractionsFile.findAbstractionOrDecision(recordId).places[0] })),
    reportedAt: { place: given.abstractionsFile.findAbstractionOrDecision(given.judgedIds[0]).namePlace, shownName: "judged", recordId: given.judgedIds[0] },
    confidence: "high",
  })`;
  const run = createRun({ targets: targetsOf(["A2", "A4"]), decide });
  await planTheRun(run);
  await returnTheAnswers(run, readSentCalls(await approveTheRun(run)), () => ({ word: "hidden" }));

  // when
  await readResults(run);

  // then
  const [finding] = readFindings(run).findings;
  assert.equal(finding.abstractionId, "A4");
  assert.deepEqual(finding.places.map(({ fromLine }) => fromLine), [2, 4]);
});

for (const [condition, decide, named] of [
  ["reports with numbers of shown fields on several ids", `() => ({ why: "w", cites: {} })`, "cites"],
  ["names no record to report on for several ids", `() => ({ why: "w", citations: [] })`, "reportedAt"],
]) {
  test(`should stop the results when decide ${condition}`, async () => {
    // given
    const run = createRun({ targets: targetsOf(["A1", "A4"]), decide });
    await planTheRun(run);
    await approveTheRun(run);

    // when
    const reading = readResults(run);

    // then
    await assert.rejects(reading, error => error.message.includes(named));
  });
}

test("should stop the results when decide reports at a record of the target that is context only", async () => {
  // given
  const decide = `() => ({ why: "w", citations: [], reportedAt: { place: { source: "shop.md", fromLine: 2 }, shownName: "A2", recordId: "A2" } })`;
  const run = createRun({ targets: targetsOf(["A2", "A4"]), decide });
  await planTheRun(run);
  await returnTheAnswers(run, readSentCalls(await approveTheRun(run)), () => ({ word: "hidden" }));

  // when
  const reading = readResults(run);

  // then
  await assert.rejects(reading, /PF\/judge reports a finding at A2, which is context only/);
});

test("should keep the calls of a target of 1 id when the changed record is also the end record", async () => {
  // given
  const run = createRun({ targets: targetsOf(["A1"]), step: createStep(), decide: `(answers, fields) => ({ why: fields.name, cites: {} })` });

  // when
  const { result } = await planTheRun(run);
  const sent = readSentCalls(await approveTheRun(run));

  // then
  assert.equal(result.calls, 1);
  assert.equal(sent[0].label, "PF90 A1");
});

test("should stop before the plan is shown when a step reads the fields of a target of several ids", async () => {
  // given
  const step = `judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", sees: ["name"], answerSchema: ${WORD_SCHEMA} }`;
  const run = createRun({ targets: targetsOf(["A1", "A4"]), step });

  // when
  const planning = planTheRun(run);

  // then
  await assert.rejects(planning, /reads the fields of 1 record, and the target A1, A4 has several ids/);
});

for (const [condition, targets, named] of [
  ["an id that no record has", targetsOf(["A9"]), "A9"],
  ["1 target 2 times", targetsOf(["A1", "A4"], ["A4", "A1"]), "2 times"],
]) {
  test(`should stop the plan when listTargets gives ${condition}`, async () => {
    // given
    const run = createRun({ targets });

    // when
    const planning = planTheRun(run);

    // then
    await assert.rejects(planning, error => error.message.includes("listTargets") && error.message.includes(named));
  });
}

test("should keep a target of several ids when 1 of its ids is chosen by --only and --under", async () => {
  // given
  const run = createRun({ targets: targetsOf(["A1", "A4"], ["A1"]) });

  // when
  await planTheRun(run, { under: ["A4"], only: { checkId: "PF/judge", stepName: "judge" } });
  const sent = readSentCalls(await approveTheRun(run));

  // then
  assert.deepEqual(sent.map(({ label }) => label), ["PF90 A1, A4"]);
});

test("should stop before the first call when an answer schema holds a word that is not checked", async () => {
  // given
  const step = `judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: { type: "object", additionalProperties: false }, writeMessage: () => "m" }`;
  const run = createRun({ targets: targetsOf(["A1"]), step });

  // when
  const planning = planTheRun(run);

  // then
  await assert.rejects(planning, /additionalProperties" is a word of a JSON schema that the script does not check/);
});

test("should ask a step of a written file beside afterAnyOf when 1 branch is not asked", async () => {
  // given
  const branch = (name, isAsked) => `${name}: { ask: "PF9${isAsked ? 1 : 2}-${name}", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA}, when: () => ${isAsked}, writeMessage: () => "${name}" },`;
  const step = `${branch("taken", true)} ${branch("skipped", false)}
    judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA}, afterAnyOf: ["taken", "skipped"],
      writeFile: (fields, answers) => "branches: " + answers.taken?.word + " " + answers.skipped?.word,
      writeMessage: (fields, answers, given) => given.filePath + "\\n" }`;
  const run = createRun({ targets: targetsOf(["A1", "A4"]), step });
  await planTheRun(run);

  // when
  const sent = readSentCalls(await returnTheAnswers(run, readSentCalls(await approveTheRun(run)), () => ({ word: "yes" })));

  // then
  assert.equal(sent.length, 1);
  assert.match(sent[0].message, /given-files\/[0-9a-f]{64}\.md\n$/);
});

test("should send the batch of 2 full steps and 1 more when a check has 25 targets", async () => {
  // given
  const step = `judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA},
    batch: { size: 12, readAnswer: () => undefined }, writeMessage: (fields, answers, given) => given.parts.map(({ target }) => target.ids[0]).join(" ") }`;
  const abstractions = createClassRecords(25);
  const run = createRun({ targets: targetsOf(...abstractions.map(({ id }) => [id])), step, abstractions });

  // when
  const { result } = await planTheRun(run);
  const sent = readSentCalls(await approveTheRun(run));

  // then
  assert.equal(result.calls, 3);
  assert.deepEqual(sent.map(({ message }) => message.split(" ").length), [12, 12, 1]);
});

for (const [condition, answer, isRefused] of [
  ["holds the word the schema asks for", { word: "frozen" }, false],
  ["lacks the word the schema asks for", {}, true],
]) {
  test(`should check a frozen answer by the answer schema of its step when it ${condition}`, async () => {
    // given
    const step = `${createStep()}, second: { ask: "PF91-second", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA}, after: ["judge"], when: () => true, writeMessage: (fields, answers) => answers.judge.word }`;
    const run = createRun({ targets: targetsOf(["A1"]), step });
    const answersFile = path.join(run.workingFolder, "frozen.json");
    fs.writeFileSync(answersFile, JSON.stringify([{ check: "PF/judge", abstraction: "A1", step: "judge", answer }]));

    // when
    const planning = planTheRun(run, { under: ["A1"], only: { checkId: "PF/judge", stepName: "second" }, answersFile });

    // then
    if (isRefused) await assert.rejects(planning, /out of the answer form of its step/);
    else await assert.doesNotReject(planning);
  });
}

function narrowTheNames(run, names) {
  const conventionsFolder = path.join(run.workingFolder, ".claude/rules/conventions");
  fs.mkdirSync(conventionsFolder, { recursive: true });
  fs.writeFileSync(path.join(conventionsFolder, "shop.md"), `- Narrows: PF/judge leaves out ${names}\n`);
}

const reportAt = id => `{ recordId: "${id}", shownName: "${id}", place: { source: "Shop.java", fromLine: 1 } }`;

const citationOf = id => `{ field: "place", recordId: "${id}", place: { source: "Shop.java", fromLine: ${id.slice(1)} }, text: "${id}" }`;

async function judgeTheNarrowedRun({ targets, decide, checkKeys = "" }) {
  const checks = writeCheck("judge", { targets, steps: createStep(), decide }).replace("guide:", `${checkKeys} guide:`);
  const run = createTargetsRun({ abstractions: createClassRecords(3), scripts: { "PF.mjs": writeCheckScript({ checks }) } });
  narrowTheNames(run, `"ShopA1"`);
  await planTheRun(run);
  await returnTheAnswers(run, readSentCalls(await approveTheRun(run)), () => ({ word: "w" }));
  return run;
}

for (const [condition, decide, checkKeys] of [
  ["a citation", `() => ({ why: "w", citations: [${citationOf("A1")}, ${citationOf("A2")}], reportedAt: ${reportAt("A2")} })`, "joinsFindings: true,"],
  ["a keeper", `() => ({ why: "w", keptIn: "A1", citations: [${citationOf("A2")}], reportedAt: ${reportAt("A2")} })`, ""],
]) {
  test(`should not move a joined finding of ${condition} to a narrowed record of its target`, async () => {
    // given
    const run = await judgeTheNarrowedRun({ targets: targetsOf(["A1", "A2"]), decide, checkKeys });

    // when
    await readResults(run);

    // then
    assert.deepEqual(readFindings(run).findings.map(({ abstractionId }) => abstractionId), ["A2"]);
  });
}

for (const [condition, targets] of [
  ["in no target", targetsOf(["A2", "A3"])],
  ["in a target of its own", targetsOf(["A2", "A3"], ["A1"])],
]) {
  test(`should stop the results when decide reports at a narrowed record that stands ${condition}`, async () => {
    // given
    const run = await judgeTheNarrowedRun({ targets, decide: `() => ({ why: "w", citations: [], reportedAt: ${reportAt("A1")} })` });

    // when
    const reading = readResults(run);

    // then
    await assert.rejects(reading, /reports a finding at A1, which is context only, narrowed or removed/);
  });
}

for (const [condition, writeMessage] of [["nothing", "() => undefined"], ["no text", "() => ({ line: 1 })"]]) {
  test(`should stop the plan when writeMessage gives ${condition}`, async () => {
    // given
    const step = `judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA}, writeMessage: ${writeMessage} }`;
    const run = createRun({ targets: targetsOf(["A1"]), step });

    // when
    const planning = planTheRun(run);

    // then
    await assert.rejects(planning, /writeMessage" returns no text of a message/);
  });
}

test("should name every reason that differs when --only finds only targets that are left out", async () => {
  // given
  const run = createRun({ targets: targetsOf(["A1", "A4"], ["A3"]) });
  narrowTheNames(run, `"ShopA1"`);
  fs.writeFileSync(path.join(run.runFolder, "abstractions.json"), fs.readFileSync(path.join(run.runFolder, "abstractions.json"), "utf8")
    .replace(`"name":"ShopA4"`, `"name":"ShopA4","mention":"in passing"`));
  const script = fs.readFileSync(path.join(run.checksFolder, "PF.mjs"), "utf8").replace("guide:", "leavesOutAPassingMention: true, guide:");
  fs.writeFileSync(path.join(run.checksFolder, "PF.mjs"), script);

  // when
  const planning = planTheRun(run, { only: { checkId: "PF/judge", stepName: "judge" } });

  // then
  await assert.rejects(planning, /left out as narrowed by the project, mentioned in passing, given as context/);
});
