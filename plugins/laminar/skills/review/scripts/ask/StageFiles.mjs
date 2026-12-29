import fs from "node:fs";
import path from "node:path";
import { AskStop } from "./AskStop.mjs";

export const STAGE_FOLDER = "stages";

export const ASK_WORKFLOW_NAME = "abstraction-review-ask";

const MAXIMUM_BYTES_OF_A_STAGE_FILE = 400_000;

const STAGE_META_LINES = [
  "export const meta = {",
  '  name: "abstraction-review-stage",',
  '  description: "The calls of 1 stage of a review of any abstraction",',
  "}",
];

const formatStageFile = (stage, fileNumber) => `${STAGE_FOLDER}/${stage}.${fileNumber}.workflow.js`;

const readFileNumber = (fileName, stage) => {
  const prefix = `${stage}.`;
  if (!fileName.startsWith(prefix)) return undefined;
  const match = /^(\d+)\.workflow\.js$/.exec(fileName.slice(prefix.length));
  return match === null ? undefined : Number(match[1]);
};

const escapeLineSeparators = json => json.replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");

function formatCall(call) {
  const { callHash, label, agentType, model, effort, message } = call;
  return escapeLineSeparators(JSON.stringify({ callHash, label, agentType, model, effort, message, schema: call.createSchema() }));
}

function listStageFiles(runFolder, stage) {
  const stageFolder = path.join(runFolder, STAGE_FOLDER);
  if (!fs.existsSync(stageFolder)) return [];
  const fileNumbers = fs.readdirSync(stageFolder).map(fileName => readFileNumber(fileName, stage)).filter(fileNumber => fileNumber !== undefined);
  return fileNumbers.sort((left, right) => left - right).map(fileNumber => formatStageFile(stage, fileNumber));
}

export function createWorkflowCall(runFolder, stage) {
  const files = listStageFiles(runFolder, stage);
  const stageFiles = files.map(file => path.resolve(runFolder, file).replace(/\\/g, "/"));
  return { files, workflow: ASK_WORKFLOW_NAME, args: { stageFiles } };
}

const formatStageScript = callLines => [...STAGE_META_LINES, "", "return [", ...callLines, "]", ""].join("\n");

const countBytesOfALine = line => Buffer.byteLength(`${line}\n`);

const BYTES_AROUND_THE_CALLS = Buffer.byteLength(formatStageScript([]));

function createCallLine(call) {
  const callLine = `${formatCall(call)},`;
  const bytes = BYTES_AROUND_THE_CALLS + countBytesOfALine(callLine);
  if (bytes > MAXIMUM_BYTES_OF_A_STAGE_FILE) {
    throw new AskStop(`the call ${call.label} needs a stage file of ${bytes} bytes, and a stage file holds at most ${MAXIMUM_BYTES_OF_A_STAGE_FILE} bytes; 1 call is never split`);
  }
  return callLine;
}

function splitIntoFiles(callLines) {
  const linesOfTheFiles = [];
  let bytesOfTheLastFile = 0;
  for (const callLine of callLines) {
    const lineBytes = countBytesOfALine(callLine);
    if (linesOfTheFiles.length === 0 || bytesOfTheLastFile + lineBytes > MAXIMUM_BYTES_OF_A_STAGE_FILE) {
      linesOfTheFiles.push([]);
      bytesOfTheLastFile = BYTES_AROUND_THE_CALLS;
    }
    linesOfTheFiles.at(-1).push(callLine);
    bytesOfTheLastFile += lineBytes;
  }
  return linesOfTheFiles;
}

function removeStageFiles(runFolder, stage) {
  for (const file of listStageFiles(runFolder, stage)) fs.rmSync(path.join(runFolder, file));
}

export function holdsTheStageFiles(runFolder, stage, calls) {
  const scripts = splitIntoFiles(calls.map(createCallLine)).map(formatStageScript);
  const files = listStageFiles(runFolder, stage);
  return files.length === scripts.length && files.every((file, index) => fs.readFileSync(path.join(runFolder, file), "utf8") === scripts[index]);
}

export function writeStageFile(runFolder, stage, calls) {
  const linesOfTheFiles = splitIntoFiles(calls.map(createCallLine));
  fs.mkdirSync(path.join(runFolder, STAGE_FOLDER), { recursive: true });
  removeStageFiles(runFolder, stage);
  linesOfTheFiles.forEach((callLines, index) => fs.writeFileSync(path.join(runFolder, formatStageFile(stage, index + 1)), formatStageScript(callLines)));
  return createWorkflowCall(runFolder, stage);
}

function readReturnFileJson(returnFile) {
  if (!fs.existsSync(returnFile)) throw new AskStop(`the file of the workflow return ${returnFile} does not exist`);
  try {
    return JSON.parse(fs.readFileSync(returnFile, "utf8"));
  } catch (error) {
    throw new AskStop(`the file of the workflow return ${returnFile} is not JSON: ${error.message}`);
  }
}

const namesItsCall = answer => typeof answer?.callHash === "string";

export function readWorkflowReturn(returnFile) {
  const json = readReturnFileJson(returnFile);
  const workflowReturn = json?.result ?? json;
  if (workflowReturn?.stopped !== undefined) throw new AskStop(`the workflow did not run: ${workflowReturn.stopped}`);
  if (!Array.isArray(workflowReturn?.answers)) throw new AskStop(`the file ${returnFile} holds no workflow return with a list "answers"`);
  if (!workflowReturn.answers.every(namesItsCall)) throw new AskStop(`the file ${returnFile} holds in "answers" an entry with no "callHash", so no call takes it; give the return as the workflow wrote it`);
  return workflowReturn;
}
