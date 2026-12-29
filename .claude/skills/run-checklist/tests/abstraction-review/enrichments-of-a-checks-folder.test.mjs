import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ASK_SCRIPTS_FOLDER } from "./planFixture.mjs";
import { AGENT_OF_THE_PLUGIN, approveTheRun, createClassRecords, createTargetsRun, planTheRun, readFindings, readResults, readSentCalls, returnTheAnswers, WORD_SCHEMA, writeCheck, writeCheckScript } from "./targetsRunFixture.mjs";

const DECLARATION_URL = pathToFileURL(path.join(ASK_SCRIPTS_FOLDER, "../../../review/scripts/enrichments/EnrichmentDeclaration.mjs")).href;

const writeDeclarations = name => `
import { EnrichmentDeclaration } from "${DECLARATION_URL}";
export const Enrichments = [new EnrichmentDeclaration("${name}", { line: { has: ["text"] } }, { targetIdCount: 1 })];
`;

const JUDGE = `judge: { ask: "PF90-judge", agent: "${AGENT_OF_THE_PLUGIN}", answerSchema: ${WORD_SCHEMA},
  writeMessage: (fields, answers, given) => given.enrichments.findEnrichment(Enrichments[0], given.target).items.listByRole("line")[0].text }`;

const createRun = name => createTargetsRun({
  abstractions: createClassRecords(1),
  enrichments: [{ name, target: { ids: ["A1"] }, items: [{ role: "line", text: "a note of the shop" }] }],
  scripts: {
    "PF.mjs": writeCheckScript({ checks: writeCheck("judge", { targets: `() => [{ ids: ["A1"] }]`, steps: JUDGE, decide: "answers => answers.judge && { why: answers.judge.word, cites: {} }" }), helpers: `import { Enrichments } from "./Enrichments.mjs";` }),
    "Enrichments.mjs": writeDeclarations(name),
  },
});

test("should read an enrichment that only the checks folder declares", async () => {
  // given
  const run = createRun("shopNote");
  await planTheRun(run);
  const sent = readSentCalls(await approveTheRun(run));
  await returnTheAnswers(run, sent, () => ({ word: "noted" }));

  // when
  await readResults(run);

  // then
  assert.deepEqual(sent.map(({ message }) => message), ["a note of the shop"]);
  assert.equal(readFindings(run).findings[0].why, "noted");
});

test("should stop when a checks folder declares a name that a source enrichment has", async () => {
  // given
  const run = createRun("slice");

  // when
  const planning = planTheRun(run);

  // then
  await assert.rejects(planning, /Enrichments\.mjs.*declares "slice", which is declared already/s);
});
