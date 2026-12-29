import { Scale } from "../../abstractions/Abstraction.mjs";
import { isTestPath } from "../../code/index.mjs";
import { readTrackOfTheJudge } from "../../checks/JudgeType.mjs";
import { ReportedCode, readDesignRelationOfTheCall } from "./JudgedCode.mjs";
import { getScriptCheck, isAboutAFile } from "./ScriptChecks.mjs";

const MARK_BETWEEN_A_TYPE_AND_ITS_MEMBER = "#";

export const SCRIPT = "script";

const NO_CALL = Object.freeze({ id: "", judgeType: SCRIPT });

const readPlace = ({ place, shownName, text }) => ({ file: place.source, line: place.fromLine ?? 0, shownName, ...(text === undefined ? {} : { quote: text }) });

const readCitedLine = ({ field, place, text }) => ({ field, file: place.source, line: place.fromLine ?? 0, text });

const readEnclosingName = shownName => (shownName.includes(MARK_BETWEEN_A_TYPE_AND_ITS_MEMBER) ? shownName.slice(0, shownName.indexOf(MARK_BETWEEN_A_TYPE_AND_ITS_MEMBER)) : "");

const readCodeAtALine = ({ file, line, shownName }, names) => ({ scale: names.readScaleAt(file, line, shownName), enclosingName: readEnclosingName(shownName), isTest: isTestPath(file), isPlacedByALine: true });

// The lines of a finding of the script are those of its abstraction, and a test file as a whole has none.
function readReportedCode({ target, reportedAt, scriptCheck }, given) {
  if (scriptCheck !== undefined && isAboutAFile(scriptCheck)) return { scale: Scale.CLASS, enclosingName: "", ownLines: null, isTest: true };
  const judged = new ReportedCode(scriptCheck === undefined && target.ids.includes(reportedAt.recordId) ? target.ids : [reportedAt.recordId], given);
  return { scale: judged.scale, name: judged.name, isADocumentSection: judged.isADocumentSection, enclosingName: judged.enclosingName, ownLines: judged.lines, isTest: judged.isTest, ...(judged.usedIn === undefined ? {} : { usedIn: judged.usedIn }) };
}

const readTrackOfTheFinding = ({ scriptCheck }, judgeType) => readTrackOfTheJudge(scriptCheck === undefined ? judgeType : getScriptCheck(scriptCheck).standsInFor);

const readClaims = finding => (finding.isAQuestion() ? { consider: finding.claim, summary: finding.claimWhenProved ?? "" } : { summary: finding.claim });

// 1 finding with everything that the groups and the report show of it: its texts by their names, its place, and what the abstractions and the judge call say of it.
export function readReportedFinding(finding, { given, names, judgeCallByIdMap }) {
  const { judgeCallId = "", checkId, ...judgeAnswer } = finding.judgeAnswer ?? {};
  const judgeCall = judgeCallByIdMap.get(judgeCallId) ?? NO_CALL;
  const place = readPlace(finding.reportedAt);
  return {
    ...judgeAnswer,
    ...Object.fromEntries((finding.lines ?? []).map(({ name, text }) => [name, text])),
    ...readClaims(finding),
    id: finding.id,
    checkId: checkId ?? getScriptCheck(finding.scriptCheck).checkId,
    judgeCallId,
    judgeType: judgeCall.judgeType,
    track: readTrackOfTheFinding(finding, judgeCall.judgeType),
    designRelation: readDesignRelationOfTheCall(judgeCall),
    scriptCheck: finding.scriptCheck,
    leftOutByTheProject: finding.leftOutByTheProject,
    recordId: finding.reportedAt.recordId,
    ...place,
    ...(finding.reportedAt.recordId === undefined ? readCodeAtALine(place, names) : readReportedCode(finding, given)),
    citedLines: finding.citations.map(readCitedLine),
    ...(finding.alsoAt === undefined ? {} : { alsoAt: finding.alsoAt.map(readPlace) }),
    confidence: finding.confidence,
    ...(finding.inChange === undefined ? {} : { inChange: finding.inChange }),
    ...(finding.whatWouldConfirm === undefined ? {} : { whatWouldConfirm: finding.whatWouldConfirm }),
  };
}

export function readReportedCoveredPath(coveredPath, { judgeCallByIdMap }) {
  const { judgeCallId, checkId } = coveredPath.judgeAnswer;
  const { shownName, ...place } = readPlace(coveredPath.reportedAt);
  return { id: coveredPath.id, checkId, judgeCallId, ...place, shownName, test: { ...readPlace(coveredPath.test), callingTestNames: coveredPath.callingTestNames ?? [] }, outcome: coveredPath.outcome, citedLines: coveredPath.citations.map(readCitedLine), judgeType: judgeCallByIdMap.get(judgeCallId).judgeType };
}
