// Writes the decided list of the fix-from-review input from the stored input review: 1 object per kept finding whose key the list of the case decides, as the case gives it. The harness decides no finding fix apart, because a finding on what the planted change wrote must be fixed.
// A finding on code that stood before the plant needs no entry here: the review marks it existing code by its own rule, as an item to consider with the level note and baselineState unchanged, so it is no kept finding.
// Every other kept finding is a planted defect of expected.md or a key of the fix file; a kept finding that is neither stops the script, so no finding leaves the fix without a ruling.
// A combined result is planted where any of its checks is planted, as grade.mjs passes a planted line by any lead of a combined finding; the SARIF report holds those checks in rule_ids.
// A planted line also has a planted key on each abstraction its sub-point "Also accepted on:" names, with the check of its lead, as grade.mjs passes the line there; the 2 patterns below mirror AN_ACCEPTED_ON_POINT and A_NAMED_ABSTRACTION of grade.mjs, because grade.mjs runs its command line on import.
// A key of the fix file, a JSON list of objects with displayName, check and says, stays out of the list, because the case sends that finding to a fix: the designer then fixes it as a planted defect.
// An entry of the fix file may name in alsoAcceptedOn more keys of the same finding, each with displayName, check and why, where the same claim moved to another key between 2 reviews of the same code; every key of the entry stays out of the list, and the entry is found where the review kept any 1 of its keys.
// Usage: node write-decided.mjs <review.sarif> <expected.md> <review scripts folder> <decided.json> <fix.json> <decided-by-the-case.json>
import fs from "node:fs";
import path from "node:path";

const [sarifFile, expectedFile, reviewScripts, decidedFile, fixFile, caseDecidedFile] = process.argv.slice(2);
if (!sarifFile || !expectedFile || !reviewScripts || !decidedFile || !fixFile || !caseDecidedFile) {
  console.error("usage: node write-decided.mjs <review.sarif> <expected.md> <review scripts folder> <decided.json> <fix.json> <decided-by-the-case.json>");
  process.exit(2);
}
const { CHECK_WORDS } = await import(path.join(reviewScripts, "checks/CheckWords.mjs"));

const ITEM_HEAD = /^\d+\.\s+(?:Application|Module|Class|Method|Variable)\s+`([^`]+)`/;
const SUB_POINT = /^\s+-\s+(.+?)\s*$/;
const ACCEPTED_ON_POINT = /^Also accepted on:?\s+(.+)$/;
const NAMED_ABSTRACTION = /(?:Application|Module|Class|Method|Variable)\s+`([^`]+)`(?:\s+(?:used bare\s+)?in\s+`([^`]+)`)?/g;
const KEPT_LEVEL = "warning";

const findCheckId = lead => {
  const rule = CHECK_WORDS.find(other => [other.lead, other.check, other.id].includes(lead));
  return rule ? rule.id : lead;
};

const createPlantedKey = (displayName, checkId) => `${displayName}\u0000${checkId}`;

const listAcceptedDisplayNames = point => {
  const accepted = ACCEPTED_ON_POINT.exec(point);
  if (!accepted) return [];

  return [...accepted[1].matchAll(NAMED_ABSTRACTION)].map(named => (named[2] ? `${named[2]}#${named[1]}` : named[1]));
};

const readPlantedKeys = text => {
  const plantedKeys = new Set();
  let planted = null;
  for (const line of text.split("\n")) {
    if (line.startsWith("## Level 1")) break;
    const head = ITEM_HEAD.exec(line);
    if (head) {
      planted = { displayName: head[1], checkId: "" };
      continue;
    }
    const point = SUB_POINT.exec(line);
    if (!point || !planted) continue;
    if (!planted.checkId) {
      planted.checkId = findCheckId(point[1]);
      plantedKeys.add(createPlantedKey(planted.displayName, planted.checkId));
      continue;
    }
    for (const displayName of listAcceptedDisplayNames(point[1])) plantedKeys.add(createPlantedKey(displayName, planted.checkId));
  }
  return plantedKeys;
};

const listChecksOfTheResult = result => [...new Set([result.properties.check, result.ruleId, ...(result.properties.rule_ids || [])].filter(Boolean).map(String))];

const isPlanted = (result, plantedKeys) => listChecksOfTheResult(result)
  .some(check => plantedKeys.has(createPlantedKey(result.properties.abstraction, check)));

const isAText = given => typeof given === "string" && given.trim() !== "";

const isAKeyObject = given => Boolean(given) && ["displayName", "check"].every(key => isAText(given[key]));

const isAFixEntry = entry => isAKeyObject(entry) && isAText(entry.says)
  && (entry.alsoAcceptedOn === undefined || (Array.isArray(entry.alsoAcceptedOn) && entry.alsoAcceptedOn.every(other => isAKeyObject(other) && isAText(other.why))));

const listKeysOfTheFixEntry = entry => [entry, ...(entry.alsoAcceptedOn || [])].map(other => createPlantedKey(other.displayName, other.check));

const readCaseDecisionOfKeyMap = () => new Map(JSON.parse(fs.readFileSync(caseDecidedFile, "utf8"))
  .map(decided => [createPlantedKey(decided.displayName, decided.check), decided]));

const readFixEntryKeysList = () => {
  const fixList = JSON.parse(fs.readFileSync(fixFile, "utf8"));
  const malformedAt = fixList.findIndex(entry => !isAFixEntry(entry));
  if (malformedAt !== -1) {
    console.error(`${fixFile}: entry ${malformedAt} names no displayName, check and says as text, or an alsoAcceptedOn key without displayName, check and why as text; stop`);
    process.exit(2);
  }
  return fixList.map(listKeysOfTheFixEntry);
};

const plantedKeys = readPlantedKeys(fs.readFileSync(expectedFile, "utf8"));
const fixEntryKeysList = readFixEntryKeysList();
const fixKeys = new Set(fixEntryKeysList.flat());
const caseDecisionOfKeyMap = readCaseDecisionOfKeyMap();
const results = JSON.parse(fs.readFileSync(sarifFile, "utf8")).runs.flatMap(run => run.results || []);
const decided = [];
const seenKeys = new Set();
const sentToAFixKeys = new Set();
const unruledKeys = [];
for (const result of results.filter(other => other.level === KEPT_LEVEL)) {
  const displayName = String(result.properties.abstraction);
  const check = String(result.properties.check || result.ruleId);
  const key = createPlantedKey(displayName, check);
  if (isPlanted(result, plantedKeys) || seenKeys.has(key)) continue;

  seenKeys.add(key);
  if (caseDecisionOfKeyMap.has(key)) {
    decided.push(caseDecisionOfKeyMap.get(key));
    continue;
  }
  if (fixKeys.has(key)) {
    sentToAFixKeys.add(key);
    continue;
  }
  unruledKeys.push(`${displayName} ${check}`);
}
if (unruledKeys.length) {
  console.error(`${unruledKeys.length} kept finding(s) on the change are neither planted, decided by the case nor in ${fixFile}: ${unruledKeys.join("; ")}; add each to the fix file; stop`);
  process.exit(1);
}
const notFoundCount = fixEntryKeysList.filter(entryKeys => !entryKeys.some(key => sentToAFixKeys.has(key))).length;
if (notFoundCount) {
  console.error(`${fixFile}: ${notFoundCount} entry(ies) name no kept finding beside the planted keys on any of their keys; stop`);
  process.exit(1);
}
fs.writeFileSync(decidedFile, `${JSON.stringify(decided, null, 2)}\n`);
console.log(`decided list: ${decided.length} finding key(s) decided by the case, beside the ${plantedKeys.size} planted keys and the ${fixKeys.size} key(s) of ${fixEntryKeysList.length} finding(s) sent to a fix, in ${decidedFile}`);
