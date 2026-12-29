import fs from "node:fs";
import path from "node:path";
import { scripts } from "./judged-code-fixture.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const { AbstractionsFile } = await import(path.join(scripts, "abstractions/file/AbstractionsFile.mjs"));
const { readAbstractionsWithTheirEnrichments } = await import(path.join(scripts, "run-files/abstractions/AbstractionsWithTheirEnrichments.mjs"));
const { readRunFacts } = await import(path.join(scripts, "run-files/RunFactsFile.mjs"));
const { LinesFingerprintsOfTheRun } = await import(path.join(scripts, "review/render/verdicts/LinesFingerprint.mjs"));

const FOLDER_LISTING = "folders.txt";

const FOLDER_SCALES = ["module", "system"];

const writeJson = (folder, name, content) => fs.writeFileSync(path.join(folder, name), JSON.stringify(content));

const createPlace = ({ scale, file, from, to }) => (FOLDER_SCALES.includes(scale) ? { source: FOLDER_LISTING, heading: file, fromLine: 1, toLine: 1 } : { source: file, fromLine: from, toLine: to });

const createAbstraction = ({ id, name, shownName, enclosingId, body, ...code }) => {
  const place = createPlace(code);
  return { id, scale: code.scale, name, ...(shownName === undefined ? {} : { shownName }), namePlace: { ...place, ...(FOLDER_SCALES.includes(code.scale) ? {} : { toLine: place.fromLine }) }, places: [place], ...(body === undefined ? {} : { body }), ...(enclosingId === undefined ? {} : { enclosingAbstractionId: enclosingId }) };
};

const createLineItem = ({ file, line, text, limit }) => ({ role: "line", text, ...(line === undefined ? {} : { place: { source: file, fromLine: line, toLine: line } }), ...(limit === undefined ? {} : { items: [{ role: "leftOut", name: "lines", text: limit }] }) });

// texts are the lines from the first line on, ownLines the lines with their own numbers, and listedFiles what stands in a folder.
const createSlice = ({ ids, file, from, texts = [], ownLines = texts.map((text, offset) => ({ file, line: from + offset, text })), listedFiles, isListedFromThePatch = false, limit }) => {
  const own = { role: "section", name: "ownLines", items: ownLines.map(createLineItem) };
  const listed = () => ({ role: "section", name: "fileList", items: [...(isListedFromThePatch ? [{ role: "searchedOnlyThePatch" }] : []), ...listedFiles.map((text, order) => createLineItem({ text, ...(order === listedFiles.length - 1 ? { limit } : {}) }))] });
  return { name: "slice", target: { ids }, items: [listedFiles === undefined ? own : listed()] };
};

const giveItsLastLine = code => ({ to: code.from === undefined ? undefined : code.from + (code.texts ?? [""]).length - 1, ...code });

const isNoField = (id, groups) => !groups.some(({ ids }) => ids.includes(id));

/**
 * Writes the 3 files of a planned run.
 * @param codes the judged abstractions: { id, scale, name, shownName?, enclosingId?, listedUnderId?, body?, file, from?, to?, texts? | ownLines? | listedFiles?, limit?, isListedFromThePatch? }
 * @param groups the fields judged together: { ids, file, from, texts }
 */
export function writeFilesOfTheRun(runFolder, codes, { groups = [], mode = "REPOSITORY", judgeCalls = [] } = {}) {
  const everyCode = codes.map(giveItsLastLine);
  const files = [...new Set([...everyCode.filter(({ scale }) => !FOLDER_SCALES.includes(scale)).map(({ file }) => file), FOLDER_LISTING])];
  writeJson(runFolder, "abstractions.json", { version: 5, sourceRoot: "source", sources: files.map(file => ({ path: file, lineCount: 999 })), abstractions: everyCode.map(createAbstraction), decisions: [], changes: everyCode.map(({ id }) => ({ abstractionId: id, kind: "internals modified", kindByItsLines: "modified" })), relations: [] });
  writeJson(runFolder, "enrichments.json", { enrichments: [...everyCode.filter(({ id }) => isNoField(id, groups)).map(code => createSlice({ ...code, ids: [code.id] })), ...groups.map(createSlice)] });
  writeJson(runFolder, "run-facts.json", {
    mode, modeReason: "the tree holds every path of the change", target: "", counts: { files: files.length, abstractions: codes.length }, excluded: [], notParsed: [],
    dependencies: { identity: "", files: [] }, publicChangeKinds: { kindBase: null, files: [], folders: [] },
    ...(mode === "SHAPE" ? {} : { codeGraphHash: "", applicationRoots: [] }),
    filter: { paths: [], scales: [], judges: [] }, ioRuleKey: "", judgeCalls,
    judgedOrder: codes.map(({ id, listedUnderId }) => ({ id, ...(listedUnderId === undefined ? {} : { listedUnderAbstractionId: listedUnderId }) })),
    ...(groups.length ? { fieldGroups: groups.map(({ ids }) => ({ ids })) } : {}),
  });
}

export function createFilesOfTheRun(codes, options) {
  const runFolder = createTemporaryFolder("decided-run-");
  writeFilesOfTheRun(runFolder, codes, options);
  const { enrichments, ...content } = readAbstractionsWithTheirEnrichments(runFolder);
  return { runFolder, abstractionsFile: new AbstractionsFile(content), enrichments, runFacts: readRunFacts(runFolder) };
}

export const readFingerprintsOfTheRun = (codes, options) => LinesFingerprintsOfTheRun.createFromTheRun(createFilesOfTheRun(codes, options));

// The items of a run of an earlier version, as its prepare.json lists them.
export function readFingerprintsOfAnEarlierRun(codeUnderReview) {
  const runFolder = createTemporaryFolder("decided-earlier-run-");
  writeJson(runFolder, "prepare.json", { codeUnderReview });
  return LinesFingerprintsOfTheRun.readFrom(runFolder);
}

export const computeFingerprintOfAnEarlierItem = (item, renameMask = []) => readFingerprintsOfAnEarlierRun([item]).findLinesFingerprint([item.displayName], item.scale.toLowerCase(), item.path, renameMask);
