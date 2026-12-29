import { PUBLIC_CHANGE_KINDS } from "../../../code/index.mjs";
import { listLinesOfThePlace, stripLeadingDotSlash } from "../names/PlaceKeys.mjs";
import { convertToScaleOfTheGraph } from "../names/ScalesOfTheGraph.mjs";

export const isInTheChange = finding => finding.inChange !== false;

const doesEvidenceMeetTheChange = (finding, changedLines) => (finding.evidence || [])
  .some(named => named.file && changedLines.meetsTheChange(stripLeadingDotSlash(named.file), listLinesOfThePlace(named)));

const isCreatedSinceTheKindBase = (code, publicChangeKinds) => publicChangeKinds
  .readKindAtTheScale(convertToScaleOfTheGraph(code.scale), code.path, code.lines?.from ?? 0) === PUBLIC_CHANGE_KINDS.CREATED;

const isCreatedInTheChange = (code, publicChangeKinds) => (publicChangeKinds.namesAKindBase() ? isCreatedSinceTheKindBase(code, publicChangeKinds) : code.isCreatedInTheChange);

const isMarkedExistingCodeByTheJudge = finding => finding.inChange === false;

const isMarkedInTheChangeByTheJudge = finding => finding.inChange === true;

const KINDS_OF_A_FILE_ADDED_OR_MOVED_IN = new Set([PUBLIC_CHANGE_KINDS.CREATED, PUBLIC_CHANGE_KINDS.MOVED]);

const isAKindOfAFileAddedOrMovedIn = publicChangeKind => KINDS_OF_A_FILE_ADDED_OR_MOVED_IN.has(publicChangeKind);

const listThePathsOfTheEvidenceFile = (module, file, changedLines) => [file, `${module.path}/${file}`, ...changedLines.listThePathsEndingIn(module.path, file)];

const isTheEvidenceFileAddedOrMovedIn = (module, file, changedLines, publicChangeKinds) => isAKindOfAFileAddedOrMovedIn(publicChangeKinds.readKindOfTheInnerAbstractionOfTheFolder(module.path, file))
  || listThePathsOfTheEvidenceFile(module, file, changedLines).some(filePath => isAKindOfAFileAddedOrMovedIn(publicChangeKinds.readKindOfTheFile(filePath)) || changedLines.isAdded(filePath));

const doesAnEvidenceLineOfTheFileChange = (module, file, lines, changedLines) => lines.length > 0
  && listThePathsOfTheEvidenceFile(module, file, changedLines).some(filePath => changedLines.meetsTheChange(filePath, lines));

const doesTheEvidenceFileMeetTheChange = (module, named, changedLines, publicChangeKinds) => {
  const file = stripLeadingDotSlash(named.file);
  return isTheEvidenceFileAddedOrMovedIn(module, file, changedLines, publicChangeKinds)
    || doesAnEvidenceLineOfTheFileChange(module, file, listLinesOfThePlace(named), changedLines);
};

const BELONGING_ANSWER_FORM = /^\s*([^\s:(]+\(.*?\)|\S+?)\s*:\s*(.*)$/s;

const YES_ANSWER = /^yes\b/i;

const PLACE_NAMED_BY_AN_ANSWER = /^(?:other place|detail of)\s+(\S+)/i;

const stripTheMarksAroundTheName = named => named.replace(/^[("'`]+/, "").replace(/[)"'`,;:.]+$/, "").replace(/\/+$/, "");

// A name in a document holds spaces, so it ends at the first colon.
const BELONGING_ANSWER_FORM_IN_A_DOCUMENT = /^\s*([^:]+?)\s*:\s*(.*)$/s;

const parseTheAnswer = (belongingAnswer, form = BELONGING_ANSWER_FORM) => (typeof belongingAnswer === "string" ? form.exec(belongingAnswer) : null);

export const listDetailsNamedByTheAnswers = finding => [].concat(finding.belongingAnswers || [])
  .map(belongingAnswer => parseTheAnswer(belongingAnswer, finding.isADocumentSection ? BELONGING_ANSWER_FORM_IN_A_DOCUMENT : BELONGING_ANSWER_FORM))
  .filter(answered => answered && !YES_ANSWER.test(answered[2]))
  .map(answered => stripTheMarksAroundTheName(answered[1]))
  .filter(Boolean);

const listThePathsNamedByTheAnswer = belongingAnswer => {
  const answered = parseTheAnswer(belongingAnswer);
  if (!answered || YES_ANSWER.test(answered[2])) return [];
  const place = PLACE_NAMED_BY_AN_ANSWER.exec(answered[2]);
  return [answered[1], ...(place ? [place[1]] : [])].map(stripTheMarksAroundTheName).filter(Boolean);
};

const listThePathsTheAnswerCanName = (module, named, changedLines, publicChangeKinds) => [
  named,
  `${module.path}/${named}`,
  ...publicChangeKinds.listThePathsEndingIn(named),
  ...changedLines.listThePathsEndingIn(module.path, named),
];

const isAddedMovedInOrTakenAway = (listedPath, changedLines, publicChangeKinds) => isAKindOfAFileAddedOrMovedIn(publicChangeKinds.readKindOfTheFile(listedPath))
  || publicChangeKinds.readKindOfTheFolder(listedPath) === PUBLIC_CHANGE_KINDS.CREATED
  || publicChangeKinds.isTakenAway(listedPath)
  || changedLines.isAdded(listedPath);

const doesTheAnswerNameAnInnerAbstractionTheChangeAddedOrTookAway = (module, belongingAnswer, changedLines, publicChangeKinds) => listThePathsNamedByTheAnswer(belongingAnswer)
  .some(named => listThePathsTheAnswerCanName(module, named, changedLines, publicChangeKinds).some(listedPath => isAddedMovedInOrTakenAway(listedPath, changedLines, publicChangeKinds)));

const isTheModuleFindingInTheChange = (finding, module, changedLines, publicChangeKinds) => (finding.evidence || [])
  .some(named => named.file && doesTheEvidenceFileMeetTheChange(module, named, changedLines, publicChangeKinds))
  || [].concat(finding.belongingAnswers || []).some(belongingAnswer => doesTheAnswerNameAnInnerAbstractionTheChangeAddedOrTookAway(module, belongingAnswer, changedLines, publicChangeKinds));

const isTheFindingInTheChange = (finding, code, changedLines, publicChangeKinds) => {
  if (isMarkedInTheChangeByTheJudge(finding)) return true;
  if (isCreatedInTheChange(code, publicChangeKinds) && !isMarkedExistingCodeByTheJudge(finding)) return true;
  return doesEvidenceMeetTheChange(finding, changedLines);
};

const canMarkAnyFinding = (changedLines, publicChangeKinds) => changedLines.holdsAnyChange() || publicChangeKinds.holdsAnyKind() || publicChangeKinds.namesAKindBase();

// A shape and a document are reviewed as they stand, with no change to compare them with, so each finding is in the change.
export function markWhetherItIsInTheChange(finding, code, { isWhollyNew, changedLines, publicChangeKinds }) {
  if (isWhollyNew) return { ...finding, inChange: true };
  if (!canMarkAnyFinding(changedLines, publicChangeKinds)) return finding;
  if (code.isAModule) return { ...finding, inChange: isTheModuleFindingInTheChange(finding, code, changedLines, publicChangeKinds) };
  if (changedLines.holdsAnyChange()) return { ...finding, inChange: isTheFindingInTheChange(finding, code, changedLines, publicChangeKinds) };
  return publicChangeKinds.namesAKindBase() ? { ...finding, inChange: isMarkedInTheChangeByTheJudge(finding) } : finding;
}
