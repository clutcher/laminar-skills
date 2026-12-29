import fs from "node:fs";
import path from "node:path";
import { AbstractionsFile } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/file/AbstractionsFile.mjs";
import { ABSTRACTIONS_FILE, Scale } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/Abstraction.mjs";
import { readAbstractionsWithTheirEnrichments } from "../../../../../plugins/laminar/skills/review/scripts/run-files/abstractions/AbstractionsWithTheirEnrichments.mjs";
import { RESULTS_FILE } from "../../../../../plugins/laminar/skills/review/scripts/results/CheckResults.mjs";
import { getScriptCheck } from "../../../../../plugins/laminar/skills/review/scripts/review/findings/ScriptChecks.mjs";
import { ReportedCode } from "../../../../../plugins/laminar/skills/review/scripts/review/findings/JudgedCode.mjs";
import { JudgedAbstraction } from "../../../../../plugins/laminar/skills/review/scripts/review/judges/JudgedAbstraction.mjs";
import { holdsAPlan, readPlannedItems } from "../../../../../plugins/laminar/skills/review/scripts/review/judges/PlannedItems.mjs";
import { readRunFacts } from "../../../../../plugins/laminar/skills/review/scripts/run-files/RunFactsFile.mjs";

const NAME_SEPARATOR = /,\s*/;

// The lines of a case call a service an application, and a report gives a folder that holds modules the word module.
const readKind = scale => (scale === Scale.SYSTEM ? "module" : scale);

function listAliases({ name, shownName, enclosingName }, usedIn) {
  const names = name.split(NAME_SEPARATOR);
  const withTheirEnclosing = enclosingName ? [name, ...names].flatMap(each => [`${enclosingName}#${each}`, `${enclosingName}.${each}`]) : names;
  const nameWhereItIsUsed = usedIn && `${usedIn}#${shownName}`;
  return [...new Set([shownName, name, ...withTheirEnclosing, nameWhereItIsUsed])].filter(Boolean);
}

// Each abstraction of a run by its id, with every name that a line of a case can give it. A run of an earlier version holds none, and its questions still have their own names.
export function readAbstractionByIdMap(runFolder) {
  if (!fs.existsSync(path.join(runFolder, ABSTRACTIONS_FILE))) return new Map();

  const { enrichments, ...content } = readAbstractionsWithTheirEnrichments(runFolder);
  const given = { abstractionsFile: new AbstractionsFile(content), enrichments, runFacts: readRunFacts(runFolder) };
  return new Map(content.abstractions.filter(({ scale }) => scale !== undefined).map(({ id }) => {
    const judged = new JudgedAbstraction({ ids: [id] }, given);
    return [id, { id, kind: readKind(judged.scale), name: judged.name, displayName: judged.shownName, enclosing: judged.enclosingName ?? "", aliases: listAliases(judged, new ReportedCode([id], given).usedIn) }];
  }));
}

const listMembers = (ids, abstractionByIdMap) => ids.map(id => abstractionByIdMap.get(id)).filter(member => member !== undefined);

function describeTheScriptFinding(finding, abstractionByIdMap) {
  const { checkId, standsInFor } = getScriptCheck(finding.scriptCheck);
  const members = listMembers(finding.target.ids, abstractionByIdMap);
  return { isOfTheScript: true, judgeType: standsInFor, checkIds: [checkId], displayName: finding.reportedAt.shownName, kind: members[0]?.kind ?? "", members, text: JSON.stringify(finding) };
}

function listWhatTheScriptSettled(runFolder, abstractionByIdMap) {
  const resultsPath = path.join(runFolder, RESULTS_FILE);
  if (!fs.existsSync(resultsPath)) return [];

  return JSON.parse(fs.readFileSync(resultsPath, "utf8")).checkResults
    .flatMap(({ findings = [] }) => findings)
    .filter(({ scriptCheck }) => scriptCheck !== undefined)
    .map(finding => describeTheScriptFinding(finding, abstractionByIdMap));
}

// What each judge of a run is asked, with the text it reads, and what the script settles in the place of a judge. undefined where the folder holds no planned run.
export function readAskedQuestions(runFolder) {
  if (!holdsAPlan(runFolder)) return undefined;

  const abstractionByIdMap = readAbstractionByIdMap(runFolder);
  const ofTheJudges = readPlannedItems(runFolder).items.map(({ judgeType, checkIds, displayName, scale, abstractionIds, readTexts }) => ({
    isOfTheScript: false, judgeType, checkIds, displayName, kind: scale, members: listMembers(abstractionIds, abstractionByIdMap), text: (readTexts() ?? []).join("\n"),
  }));
  return [...ofTheJudges, ...listWhatTheScriptSettled(runFolder, abstractionByIdMap)];
}
