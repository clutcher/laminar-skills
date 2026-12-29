import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ABSTRACTIONS_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { runReviewCommandLine } = await import(path.join(ABSTRACTIONS_SCRIPTS_FOLDER, "../cli/commands/ReviewCommandLine.mjs"));
const { readResultLine } = await import(path.join(ABSTRACTIONS_SCRIPTS_FOLDER, "../cli/ResultLine.mjs"));

export async function runTheReview(argv, workingFolder, standardInputText = "") {
  const lines = [];
  const errorLines = [];
  const exitCode = await runReviewCommandLine(argv, workingFolder, () => standardInputText, line => lines.push(line), line => errorLines.push(line));
  return { exitCode, lines, errorLines };
}

export async function readResultOfTheReview(argv, workingFolder, standardInputText) {
  const { exitCode, lines, errorLines } = await runTheReview(argv, workingFolder, standardInputText);
  assert.equal(exitCode, 0, errorLines.join("\n"));
  return readResultLine(lines.join("\n"));
}

const loadCalls = stageFiles => stageFiles.flatMap(stageFile => new Function(fs.readFileSync(stageFile, "utf8").replace("export const meta", "const meta"))());

// command is the words of the command that saves the answers of a stage and opens the next one. An answer that is undefined is an agent that gives none.
export async function answerEachStage(firstStage, command, workingFolder, createAnswer) {
  const askedCalls = [];
  let stage = firstStage;
  while (stage.workflowArgs !== undefined) {
    const calls = loadCalls(stage.workflowArgs.stageFiles);
    askedCalls.push(...calls);
    const answers = calls.map(call => ({ callHash: call.callHash, answer: createAnswer(call) })).filter(({ answer }) => answer !== undefined);
    const returnFile = path.join(createTemporaryFolder("return-of-a-stage-"), "task.output");
    fs.writeFileSync(returnFile, JSON.stringify({ result: { answers } }));
    stage = await readResultOfTheReview([...command, "--return", returnFile], workingFolder);
  }
  return askedCalls;
}
