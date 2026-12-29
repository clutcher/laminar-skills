import { CHANGE_MODES, IN_OUT_SIDES, liesInAnotherApplication } from "../../../code/index.mjs";
import { CHECKS_BY_ID_MAP, TRACKS } from "../../../checks/CheckCatalog.mjs";
import { DESIGN_RELATION_KINDS } from "../../../checks/DesignRelationKinds.mjs";
import { PATH_FROM_THE_ENTRY_METHOD } from "../../../enrichments/declarations/BoundaryPath.mjs";
import { IN_OUT_OPERATION } from "../../../enrichments/declarations/InOutOperation.mjs";
import { POSSIBLE_PLACES_OF_THE_SAME_DECISION } from "../../../enrichments/declarations/PossiblePlacesOfTheSameDecision.mjs";
import { MAX_ENTRY_METHODS } from "../../prepare/abstractions/walks/BoundaryPathsWalk.mjs";
import { listEntryBoundariesOfTheCode } from "../EntryBoundaries.mjs";
import { listMatchingKeyPlaces, listSearchedWords } from "../SearchedWords.mjs";
import { createFileAndLineKey, listLinesOfThePlace, stripLeadingDotSlash } from "../names/PlaceKeys.mjs";

const CONFIDENCE_ORDER = Object.freeze(["high", "moderate", "low"]);

const CEILING_BY_SIDE_MAP = Object.freeze({ [IN_OUT_SIDES.IN]: "low", [IN_OUT_SIDES.OUT]: "moderate" });

const NEEDED_TEST_CHECKS = Object.freeze([CHECKS_BY_ID_MAP.CD4.id, CHECKS_BY_ID_MAP.CD5.id]);

const ENTRY_BOUNDARY_CHECKS = Object.freeze([CHECKS_BY_ID_MAP.S1.id, CHECKS_BY_ID_MAP.CP1.id, CHECKS_BY_ID_MAP.D3.id]);

const NO_LIMIT = Object.freeze({ ceiling: null, confirm: "" });

const readRank = confidence => {
  const rank = CONFIDENCE_ORDER.indexOf(confidence);
  if (rank < 0) throw new Error(`the confidence "${confidence}" is none of ${CONFIDENCE_ORDER.join(", ")}`);
  return rank;
};

const isInPatchMode = run => run.mode === CHANGE_MODES.PATCH;

const listNamedPlaces = finding => [...(finding.evidence || []), ...(finding.alsoAt || []), ...(finding.abstractionPlace ? [finding.abstractionPlace] : [])]
  .flatMap(place => listLinesOfThePlace(place).map(line => ({ file: stripLeadingDotSlash(place.file || ""), line })));

const namesALineInside = (named, path, from, to) => named.some(place => place.file === stripLeadingDotSlash(path) && place.line >= from && place.line <= to);

const createLimitOfTheSide = side => (side && CEILING_BY_SIDE_MAP[side.value] ? { ceiling: CEILING_BY_SIDE_MAP[side.value] } : NO_LIMIT);

const findTheInOutCeiling = code => createLimitOfTheSide(code.designRelation === DESIGN_RELATION_KINDS.IN_OUT_OPERATION ? code.findItem(IN_OUT_OPERATION, "side") : undefined);

const readModuleRoot = items => items.findByRole("moduleRoot")?.place.source ?? "";

const findModuleRootOfThePlace = (code, file) => listSearchedWords(code).flatMap(({ items }) => items.listByRole("foundPlace"))
  .filter(({ place }) => place.source === stripLeadingDotSlash(file))
  .map(({ items }) => readModuleRoot(items))
  .find(Boolean) || "";

const findTheModuleRootOfTheCode = code => code.findItem(POSSIBLE_PLACES_OF_THE_SAME_DECISION, "moduleRoot")?.place.source ?? "";

const findTheOtherModuleRoots = (code, places) => {
  const homeRoot = findTheModuleRootOfTheCode(code);
  if (!homeRoot) return [];
  return [...new Set(places.map(place => findModuleRootOfThePlace(code, place.file)).filter(root => root && root !== homeRoot))];
};

const askWhetherTheModulesAgree = (homeRoot, otherRoots) => `Must module \`${homeRoot}\` and module ${otherRoots.map(root => `\`${root}\``).join(", ")} give the same answer for the system to stay correct?`;

const ASK_WHETHER_THE_INPUT_CAN_BE_THE_KEY = "Can the input itself serve as the key, so no made-up key is needed?";

const collectMatchingKeyPlaceKeys = code => new Set(listMatchingKeyPlaces(code).map(({ path, line }) => createFileAndLineKey(path, line)));

const restsOnAMatchingKey = (code, places) => {
  const matchingKeyPlaceKeys = collectMatchingKeyPlaceKeys(code);
  const isAMatchingKeyPlace = place => listLinesOfThePlace(place).some(line => matchingKeyPlaceKeys.has(createFileAndLineKey(place.file, line)));
  return matchingKeyPlaceKeys.size > 0 && places.length > 0 && places.every(isAMatchingKeyPlace);
};

const findTheModuleCeiling = (code, places, run) => {
  const inAnotherApplication = place => liesInAnotherApplication(code.path, stripLeadingDotSlash(place.file), run.applicationRoots);
  const placesInThisApplication = places.filter(place => !inAnotherApplication(place));
  const otherRoots = findTheOtherModuleRoots(code, placesInThisApplication);
  if (!otherRoots.length) return NO_LIMIT;
  const placesInOtherModules = placesInThisApplication.filter(place => otherRoots.includes(findModuleRootOfThePlace(code, place.file)));
  const confirm = restsOnAMatchingKey(code, placesInOtherModules) ? ASK_WHETHER_THE_INPUT_CAN_BE_THE_KEY : askWhetherTheModulesAgree(findTheModuleRootOfTheCode(code), otherRoots);
  return { ceiling: "moderate", confirm };
};

const PLACES_FROM_THE_PATCH_ALONE = "The places come from the patch alone, so the whole tree may hold more of them.";

const findTheDecisionLimits = (finding, code, run) => {
  const sameDecisionPlaces = (finding.places || []).filter(place => place.sameDecision === true && place.file);
  return [
    sameDecisionPlaces.length ? findTheModuleCeiling(code, sameDecisionPlaces, run) : NO_LIMIT,
    isInPatchMode(run) ? { ceiling: "moderate", confirm: PLACES_FROM_THE_PATCH_ALONE } : NO_LIMIT,
  ];
};

export const readTheNeededTestCeiling = run => isInPatchMode(run) ? "low" : "moderate";

const findTheTestPlanCeiling = (finding, run) => {
  if (NEEDED_TEST_CHECKS.includes(finding.check)) return { ceiling: readTheNeededTestCeiling(run) };
  if (finding.check === CHECKS_BY_ID_MAP.CD6.id && !(finding.takenBy || []).length) return { ceiling: "moderate" };
  if (finding.check === CHECKS_BY_ID_MAP.CD7.id && !(finding.entry && finding.exit)) return { ceiling: "moderate" };
  return NO_LIMIT;
};

const listEntryMethods = code => code.listItems(PATH_FROM_THE_ENTRY_METHOD, "entryMethod").map(({ place }) => place);

const restsOnEveryEntryMethod = (finding, code) => {
  const entryMethods = listEntryMethods(code);
  const named = listNamedPlaces(finding);
  return entryMethods.length >= MAX_ENTRY_METHODS && entryMethods.every(({ source, fromLine, toLine }) => namesALineInside(named, source, fromLine, toLine));
};

const OTHER_ENTRY_METHODS_MAY_REACH = shownName => `Other entry methods may reach \`${shownName}\`, because the search kept at most ${MAX_ENTRY_METHODS} of them.`;

const findTheBoundaryPathCeiling = (finding, code) => (restsOnEveryEntryMethod(finding, code) ? { ceiling: "moderate", confirm: OTHER_ENTRY_METHODS_MAY_REACH(code.shownName) } : NO_LIMIT);

const findTheBoundariesOfTheFinding = (finding, code) => {
  const boundaries = listEntryBoundariesOfTheCode(code);
  const named = listNamedPlaces(finding);
  const namedBoundaries = boundaries.filter(boundary => namesALineInside(named, boundary.path, boundary.line, boundary.to));
  return namedBoundaries.length ? namedBoundaries : boundaries;
};

const MORE_CALLERS_MAY_EXIST = stopped => `More callers may exist, because the search stopped at the ${stopped.join(", ")}.`;

const findTheEntryBoundaryLimits = (finding, code) => {
  if (!ENTRY_BOUNDARY_CHECKS.includes(finding.check)) return [];
  const boundaries = findTheBoundariesOfTheFinding(finding, code);
  const stopped = [...new Set(boundaries.flatMap(boundary => boundary.stoppedAt))];
  return [
    boundaries.some(boundary => boundary.typesWithTheSameName.length) ? { ceiling: "moderate" } : NO_LIMIT,
    stopped.length ? { ceiling: null, confirm: MORE_CALLERS_MAY_EXIST(stopped) } : NO_LIMIT,
  ];
};

const LIMIT_FINDERS_BY_TRACK_MAP = Object.freeze({
  [TRACKS.DESIGN]: (finding, code) => [findTheInOutCeiling(code)],
  [TRACKS.DECISION]: (finding, code, run) => (finding.check === CHECKS_BY_ID_MAP.S1.id ? findTheDecisionLimits(finding, code, run) : []),
  [TRACKS.TEST_PLAN]: (finding, code, run) => [findTheTestPlanCeiling(finding, run)],
  [TRACKS.IO_PATHS]: () => [{ ceiling: "moderate" }],
  [TRACKS.BOUNDARY]: (finding, code) => [findTheBoundaryPathCeiling(finding, code)],
  [TRACKS.ENTRY_BOUNDARY]: (finding, code) => findTheEntryBoundaryLimits(finding, code),
});

const findTheLimits = (finding, code, run) => {
  const findLimits = LIMIT_FINDERS_BY_TRACK_MAP[code.track];
  return findLimits ? findLimits(finding, code, run) : [];
};

const chooseTheLowest = ceilings => ceilings.filter(Boolean).reduce((lowest, ceiling) => (lowest === null || readRank(ceiling) > readRank(lowest) ? ceiling : lowest), null);

const capConfidenceAt = (confidence, ceiling) => (ceiling === null || readRank(confidence) >= readRank(ceiling) ? confidence : ceiling);

const addTheSentences = (whatWouldConfirm, sentences) => {
  const written = String(whatWouldConfirm || "").trim();
  const missing = sentences.filter(sentence => sentence && !written.includes(sentence));
  return [written, ...missing].filter(Boolean).join(" ");
};

export function limitTheConfidence(finding, code, run) {
  const limits = findTheLimits(finding, code, run);
  const ceiling = chooseTheLowest(limits.map(limit => limit.ceiling));
  const sentences = limits.map(limit => limit.confirm).filter(Boolean);
  if (ceiling === null && !sentences.length) return finding;
  const confidence = capConfidenceAt(finding.confidence || "high", ceiling);
  const whatWouldConfirm = addTheSentences(finding.whatWouldConfirm, sentences);
  const changed = confidence !== finding.confidence || whatWouldConfirm !== String(finding.whatWouldConfirm || "").trim();
  return changed ? { ...finding, confidence, ...(whatWouldConfirm ? { whatWouldConfirm } : {}) } : finding;
}
