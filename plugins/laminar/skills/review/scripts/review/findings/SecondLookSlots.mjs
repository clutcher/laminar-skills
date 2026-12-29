import { writeTextOfTheJudge } from "../judges/messages/TextOfTheJudge.mjs";
import { HandOffOfTheRun } from "./second-look/HandOffOfTheRun.mjs";
import { createSlotsOfTheSecondLook } from "./second-look/SlotsOfTheSecondLook.mjs";

const handOffByResultsMap = new WeakMap();

// The hand-off of a run is made 1 time, because it groups the results of the whole run.
function readHandOff(input) {
  const { resultsOfTheRun } = input;
  if (!handOffByResultsMap.has(resultsOfTheRun)) handOffByResultsMap.set(resultsOfTheRun, new HandOffOfTheRun(input, writeTextOfTheJudge));
  return handOffByResultsMap.get(resultsOfTheRun);
}

// The slots of the run that look a second time at a finding: the answer finder, the refuter and the verifier.
export const { answerQuestions: ANSWER_FINDER, refute: REFUTER, verify: VERIFIER } = createSlotsOfTheSecondLook(readHandOff);
