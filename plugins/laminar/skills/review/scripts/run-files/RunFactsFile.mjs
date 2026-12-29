import fs from "node:fs";
import path from "node:path";
import { readJsonFile, writeJsonFile } from "../files/jsonFile.mjs";
import { KEYS_THAT_ONLY_THE_PLAN_WRITES, stopOnRunFactsOutOfForm } from "./RunFactsForm.mjs";
import { RunFactsStop } from "./RunFactsStop.mjs";

export const RUN_FACTS_FILE = "run-facts.json";

const resolveFactsPath = runFolder => path.join(runFolder, RUN_FACTS_FILE);

export function readRunFacts(runFolder) {
  const factsPath = resolveFactsPath(runFolder);
  if (!fs.existsSync(factsPath)) throw new RunFactsStop(`${factsPath} is missing; run extract first`);
  const facts = readJsonFile(factsPath);
  stopOnRunFactsOutOfForm(facts, factsPath);
  return Object.freeze(facts);
}

// A run of an earlier version that asked the small questions holds no facts, because no judge read it.
export const readRunFactsIfPresent = runFolder => (fs.existsSync(resolveFactsPath(runFolder)) ? readRunFacts(runFolder) : undefined);

export function writeRunFacts(runFolder, facts) {
  stopOnRunFactsOutOfForm(facts);
  writeJsonFile(resolveFactsPath(runFolder), facts);
}

const listFactsOfTheExtract = facts => Object.entries(facts).filter(([key]) => !KEYS_THAT_ONLY_THE_PLAN_WRITES.includes(key));

// A second plan of 1 run folder takes nothing over from the first one.
export function writeRunFactsOfThePlan(runFolder, factsOfThePlan) {
  writeRunFacts(runFolder, { ...Object.fromEntries(listFactsOfTheExtract(readRunFacts(runFolder))), ...factsOfThePlan });
}

// The facts say which review the run is, so no command after extract takes a word for it. A run with no facts is of an earlier version, and it asks by failure.
export const asksByFailure = runFacts => runFacts === undefined || runFacts.isAskedByFailure === true;
