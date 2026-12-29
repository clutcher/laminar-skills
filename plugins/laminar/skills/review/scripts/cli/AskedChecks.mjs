import path from "node:path";
import { CHECKS_BY_FAILURE } from "../../analyse-abstractions/ChecksByFailure.mjs";
import { CHECKS_OF_THE_CODE_REVIEW } from "../../analyse-abstractions/ChecksOfTheCodeReview.mjs";
import { SHIPPED_CHECKS_FOLDER } from "../ask/QuestionAgents.mjs";
import { asksByFailure } from "../run-files/RunFactsFile.mjs";
import { RunStop } from "./RunStop.mjs";

const EVERY_CHECK_OF_THE_FOLDER = Object.freeze({ checkIds: undefined, asksTheSlotsOfTheRun: true });

export function chooseAskedChecks(checksFolder, runFacts) {
  if (path.resolve(checksFolder) !== SHIPPED_CHECKS_FOLDER) return EVERY_CHECK_OF_THE_FOLDER;
  return asksByFailure(runFacts) ? CHECKS_BY_FAILURE : CHECKS_OF_THE_CODE_REVIEW;
}

export function chooseChecksOfTheList(checksOfTheFolder, { checkIds }, checksFolder) {
  if (checkIds === undefined) return checksOfTheFolder;

  const checkByIdMap = new Map(checksOfTheFolder.map(check => [check.id, check]));
  const missingIds = checkIds.filter(checkId => !checkByIdMap.has(checkId));
  if (missingIds.length > 0) throw new RunStop(`the checks folder ${checksFolder} holds no check ${missingIds.join(", ")}, which the review asks`);
  return checkIds.map(checkId => checkByIdMap.get(checkId));
}
