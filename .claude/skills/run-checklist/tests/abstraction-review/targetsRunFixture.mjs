import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { ASK_SCRIPTS_FOLDER } from "./planFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { runNextCommand, runPlanCommand, runResultsCommand } = await import(path.join(ASK_SCRIPTS_FOLDER, "../cli/LaterCommands.mjs"));

const ENRICHMENT_DECLARATIONS_FOLDER = path.join(ASK_SCRIPTS_FOLDER, "../../../review/scripts/enrichments/declarations");

export const AGENT_OF_THE_PLUGIN = "review-screen-presence";

export const PARTS_SCHEMA = `{ type: "object", properties: { answers: { type: "array", items: { type: "object", properties: { id: { type: "string" }, word: { type: "string" } }, required: ["id", "word"] } } }, required: ["answers"] }`;

export const WORD_SCHEMA = `{ type: "object", properties: { word: { type: "string" } }, required: ["word"] }`;

export const createClassRecord = (id, line, changes = {}) => ({
  id,
  scale: "class",
  name: `Shop${id}`,
  namePlace: { source: "Shop.java", fromLine: line },
  places: [{ source: "Shop.java", fromLine: line }],
  ...changes,
});

export const createClassRecords = count => Array.from({ length: count }, (_, index) => createClassRecord(`A${index + 1}`, index + 1));

export const createOutsideDeclaration = (id, text) => ({ name: "outsideDeclaration", target: { ids: [id] }, items: [{ role: "line", place: { source: "Shop.java", fromLine: 1 }, text }] });

// The check file is written as text, because the engine reads a check from a folder.
export const writeCheckScript = ({ checks, question = "What does a judge say of a class?", helpers = "" }) => `
import { OUTSIDE_DECLARATION } from "${pathToFileURL(path.join(ENRICHMENT_DECLARATIONS_FOLDER, "OutsideDeclaration.mjs")).href}";
${helpers}
export const PF = {
  failure: "Prediction Failure",
  question: ${JSON.stringify(question)},
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    ${checks}
  },
};
`;

export const writeCheck = (name, { targets, steps, decide = "() => undefined" }) => `
    ${name}: {
      guide: "Test input.",
      guideSource: "the review's own",
      listTargets: ${targets},
      steps: { ${steps} },
      decide: ${decide},
    },`;

function writeJson(folder, name, content) {
  fs.writeFileSync(path.join(folder, name), JSON.stringify(content));
}

export function createTargetsRun({ abstractions, enrichments = [], scripts }) {
  const workingFolder = createTemporaryFolder("targets-run-");
  const runFolder = path.join(workingFolder, "run");
  const checksFolder = path.join(workingFolder, "checks");
  fs.mkdirSync(runFolder);
  fs.mkdirSync(checksFolder);
  const lines = Array.from({ length: abstractions.length + 1 }, (_, index) => `class Line${index + 1} {}`);
  fs.writeFileSync(path.join(workingFolder, "Shop.java"), lines.join("\n"));
  writeJson(runFolder, "abstractions.json", { version: 5, sourceRoot: workingFolder, sources: [{ path: "Shop.java", lineCount: lines.length }], abstractions, decisions: [], changes: [], relations: [] });
  writeJson(runFolder, "enrichments.json", { enrichments });
  writeJson(runFolder, "sources.json", { sourceHashes: [] });
  writeJson(runFolder, "coverage.json", {});
  fs.writeFileSync(path.join(runFolder, "coverage.md"), "");
  for (const [name, text] of Object.entries(scripts)) fs.writeFileSync(path.join(checksFolder, name), text);
  return { workingFolder, runFolder, checksFolder };
}

export const planTheRun = ({ workingFolder, runFolder, checksFolder }, options = {}) => runPlanCommand(runFolder, { checksFolder, ...options }, workingFolder);

export function readSentCalls({ result }) {
  if (result.done) return [];
  return result.workflowArgs.stageFiles.flatMap(stageFile => fs.readFileSync(stageFile, "utf8").split("\n").filter(line => line.startsWith("{")).map(line => JSON.parse(line.replace(/,$/, ""))));
}

export const approveTheRun = ({ workingFolder, runFolder }) => runNextCommand(runFolder, { approved: true }, workingFolder);

export function returnTheAnswers({ workingFolder, runFolder }, sentCalls, createAnswer) {
  const answers = sentCalls.map((call, index) => ({ callHash: call.callHash, answer: createAnswer(call, index) })).filter(({ answer }) => answer !== undefined);
  const returnFile = path.join(workingFolder, "return.json");
  writeJson(workingFolder, "return.json", { answers });
  return runNextCommand(runFolder, { returnFile }, workingFolder);
}

export async function readResults({ workingFolder, runFolder }) {
  await runResultsCommand(runFolder, {}, workingFolder);
  return JSON.parse(fs.readFileSync(path.join(runFolder, "results.json"), "utf8"));
}

export const readFindings = ({ runFolder }) => JSON.parse(fs.readFileSync(path.join(runFolder, "findings.json"), "utf8"));

export const readGivenFile = message => fs.readFileSync(message.split("\n")[0], "utf8");
