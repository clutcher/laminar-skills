import fs from "node:fs";
import path from "node:path";
import { findAnswer } from "../../../../../plugins/laminar/skills/review/scripts/ask/AnswerFolder.mjs";
import { listCallHashesOfTheSending } from "../../../../../plugins/laminar/skills/review/scripts/ask/Sendings.mjs";
import { createWorkflowCall, readWorkflowReturn, writeStageFile } from "../../../../../plugins/laminar/skills/review/scripts/ask/StageFiles.mjs";
import { RUN_PLAN_FILE } from "../../../../../plugins/laminar/skills/review/scripts/cli/RunPlan.mjs";
import { RunFailure, runReviewCommand } from "./ReviewCommands.mjs";
import { readJsonOfTheFile, writeJsonToTheFile } from "./Round.mjs";

export const SHARED_RUNS_FILE = "runs.json";

const RETURN_FOLDER = "returns";

const FIRST_CALL_CHARACTERS = "{\"callHash\":";

const COMMANDS_AT_ONCE = 8;

export async function finishAtOnce(items, atOnce, finishItem) {
  const waiting = [...items.entries()];
  const finished = [];
  const finishTheNextItems = async () => {
    while (waiting.length > 0) {
      const [index, item] = waiting.shift();
      finished[index] = await finishItem(item);
    }
  };
  await Promise.all(Array.from({ length: atOnce }, finishTheNextItems));
  return finished;
}

// A run that fails keeps no other run from its answers, which are paid for.
export async function finishEachRun(runs, nameTheRun, finishRun) {
  const failures = await finishAtOnce(runs, COMMANDS_AT_ONCE, async run => {
    try {
      await finishRun(run);
      return undefined;
    } catch (error) {
      if (!(error instanceof RunFailure)) throw error;
      return `${nameTheRun(run)}: ${error.message}`;
    }
  });
  const named = failures.filter(failure => failure !== undefined);
  if (named.length > 0) throw new RunFailure(named.join("; "));
}

const listSendingsOfTheStageFile = stageFile => fs.readFileSync(stageFile, "utf8").split("\n")
  .filter(line => line.startsWith(FIRST_CALL_CHARACTERS))
  .map(line => JSON.parse(line.replace(/,$/, "")))
  .map(({ schema, ...sending }) => ({ ...sending, createSchema: () => schema }));

const listSendingsOfTheStage = (runFolder, stage) => createWorkflowCall(runFolder, stage).args.stageFiles.flatMap(listSendingsOfTheStageFile);

const hasEachAnswer = (runFolder, callHashes) => callHashes.every(callHash => findAnswer(runFolder, callHash) !== undefined);

// 1 sending can ask several calls at once. It is neither sent nor taken again where each of its calls has an answer.
function listOpenSendings(runFolder, { stage, callHashes }) {
  const openSendings = [];
  let leftCallHashes = callHashes;
  for (const sending of listSendingsOfTheStage(runFolder, stage)) {
    const callHashesOfTheSending = listCallHashesOfTheSending(sending.callHash, leftCallHashes);
    if (callHashesOfTheSending.length === 0) throw new RunFailure(`${runFolder}: the plan holds no call of the sending ${sending.label} of stage ${stage}`);

    leftCallHashes = leftCallHashes.slice(callHashesOfTheSending.length);
    if (!hasEachAnswer(runFolder, callHashesOfTheSending)) openSendings.push(sending);
  }
  return openSendings;
}

export function readOpenStage(runFolder) {
  const { openStage } = readJsonOfTheFile(path.join(runFolder, RUN_PLAN_FILE));
  return openStage && { stage: openStage.stage, sendings: listOpenSendings(runFolder, openStage) };
}

function listSendingsToAsk(runFolder) {
  const openStage = readOpenStage(runFolder);
  if (openStage === undefined) return [];
  if (openStage.sendings.length === 0) throw new RunFailure(`${runFolder}: stage ${openStage.stage} is open, and none of its calls can be sent`);
  return openStage.sendings;
}

export function selectAnswersOfTheStage(answers, { sendings }) {
  const openHashes = new Set(sendings.map(({ callHash }) => callHash));
  return answers.filter(answer => openHashes.has(answer?.callHash));
}

export class SharedStage {
  constructor(sharedFolder) {
    this.sharedFolder = sharedFolder;
    const { script, runFolders, stageCount } = readJsonOfTheFile(path.join(sharedFolder, SHARED_RUNS_FILE));
    Object.assign(this, { script, runFolders, stageCount });
  }

  static create(sharedFolder, script, runFolders) {
    fs.mkdirSync(sharedFolder, { recursive: true });
    writeJsonToTheFile(path.join(sharedFolder, SHARED_RUNS_FILE), { script, runFolders, stageCount: 0 });
    return new SharedStage(sharedFolder);
  }

  async saveReturn(returnFile) {
    const { answers } = readWorkflowReturn(returnFile);
    const returnFolder = path.join(this.sharedFolder, RETURN_FOLDER, String(this.stageCount));
    fs.mkdirSync(returnFolder, { recursive: true });
    const openRunFolders = this.runFolders.filter(runFolder => readOpenStage(runFolder) !== undefined);
    await finishEachRun([...openRunFolders.entries()], ([, runFolder]) => runFolder, async ([index, runFolder]) => {
      const returnOfTheRun = path.join(returnFolder, `${index + 1}.json`);
      writeJsonToTheFile(returnOfTheRun, { answers: selectAnswersOfTheStage(answers, readOpenStage(runFolder)) });
      await runReviewCommand(this.script, ["next", "--run", runFolder, "--return", returnOfTheRun], this.sharedFolder);
    });
  }

  open() {
    const sendingByHashMap = new Map(this.runFolders.flatMap(listSendingsToAsk).map(sending => [sending.callHash, sending]));
    if (sendingByHashMap.size === 0) return { done: true };

    this.stageCount += 1;
    writeJsonToTheFile(path.join(this.sharedFolder, SHARED_RUNS_FILE), { script: this.script, runFolders: this.runFolders, stageCount: this.stageCount });
    const { workflow, args } = writeStageFile(this.sharedFolder, this.stageCount, [...sendingByHashMap.values()]);
    return { done: false, calls: sendingByHashMap.size, workflow, workflowArgs: args };
  }
}
