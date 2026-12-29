import path from "node:path";
import { parentPort } from "node:worker_threads";
import { scripts } from "./scratch-change.mjs";

const { runReviewCommandLine } = await import(path.join(scripts, "cli/commands/ReviewCommandLine.mjs"));

async function runCommand({ words, workingFolder, standardInputText, cacheFolder }) {
  process.env.XDG_CACHE_HOME = cacheFolder;
  const lines = [];
  const errorLines = [];
  const exitCode = await runReviewCommandLine(words, workingFolder, () => standardInputText, line => lines.push(line), line => errorLines.push(line));
  return { exitCode, lines, errorLines };
}

parentPort.on("message", async ({ doneFlag, answerPort, ...command }) => {
  answerPort.postMessage(await runCommand(command).catch(error => ({ error })));
  Atomics.store(doneFlag, 0, 1);
  Atomics.notify(doneFlag, 0);
});
