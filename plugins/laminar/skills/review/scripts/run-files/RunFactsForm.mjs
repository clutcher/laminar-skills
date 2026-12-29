import { CHANGE_MODES } from "../code/index.mjs";
import { isPlainObject } from "../collections/PlainObject.mjs";
import { RunFactsStop } from "./RunFactsStop.mjs";

const isAText = value => typeof value === "string";

const isATextOrNull = value => value === null || isAText(value);

const isACount = value => Number.isInteger(value) && value >= 0;

const isAListOf = holds => value => Array.isArray(value) && value.every(holds);

const isAListOfOneOrMore = holds => value => isAListOf(holds)(value) && value.length > 0;

const isAMapOf = holds => value => isPlainObject(value) && Object.values(value).every(holds);

const holdsTheKeys = (checkByKeyMap, optionalCheckByKeyMap = {}) => value => {
  if (!isPlainObject(value)) return false;
  const checks = { ...checkByKeyMap, ...optionalCheckByKeyMap };
  return Object.keys(checkByKeyMap).every(key => key in value) && Object.entries(value).every(([key, given]) => Object.hasOwn(checks, key) && checks[key](given));
};

const isAListOfTexts = isAListOf(isAText);

const isAListOfIds = value => isAListOfOneOrMore(isAText)(value) && new Set(value).size === value.length;

const isAGroupOfIds = holdsTheKeys({ ids: isAListOfIds });

const isATarget = holdsTheKeys({ ids: isAListOfIds }, { aboutId: isAText });

const areTheFirstAndTheLastLine = value => isAListOf(isACount)(value) && value.length === 2;

const isAChangeOfAFile = holdsTheKeys({ lines: isAListOf(areTheFirstAndTheLastLine), removedAfter: isAListOf(isACount), added: value => typeof value === "boolean" });

const isANotAnsweredNote = holdsTheKeys({ reason: isAText, classes: isAListOf(holdsTheKeys({ name: isAText, path: isAText })) });

const isAConstant = value => isPlainObject(value) && isAText(value.name) && isAText(value.path);

const isAPublicChangeKind = value => isPlainObject(value) && (value.kindBase === null || isAText(value.kindBase)) && Array.isArray(value.files) && Array.isArray(value.folders);

// Each key of run-facts.json with the check of its value and the words that a stop says of it.
const FORM_BY_KEY_MAP = new Map([
  ["mode", { holds: value => Object.values(CHANGE_MODES).includes(value), words: `1 of ${Object.values(CHANGE_MODES).join(", ")}` }],
  ["modeReason", { holds: isAText, words: "a text" }],
  ["target", { holds: isAText, words: "a text" }],
  ["counts", { holds: isPlainObject, words: "an object of counts" }],
  ["excluded", { holds: isAListOfTexts, words: "a list of texts" }],
  ["notParsed", { holds: isAListOfTexts, words: "a list of texts" }],
  ["leftOutFiles", { holds: isAListOfOneOrMore(holdsTheKeys({ path: isAText, reason: isAText })), words: 'a list of 1 or more { "path", "reason" }' }],
  ["changedLinesOfTheKindBase", { holds: isAMapOf(isAChangeOfAFile), words: 'an object of { "lines", "removedAfter", "added" } by the path of a file' }],
  ["wholeFiles", { holds: value => isPlainObject(value) && isAListOfTexts(value.paths) && isAListOfTexts(value.renamed), words: 'an object with the lists "paths" and "renamed"' }],
  ["dependencies", { holds: value => isPlainObject(value) && isAText(value.identity) && Array.isArray(value.files), words: 'an object with "identity" and the list "files"' }],
  ["publicChangeKinds", { holds: isAPublicChangeKind, words: 'an object with "kindBase" and the lists "files" and "folders"' }],
  ["isAskedByFailure", { holds: value => value === true, words: "true, or it is left out" }],
  ["codeGraphHash", { holds: isAText, words: "a text" }],
  ["applicationRoots", { holds: isAListOfTexts, words: "a list of texts" }],
  ["documents", { holds: isAListOfTexts, words: "a list of texts" }],
  ["constantsWithNoValue", { holds: isAListOf(isAConstant), words: 'a list of { "name", "path" }' }],
  ["constantsNotRead", { holds: isAListOf(isAConstant), words: 'a list of { "name", "path" }' }],
  ["filter", { holds: holdsTheKeys({ paths: isAListOfTexts, scales: isAListOfTexts, judges: isAListOfTexts }), words: 'an object with the lists "paths", "scales" and "judges"' }],
  ["judgedOrder", { holds: isAListOf(holdsTheKeys({ id: isAText }, { listedUnderAbstractionId: isATextOrNull })), words: 'a list of { "id", "listedUnderAbstractionId"? }' }],
  ["fieldGroups", { holds: isAListOfOneOrMore(isAGroupOfIds), words: 'a list of 1 or more { "ids" }' }],
  ["judgeCalls", { holds: isAListOf(holdsTheKeys({ id: isAText, judgeType: isAText, target: isATarget, checkIds: isAListOfOneOrMore(isAText) }, { enrichment: isAText })), words: 'a list of { "id", "judgeType", "target", "checkIds", "enrichment"? }' }],
  ["notAnswered", { holds: isAListOfOneOrMore(isANotAnsweredNote), words: 'a list of 1 or more { "reason", "classes" }' }],
  ["leftOutByThePaths", { holds: isAMapOf(isACount), words: "an object of counts by scale" }],
  ["testBodiesLeftOut", { holds: holdsTheKeys({ count: isACount, methods: isAListOfTexts }), words: 'an object with "count" and the list "methods"' }],
  ["ioRuleKey", { holds: isAText, words: "a text" }],
  ["ioCachedRules", { holds: isAListOf(holdsTheKeys({ id: isAText, on: isAText, callee: isAListOfTexts, answer: isAText })), words: 'a list of { "id", "on", "callee", "answer" }' }],
]);

export const RUN_FACT_KEYS = Object.freeze([...FORM_BY_KEY_MAP.keys()]);

export const KEYS_THAT_ONLY_THE_PLAN_WRITES = Object.freeze(RUN_FACT_KEYS.slice(RUN_FACT_KEYS.indexOf("codeGraphHash")));

const KEYS_OF_EACH_RUN = Object.freeze(["mode", "modeReason", "target", "counts", "excluded", "notParsed", "dependencies", "publicChangeKinds"]);

const KEYS_OF_THE_JUDGES = Object.freeze(["judgedOrder", "judgeCalls", "notAnswered", "leftOutByThePaths", "testBodiesLeftOut", "ioRuleKey", "ioCachedRules"]);

const KEYS_OF_EACH_PLAN_WITH_JUDGES = Object.freeze(["judgedOrder", "judgeCalls", "ioRuleKey"]);

const KEYS_OF_A_PLAN_ON_CODE = Object.freeze(["codeGraphHash", "applicationRoots"]);

const KEYS_OF_A_PLAN_ON_NO_CODE = Object.freeze(["documents", "constantsWithNoValue", "constantsNotRead"]);

const MODES_ON_CODE = Object.freeze([CHANGE_MODES.REPOSITORY, CHANGE_MODES.PATCH]);

export const isARunOnCode = ({ mode }) => MODES_ON_CODE.includes(mode);

export const isPlanned = facts => KEYS_THAT_ONLY_THE_PLAN_WRITES.some(key => key in facts);

function listKeysThatAreOwed(facts) {
  if (!isPlanned(facts)) return KEYS_OF_EACH_RUN;
  return [...KEYS_OF_EACH_RUN, "filter", ...(isARunOnCode(facts) ? KEYS_OF_A_PLAN_ON_CODE : []), ...(facts.isAskedByFailure ? [] : KEYS_OF_EACH_PLAN_WITH_JUDGES)];
}

function findReasonWhyTheKeyIsNotAllowed(key, facts) {
  if (facts.isAskedByFailure && KEYS_OF_THE_JUDGES.includes(key)) return "a review by failure asks no judge";
  if (isARunOnCode(facts) && KEYS_OF_A_PLAN_ON_NO_CODE.includes(key)) return "it belongs to a document or a shape run";
  if (!isARunOnCode(facts) && KEYS_OF_A_PLAN_ON_CODE.includes(key)) return "it belongs to a run on code";
  return undefined;
}

export function stopOnRunFactsOutOfForm(facts, where = "the facts of the run") {
  if (!isPlainObject(facts)) throw new RunFactsStop(`${where} are no object`);

  for (const [key, value] of Object.entries(facts)) {
    const form = FORM_BY_KEY_MAP.get(key);
    if (form === undefined) throw new RunFactsStop(`${where} hold the unknown key "${key}"; the keys are ${RUN_FACT_KEYS.join(", ")}`);
    if (!form.holds(value)) throw new RunFactsStop(`${where} hold in "${key}" another form than ${form.words}`);
  }
  const owedKey = listKeysThatAreOwed(facts).find(key => !(key in facts));
  if (owedKey !== undefined) throw new RunFactsStop(`${where} lack the key "${owedKey}"`);
  for (const key of Object.keys(facts)) {
    const reason = findReasonWhyTheKeyIsNotAllowed(key, facts);
    if (reason !== undefined) throw new RunFactsStop(`${where} hold the key "${key}", and ${reason}`);
  }
}
