import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { AbstractionsFile } = await import(path.join(scripts, "abstractions/file/AbstractionsFile.mjs"));
const { TargetAbstractionIds } = await import(path.join(scripts, "abstractions/TargetAbstractionIds.mjs"));
const { EnrichmentsFile } = await import(path.join(scripts, "enrichments/file/EnrichmentsFile.mjs"));
const { POSSIBLE_PLACES_OF_THE_SAME_DECISION } = await import(path.join(scripts, "enrichments/declarations/PossiblePlacesOfTheSameDecision.mjs"));
const { JudgedCode } = await import(path.join(scripts, "review/findings/JudgedCode.mjs"));

const ID = "A1";

const createPlace = ({ file, from, to = from }) => ({ source: file, fromLine: from, toLine: to });

const createEnclosingClass = ({ name, file }) => ({ id: "A0", scale: "class", name, namePlace: createPlace({ file, from: 1 }), places: [createPlace({ file, from: 1, to: 999 })] });

// 1 abstraction that a judge was asked about, with the enrichments that the judge read. enclosing is the name of the class around it, and otherTargetIds are the ids that the judge call names after it.
export function createJudgedCode({ judgeType, scale = "class", name = "BerthBooking", enclosing, file = "berths/BerthBooking.java", from = 1, to = 99, enrichment, enrichments = [], checkIds = ["S1"], otherTargetIds = [] }) {
  const targetIds = [ID, ...otherTargetIds];
  const place = createPlace({ file, from, to });
  const abstraction = { id: ID, scale, name, namePlace: createPlace({ file, from }), places: [place], ...(enclosing === undefined ? {} : { enclosingAbstractionId: "A0" }) };
  const abstractionsFile = new AbstractionsFile({ sources: [{ path: file, lineCount: 999 }], abstractions: [...(enclosing === undefined ? [] : [createEnclosingClass({ name: enclosing, file })]), abstraction], changes: [], relations: [] });
  const enrichmentsFile = new EnrichmentsFile();
  for (const [declaration, items] of enrichments) enrichmentsFile.addEnrichment(declaration.createEnrichment(items, new TargetAbstractionIds(targetIds)));
  const judgeCall = { id: "U1", judgeType, checkIds, target: { ids: targetIds }, ...(enrichment === undefined ? {} : { enrichment }) };
  return new JudgedCode(judgeCall, { abstractionsFile, enrichments: enrichmentsFile, runFacts: { mode: "REPOSITORY", judgeCalls: [judgeCall] } });
}

const createItem = (role, fields, items = []) => ({ role, ...fields, ...(items.length ? { items } : {}) });

const createFoundPlace = ({ file, line, text = "a line", moduleRoot, usedAs }) => createItem("foundPlace", { place: createPlace({ file, from: line }), text }, [
  ...(moduleRoot === undefined ? [] : [createItem("moduleRoot", { place: { source: moduleRoot } })]),
  ...(usedAs === undefined ? [] : [createItem("usedAs", { name: "requestKey", value: usedAs })]),
]);

const createMapping = ({ file, line, builtAt }) => createItem("mapping", { place: createPlace({ file, from: line }), text: "a mapping" }, builtAt === undefined ? [] : [createItem("builtAt", { place: createPlace({ file, from: builtAt }), text: "a constructor call" })]);

const createSearchedWord = ({ kind, name, places, mappings = [] }) => createItem("sameWords", { kind, name }, [
  ...places.map(createFoundPlace),
  ...(mappings.length ? [createItem("mappingsOfThe2Types", {}, [createItem("typeName", { name }), ...mappings.map(createMapping)])] : []),
]);

// The places where the search for the same decision found each word.
export const createPlacesOfTheSameDecision = (searchedWords, { moduleRoot } = {}) => [POSSIBLE_PLACES_OF_THE_SAME_DECISION, [
  ...(moduleRoot === undefined ? [] : [createItem("moduleRoot", { place: { source: moduleRoot } })]),
  ...searchedWords.map(createSearchedWord),
]];
