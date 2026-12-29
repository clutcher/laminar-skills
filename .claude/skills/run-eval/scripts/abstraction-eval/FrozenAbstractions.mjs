import fs from "node:fs";
import path from "node:path";
import { readGivenAbstractionsWithTheirEnrichments } from "../../../../../plugins/laminar/skills/review/scripts/run-files/abstractions/AbstractionsWithTheirEnrichments.mjs";

export const FROZEN_ABSTRACTIONS_FILE = "abstractions.json";

export function findFrozenAbstractionsProblem(caseFolder) {
  const frozenPath = path.join(caseFolder, FROZEN_ABSTRACTIONS_FILE);
  if (!fs.existsSync(frozenPath)) {
    return `${caseFolder} holds no ${FROZEN_ABSTRACTIONS_FILE}; run the extraction measure, review the file against expected-abstractions.md and save it there before a paid run`;
  }
  try {
    readGivenAbstractionsWithTheirEnrichments(path.join(caseFolder, FROZEN_ABSTRACTIONS_FILE));
  } catch (error) {
    return `${frozenPath} is not an abstractions file of the current form: ${error.message}`;
  }
  return undefined;
}

export function listCaseFolders(evalsFolder) {
  return fs.readdirSync(evalsFolder, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && fs.existsSync(path.join(evalsFolder, entry.name, "expected.md")))
    .map(entry => path.join(evalsFolder, entry.name))
    .sort();
}

export function listFrozenAbstractionsProblems(caseFolders) {
  const problems = [];
  for (const caseFolder of caseFolders) {
    const problem = findFrozenAbstractionsProblem(caseFolder);
    if (problem !== undefined) problems.push(problem);
  }
  return problems;
}
