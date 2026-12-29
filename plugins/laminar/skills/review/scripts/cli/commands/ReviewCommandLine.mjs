import { formatResultLine } from "../ResultLine.mjs";
import { isAStop } from "../StopClasses.mjs";
import { UsageStop } from "../UsageStop.mjs";
import { parseCommandOptions, USAGE } from "./CommandOptions.mjs";
import { runExtractCommand } from "./ExtractCommand.mjs";
import { runNextOfTheReviewCommand } from "./NextCommand.mjs";
import { runPlanOfTheReviewCommand } from "./PlanCommand.mjs";
import { runResultsOfTheReviewCommand } from "./ResultsCommand.mjs";

const EXIT_CODE_OF_A_STOP = 1;

const EXIT_CODE_OF_A_USAGE_ERROR = 2;

const RUN_BY_COMMAND_MAP = new Map([
  ["extract", runExtractCommand],
  ["plan", runPlanOfTheReviewCommand],
  ["next", runNextOfTheReviewCommand],
  ["results", runResultsOfTheReviewCommand],
]);

export async function runReviewCommandLine([command, ...words], workingFolder, readStandardInput, writeLine, writeErrorLine) {
  try {
    if (!RUN_BY_COMMAND_MAP.has(command)) throw new UsageStop(command === undefined ? "no command was given" : `unknown command ${command}`);
    const { lines, result } = await RUN_BY_COMMAND_MAP.get(command)(parseCommandOptions(command, words), workingFolder, readStandardInput);
    lines.forEach(line => writeLine(line));
    writeLine(formatResultLine(result));
    return 0;
  } catch (error) {
    if (error instanceof UsageStop) {
      writeErrorLine(`${error.message}\n${USAGE}`);
      return EXIT_CODE_OF_A_USAGE_ERROR;
    }
    if (!isAStop(error)) throw error;
    writeErrorLine(`${command}: ${error.message}`);
    return EXIT_CODE_OF_A_STOP;
  }
}
