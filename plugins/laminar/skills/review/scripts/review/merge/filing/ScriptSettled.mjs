import { Scale } from "../../../code/index.mjs";
import { SCRIPT_JUDGE_TYPE } from "../../prepare/settled/ScriptFindings.mjs";
import { listPlacesShownInSections, readSliceSections } from "../../prepare/formats/SliceFormat.mjs";
import { stripLeadingDotSlash } from "../abstractions/AbstractionsAtPlaces.mjs";
import { JUDGE_TYPE_BY_SCALE_MAP } from "../../../checks/JudgeType.mjs";

const THE_SCRIPT_VERDICT = Object.freeze({ decision: "keep", confidence: "high", settledBy: "script" });

export const isSettledByTheScript = group => Boolean(group.verdict && group.verdict.settledBy === THE_SCRIPT_VERDICT.settledBy);

const isRaisedByTheScript = possibleFinding => possibleFinding.scriptRaised === true;

export const applyTheScriptVerdict = groups => groups.map(group => (group.possibleFindings.every(isRaisedByTheScript) ? { ...group, verdict: THE_SCRIPT_VERDICT } : group));

const readFolderOfAFile = filePath => stripLeadingDotSlash(filePath).split("/").slice(0, -1).join("/");

const listFilesShownInTheSlice = codeUnderReview => listPlacesShownInSections(codeUnderReview.path, readSliceSections(codeUnderReview)).map(place => stripLeadingDotSlash(place.file));

const readFirstNamedFile = finding => stripLeadingDotSlash(((finding.evidence || [])[0] || {}).file);

const buildPlaceKey = (abstractionId, judgeType, check, file, line) => `${abstractionId}|${judgeType}|${check}|${stripLeadingDotSlash(file)}:${Number(line)}`;

const listPlaceKeysTheScriptSettled = codeUnderReview => listPlacesShownInSections(codeUnderReview.path, readSliceSections(codeUnderReview))
  .flatMap(place => codeUnderReview.checks.map(check => buildPlaceKey(codeUnderReview.abstractionId, codeUnderReview.standsInFor, check.id, place.file, place.line)));

const settlesFilesOfAModule = codeUnderReview => codeUnderReview.scale === Scale.MODULE.name || codeUnderReview.standsInFor === JUDGE_TYPE_BY_SCALE_MAP[Scale.MODULE.name];

const listEvidencePlaces =finding => (finding.evidence || []).flatMap(named => (named.lines || []).map(line => ({ file: named.file, line })));

const isOnAModuleTheScriptSettled = (finding, judged, settledFiles) => {
  if (judged.scale !== Scale.MODULE.name) return false;
  const firstNamedFile = readFirstNamedFile(finding);
  return settledFiles.has(firstNamedFile) && readFolderOfAFile(firstNamedFile) === stripLeadingDotSlash(judged.path);
};

const namesAPlaceTheScriptSettled = (finding, judged, settledPlaceKeys) => listEvidencePlaces(finding)
  .some(place => settledPlaceKeys.has(buildPlaceKey(judged.abstractionId, judged.judgeType, finding.check, place.file, place.line)));

const buildOverrideMarksByPlaceKeyMap = overriddenByTheProject => new Map(overriddenByTheProject
  .flatMap(codeUnderReview => listPlaceKeysTheScriptSettled(codeUnderReview).map(placeKey => [placeKey, {
    overriddenBy: codeUnderReview.overriddenBy,
    overrides: codeUnderReview.overrides,
    formWords: codeUnderReview.formWords || "",
    judgeFilesTheFormItself: Boolean(codeUnderReview.judgeFilesTheFormItself),
  }])));

const namesTheForm = (finding, formWords) => Boolean(formWords)
  && new RegExp(formWords, "i").test([finding.summary, finding.prediction, finding.found].filter(Boolean).join("\n"));

// A judge finding rests on the overridden form only where its text names that form, so a finding on another ground at the same place, such as a name that hides a write, is kept and every design direction of the book is still filed. Where the body of the judge never files the form, a finding that also names another line beside that place rests on more than the form and is kept too.
const findTheOverrideOfItsGround = (finding, judged, overrideMarksByPlaceKeyMap) => {
  const placeKeys = listEvidencePlaces(finding).map(place => buildPlaceKey(judged.abstractionId, judged.judgeType, finding.check, place.file, place.line));
  const overridden = placeKeys.filter(placeKey => overrideMarksByPlaceKeyMap.has(placeKey));
  if (!overridden.length) return null;
  const { judgeFilesTheFormItself, formWords, ...overrideMarks } = overrideMarksByPlaceKeyMap.get(overridden[0]);
  const restsOnThePlaceOfTheForm = judgeFilesTheFormItself || overridden.length === placeKeys.length;
  return restsOnThePlaceOfTheForm && namesTheForm(finding, formWords) ? overrideMarks : null;
};

const isSettledAndNotOverridden = codeUnderReview => codeUnderReview.judgeType === SCRIPT_JUDGE_TYPE && !codeUnderReview.overriddenBy;

const isSettledAndOverridden = codeUnderReview => codeUnderReview.judgeType === SCRIPT_JUDGE_TYPE && Boolean(codeUnderReview.overriddenBy);

export function splitJudgeFindingsTheScriptSettled(findings, everyCodeUnderReview = []) {
  const settledByTheScript = everyCodeUnderReview.filter(isSettledAndNotOverridden);
  const settledFiles = new Set(settledByTheScript.filter(settlesFilesOfAModule).flatMap(listFilesShownInTheSlice));
  const settledPlaceKeys = new Set(settledByTheScript.filter(codeUnderReview => !settlesFilesOfAModule(codeUnderReview)).flatMap(listPlaceKeysTheScriptSettled));
  const overrideMarksByPlaceKeyMap = buildOverrideMarksByPlaceKeyMap(everyCodeUnderReview.filter(isSettledAndOverridden));
  const codeUnderReviewByIdMap = new Map(everyCodeUnderReview.map(codeUnderReview => [codeUnderReview.id, codeUnderReview]));
  const kept = [];
  const folded = [];
  const leftOutByTheProject = [];
  for (const finding of findings) {
    const judged = codeUnderReviewByIdMap.get(finding.codeUnderReviewId);
    if (!judged || judged.judgeType === SCRIPT_JUDGE_TYPE || finding.scriptRaised) { kept.push(finding); continue; }
    if (isOnAModuleTheScriptSettled(finding, judged, settledFiles) || namesAPlaceTheScriptSettled(finding, judged, settledPlaceKeys)) { folded.push(finding); continue; }
    const overrideMarks = findTheOverrideOfItsGround(finding, judged, overrideMarksByPlaceKeyMap);
    if (overrideMarks) leftOutByTheProject.push({ ...finding, ...overrideMarks });
    else kept.push(finding);
  }
  return { kept, folded, leftOutByTheProject };
}
