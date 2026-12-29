import { ENTRY_BOUNDARY_JUDGE, IO_PATHS_JUDGE, TEST_PLAN_JUDGE } from "../../../checks/JudgeType.mjs";
import { SLICE } from "../../../enrichments/declarations/Slice.mjs";
import { MAX_CALLING_METHODS } from "../../prepare/abstractions/slices/CodeSlice.mjs";
import { createFileAndLineKey } from "../names/PlaceKeys.mjs";

const CALLERS_IN_FILE_SECTION = "callersInFile";
const OWN_LINES_SECTION = "ownLines";

// The code of these calls is no 1 abstraction, so no call place leads to them and they have no body of their own.
const JUDGE_TYPES_OF_NO_ABSTRACTION = Object.freeze([TEST_PLAN_JUDGE, ENTRY_BOUNDARY_JUDGE, IO_PATHS_JUDGE]);

const isOnAnAbstraction = ({ enrichment, judgeType }) => enrichment === undefined && !JUDGE_TYPES_OF_NO_ABSTRACTION.includes(judgeType);

const listPlacesOfTheAnswer = finding => [...finding.citedLines, ...(finding.places ?? []), ...(finding.alsoAt ?? [])];

const listLinesOfAPlace = place => place.lines ?? [place.line];

const createKeyOfTheCall = (abstractionId, judgeType) => `${abstractionId}|${judgeType}`;

const listSliceLines = (slice, sectionName) => slice.items.listByRole("section")
  .filter(({ name }) => name === sectionName)
  .flatMap(section => section.items.listByRole("line"))
  .filter(({ place }) => place?.fromLine !== undefined);

function mapCalledIdsByPlace(slices) {
  const calledIdsByPlaceMap = new Map();
  for (const slice of slices) {
    for (const { place } of listSliceLines(slice, CALLERS_IN_FILE_SECTION)) {
      const key = createFileAndLineKey(place.source, place.fromLine);
      calledIdsByPlaceMap.set(key, [...(calledIdsByPlaceMap.get(key) ?? []), slice.target.ids[0]]);
    }
  }
  return calledIdsByPlaceMap;
}

const listBodyPlaces = slice => listSliceLines(slice, OWN_LINES_SECTION).map(({ place, text }) => ({ file: place.source, line: place.fromLine, text }));

// The judge calls on the code that the code of a finding calls, as its own file lists the call places.
export class CalledJudgeCalls {
  constructor({ enrichments, runFacts }) {
    const slices = enrichments.listEnrichments(SLICE);
    this.calledIdsByPlaceMap = mapCalledIdsByPlace(slices);
    this.bodyPlacesByAbstractionIdMap = new Map(slices.map(slice => [slice.target.ids[0], listBodyPlaces(slice)]));
    const callsOnAnAbstraction = runFacts.judgeCalls.filter(isOnAnAbstraction);
    this.judgeCallByIdMap = new Map(callsOnAnAbstraction.map(judgeCall => [judgeCall.id, judgeCall]));
    this.judgeCallByKeyMap = new Map(callsOnAnAbstraction.map(judgeCall => [createKeyOfTheCall(judgeCall.target.ids[0], judgeCall.judgeType), judgeCall]));
  }

  listBodyPlacesOf(finding) {
    const judgeCall = this.judgeCallByIdMap.get(finding.judgeCallId);
    return this.bodyPlacesByAbstractionIdMap.get(judgeCall?.target.ids[0]) ?? [];
  }

  listCalledBy(finding) {
    const places = [...listPlacesOfTheAnswer(finding), ...this.listBodyPlacesOf(finding)];
    const calledIds = places.flatMap(place => listLinesOfAPlace(place).flatMap(line => this.calledIdsByPlaceMap.get(createFileAndLineKey(place.file, line)) ?? []));
    return [...new Set(calledIds)]
      .map(abstractionId => this.judgeCallByKeyMap.get(createKeyOfTheCall(abstractionId, finding.judgeType)))
      .filter(Boolean)
      .slice(0, MAX_CALLING_METHODS);
  }
}
