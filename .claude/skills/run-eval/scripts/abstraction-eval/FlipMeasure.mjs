import { formatTargetText } from "../../../../../plugins/laminar/skills/review/scripts/ask/QuestionCall.mjs";
import { listClosedValuesByFieldNameMap } from "./ClosedFields.mjs";

const PAIR_SEPARATOR = " | ";

const NOT_IN_THE_RUN = "absent";

const NO_ANSWER = "no answer";

const STATE_SEPARATOR = " + ";

const createPairKey = (abstractionId, checkId) => `${abstractionId}${PAIR_SEPARATOR}${checkId}`;

function listStepValuesByFieldNameMap(steps, answerFormByCallHashMap) {
  const values = [];
  for (const [stepName, step] of Object.entries(steps ?? {})) {
    values.push([`${stepName} state`, step.state]);
    for (const { callHash, label, answer } of step.calls) {
      if (answer === undefined) {
        values.push([`${label} answer`, NO_ANSWER]);
        continue;
      }
      for (const [field, value] of listClosedValuesByFieldNameMap(answerFormByCallHashMap.get(callHash), answer)) {
        values.push([`${label} ${field}`, value]);
      }
    }
  }
  return new Map(values);
}

const formatStates = ({ state, findings }) => [...new Set([state, ...findings.map(finding => finding.state)])].join(STATE_SEPARATOR);

function createEntryOfThePair(checkResult, answerFormByCallHashMap) {
  const { checkId, target, steps } = checkResult;
  const abstractionId = formatTargetText(target);
  return [createPairKey(abstractionId, checkId), { checkId, abstractionId, state: formatStates(checkResult), valueByFieldNameMap: listStepValuesByFieldNameMap(steps, answerFormByCallHashMap) }];
}

const listPairsOfTheRun = ({ resultsFile, answerFormByCallHashMap }) => new Map(resultsFile.checkResults.map(checkResult => createEntryOfThePair(checkResult, answerFormByCallHashMap)));

function listStepFlipsOfThePair({ checkId, abstractionId }, entries) {
  const fields = [...new Set(entries.flatMap(entry => [...(entry?.valueByFieldNameMap.keys() ?? [])]))];
  return fields
    .map(field => ({ checkId, abstractionId, field, values: entries.map(entry => entry?.valueByFieldNameMap.get(field) ?? NOT_IN_THE_RUN) }))
    .filter(flip => new Set(flip.values).size > 1);
}

export function measureFlips(runs) {
  const pairMaps = runs.map(listPairsOfTheRun);
  const pairKeys = [...new Set(pairMaps.flatMap(pairMap => [...pairMap.keys()]))].sort();
  const flips = [];
  const stepFlips = [];
  for (const pairKey of pairKeys) {
    const entries = pairMaps.map(pairMap => pairMap.get(pairKey));
    const first = entries.find(entry => entry !== undefined);
    const states = entries.map(entry => entry?.state ?? NOT_IN_THE_RUN);
    if (new Set(states).size > 1) flips.push({ checkId: first.checkId, abstractionId: first.abstractionId, states });
    stepFlips.push(...listStepFlipsOfThePair(first, entries));
  }
  return { runCount: runs.length, pairCount: pairKeys.length, flips, stepFlips };
}

export function groupByCheck(items) {
  const itemsByCheckIdMap = new Map();
  for (const item of items) {
    if (!itemsByCheckIdMap.has(item.checkId)) itemsByCheckIdMap.set(item.checkId, []);
    itemsByCheckIdMap.get(item.checkId).push(item);
  }
  return itemsByCheckIdMap;
}

export function formatFlipReport(documentName, measure) {
  const lines = [`# ${documentName}`, `pairs ${measure.pairCount}, runs ${measure.runCount}`];
  const flipsByCheckIdMap = groupByCheck(measure.flips);
  const stepFlipsByCheckIdMap = groupByCheck(measure.stepFlips);
  const checkIds = [...new Set([...flipsByCheckIdMap.keys(), ...stepFlipsByCheckIdMap.keys()])].sort();
  if (checkIds.length === 0) lines.push("0 flips, 0 step flips");
  for (const checkId of checkIds) {
    const flips = flipsByCheckIdMap.get(checkId) ?? [];
    const stepFlips = stepFlipsByCheckIdMap.get(checkId) ?? [];
    lines.push(`check ${checkId}: ${flips.length} flips, ${stepFlips.length} step flips`);
    for (const flip of flips) lines.push(`  flip ${flip.abstractionId}: ${flip.states.join(" / ")}`);
    for (const flip of stepFlips) lines.push(`  step flip ${flip.abstractionId}, ${flip.field}: ${flip.values.join(" / ")}`);
  }
  return lines.join("\n");
}
