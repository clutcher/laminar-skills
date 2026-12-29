import { readCheckRank, readScaleRank, readTrack } from "../../../checks/CheckWords.mjs";
import { CHECKS_BY_ID_MAP } from "../../../checks/CheckCatalog.mjs";
import { COMMENT_JUDGE, ENTRY_BOUNDARY_JUDGE } from "../../../checks/JudgeType.mjs";
import { isOwnCodeAt, opensAnAnnotation, readOwnSpans } from "../../../code/index.mjs";
import { KEY_ROLES } from "../../prepare/abstractions/walks/decisions/MatchingKeyWalk.mjs";
import { isInTheChange } from "../marks/ChangeMark.mjs";
import { collectCitedPlaceKeys, createPlaceAndFirstOwnLineKey, createPlaceKey, readFirstLineOfThePlace, stripLeadingDotSlash } from "../names/PlaceKeys.mjs";
import { ENCLOSING_MARK, findIndexOfTheEnclosingMark, holdsAnEnclosingMark } from "../names/EnclosingMark.mjs";
import { convertToScaleOfTheGraph } from "../names/ScalesOfTheGraph.mjs";
import { holdsCopiesOfOnePattern, repeatTheSamePattern } from "./SamePattern.mjs";

const TRACKS_JUDGED_ON_LINES = new Set(["PREVENTION", "BOUNDARY", "PERFORMANCE"]);

const CHECK_TRACKS_JUDGED_ON_LINES_ON_AN_ENTRY_BOUNDARY = new Set(["Correctness · Prevention"]);

const CONFIDENCE_ORDER = Object.freeze(["high", "moderate", "low"]);

const THE_REPEATED_DECISION = "S1";

const VALIDATE_AT_THE_BOUNDARY = CHECKS_BY_ID_MAP.CP6.id;

const NO_APPLICATION = () => "";

const NO_MATCHING_KEY_PLACES = () => [];

const KEY_ROLES_OF_THE_CALLER = new Set([KEY_ROLES.MADE, KEY_ROLES.MATCHED]);

const buildPlaceLineAndTrackKey = finding => `${createPlaceAndFirstOwnLineKey(finding)}::${readTrack(finding.checkId)}`;

const isKeyedByItsFindingId = finding => finding.isPlacedByALine === true && !isByTheEntryBoundaryJudge(finding);

const isByTheEntryBoundaryJudge = finding => finding.judgeType === ENTRY_BOUNDARY_JUDGE;

const isByTheCommentJudge = finding => finding.judgeType === COMMENT_JUDGE;

const buildCommentKey = finding => (isByTheCommentJudge(finding) ? `::${COMMENT_JUDGE}` : "");

const readAbstractionGroupKey = finding => isKeyedByItsFindingId(finding) || finding.scriptCheck !== undefined ? finding.id : `${buildPlaceLineAndTrackKey(finding)}${buildCommentKey(finding)}`;

const compareByCheck = (left, right) => readCheckRank(left.checkId) - readCheckRank(right.checkId);

const restsOnItsOwnLines = finding => finding.citedLines.some(quote => quote.file === finding.file);

const quotesInItsOwnFileOf = finding => finding.citedLines.filter(quote => quote.file === finding.file);

const readFirstLineWithItsAnnotations = (ownLines, ownQuotes) => {
  const quotedAnnotationLines = new Set(ownQuotes.filter(quote => opensAnAnnotation(quote.text)).map(quote => Number(quote.line)));
  let first = ownLines.from;
  while (quotedAnnotationLines.has(first - 1)) first--;
  return first;
};

const restsInsideItsOwnLines = finding => {
  const ownQuotes = quotesInItsOwnFileOf(finding);
  if (!ownQuotes.length) return false;
  if (!finding.ownLines) return true;
  const first = readFirstLineWithItsAnnotations(finding.ownLines, ownQuotes);
  return ownQuotes.every(quote => Number(quote.line) >= first && Number(quote.line) <= finding.ownLines.to);
};

const readConfidenceRank = finding => Math.max(CONFIDENCE_ORDER.indexOf(finding.confidence), 0);

const compareByWhereTheDefectSits = (left, right) => compareByCheck(left, right)
  || Number(restsInsideItsOwnLines(right)) - Number(restsInsideItsOwnLines(left))
  || readScaleRank(convertToScaleOfTheGraph(right.scale)) - readScaleRank(convertToScaleOfTheGraph(left.scale))
  || readConfidenceRank(left) - readConfidenceRank(right);

const groupFindingsByAbstraction = findings => {
  const findingsByAbstractionMap = new Map();
  for (const finding of findings) {
    const key = readAbstractionGroupKey(finding);
    if (!findingsByAbstractionMap.has(key)) findingsByAbstractionMap.set(key, []);
    findingsByAbstractionMap.get(key).push(finding);
  }
  return [...findingsByAbstractionMap.values()];
};

const shareACheck = (kept, named) => kept.some(finding => named.some(other => other.checkId === finding.checkId));

const namesInItsAlsoAt = (kept, named) => kept.some(finding => (finding.alsoAt || [])
  .some(place => place.file === named[0].file && place.shownName === named[0].shownName));

const shareAQuotedLine = (kept, named) => {
  const keptPlaces = collectCitedPlaceKeys(kept);
  return [...collectCitedPlaceKeys(named)].some(place => keptPlaces.has(place));
};

const holdsTheSameFinding = (kept, named) => kept !== named
  && kept[0].file === named[0].file
  && shareACheck(kept, named)
  && namesInItsAlsoAt(kept, named)
  && shareAQuotedLine(kept, named);

const cutOutTheEnclosingShownName = shownName => {
  if (holdsAnEnclosingMark(shownName)) return shownName.slice(findIndexOfTheEnclosingMark(shownName) + ENCLOSING_MARK.length);
  const cut = Math.max(shownName.lastIndexOf("#"), shownName.lastIndexOf("."));
  return cut > 0 ? shownName.slice(0, cut) : "";
};

const cutOutEveryEnclosingShownName = shownName => {
  const enclosingShownName = cutOutTheEnclosingShownName(shownName);
  return enclosingShownName ? [enclosingShownName, ...cutOutEveryEnclosingShownName(enclosingShownName)] : [];
};

const encloses = (outer, inner) => !inner.isADocumentSection && cutOutEveryEnclosingShownName(inner.shownName || "").includes(outer.shownName);

const isNestedIn = (finding, other) => finding.file === other.file && (encloses(finding, other) || encloses(other, finding));

const areNested = (one, other) => one.some(finding => other.some(otherFinding => isNestedIn(finding, otherFinding)));

const quotesOnlyTheFileOf = (quoting, quoted) => quoting.file !== quoted.file
  && (quoting.citedLines).length > 0 && quoting.citedLines.every(quote => quote.file === quoted.file);

const restsOnlyOnTheLinesOf = (quoting, quoted) => quoting.some(finding => quoted.some(other => quotesOnlyTheFileOf(finding, other)));

const isOneCommentResult = result => result.every(isByTheCommentJudge);

const quoteTheSameCommentOfOneAbstraction = (one, other) => isOneCommentResult(one) !== isOneCommentResult(other)
  && one[0].file === other[0].file
  && one[0].shownName === other[0].shownName
  && shareAQuotedLine(one, other);

const isJudgedOnLines = findingsOfTheItem => TRACKS_JUDGED_ON_LINES.has(findingsOfTheItem[0].track)
  || (isByTheEntryBoundaryJudge(findingsOfTheItem[0]) && CHECK_TRACKS_JUDGED_ON_LINES_ON_AN_ENTRY_BOUNDARY.has(readTrack(findingsOfTheItem[0].checkId)));

const restOnTheSameCode = (one, other) => areNested(one, other) || restsOnlyOnTheLinesOf(one, other) || restsOnlyOnTheLinesOf(other, one);

const holdTheSameDefect = (one, other) => one !== other
  && isJudgedOnLines(one) && isJudgedOnLines(other)
  && shareACheck(one, other)
  && shareAQuotedLine(one, other)
  && restOnTheSameCode(one, other);

const groupIntoResults = findingsOfTheItem => {
  const findingsByCheckMap = new Map();
  for (const finding of [...findingsOfTheItem].sort(compareByWhereTheDefectSits)) {
    if (!findingsByCheckMap.has(finding.checkId)) findingsByCheckMap.set(finding.checkId, []);
    findingsByCheckMap.get(finding.checkId).push(finding);
  }
  return [...findingsByCheckMap.values()];
};


const isItsOwnCode = (place, finding) => isOwnCodeAt({ path: stripLeadingDotSlash(place.file), line: readFirstLineOfThePlace(place) }, stripLeadingDotSlash(finding.file), readOwnSpans({ lines: finding.ownLines }));

const listPlacesOfTheSameDecisionElsewhere = finding => (finding.places || []).filter(place => place.sameDecision === true && !isItsOwnCode(place, finding));

const findFilesOfCopiesInOtherApplications = (finding, applicationOf) => {
  if (finding.checkId !== THE_REPEATED_DECISION) return [];
  const own = applicationOf(stripLeadingDotSlash(finding.file));
  const files = listPlacesOfTheSameDecisionElsewhere(finding).map(place => stripLeadingDotSlash(place.file));
  if (!own || !files.length) return [];
  return files.some(file => [own, ""].includes(applicationOf(file))) ? [] : files;
};

const buildKeyOfFiles = files => [...new Set(files)].sort().join("|");

const buildPlacesKey = (finding, applicationOf) => buildKeyOfFiles(findFilesOfCopiesInOtherApplications(finding, applicationOf));

const buildEveryCopyKey = (finding, applicationOf) => {
  const files = findFilesOfCopiesInOtherApplications(finding, applicationOf);
  return files.length ? buildKeyOfFiles([stripLeadingDotSlash(finding.file), ...files]) : "";
};

const COPY_KEYS = [buildPlacesKey, buildEveryCopyKey];

const findKeyOfTheResult = (result, copyKeyOf, applicationOf) => {
  const keys = new Set(result.map(finding => copyKeyOf(finding, applicationOf)));
  return keys.size === 1 ? [...keys][0] : "";
};

const nameTheSameCopiesInOtherApplications = (one, other, applicationOf) => COPY_KEYS.some(copyKeyOf => {
  const key = findKeyOfTheResult(one, copyKeyOf, applicationOf);
  return Boolean(key) && key === findKeyOfTheResult(other, copyKeyOf, applicationOf);
});

const holdsCopiesInOtherApplications = (result, applicationOf) => COPY_KEYS.some(copyKeyOf => Boolean(findKeyOfTheResult(result, copyKeyOf, applicationOf)));

const createOrderKey = ({ judgeCallId, checkId, position }) => `${judgeCallId}|${checkId}|${position}`;

const compareByPlace = (left, right) => String(left.file || "").localeCompare(String(right.file || ""))
  || (Number(left.line) || 0) - (Number(right.line) || 0)
  || createOrderKey(left).localeCompare(createOrderKey(right));

const areCopiesOfOneFinding = (one, other, applicationOf) => nameTheSameCopiesInOtherApplications(one, other, applicationOf) || repeatTheSamePattern(one, other);

const areTheSameResult = (one, other, applicationOf) => one !== other && one[0].checkId === other[0].checkId
  && (holdsTheSameFinding(one, other) || holdsTheSameFinding(other, one) || holdTheSameDefect(one, other)
    || quoteTheSameCommentOfOneAbstraction(one, other) || areCopiesOfOneFinding(one, other, applicationOf));

const readOwnSpan = finding => finding.ownLines || { from: finding.line, to: finding.line };

const liesInTheOwnLinesOf = (keyPlace, finding) => stripLeadingDotSlash(keyPlace.path || "") === stripLeadingDotSlash(finding.file || "")
  && Number(keyPlace.line) >= Number(readOwnSpan(finding).from) && Number(keyPlace.line) <= Number(readOwnSpan(finding).to);

const makesOrMatchesTheKeyIn = (keyPlaces, callers) => keyPlaces.some(keyPlace => KEY_ROLES_OF_THE_CALLER.has(keyPlace.role)
  && callers.some(caller => liesInTheOwnLinesOf(keyPlace, caller)));

const takesTheRequestOfACallerIn = (result, other, matchingKeyPlacesOf) => result.some(finding => finding.checkId === THE_REPEATED_DECISION
  && makesOrMatchesTheKeyIn(matchingKeyPlacesOf(finding.judgeCallId), other.filter(caller => caller.judgeCallId !== finding.judgeCallId)));

const compareByTheOperationThatTakesTheRequest = (one, other, matchingKeyPlacesOf) => Number(takesTheRequestOfACallerIn(other, one, matchingKeyPlacesOf))
  - Number(takesTheRequestOfACallerIn(one, other, matchingKeyPlacesOf));

const compareKeepingOrder = (one, other, applicationOf, matchingKeyPlacesOf) => Number(isOneCommentResult(one)) - Number(isOneCommentResult(other))
  || compareByTheOperationThatTakesTheRequest(one, other, matchingKeyPlacesOf)
  || compareByWhereTheDefectSits(one[0], other[0])
  || (areCopiesOfOneFinding(one, other, applicationOf) ? compareByPlace(one[0], other[0]) : 0);

const listAlsoAtKeys = result => new Set(result.flatMap(finding => (finding.alsoAt || []).map(createPlaceKey)));

const isValidatedAtTheBoundary = result => result[0].checkId === VALIDATE_AT_THE_BOUNDARY;

const isACalleeOnTheSamePath = (callee, caller) => {
  if (callee === caller || !isValidatedAtTheBoundary(callee) || !isValidatedAtTheBoundary(caller)) return false;
  const callerKey = createPlaceKey(caller[0]);
  const calleeAlsoAtKeys = listAlsoAtKeys(callee);
  const callerAlsoAtKeys = listAlsoAtKeys(caller);
  return calleeAlsoAtKeys.has(callerKey) && [...calleeAlsoAtKeys].some(key => key !== callerKey && callerAlsoAtKeys.has(key));
};

const findCalleeFold = items => {
  for (const item of items) {
    for (const result of item.results) {
      for (const otherItem of items.filter(other => other !== item)) {
        const caller = otherItem.results.find(otherResult => isACalleeOnTheSamePath(result, otherResult));
        if (caller) return { kept: { item: otherItem, result: caller }, named: { item, result }, foldedAsACallee: true };
      }
    }
  }
  return null;
};

const findJoinablePair = (items, applicationOf, matchingKeyPlacesOf) => {
  for (const item of items) {
    for (const result of item.results) {
      for (const otherItem of items.filter(other => other !== item)) {
        const other = otherItem.results.find(otherResult => areTheSameResult(result, otherResult, applicationOf));
        if (other) return compareKeepingOrder(result, other, applicationOf, matchingKeyPlacesOf) <= 0
          ? { kept: { item, result }, named: { item: otherItem, result: other } }
          : { kept: { item: otherItem, result: other }, named: { item, result } };
      }
    }
  }
  return null;
};

const readPlaceOfTheAbstraction = finding => ({ file: finding.file, line: finding.line, shownName: finding.shownName });

const buildPlaceKeyOrLine = place => `${stripLeadingDotSlash(place.file)}::${place.shownName || place.line}`;

const namesTheLeadInItsAlsoAt = (finding, lead) => (finding.alsoAt || []).some(place => createPlaceKey(place) === createPlaceKey(lead));

const isACallerQuotingTheLead = (finding, lead) => namesTheLeadInItsAlsoAt(finding, lead) && !restsInsideItsOwnLines(finding);

const isNamedAtItsOwnPlace = (finding, lead, carriesEveryPlace, foldedCallees) => !foldedCallees.has(finding)
  && (carriesEveryPlace || (restsOnItsOwnLines(finding) && !isACallerQuotingTheLead(finding, lead)));

const collectNamedPlaces = (lead, joined, carriesEveryPlace, foldedCallees) => {
  const named = new Set([buildPlaceKeyOrLine(readPlaceOfTheAbstraction(lead))]);
  const offered = [
    ...(lead.alsoAt || []),
    ...joined.flatMap(finding => [...(isNamedAtItsOwnPlace(finding, lead, carriesEveryPlace, foldedCallees) ? [readPlaceOfTheAbstraction(finding)] : []), ...(finding.alsoAt || [])]),
  ];
  return offered.filter(place => !named.has(buildPlaceKeyOrLine(place)) && named.add(buildPlaceKeyOrLine(place)));
};

const joinKeys = places => (places || []).map(buildPlaceKeyOrLine).join("|");

const holdsCopiesAtManyPlaces = (result, applicationOf) => holdsCopiesInOtherApplications(result, applicationOf)
  && new Set(result.map(finding => buildPlaceKeyOrLine(readPlaceOfTheAbstraction(finding)))).size > 1;

const selectLowestConfidence = result => result.reduce((lowest, finding) => readConfidenceRank(finding) > readConfidenceRank(lowest) ? finding : lowest);

const applyTheLowestConfidence = (lead, result) => {
  const lowest = selectLowestConfidence(result);
  return lowest === lead ? lead : { ...lead, confidence: lowest.confidence, whatWouldConfirm: lowest.whatWouldConfirm || lead.whatWouldConfirm };
};

const addTheirPlaces = (result, applicationOf, foldedCallees) => {
  const [lead, ...others] = result;
  const carriesEveryPlace = holdsCopiesAtManyPlaces(result, applicationOf) || holdsCopiesOfOnePattern(result);
  const places = collectNamedPlaces(lead, others, carriesEveryPlace, foldedCallees);
  return joinKeys(places) === joinKeys(lead.alsoAt) ? result : [{ ...lead, alsoAt: places }, ...others];
};

const applyTheLowestConfidenceAcrossApplications = (result, applicationOf) => {
  if (!holdsCopiesAtManyPlaces(result, applicationOf)) return result;
  const [lead, ...others] = result;
  const settled = applyTheLowestConfidence(lead, result);
  return settled === lead ? result : [settled, ...others];
};

const findPairToJoin = (items, applicationOf, matchingKeyPlacesOf) => findCalleeFold(items) || findJoinablePair(items, applicationOf, matchingKeyPlacesOf);

const joinResults = (items, applicationOf, matchingKeyPlacesOf, foldedCallees) => {
  const joined = items.map(item => ({ results: [...item.results] }));
  for (let pair = findPairToJoin(joined, applicationOf, matchingKeyPlacesOf); pair; pair = findPairToJoin(joined, applicationOf, matchingKeyPlacesOf)) {
    const { kept, named } = pair;
    if (pair.foldedAsACallee) named.result.forEach(finding => foldedCallees.add(finding));
    named.item.results.splice(named.item.results.indexOf(named.result), 1);
    kept.item.results[kept.item.results.indexOf(kept.result)] = [...kept.result, ...named.result];
  }
  return joined.filter(item => item.results.length);
};

const settleResult = (result, applicationOf, foldedCallees) => applyTheLowestConfidenceAcrossApplications(addTheirPlaces(result, applicationOf, foldedCallees), applicationOf);

const collectFindingsOfTheItem = (item, applicationOf, foldedCallees) => item.results
  .map(result => settleResult(result, applicationOf, foldedCallees))
  .sort((left, right) => compareByCheck(left[0], right[0]))
  .flat();

export function createFixGroups(findings, { applicationOf = NO_APPLICATION, matchingKeyPlacesOf = NO_MATCHING_KEY_PLACES } = {}) {
  const groups = [];
  const foldedCallees = new Set();
  const items = groupFindingsByAbstraction(findings).map(findingsOfTheItem => ({ results: groupIntoResults(findingsOfTheItem) }));
  for (const item of joinResults(items, applicationOf, matchingKeyPlacesOf, foldedCallees)) {
    const findingsOfTheItem = collectFindingsOfTheItem(item, applicationOf, foldedCallees);
    const lead = findingsOfTheItem[0];
    groups.push({
      id: `G${groups.length + 1}`,
      file: lead.file,
      line: lead.line,
      shownName: lead.shownName,
      scale: lead.scale,
      track: lead.track,
      judgeType: lead.judgeType,
      inChange: findingsOfTheItem.some(isInTheChange),
      findings: findingsOfTheItem,
    });
  }
  groups.sort((left, right) => readCheckRank(left.findings[0].checkId) - readCheckRank(right.findings[0].checkId));
  return groups.map((group, order) => ({ ...group, id: `G${order + 1}` }));
}
