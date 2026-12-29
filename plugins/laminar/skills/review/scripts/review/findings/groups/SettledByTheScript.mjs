import { Scale } from "../../../abstractions/Abstraction.mjs";
import { getScriptCheck } from "../ScriptChecks.mjs";

const readFolderOfAFile = filePath => filePath.split("/").slice(0, -1).join("/");

// The places as the judge wrote them, so a path that it wrote from the source root matches no file that the script settled, and a finding on the structure of a folder stays in the report beside the finding of the script.
const listEvidence = finding => finding.evidenceAsNamed ?? finding.citedLines.filter(({ field }) => field === "evidence");

const createPlaceKey = (recordId, judgeType, checkId, { file, line }) => `${recordId}|${judgeType}|${checkId}|${file}:${line}`;

const listSettledPlaceKeys = found => found.citedLines.map(cited => createPlaceKey(found.recordId, getScriptCheck(found.scriptCheck).standsInFor, found.checkId, cited));

const listPlaceKeys = finding => listEvidence(finding).filter(({ line }) => line > 0).map(cited => createPlaceKey(finding.recordId, finding.judgeType, finding.checkId, cited));

const settlesFiles = ({ scriptCheck }) => getScriptCheck(scriptCheck).settlesFiles === true;

const isOnASettledFile = (finding, settledFiles) => {
  const [first] = listEvidence(finding);
  return finding.scale === Scale.MODULE && first !== undefined && settledFiles.has(first.file) && readFolderOfAFile(first.file) === finding.file;
};

const namesTheForm = (finding, formWords) => Boolean(formWords)
  && new RegExp(formWords, "i").test([finding.summary, finding.prediction, finding.found].filter(Boolean).join("\n"));

// A judge finding rests on the overridden form only where its text names that form, so a finding on another ground at the same place, such as a name that hides a write, is kept and every design direction of the book is still filed. Where the body of the judge never files the form, a finding that also names another line beside that place rests on more than the form and is kept too.
function findTheRuleOfTheProject(finding, foundByPlaceKeyMap) {
  const placeKeys = listPlaceKeys(finding);
  const overridden = placeKeys.filter(placeKey => foundByPlaceKeyMap.has(placeKey));
  if (!overridden.length) return undefined;
  const { scriptCheck, leftOutByTheProject } = foundByPlaceKeyMap.get(overridden[0]);
  const restsOnThePlaceOfTheForm = getScriptCheck(scriptCheck).judgeFilesTheFormItself || overridden.length === placeKeys.length;
  return restsOnThePlaceOfTheForm && namesTheForm(finding, leftOutByTheProject.formWords) ? leftOutByTheProject : undefined;
}

// A judge finding that a script settled too is folded into the finding of the script, and one that rests on a form that the project overrides is left out.
export function splitByWhatTheScriptSettled(findingsOfTheJudges, foundByTheScript) {
  const settled = foundByTheScript.filter(({ leftOutByTheProject }) => leftOutByTheProject === undefined);
  const settledFiles = new Set(settled.filter(settlesFiles).flatMap(({ citedLines }) => citedLines).map(({ file }) => file));
  const settledPlaceKeys = new Set(settled.filter(found => !settlesFiles(found)).flatMap(listSettledPlaceKeys));
  const foundByPlaceKeyMap = new Map(foundByTheScript.filter(({ leftOutByTheProject }) => leftOutByTheProject !== undefined).flatMap(found => listSettledPlaceKeys(found).map(placeKey => [placeKey, found])));
  const isFolded = finding => isOnASettledFile(finding, settledFiles) || listPlaceKeys(finding).some(placeKey => settledPlaceKeys.has(placeKey));
  const folded = findingsOfTheJudges.filter(isFolded);
  const judged = findingsOfTheJudges.filter(finding => !isFolded(finding)).map(finding => ({ finding, leftOutByTheProject: findTheRuleOfTheProject(finding, foundByPlaceKeyMap) }));
  return {
    kept: judged.filter(({ leftOutByTheProject }) => leftOutByTheProject === undefined).map(({ finding }) => finding),
    folded,
    leftOutByTheProject: judged.filter(({ leftOutByTheProject }) => leftOutByTheProject !== undefined).map(({ finding, leftOutByTheProject }) => ({ ...finding, leftOutByTheProject })),
  };
}
