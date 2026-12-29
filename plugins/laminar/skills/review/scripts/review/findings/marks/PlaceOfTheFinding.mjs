import { CHECKS_BY_ID_MAP, TRACKS } from "../../../checks/CheckCatalog.mjs";
import { DESIGN_RELATION_KINDS } from "../../../checks/DesignRelationKinds.mjs";
import { CORE_OPERATION } from "../../../enrichments/declarations/CoreOperation.mjs";
import { REBUILT_VALUE } from "../../../enrichments/declarations/RebuiltValue.mjs";
import { listEntryBoundariesOfTheCode } from "../EntryBoundaries.mjs";
import { readEndMethodOfTheLoops } from "../LoopsOfTheEndMethod.mjs";
import { createFileAndLineKey, listLinesOfThePlace, stripLeadingDotSlash } from "../names/PlaceKeys.mjs";

const CHAIN_GOES_DOWN = "down";

const CHECKS_LANDING_ON_THE_RELATION = Object.freeze([CHECKS_BY_ID_MAP.D2.id, CHECKS_BY_ID_MAP.D3.id, CHECKS_BY_ID_MAP.D5.id]);

const CHECKS_LANDING_ON_THE_ENTRY_BOUNDARY = Object.freeze([CHECKS_BY_ID_MAP.S1.id, CHECKS_BY_ID_MAP.CP1.id]);

const NO_PLACE = null;

const createPlaceAt = (file, line) => (file && line ? { file, line } : NO_PLACE);

const createPlaceOfTheItem = item => (item ? { file: item.place.source, line: item.place.fromLine, shownName: item.name } : NO_PLACE);

const findTheRelationPlace = (finding, code) => (CHECKS_LANDING_ON_THE_RELATION.includes(finding.check) ? createPlaceAt(code.path, code.lines?.from) : NO_PLACE);

const findTheSecondPlace = (finding, code) => {
  if (finding.check !== CHECKS_BY_ID_MAP.D3.id) return NO_PLACE;
  if (code.designRelation === DESIGN_RELATION_KINDS.CORE_OPERATION) return createPlaceOfTheItem(code.findItem(CORE_OPERATION, "implementation"));
  if (code.designRelation === DESIGN_RELATION_KINDS.REBUILT_VALUE) return createPlaceOfTheItem(code.findItem(REBUILT_VALUE, "valueType"));
  return NO_PLACE;
};

const findTheLoopPlace = (finding, code) => {
  const { loops } = readEndMethodOfTheLoops(code);
  if (loops.length !== 1) return NO_PLACE;
  const [loop] = loops;
  const place = loop.direction === CHAIN_GOES_DOWN ? loop.place : loop.changedCallPlace;
  return place ? createPlaceAt(place.source, place.fromLine) : NO_PLACE;
};

const findTheOnlyBoundaryPlace = (finding, boundaries) => (CHECKS_LANDING_ON_THE_ENTRY_BOUNDARY.includes(finding.check) && boundaries.length === 1
  ? createPlaceAt(boundaries[0].path, boundaries[0].line)
  : NO_PLACE);

const listEvidenceLines = finding => (finding.evidence || []).filter(named => named.file)
  .flatMap(named => listLinesOfThePlace(named).map(line => ({ file: stripLeadingDotSlash(named.file), line })));

const findTheFirstChangedCallerLine = (finding, boundaries, changedLines) => {
  const readPlaceKeys = new Set(boundaries.flatMap(({ callers }) => callers).flatMap(({ readAt }) => readAt).map(({ path, line }) => createFileAndLineKey(path, line)));
  const callerLine = listEvidenceLines(finding).find(({ file, line }) => readPlaceKeys.has(createFileAndLineKey(file, line)) && changedLines.isChanged(file, line));
  return callerLine ? createPlaceAt(callerLine.file, callerLine.line) : NO_PLACE;
};

const findTheEntryBoundaryPlace = (finding, code, changedLines) => {
  const boundaries = listEntryBoundariesOfTheCode(code);
  const onlyBoundaryPlace = findTheOnlyBoundaryPlace(finding, boundaries);
  if (onlyBoundaryPlace) return onlyBoundaryPlace;
  if (finding.abstractionPlace) return NO_PLACE;

  return findTheFirstChangedCallerLine(finding, boundaries, changedLines);
};

const PLACE_FINDERS_BY_TRACK_MAP = Object.freeze({
  [TRACKS.DESIGN]: findTheRelationPlace,
  [TRACKS.IO_PATHS]: findTheLoopPlace,
  [TRACKS.ENTRY_BOUNDARY]: findTheEntryBoundaryPlace,
});

const holdsThePlace = (places, place) => places.some(listed => createFileAndLineKey(listed.file, listed.line) === createFileAndLineKey(place.file, place.line));

const addThePlace = (alsoAt, place) => (holdsThePlace(alsoAt, place) ? alsoAt : [...alsoAt, place]);

// The place of a finding on a design relation, a loop or an entry boundary follows from what was judged, and not from the line that the judge names.
export function placeByWhatWasJudged(finding, code, changedLines) {
  const abstractionPlace = PLACE_FINDERS_BY_TRACK_MAP[code.track]?.(finding, code, changedLines) ?? NO_PLACE;
  const secondPlace = findTheSecondPlace(finding, code);
  return {
    ...finding,
    ...(abstractionPlace ? { abstractionPlace } : {}),
    ...(secondPlace ? { alsoAt: addThePlace(finding.alsoAt || [], secondPlace) } : {}),
  };
}
