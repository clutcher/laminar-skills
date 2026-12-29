import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import { readResultLine } from "../../../../../plugins/laminar/skills/review/scripts/cli/ResultLine.mjs";
import { PLUGIN_FOLDER } from "./FrozenVersion.mjs";

const executeFile = promisify(execFile);

const REVIEW_SCRIPT = `${PLUGIN_FOLDER}/skills/review/scripts/runReview.mjs`;

const COMMAND_OUTPUT_LIMIT = 64 * 1024 * 1024;

export class RunFailure extends Error {}

export const findReviewScript = versionFolder => path.join(versionFolder, REVIEW_SCRIPT);

export async function runNode(script, commandArguments, workingFolder) {
  try {
    const { stdout } = await executeFile("node", [script, ...commandArguments], { cwd: workingFolder, maxBuffer: COMMAND_OUTPUT_LIMIT });
    return stdout;
  } catch (error) {
    throw new RunFailure(`the command ${commandArguments[0]} failed: ${error.stderr?.trim() || error.message}`);
  }
}

export const runReviewCommand = async (script, commandArguments, workingFolder) => readResultLine(await runNode(script, commandArguments, workingFolder));
