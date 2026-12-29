import fs from "node:fs";
import path from "node:path";
import { AbstractionsFile } from "../../abstractions/file/AbstractionsFile.mjs";
import { readAbstractionsWithTheirEnrichments } from "../../run-files/abstractions/AbstractionsWithTheirEnrichments.mjs";
import { Scale } from "../../abstractions/Abstraction.mjs";
import { TargetAbstractionIds } from "../../abstractions/TargetAbstractionIds.mjs";
import { readJsonFile } from "../../files/jsonFile.mjs";
import { JudgedAbstraction } from "./JudgedAbstraction.mjs";
import { writeTextOfTheJudge } from "./messages/TextOfTheJudge.mjs";
import { readRunFacts, RUN_FACTS_FILE } from "../../run-files/RunFactsFile.mjs";

const PREPARE_FILE = "prepare.json";

// The folder of the files that an earlier version of the review wrote for its judges, each named by the id of its item and its judge.
const FORMER_JUDGE_FILE_FOLDER = "code-under-review";

const TEST_PLAN_JUDGE = "judge-correctness-test-plan";

const IO_PATHS_JUDGE = "judge-performance-io-paths";

const ENTRY_BOUNDARY_JUDGE = "judge-design-entry-boundary";

// The report and the design call a deployable service an application, and the records of a run give it the scale system.
const APPLICATION_SCALE = "application";

const formatScale = (scale = "") => (scale === Scale.SYSTEM ? APPLICATION_SCALE : scale);

const NO_FILTER = Object.freeze({ paths: [], scales: [], judges: [] });

const holdsNoName = "";

const FILE_OF_AN_EARLIER_RUN = /[^\s"]*\/code-under-review\/([\w.-]+\.md)/g;

// undefined where a file is missing, because nothing then tells what the judge read.
function readTextsOfAnEarlierRun(runFolder, { id, judgeType }) {
  const readText = fileName => {
    const filePath = path.join(runFolder, FORMER_JUDGE_FILE_FOLDER, fileName);
    return fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : undefined;
  };
  const text = readText(`${id}-${judgeType}.md`);
  if (text === undefined) return undefined;
  const texts = [text, ...[...text.matchAll(FILE_OF_AN_EARLIER_RUN)].map(([, fileName]) => readText(fileName))];
  return texts.includes(undefined) ? undefined : texts;
}

function writeTextsOfTheRun(judgeCall, given) {
  const textsBeside = [];
  const writeFileBeside = text => {
    textsBeside.push(text);
    return `/${FORMER_JUDGE_FILE_FOLDER}/beside-${textsBeside.length}.md`;
  };
  const target = new TargetAbstractionIds(judgeCall.target.ids);
  return [writeTextOfTheJudge(target, judgeCall, { ...given, target, writeFileBeside }), ...textsBeside];
}

const createItemOfAnEarlierRun = runFolder => ({ id, judgeType, displayName, name, scale, path: itemPath, lines, checks, abstractionId, abstractionIds = [abstractionId] }) => ({
  id: String(id ?? ""),
  judgeType,
  displayName: String(displayName ?? holdsNoName),
  name: String(name ?? holdsNoName),
  scale: String(scale ?? "").toLowerCase(),
  path: String(itemPath ?? ""),
  lines: { from: lines?.from, to: lines?.to },
  checkIds: (checks ?? []).map(check => String(check.id)),
  abstractionIds,
  readTexts: () => readTextsOfAnEarlierRun(runFolder, { id, judgeType }),
});

const isTheApplicationAround = (abstraction, abstractionsFile) => {
  if (abstraction === undefined || abstraction.scale === Scale.SYSTEM) return abstraction;
  return isTheApplicationAround(abstractionsFile.findAbstractionOrDecision(abstraction.enclosingAbstractionId), abstractionsFile);
};

// The abstraction that names a call: the end method of the I/O paths, the type of the judged entries, the application of a test plan, and in every other call the first abstraction of the target.
function findNamingIds({ judgeType, target: { ids, aboutId } }, abstractionsFile) {
  const first = abstractionsFile.findAbstractionOrDecision(ids[0]);
  if (judgeType === IO_PATHS_JUDGE) return [aboutId];
  if (judgeType === ENTRY_BOUNDARY_JUDGE) return first.enclosingAbstractionId === undefined ? [first.id] : [first.enclosingAbstractionId];
  if (judgeType === TEST_PLAN_JUDGE) return [isTheApplicationAround(first, abstractionsFile)?.id ?? first.id];
  return ids.every(id => abstractionsFile.findAbstractionOrDecision(id).scale === Scale.VARIABLE) ? ids : [ids[0]];
}

const createItemOfTheRun = (judgeCall, given) => {
  const judged = new JudgedAbstraction({ ids: findNamingIds(judgeCall, given.abstractionsFile) }, given);
  return {
    id: judgeCall.id,
    judgeType: judgeCall.judgeType,
    displayName: judged.shownName,
    name: judged.name,
    scale: judgeCall.judgeType === TEST_PLAN_JUDGE ? APPLICATION_SCALE : formatScale(judged.scale),
    path: judged.path,
    lines: { from: judged.place.fromLine, to: judged.place.toLine ?? judged.place.fromLine },
    checkIds: judgeCall.checkIds,
    abstractionIds: judgeCall.target.ids,
    readTexts: () => writeTextsOfTheRun(judgeCall, given),
  };
};

function readPlanOfTheRun(runFolder) {
  const runFacts = readRunFacts(runFolder);
  const { enrichments, ...content } = readAbstractionsWithTheirEnrichments(runFolder);
  const given = { abstractionsFile: new AbstractionsFile(content), enrichments, runFacts };
  return { filter: runFacts.filter ?? NO_FILTER, items: (runFacts.judgeCalls ?? []).map(judgeCall => createItemOfTheRun(judgeCall, given)) };
}

function readPlanOfAnEarlierRun(runFolder) {
  const { filter, codeUnderReview } = readJsonFile(path.join(runFolder, PREPARE_FILE));
  return { filter: { ...NO_FILTER, ...filter }, items: (Array.isArray(codeUnderReview) ? codeUnderReview : []).map(createItemOfAnEarlierRun(runFolder)) };
}

// A run folder is planned where it holds the facts of a plan, and one of an earlier version where its prepare.json lists the items.
export const holdsAPlan = runFolder => fs.existsSync(path.join(runFolder, RUN_FACTS_FILE)) || fs.existsSync(path.join(runFolder, PREPARE_FILE));

// The filter of a run and what each of its judge calls is about, with the texts that the judge reads, its own file first. This is the only reader of the items that a prepare.json of an earlier version lists.
export function readPlannedItems(runFolder) {
  return fs.existsSync(path.join(runFolder, RUN_FACTS_FILE)) ? readPlanOfTheRun(runFolder) : readPlanOfAnEarlierRun(runFolder);
}
