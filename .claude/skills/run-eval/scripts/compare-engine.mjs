import path from "node:path";
import { readFolderOptions } from "./stored-runs/CommandLine.mjs";
import { isStoredAsACall, readReplayedTexts, readReplayedTextsInTheFormOf, readStoredEngineTexts, replayEngineRun } from "./stored-runs/EngineReplay.mjs";
import { listRunNames, reportComparison } from "./stored-runs/RunComparison.mjs";

const USAGE = "usage: node compare-engine.mjs --stored <stored runs folder> --out <new folder> [--baseline <baseline folder>]";
const PLAN_OF_A_RUN = "run/plan.json";

const { stored, out, baseline } = readFolderOptions(USAGE, process.argv.slice(2), { required: ["stored", "out"], optional: ["baseline"] });

let callsWithNoStoredAnswer = 0;

function chooseTheComparedTexts(name, runFolder) {
  if (baseline) {
    const expected = readReplayedTexts(path.join(baseline, name, "run"));
    return { expected, replayed: readReplayedTextsInTheFormOf(expected, runFolder) };
  }

  const expected = readStoredEngineTexts(path.join(stored, name, "run"));
  const replayed = readReplayedTextsInTheFormOf(expected, runFolder);
  const stated = new Map([...replayed].filter(([file]) => isStoredAsACall(expected, file)));
  callsWithNoStoredAnswer += replayed.size - stated.size;
  return { expected, replayed: stated };
}

async function replayRun(name) {
  const runFolder = path.join(out, name, "run");
  try {
    await replayEngineRun(path.join(stored, name, "run"), runFolder);
  } catch (error) {
    return { name, failure: `replay failed: ${error.message}` };
  }
  return { name, ...chooseTheComparedTexts(name, runFolder) };
}

const names = [...new Set([...listRunNames(stored, PLAN_OF_A_RUN), ...(baseline ? listRunNames(baseline, PLAN_OF_A_RUN) : [])])];
const comparisons = [];
for (const name of names) comparisons.push(await replayRun(name));
reportComparison(comparisons);
if (!baseline) console.log(`${callsWithNoStoredAnswer} replayed call(s) with no stored answer were not compared`);
