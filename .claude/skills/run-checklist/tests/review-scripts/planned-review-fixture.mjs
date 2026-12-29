import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { AbstractionsFile } = await import(path.join(scripts, "abstractions/file/AbstractionsFile.mjs"));
const { TargetAbstractionIds } = await import(path.join(scripts, "abstractions/TargetAbstractionIds.mjs"));
const { EnrichmentsFile } = await import(path.join(scripts, "enrichments/file/EnrichmentsFile.mjs"));
const { SLICE } = await import(path.join(scripts, "enrichments/declarations/Slice.mjs"));

export const FOLDER = "ferry/src/main/java/org/harbour/ferry/booking";

export const FILE = `${FOLDER}/FareTable.java`;

export const createPlace = (fromLine, toLine = fromLine, source = FILE) => ({ source, fromLine, toLine });

export const createItem = (role, fields = {}, items = []) => ({ role, ...fields, items });

export const createLeftOut = (name, fields = {}) => createItem("leftOut", { name, ...fields });

const NO_FILTER = Object.freeze({ paths: [], scales: [], judges: [] });

const createAbstraction = ({ from, to = from, source = FILE, testRole, ...abstraction }) => ({ ...(testRole === undefined ? {} : { applicationRole: { testRole } }), namePlace: createPlace(from, from, source), places: [createPlace(from, to, source)], ...abstraction });

// A folder has a line of the list of folders as its place, under its own path.
export const createFolder = ({ path: folder = FOLDER, ...more } = {}) => {
  const place = { source: "folders.txt", heading: folder, fromLine: 1, toLine: 1 };
  return { id: "A1", scale: "module", name: folder, namePlace: place, places: [place], ...more };
};

export const createClass = more => createAbstraction({ id: "A2", scale: "class", name: "FareTable", from: 3, to: 11, enclosingAbstractionId: "A1", ...more });

export const createMethod = more => createAbstraction({ id: "A3", scale: "method", name: "fareCentsFor", from: 5, to: 10, enclosingAbstractionId: "A2", ...more });

const createSlice = ({ id, places: [{ source, fromLine = 1, toLine = fromLine }] }) => ({ about: [SLICE, [
  createItem("section", { name: "ownLines" }, Array.from({ length: toLine - fromLine + 1 }, (_, index) => createItem("line", { text: `line ${fromLine + index}`, place: createPlace(fromLine + index, fromLine + index, source) }))),
]], ids: [id] });

// A planned review: every abstraction shows its own lines, and enrichments adds more as { about: [declaration, items], ids }. A run that is asked with no filter has empty lists in it.
export function createPlannedReview({ abstractions = [createFolder(), createClass(), createMethod()], enrichments = [], filter = {}, judgeCalls = [], ...facts } = {}) {
  const contentOfTheFile = { sources: [{ path: FILE, lineCount: 999 }], abstractions, changes: [], relations: [] };
  const enrichmentsFile = new EnrichmentsFile();
  for (const { about: [declaration, items], ids } of [...abstractions.map(createSlice), ...enrichments]) enrichmentsFile.addEnrichment(declaration.createEnrichment(items, ids.length > 0 ? new TargetAbstractionIds(ids) : undefined));
  const runFacts = { mode: "REPOSITORY", target: "/repo", applicationRoots: [], dependencies: { identity: "/repo/.git", files: [] }, judgedOrder: abstractions.map(({ id }) => ({ id })), fieldGroups: [], filter: { ...NO_FILTER, ...filter }, judgeCalls, ...facts };
  return { contentOfTheFile, given: { abstractionsFile: new AbstractionsFile(contentOfTheFile), enrichments: enrichmentsFile, runFacts } };
}
