import { CHANGE_MODES } from "../../../code/index.mjs";
import { CHANGED_LINES_OF_THE_FILES } from "../../../enrichments/declarations/ChangedLinesOfTheFiles.mjs";
import { EnrichmentsFile } from "../../../enrichments/file/EnrichmentsFile.mjs";
import { createEnrichmentsOfTheSlice } from "./slices/SliceEnrichment.mjs";
import { createEnrichmentsOfTheCalls } from "./walks/enrichments/CallEnrichments.mjs";
import { createEnrichmentsOfTheDecisions } from "./walks/enrichments/DecisionEnrichments.mjs";
import { createEnrichmentsOfTheBoundaries } from "./walks/enrichments/EntryBoundaryEnrichments.mjs";
import { createEnrichmentsOfTheSurroundings } from "./walks/enrichments/FolderEnrichments.mjs";
import { createPlace } from "./walks/enrichments/ItemForms.mjs";
import { createEnrichmentsOfTheMethodLines } from "./walks/enrichments/MethodEnrichments.mjs";
import { AbstractionsOfTheTargets } from "./walks/enrichments/AbstractionsOfTheTargets.mjs";
import { createEnrichmentsOfTheTests } from "./walks/enrichments/TestEnrichments.mjs";
import { createEnrichmentsOfTheTypes } from "./walks/enrichments/TypeEnrichments.mjs";

const createFileItem = ([path, { lines, removedAfter = [], added }]) => {
  const items = [
    ...lines.map(([fromLine, toLine]) => ({ role: "changed", place: createPlace(path, fromLine, toLine) })),
    ...removedAfter.map(line => ({ role: "removedAfter", place: createPlace(path, line) })),
    ...(added ? [{ role: "added" }] : []),
  ];
  return { role: "file", place: createPlace(path), ...(items.length ? { items } : {}) };
};

const createChangedLines = changedLines => (changedLines
  ? [CHANGED_LINES_OF_THE_FILES.createEnrichment(Object.entries(changedLines).map(createFileItem))]
  : []);

const listWithEnclosing = (abstractions, enclosingAbstraction) => abstractions.flatMap(abstraction => [
  { abstraction, enclosingAbstraction },
  ...listWithEnclosing(abstraction.innerAbstractions ?? [], abstraction),
]);

function createEnrichmentsAboutOne({ abstraction, enclosingAbstraction }, mode) {
  const isAPatch = mode === CHANGE_MODES.PATCH;
  return [
    ...createEnrichmentsOfTheSlice(abstraction, { mode }),
    ...createEnrichmentsOfTheMethodLines(abstraction, { mode, enclosingAbstraction }),
    ...createEnrichmentsOfTheTests(abstraction, { isAPatch }),
    ...createEnrichmentsOfTheDecisions(abstraction, { isAPatch }),
    ...createEnrichmentsOfTheSurroundings(abstraction, { mode }),
  ];
}

function createEnrichmentsAboutSeveral(walked, contextAbstractions) {
  const targetAbstractions = new AbstractionsOfTheTargets(walked, contextAbstractions);
  const types = createEnrichmentsOfTheTypes(walked, targetAbstractions);
  const boundaries = createEnrichmentsOfTheBoundaries(walked, targetAbstractions);
  return [
    ...createEnrichmentsOfTheCalls(walked, targetAbstractions),
    ...types.variantTypes,
    ...types.memberGroups,
    ...types.parameterRelations,
    ...types.coreOperations,
    ...boundaries.entryBoundaries,
    ...boundaries.codeForms,
  ];
}

// Makes the enrichments of a run as an EnrichmentsFile: 1 for each thing that a walk looked at, also where it found nothing.
// - walked: what the walks over the code graph, the shape or the documents gave, as they hold it in memory: a list carries what was cut from it;
// - abstractions: the abstractions of the run in the order of the file;
// - contextAbstractions: a ContextAbstractions. A target or a relation that names a thing that the run lists nowhere takes its id from giveIdOf, before the file is written;
// - runFacts: the facts of the extract, with the filter.
export function createEnrichmentsOfTheRun({ walked, contextAbstractions }) {
  const enrichments = [
    ...createChangedLines(walked.changedLines),
    ...listWithEnclosing([...walked.abstractions, ...(walked.methodsWithNoBody ?? [])]).flatMap(listed => createEnrichmentsAboutOne(listed, walked.mode)),
    ...createEnrichmentsAboutSeveral(walked, contextAbstractions),
  ];
  const file = new EnrichmentsFile();
  for (const enrichment of enrichments) file.addEnrichment(enrichment);
  return file;
}
