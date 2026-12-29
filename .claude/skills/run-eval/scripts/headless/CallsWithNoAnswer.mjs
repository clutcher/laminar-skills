import fs from "node:fs";
import path from "node:path";
import { REFUSED_ANSWER_FOLDER } from "../../../../../plugins/laminar/skills/review/scripts/ask/AnswerFolder.mjs";
import { StepState } from "../../../../../plugins/laminar/skills/review/scripts/ask/StageCalls.mjs";
import { RESULTS_FILE } from "../../../../../plugins/laminar/skills/review/scripts/results/CheckResults.mjs";
import { readJsonOfTheFile } from "./Round.mjs";

const listEachCallOnce = calls => [...new Map(calls.map(call => [call.callHash, call])).values()];

const listStepsOfTheRun = ({ checkResults }) => checkResults.flatMap(({ steps }) => Object.values(steps));

const listCallsOfTheRun = (results, steps = listStepsOfTheRun(results)) => listEachCallOnce([...steps.flatMap(step => step.calls), ...(results.slotCalls ?? [])]);

const readResults = runFolder => readJsonOfTheFile(path.join(runFolder, RESULTS_FILE));

const hasNoAnswer = ({ answer }) => answer === undefined;

function readReasonOfNoAnswer(runFolder, callHash) {
  const refusedFile = path.join(runFolder, REFUSED_ANSWER_FOLDER, `${callHash}.json`);
  if (!fs.existsSync(refusedFile)) return "no answer came back";

  return [...new Set(readJsonOfTheFile(refusedFile).failedAsks.flatMap(({ problems }) => problems))].join("; ");
}

export const listCallsWithNoAnswer = runFolder => listCallsOfTheRun(readResults(runFolder))
  .filter(hasNoAnswer)
  .map(({ label, callHash }) => ({ label, reason: readReasonOfNoAnswer(runFolder, callHash) }));

// A judge that answered without its dead screen has judged every check, so such a screen leaves nothing to ask.
export function listLabelsOfTheFailedCalls(runFolder) {
  const results = readResults(runFolder);
  const steps = listStepsOfTheRun(results).filter(({ state }) => state !== StepState.ASKED_WITHOUT_AN_ANSWER);
  return listCallsOfTheRun(results, steps).filter(hasNoAnswer).map(({ label }) => label);
}
