import { SCREEN_OF_THE_IO_RULES, cacheTheIoRules } from "../../review/judges/IoRuleScreen.mjs";
import { stopOnAnExtractOfNoPlan } from "../../run-files/CodeGraphHash.mjs";
import { stopOnARunFolderOfAnEarlierVersion } from "../../run-files/FormerRunFolder.mjs";
import { asksByFailure, readRunFacts } from "../../run-files/RunFactsFile.mjs";
import { runNextCommand } from "../LaterCommands.mjs";
import { readRunFolderOfALaterCommand } from "../RunFolders.mjs";
import { holdsAPlan } from "../RunPlan.mjs";

export async function runNextOfTheReviewCommand(options, workingFolder) {
  const runFolder = readRunFolderOfALaterCommand(options.run);
  stopOnARunFolderOfAnEarlierVersion(runFolder);
  const runFacts = readRunFacts(runFolder);
  if (holdsAPlan(runFolder)) stopOnAnExtractOfNoPlan(runFolder, runFacts);
  const next = await runNextCommand(runFolder, options, workingFolder);
  if (!asksByFailure(runFacts) && SCREEN_OF_THE_IO_RULES !== null) cacheTheIoRules(runFolder, { runFacts });
  return next;
}
