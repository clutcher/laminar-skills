import { haveACommonLine } from "../abstractions/StatedTextMatch.mjs";
import { isNamedBy } from "../checks/CheckFolder.mjs";
import { createPlaceKey } from "../abstractions/SourcePlace.mjs";

const GROUP_OF_A_FAILURE_WITH_NO_REPORT_KEY = Object.freeze({ position: Number.MAX_SAFE_INTEGER, title: "Other findings" });

const findGroupOfTheFinding = ({ check }) => check?.report ?? GROUP_OF_A_FAILURE_WITH_NO_REPORT_KEY;

function restsOnTheSameLines(finding, otherFinding) {
  const placeKeys = new Set(finding.evidence.map(createPlaceKey));
  const otherPlaceKeys = new Set(otherFinding.evidence.map(createPlaceKey));
  const sharedCount = placeKeys.intersection(otherPlaceKeys).size;
  if (sharedCount < Math.min(placeKeys.size, otherPlaceKeys.size)) return false;
  return placeKeys.size === otherPlaceKeys.size || sharedCount > 1;
}

const keepsItsOwnEntry = finding => findGroupOfTheFinding(finding).keepsItsOwnEntry === true;

function concernsTheSameProblem(finding, otherFinding) {
  if (finding.failure === otherFinding.failure) return true;
  return finding.abstractionId === otherFinding.abstractionId && !keepsItsOwnEntry(finding) && !keepsItsOwnEntry(otherFinding);
}

const isTheProblemOfAnotherCheck = (finding, otherFinding) =>
  finding.checkId !== otherFinding.checkId && concernsTheSameProblem(finding, otherFinding) && restsOnTheSameLines(finding, otherFinding);

function groupResultsOnTheSameLines(findings) {
  const groups = [];
  for (const finding of findings) {
    const groupOnTheSameLines = groups.find(group => group.every(other => isTheProblemOfAnotherCheck(finding, other)));
    if (groupOnTheSameLines === undefined) groups.push([finding]);
    else groupOnTheSameLines.push(finding);
  }
  return groups;
}

function restsOnTheSameText(place, otherPlace) {
  if (!haveACommonLine(place, otherPlace)) return false;
  if (place.texts.length === 0 || otherPlace.texts.length === 0) return true;
  return place.texts.some(text => otherPlace.texts.includes(text));
}

function joinsTheEntryOfTheOther({ check, evidence }, otherFinding) {
  const joinedChecks = check?.joinsTheEntryOf ?? [];
  const namesTheOtherCheck = joinedChecks.some(given => isNamedBy(otherFinding.check, given));
  return namesTheOtherCheck && evidence.some(place => otherFinding.evidence.some(otherPlace => restsOnTheSameText(place, otherPlace)));
}

const isAskedInTheEntryOfAFinding = (question, findings) => findings.some(finding => joinsTheEntryOfTheOther(finding, question));

export const listQuestionsWithTheirOwnEntry = (questions, findings) => questions.filter(question => !isAskedInTheEntryOfAFinding(question, findings));

function createPlaceOrder(sourcePaths) {
  return (left, right) => sourcePaths.indexOf(left.source) - sourcePaths.indexOf(right.source) || left.fromLine - right.fromLine || left.toLine - right.toLine;
}

const compareByGroup = (left, right) => findGroupOfTheFinding(left).position - findGroupOfTheFinding(right).position;

function createEntry(leadingFindings, followingFindings, comparePlaces) {
  const findings = [...[...leadingFindings].sort(compareByGroup), ...followingFindings];
  return { findings, evidence: findings.flatMap(finding => finding.evidence).sort(comparePlaces) };
}

function listFollowersOfTheFindings(leadingFindings, followingFindings, questions) {
  const followers = followingFindings.filter(finding => leadingFindings.some(leading => joinsTheEntryOfTheOther(finding, leading)));
  return [...followers, ...questions.filter(question => isAskedInTheEntryOfAFinding(question, [...leadingFindings, ...followers]))];
}

function listFindingsThatFollowAnother(findings) {
  const listFindingsToFollow = finding => findings.filter(other => joinsTheEntryOfTheOther(finding, other));
  return findings.filter(finding => listFindingsToFollow(finding).some(other => listFindingsToFollow(other).length === 0));
}

export function createReportEntries(findings, sourcePaths, questions = []) {
  const comparePlaces = createPlaceOrder(sourcePaths);
  const followingFindings = listFindingsThatFollowAnother(findings);
  return groupResultsOnTheSameLines(findings.filter(finding => !followingFindings.includes(finding)))
    .map(leadingFindings => createEntry(leadingFindings, listFollowersOfTheFindings(leadingFindings, followingFindings, questions), comparePlaces))
    .sort((left, right) => comparePlaces(left.evidence[0], right.evidence[0]));
}

const findRankOfTheEntry = ({ findings }) => Math.min(...findings.map(({ rank = Number.MAX_SAFE_INTEGER }) => rank));

export function groupEntriesByFailure(entries) {
  const entriesByGroupMap = Map.groupBy(entries, ({ findings: [firstFinding] }) => findGroupOfTheFinding(firstFinding));
  return [...entriesByGroupMap]
    .sort(([left], [right]) => left.position - right.position)
    .map(([{ title, explanation }, entriesOfTheGroup]) => ({ title, explanation, entries: [...entriesOfTheGroup].sort((left, right) => findRankOfTheEntry(left) - findRankOfTheEntry(right)) }));
}
