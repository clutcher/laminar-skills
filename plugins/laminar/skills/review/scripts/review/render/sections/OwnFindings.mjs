import { isAnInnerAbstractionsJudge } from "../../../checks/JudgeType.mjs";
import { collectCitedPlaceKeys, stripLeadingDotSlash } from "../../findings/names/PlaceKeys.mjs";

const sitsAtTheSamePlace = (finding, other) => stripLeadingDotSlash(finding.file) === stripLeadingDotSlash(other.file) && finding.shownName === other.shownName;

const shareAQuotedLine = (finding, other) => {
  const otherPlaces = collectCitedPlaceKeys([other]);
  return [...collectCitedPlaceKeys([finding])].some(place => otherPlaces.has(place));
};

const comesFromTheSameJudgeCall = (finding, other) => !finding.isPlacedByALine && finding.judgeCallId !== "" && finding.judgeCallId === other.judgeCallId && finding.checkId === other.checkId;

const wereLeftApartByTheFold = (finding, other) => isAnInnerAbstractionsJudge(finding.judgeType) !== isAnInnerAbstractionsJudge(other.judgeType);

const isAnotherFindingThan = (finding, shown) => sitsAtTheSamePlace(finding, shown)
  && (comesFromTheSameJudgeCall(finding, shown) || wereLeftApartByTheFold(finding, shown) || !shareAQuotedLine(finding, shown));

const isAFindingOfItsOwn = (finding, shown) => shown
  .filter(other => other.checkId === finding.checkId)
  .every(other => isAnotherFindingThan(finding, other));

export const selectOwnFindings = findings => findings
  .reduce((shown, finding) => isAFindingOfItsOwn(finding, shown) ? [...shown, finding] : shown, []);
