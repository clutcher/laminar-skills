import { CHECKS_BY_ID_MAP, TRACKS } from "../../../checks/CheckCatalog.mjs";
import { isInTheChange } from "../marks/ChangeMark.mjs";
import { collectCitedPlaceKeys, createPlaceAndFirstOwnLineKey, createPlaceKey, stripLeadingDotSlash } from "../names/PlaceKeys.mjs";

const FEWEST_SHARED_PLACES_OF_ONE_DECISION = 2;

const LEAST_SHARE_OF_QUOTED_LINES_OF_ONE_DECISION = 0.9;

const LEAST_SHARE_OF_QUOTED_TEXT_OF_ONE_TEST_SHAPE = 0.5;

const collapseText = text => String(text || "").trim().replace(/\s+/g, " ");

const collectPlaceKeys = finding => new Set([
  createPlaceKey(finding),
  ...(finding.alsoAt || []).filter(place => place.shownName).map(createPlaceKey),
]);

const collectCitedLines = finding => collectCitedPlaceKeys([finding]);

const collapseCitedTexts = finding => new Set(finding.citedLines.map(cited => collapseText(cited.text)).filter(Boolean));

const countShared = (one, other) => [...one].filter(key => other.has(key)).length;

const measureTheSharedShare = (one, other) => {
  const distinctElementCount = new Set([...one, ...other]).size;
  return distinctElementCount ? countShared(one, other) / distinctElementCount : 0;
};

const createEnclosingKey = finding => `${stripLeadingDotSlash(finding.file)}::${finding.enclosingName}`;

const areNamingTheSameCopies = (one, other) => countShared(collectPlaceKeys(one), collectPlaceKeys(other)) >= FEWEST_SHARED_PLACES_OF_ONE_DECISION
  && countShared(collectCitedLines(one), collectCitedLines(other)) > 0;

const areQuotingTheSameCopies = (one, other) => measureTheSharedShare(collectCitedLines(one), collectCitedLines(other)) >= LEAST_SHARE_OF_QUOTED_LINES_OF_ONE_DECISION;

const areCopiesOfOneDecision = (one, other) => one.checkId === CHECKS_BY_ID_MAP.S1.id
  && (areNamingTheSameCopies(one, other) || areQuotingTheSameCopies(one, other));

const isATestMethodFinding = finding => finding.track === TRACKS.TEST_METHOD;

const areCopiesOfOneTestShape = (one, other) => isATestMethodFinding(one) && isATestMethodFinding(other)
  && createEnclosingKey(one) === createEnclosingKey(other)
  && measureTheSharedShare(collapseCitedTexts(one), collapseCitedTexts(other)) >= LEAST_SHARE_OF_QUOTED_TEXT_OF_ONE_TEST_SHAPE;

const isALostSchemaOfATest = finding => finding.checkId === CHECKS_BY_ID_MAP.S4.id && isATestMethodFinding(finding);

const areLostSchemasOfOneTestClass = (one, other) => isALostSchemaOfATest(one) && isALostSchemaOfATest(other)
  && createEnclosingKey(one) === createEnclosingKey(other);

const areAtTwoPlaces = (one, other) => createPlaceAndFirstOwnLineKey(one) !== createPlaceAndFirstOwnLineKey(other);

const areCopiesOfOnePattern = (one, other) => one !== other
  && one.checkId === other.checkId
  && areAtTwoPlaces(one, other)
  && isInTheChange(one) === isInTheChange(other)
  && (areCopiesOfOneDecision(one, other) || areCopiesOfOneTestShape(one, other) || areLostSchemasOfOneTestClass(one, other));

export const repeatTheSamePattern = (one, other) => one.some(finding => other.some(copy => areCopiesOfOnePattern(finding, copy)));

export const holdsCopiesOfOnePattern = result => result.some((finding, order) => result.slice(order + 1).some(copy => areCopiesOfOnePattern(finding, copy)));
