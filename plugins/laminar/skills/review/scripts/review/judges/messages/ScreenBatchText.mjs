import { TargetAbstractionIds } from "../../../abstractions/TargetAbstractionIds.mjs";
import { CORE_OPERATION } from "../../../enrichments/declarations/CoreOperation.mjs";
import { IN_OUT_OPERATION } from "../../../enrichments/declarations/InOutOperation.mjs";
import { JudgedAbstraction } from "../JudgedAbstraction.mjs";
import { ChangedLinesOfAMessage } from "./ChangedLinesOfAMessage.mjs";
import { listSectionsOfACoreOperation } from "./CoreOperationText.mjs";
import { listSectionsOfAnInOutOperation } from "./InOutOperationText.mjs";
import { formatPlace } from "./ShownLines.mjs";
import { formatSliceLine, listShownPlaces } from "./SliceSections.mjs";

const SECTIONS_THAT_THE_SCREEN_SKIPS = Object.freeze([
  "calledBodies", "shapeCalledBodies", "fieldTypeHeads", "sameWordTypes",
  "moduleShape", "exposedDomainTypes", "spiImplementedInsideApp", "appImportsInOut", "boundaryCrossings",
]);

const CALLING_METHODS = "callingMethods";

const isReadByTheScreen = ({ name, joinsAnotherApplication }) => !SECTIONS_THAT_THE_SCREEN_SKIPS.includes(name) && (name !== CALLING_METHODS || joinsAnotherApplication);

function createShownSlice(source, sections, given) {
  return {
    changedLines: new ChangedLinesOfAMessage(given.enrichments).formatWords(source, listShownPlaces(sections)),
    slice: sections.map(({ name, lines }) => ({ section: name, lines: lines.map(line => formatSliceLine(line, name, source)) })),
  };
}

const readPlaceOfTheOperation = ({ enrichment, target }, { abstractionsFile, enrichments }) => (enrichment === CORE_OPERATION.name
  ? enrichments.findEnrichment(CORE_OPERATION, new TargetAbstractionIds(target.ids)).items.findByRole("type").place
  : abstractionsFile.findAbstractionOrDecision(target.ids[0]).places[0]);

const ID_PREFIX_BY_ENRICHMENT_MAP = new Map([[CORE_OPERATION.name, "core"], [IN_OUT_OPERATION.name, "in-out"]]);

// The screen names an abstraction by its id, and an operation by its place, because the methods of a core operation have ids of their own.
export function createIdOfTheScreened(judgeCall, given) {
  const prefix = ID_PREFIX_BY_ENRICHMENT_MAP.get(judgeCall.enrichment);
  return prefix === undefined ? judgeCall.target.ids[0] : `${prefix}:${formatPlace(readPlaceOfTheOperation(judgeCall, given))}`;
}

function createScreenedAbstraction(judgeCall, given) {
  const judged = new JudgedAbstraction(new TargetAbstractionIds(judgeCall.target.ids), given);
  return {
    abstractionId: createIdOfTheScreened(judgeCall, given),
    displayName: judged.shownName,
    scale: judged.scaleWord,
    path: judged.path,
    ...createShownSlice(judged.path, judged.listSections().filter(isReadByTheScreen), given),
  };
}

function createScreenedCoreOperation(judgeCall, given) {
  const { items } = given.enrichments.findEnrichment(CORE_OPERATION, new TargetAbstractionIds(judgeCall.target.ids));
  const { recordId, place } = items.findByRole("type");
  const { name } = given.abstractionsFile.findAbstractionOrDecision(recordId);
  return { abstractionId: createIdOfTheScreened(judgeCall, given), displayName: name, scale: "CLASS", path: place.source, ...createShownSlice(place.source, listSectionsOfACoreOperation(items), given), coreOperation: true };
}

function createScreenedInOutOperation(judgeCall, given) {
  const judged = new JudgedAbstraction(new TargetAbstractionIds(judgeCall.target.ids), given);
  return { abstractionId: createIdOfTheScreened(judgeCall, given), displayName: judged.shownName, scale: "METHOD", path: judged.path, ...createShownSlice(judged.path, listSectionsOfAnInOutOperation(judged), given), inOutOperation: true };
}

const CREATE_SCREENED_BY_ENRICHMENT_MAP = new Map([[CORE_OPERATION.name, createScreenedCoreOperation], [IN_OUT_OPERATION.name, createScreenedInOutOperation]]);

const createScreened = given => judgeCall => (CREATE_SCREENED_BY_ENRICHMENT_MAP.get(judgeCall.enrichment) ?? createScreenedAbstraction)(judgeCall, given);

export const writeScreenBatch = (batchId, judgeCalls, given) => JSON.stringify({ id: batchId, abstractions: judgeCalls.map(createScreened(given)) }, null, 1);
