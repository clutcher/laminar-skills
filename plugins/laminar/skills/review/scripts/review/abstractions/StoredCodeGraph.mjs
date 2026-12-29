import fs from "node:fs";
import { readJsonFile } from "../../files/jsonFile.mjs";
import { RunFileStop } from "../../files/runFile.mjs";

const RETIRED_TREE_KEYS = Object.freeze(["children", "parent", "onParentBoundary"]);

function findRetiredTreeKey(abstractions) {
  for (const abstraction of abstractions) {
    const retiredKey = RETIRED_TREE_KEYS.find(key => Object.hasOwn(abstraction, key)) ?? findRetiredTreeKey(abstraction.innerAbstractions ?? []);
    if (retiredKey) return retiredKey;
  }
  return undefined;
}

export function readStoredCodeGraph(filePath) {
  const stored = readJsonFile(filePath);
  const retiredKey = findRetiredTreeKey([...(stored.abstractions ?? []), ...(stored.extractedReview?.abstractions ?? [])]);
  if (retiredKey) throw new RunFileStop(`${filePath} holds the retired key ${retiredKey}, as a review of 0.80.2 or earlier writes it; run the review again`);
  return stored;
}

export const readStoredCodeGraphIfPresent = (filePath, absent) => (fs.existsSync(filePath) ? readStoredCodeGraph(filePath) : absent);
