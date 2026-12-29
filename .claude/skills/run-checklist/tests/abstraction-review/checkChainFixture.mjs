import path from "node:path";
import { DOCUMENT_SOURCE, createAbstraction, createAbstractionsFile, createPlace } from "./abstractionsFixture.mjs";
import { ASK_SCRIPTS_FOLDER, createAnswerBook, readShippedChecks } from "./planFixture.mjs";
import { TargetAbstractionIds } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/TargetAbstractionIds.mjs";

const { createCallsOfTheStage, listStepsOfThePair } = await import(path.join(ASK_SCRIPTS_FOLDER, "StageCalls.mjs"));
const { decideResults } = await import(path.join(ASK_SCRIPTS_FOLDER, "../results/CheckResults.mjs"));

const SHIPPED_CHECKS = await readShippedChecks();

const STAGES = Object.freeze([1, 2, 3]);

const SOURCES = Object.freeze([{ path: DOCUMENT_SOURCE, lineCount: 40 }]);

const createFileOfTheAbstraction = id => ({ ...createAbstractionsFile([createAbstraction({ id })]), sources: SOURCES });

const createViewOfTheFinding = ({ state, claim, citations }) => ({
  state,
  ...(state === "fail" ? { why: claim } : { consider: claim }),
  cites: citations.map(({ field, recordId, place }) => ({ field, abstractionId: recordId, fromLine: place.fromLine })),
});

function createViewOfTheResult(checkResult) {
  const { state, findings, notCheckedReason } = checkResult.convertToJson();
  if (findings.length === 0) return { state, unansweredSteps: notCheckedReason?.unansweredStepNames };
  const [firstView, ...furtherResults] = findings.map(createViewOfTheFinding);
  return furtherResults.length === 0 ? firstView : { ...firstView, furtherResults };
}

export const createNumberedLines = (abstractionId, lines) => lines.map((line, index) => ({ number: index + 1, abstractionId, place: createPlace(index + 1), ...line }));

const findShippedCheck = checkId => SHIPPED_CHECKS.find(({ id }) => id === checkId);

export const decideWithTheAnswers = (checkId, fields, answerByStepNameMap) => findShippedCheck(checkId).decide(answerByStepNameMap, fields);

export function runTheChain(checkId, fields, answerByStepNameMap) {
  const check = findShippedCheck(checkId);
  const pair = { check, target: new TargetAbstractionIds([fields.abstractionId]), fields, fieldsOfTheSource: [fields], textsOnTheSides: { listTextsOfTheCalls: () => [] }, source: { isThePreparationComplete: true }, pairOfTheCheckByIdMap: new Map() };
  const { findAnswerByHash, answerTheCalls } = createAnswerBook();
  const messageByStepNameMap = {};
  const listStepNamesOfTheCall = ({ callHash }) => [...listStepsOfThePair(pair, findAnswerByHash)].filter(([, { calls }]) => calls.some(call => call.callHash === callHash)).map(([stepName]) => stepName);
  for (const stage of STAGES) {
    const calls = createCallsOfTheStage([pair], findAnswerByHash, stage);
    for (const call of calls) {
      const [stepName] = listStepNamesOfTheCall(call);
      messageByStepNameMap[stepName] = call.message;
      answerTheCalls([call], () => answerByStepNameMap[stepName]);
    }
  }

  const [checkResult] = decideResults([pair], findAnswerByHash, createFileOfTheAbstraction(fields.abstractionId));
  return { result: createViewOfTheResult(checkResult), messageByStepNameMap, askedStepNames: Object.keys(messageByStepNameMap) };
}

export const listCitedLines = ({ cites }) => cites.map(({ fromLine }) => fromLine);

export const listStatesWithTheirLines = result => [result, ...(result.furtherResults ?? [])].map(each => [each.state, listCitedLines(each)]);
