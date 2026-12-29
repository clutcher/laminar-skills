import fs from "node:fs";
import path from "node:path";
import { readWorkflowReturn } from "../../../../../plugins/laminar/skills/review/scripts/ask/StageFiles.mjs";
import { readOpenStage, selectAnswersOfTheStage } from "./SharedStage.mjs";
import { runReviewCommand } from "./ReviewCommands.mjs";
import { writeJsonToTheFile } from "./Round.mjs";

const RECOVERED_RETURN_FILE = "recovered-return.json";

function listAnswersOfTheOutput(file) {
  try {
    return readWorkflowReturn(file).answers;
  } catch {
    return [];
  }
}

// Claude Code keeps the output of a workflow under the temporary folder of the session. No paid run shows its place there, so each file is read.
function listAnswersUnderTheFolder(folder) {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder, { recursive: true })
    .map(name => path.join(folder, name))
    .filter(file => fs.statSync(file, { throwIfNoEntry: false })?.isFile())
    .flatMap(listAnswersOfTheOutput);
}

// A call that died stands in an output with the answer null. The next session asks it again, so it is no lost answer.
export function findAnswersOfTheStage(temporaryFolder, openStage) {
  const answers = selectAnswersOfTheStage(listAnswersUnderTheFolder(temporaryFolder), openStage).filter(({ answer }) => answer !== null);
  return [...new Map(answers.map(answer => [answer.callHash, answer])).values()];
}

// A session that died after its workflow ended has paid for answers that the run never read.
export async function saveLostAnswers({ runFolder, temporaryFolder, script, workingFolder }) {
  if (temporaryFolder === undefined) return;

  const openStage = readOpenStage(runFolder);
  if (openStage === undefined) return;

  const answers = findAnswersOfTheStage(temporaryFolder, openStage);
  if (answers.length === 0) return;

  const returnFile = path.join(runFolder, RECOVERED_RETURN_FILE);
  writeJsonToTheFile(returnFile, { answers });
  await runReviewCommand(script, ["next", "--run", runFolder, "--return", returnFile], workingFolder);
  console.log(`${runFolder}: saved ${answers.length} answer(s) of a workflow that an earlier session did not return`);
}
