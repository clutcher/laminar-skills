import { createSendings } from "../ask/Sendings.mjs";
import { holdsTheStageFiles } from "../ask/StageFiles.mjs";

// The calls are made again from the check files, which writes each given file anew, and the stage file must still name exactly them.
export function findTheOpenCalls(runFolder, plannedRun, { stage, callHashes }) {
  const calls = plannedRun.createCalls(stage);
  const openCalls = calls.filter(call => callHashes.includes(call.callHash));
  const isTheStageAsSent = openCalls.length === callHashes.length && holdsTheStageFiles(runFolder, stage, createSendings(openCalls));
  return { calls, openCalls: isTheStageAsSent ? openCalls : undefined };
}
