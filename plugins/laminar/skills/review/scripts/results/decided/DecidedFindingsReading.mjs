import { readJsonFile } from "../../files/jsonFile.mjs";
import { isPlainObject } from "../../collections/PlainObject.mjs";
import { ResultsStop } from "../ResultsStop.mjs";
import { DecidedScope } from "./DecisionMatcher.mjs";

const DECIDED_FINDINGS_VERSION = 1;

const DECIDED_FINDING_KEYS = Object.freeze(["checkId", "abstractionId", "scope", "reason", "decidedBy", "reasonClass"]);

const DECIDED_FINDINGS_FILE_KEYS = Object.freeze(["version", "decided"]);

export function readCheckedDecisions(filePath) {
  const decidedFindingsFile = readJsonFile(filePath);
  stopOnAFileOutOfForm(decidedFindingsFile);
  return decidedFindingsFile.decided;
}

function stopOnAFileOutOfForm(decidedFindingsFile) {
  if (!isPlainObject(decidedFindingsFile) || Object.keys(decidedFindingsFile).some(key => !DECIDED_FINDINGS_FILE_KEYS.includes(key)) || !Array.isArray(decidedFindingsFile.decided)) {
    throw new ResultsStop(`the file of decided findings holds only ${createTextOfTheQuotedKeys(DECIDED_FINDINGS_FILE_KEYS)}, with a list in "decided"`);
  }
  if (decidedFindingsFile.version !== DECIDED_FINDINGS_VERSION) throw new ResultsStop(`the file of decided findings has the version ${JSON.stringify(decidedFindingsFile.version)}, and the results step reads only the version ${DECIDED_FINDINGS_VERSION}`);

  decidedFindingsFile.decided.forEach((decision, index) => stopOnADecisionOutOfForm(decision, index));
}

function stopOnADecisionOutOfForm(decision, index) {
  const where = `decided[${index}]`;
  if (!isPlainObject(decision)) throw new ResultsStop(`the file of decided findings: ${where} is no object`);

  const unknownKeys = listUnknownKeys(decision);
  if (unknownKeys.length) throw new ResultsStop(`the file of decided findings: ${where} holds the unknown key ${createTextOfTheQuotedKeys(unknownKeys)}; an entry names only ${createTextOfTheQuotedKeys(DECIDED_FINDING_KEYS)}`);

  const missingKeys = listKeysWithNoText(decision);
  if (missingKeys.length) throw new ResultsStop(`the file of decided findings: ${where} needs a text in ${createTextOfTheQuotedKeys(missingKeys)}`);

  const scopes = Object.values(DecidedScope);
  if (!scopes.includes(decision.scope)) throw new ResultsStop(`the file of decided findings: ${where} has the scope "${decision.scope}", which is none of ${scopes.join(", ")}`);
}

function listUnknownKeys(decision) {
  return Object.keys(decision).filter(key => !DECIDED_FINDING_KEYS.includes(key));
}

function listKeysWithNoText(decision) {
  return DECIDED_FINDING_KEYS.filter(key => typeof decision[key] !== "string" || decision[key].trim() === "");
}

function createTextOfTheQuotedKeys(keys) {
  return keys.map(key => `"${key}"`).join(", ");
}
