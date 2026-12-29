import fs from "node:fs";
import { listRecords } from "./abstractionsFixture.mjs";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { ASK_SCRIPTS_FOLDER } from "./askFixture.mjs";
import { answerTheOpenStage, createPlainAnswer, createQuestionsWithFakeAgents, readAskOfTheCall } from "./textFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { writeOutlineFiles } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "OutlineStep.mjs"));
const { writeDocumentAbstractionsFiles } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "DocumentAbstractionsStep.mjs"));
const { openNextTextStage } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextStageStep.mjs"));
const { listAbstractionFields } = await import("./handBuiltFilesFixture.mjs");

export function readTheStages(lines, answersByQuestionIdMap = {}) {
  const sourcePath = path.join(createTemporaryFolder("read-stages-source-"), "design.md");
  fs.writeFileSync(sourcePath, `${lines.join("\n")}\n`);
  const runFolder = createTemporaryFolder("read-stages-run-");
  writeOutlineFiles(runFolder, sourcePath);

  const askedCalls = [];
  const questions = createQuestionsWithFakeAgents();
  while (openNextTextStage(runFolder, { questions }) !== undefined) {
    answerTheOpenStage(runFolder, call => {
      askedCalls.push(call);
      const [questionId] = readAskOfTheCall(call).split("-");
      return answersByQuestionIdMap[questionId]?.(call) ?? createPlainAnswer(call);
    });
  }
  writeDocumentAbstractionsFiles(runFolder, questions);
  const abstractionsFile = JSON.parse(fs.readFileSync(path.join(runFolder, "abstractions.json"), "utf8"));
  return { abstractionsFile, askedCalls };
}

export const listTextsAskedBy = (askedCalls, questionId) => askedCalls.filter(call => readAskOfTheCall(call).startsWith(`${questionId}-`)).flatMap(({ shownFields }) => shownFields.sentences.map(({ text }) => text));

export const createStartsOf = starts => () => ({ items: starts.map((start, index) => ({ number: index + 1, starts: start })) });

export const createHoldsOf = holds => () => ({ columns: holds.map((held, index) => ({ number: index + 1, holds: held })) });

export const createRulesOf = pattern => ({ shownFields }) => ({ sentences: shownFields.sentences.map(({ number, text }) => ({ number, rule: pattern.test(text) ? "states" : "none" })) });

export const stateEachRule = () => ({ rule: "states" });

export const listRulesOf = abstractionsFile => listRecords(abstractionsFile).filter(({ decision }) => decision !== undefined).map(({ decision }) => decision.text);

export function listEntriesUnder(abstractionsFile, name) {
  const { id } = listRecords(abstractionsFile).find(abstraction => abstraction.name === name);
  return listAbstractionFields(abstractionsFile, id).innerAbstractions.map(inner => inner.name);
}
