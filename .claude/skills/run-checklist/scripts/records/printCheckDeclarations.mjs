import { CHECKS_OF_THE_CODE_REVIEW } from "../../../../../plugins/laminar/skills/review/analyse-abstractions/ChecksOfTheCodeReview.mjs";
import { readChecksOfTheFolder } from "../../../../../plugins/laminar/skills/review/scripts/checks/CheckFolder.mjs";
import { CheckDeclarationStop } from "../../../../../plugins/laminar/skills/review/scripts/checks/CheckDeclarationStop.mjs";

// A check of the code review asks an agent of agents/review/, so it has no question agent and no section in the guide.
const isACheckByFailure = ({ id }) => !CHECKS_OF_THE_CODE_REVIEW.checkIds.includes(id);

async function readDeclarationsOrStop(checksFolder) {
  try {
    const checks = await readChecksOfTheFolder(checksFolder);
    return { declarations: checks.filter(isACheckByFailure).map(createRecordOfTheDeclaration) };
  } catch (error) {
    if (!(error instanceof CheckDeclarationStop)) {
      throw error;
    }

    return { stopReason: error.message };
  }
}

function createRecordOfTheDeclaration({ id, failureMarker, failure, question, questionSource, guide, guideSource, checkFile, steps }) {
  const asks = [...new Set(Object.values(steps).map(({ ask }) => ask))];

  return { checkId: id, failureMarker, failure, question, questionSource, guide, guideSource, checkFile, asks };
}

process.stdout.write(JSON.stringify(await readDeclarationsOrStop(process.argv[2])));
