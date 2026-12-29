import { liesInAnotherApplication, readApplicationName } from "../../../code/index.mjs";
import { CHECKS_BY_ID_MAP } from "../../../checks/CheckCatalog.mjs";
import { DECISION_JUDGE, ENTRY_BOUNDARY_JUDGE } from "../../../checks/JudgeType.mjs";
import { listSearchedWords, WORD_KINDS } from "../SearchedWords.mjs";
import { createFileAndLineKey, listLinesOfThePlace, stripLeadingDotSlash } from "../names/PlaceKeys.mjs";

const NOTHING_TO_CONSIDER = "";

const trimText = given => String(given || "").trim();

export const isAConsideration = finding => Boolean(trimText(finding.consider));

const listSameDecisionPlaces = finding => (finding.places || []).filter(place => place.sameDecision === true && place.file);

const listTwinOccurrences = code => listSearchedWords(code).filter(occurrence => occurrence.kind === WORD_KINDS.TWIN_MEMBERS);

const formatNames = names => names.map(name => `\`${name}\``).join(" and ");

const askWhetherTheTwinsAreOneThing = code => `Do ${formatNames([code.name, ...new Set(listTwinOccurrences(code).map(({ name }) => name))])} stand for 1 thing that needs 1 owner, or for different things that only share members?`;

const liesInsideItsOwnSpan = (place, code) => {
  const ownSpan = code.lines;
  const lines = listLinesOfThePlace(place);
  return Boolean(ownSpan) && stripLeadingDotSlash(place.file) === stripLeadingDotSlash(code.path)
    && lines.length > 0 && lines.every(line => line >= ownSpan.from && line <= ownSpan.to);
};

const listSameDecisionPlacesOutsideItsOwnSpan = (finding, code) => listSameDecisionPlaces(finding)
  .filter(place => !liesInsideItsOwnSpan(place, code));

const collectSameDecisionPlaceKeysOutsideItsOwnSpan = (finding, code) => listSameDecisionPlacesOutsideItsOwnSpan(finding, code)
  .flatMap(place => listLinesOfThePlace(place).map(line => createFileAndLineKey(place.file, line)));

const listMappingPlaces = ({ items }) => items.listByRole("mappingsOfThe2Types").flatMap(mapped => mapped.items.listByRole("mapping")).flatMap(mapping => [mapping, ...mapping.items.listByRole("builtAt")]).map(({ place }) => place);

const listTwinPlaces = occurrence => [...occurrence.items.listByRole("foundPlace").map(({ place }) => place), ...listMappingPlaces(occurrence)];

const restsOnNearTwinsAlone = (finding, code) => {
  const twinOccurrences = listTwinOccurrences(code);
  if (!twinOccurrences.length) return false;
  const twinKeys = new Set(twinOccurrences.flatMap(occurrence => listTwinPlaces(occurrence).map(place => createFileAndLineKey(place.source, place.fromLine))));
  const namedSameDecisionKeys = collectSameDecisionPlaceKeysOutsideItsOwnSpan(finding, code);
  return namedSameDecisionKeys.length ? namedSameDecisionKeys.every(key => twinKeys.has(key)) : listSearchedWords(code).every(occurrence => occurrence.kind === WORD_KINDS.TWIN_MEMBERS);
};

const restsOnlyOnOtherApplications = (finding, code, applicationRoots) => {
  const places = listSameDecisionPlacesOutsideItsOwnSpan(finding, code);
  return places.length > 0 && places.every(place => liesInAnotherApplication(code.path, stripLeadingDotSlash(place.file), applicationRoots));
};

// The entry boundary judge asks only about callers in other applications, and it lists the place of the owner beside them.
const isDecidedAgainByACaller = ({ alsoAt = [] }, code, applicationRoots) => alsoAt.some(place => liesInAnotherApplication(code.path, stripLeadingDotSlash(place.file), applicationRoots));

const DECIDES_IN_ANOTHER_APPLICATION_BY_JUDGE_MAP = new Map([[DECISION_JUDGE, restsOnlyOnOtherApplications], [ENTRY_BOUNDARY_JUDGE, isDecidedAgainByACaller]]);

// Read from the places of a reported finding and the applications of the run, never from the words of an agent.
export function isACopyInAnotherApplication(finding, code, applicationRoots) {
  const decidesInAnotherApplication = DECIDES_IN_ANOTHER_APPLICATION_BY_JUDGE_MAP.get(finding.judgeType);
  return finding.checkId === CHECKS_BY_ID_MAP.S1.id && decidesInAnotherApplication !== undefined && decidesInAnotherApplication(finding, code, applicationRoots);
}

const namesOfTheApplications = (code, finding, applicationRoots) => {
  const home = readApplicationName(code.path, applicationRoots);
  const others = listSameDecisionPlacesOutsideItsOwnSpan(finding, code).map(place => readApplicationName(stripLeadingDotSlash(place.file), applicationRoots));
  return [...new Set([home, ...others].filter(Boolean))];
};

const askWhetherTheApplicationsMustAgree = (code, finding, applicationRoots) => {
  const applications = namesOfTheApplications(code, finding, applicationRoots);
  const named = applications.length > 1 ? `applications ${formatNames(applications)}` : "these applications";
  return `Must ${named} always give the same answer for the system to stay correct, or is the copy kept on purpose, such as to save a remote call or to check the same input on both sides?`;
};

const isARepeatedDecision = (finding, code) => code.judgeType === DECISION_JUDGE && finding.check === CHECKS_BY_ID_MAP.S1.id;

const findTheQuestion = (finding, code, applicationRoots) => {
  if (!isARepeatedDecision(finding, code)) return NOTHING_TO_CONSIDER;
  if (restsOnlyOnOtherApplications(finding, code, applicationRoots)) return askWhetherTheApplicationsMustAgree(code, finding, applicationRoots);
  if (restsOnNearTwinsAlone(finding, code)) return askWhetherTheTwinsAreOneThing(code);
  return NOTHING_TO_CONSIDER;
};

export function markTheConsideration(finding, code, { applicationRoots }) {
  if (isAConsideration(finding)) return { ...finding, consider: trimText(finding.consider) };
  const question = findTheQuestion(finding, code, applicationRoots);
  return question ? { ...finding, consider: question } : finding;
}
