import { Scale } from "../../../abstractions/Abstraction.mjs";
import { stripSourceExtension } from "../../../code/index.mjs";
import { isAnInnerAbstractionsJudge } from "../../../checks/JudgeType.mjs";
import { isAConsideration } from "../../findings/marks/Considerations.mjs";
import { collectCitedPlaceKeys, stripLeadingDotSlash } from "../../findings/names/PlaceKeys.mjs";
import { listDetailsNamedByTheAnswers } from "../../findings/marks/ChangeMark.mjs";
import { makeTheSameClaimOnASection } from "../../findings/groups/DocumentSection.mjs";
import { sitsBelow } from "./ConfidenceLevels.mjs";

const isByAnInnerAbstractionsJudge = finding => isAnInnerAbstractionsJudge(finding.judgeType);

const isFiledOnTheSameAbstraction = (finding, other) => finding.checkId === other.checkId
  && finding.scale === other.scale
  && finding.shownName === other.shownName
  && stripLeadingDotSlash(finding.file) === stripLeadingDotSlash(other.file);

const readFileNameWithNoExtension = name => stripSourceExtension(name.replace(/\/+$/, "").split("/").pop());

const readMemberName = name => name.replace(/\(.*$/s, "").split(/[.#]/).pop();

const readSimpleName = (name, scale) => (scale === Scale.MODULE ? readFileNameWithNoExtension(name) : readMemberName(name));

const listDetails = finding => (finding.details && finding.details.length > 0 ? finding.details : listDetailsNamedByTheAnswers(finding));

const collectDetailNames = finding => new Set(listDetails(finding).map(name => readSimpleName(name, finding.scale)).filter(Boolean));

const shareAValue = (values, otherValues) => [...values].some(value => otherValues.has(value));

const shareAQuotedLine = (finding, other) => shareAValue(collectCitedPlaceKeys([finding]), collectCitedPlaceKeys([other]));

const shareADetailOrALine = (finding, other) => {
  const detailNames = collectDetailNames(finding);
  const otherDetailNames = collectDetailNames(other);
  if (detailNames.size === 0 || otherDetailNames.size === 0) return shareAQuotedLine(finding, other);
  return shareAValue(detailNames, otherDetailNames);
};

const isAlreadyJoined = finding => finding.alsoFoundAs !== undefined;

const isFoundByTheOtherJudge = (finding, other) => !isAlreadyJoined(finding)
  && isByAnInnerAbstractionsJudge(finding) !== isByAnInnerAbstractionsJudge(other)
  && isAConsideration(finding) === isAConsideration(other)
  && isFiledOnTheSameAbstraction(finding, other)
  && (makeTheSameClaimOnASection(finding, other) || shareADetailOrALine(finding, other));

const addTheOtherJudge = (ruledFinding, { finding: { summary, missingName, details } }) => ({
  ...ruledFinding,
  finding: { ...ruledFinding.finding, alsoFoundAs: { summary, missingName, details } },
});

const leadsOver = (finding, other) => {
  if (Boolean(finding.notVerified) !== Boolean(other.notVerified)) return !finding.notVerified;
  return sitsBelow(other.confidence, finding.confidence);
};

const joinTheTwoJudges = (first, second) => (leadsOver(second.finding, first.finding) ? addTheOtherJudge(second, first) : addTheOtherJudge(first, second));

const foldIntoTheOtherJudge = (standing, second) => {
  const first = standing.find(ruledFinding => isFoundByTheOtherJudge(ruledFinding.finding, second.finding));
  if (!first) return standing;
  return standing
    .filter(ruledFinding => ruledFinding !== second)
    .map(ruledFinding => (ruledFinding === first ? joinTheTwoJudges(first, second) : ruledFinding));
};

export const foldTheSameDetails = standing => standing
  .filter(({ finding }) => isByAnInnerAbstractionsJudge(finding))
  .reduce(foldIntoTheOtherJudge, standing);
