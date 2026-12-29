import fs from "node:fs";
import path from "node:path";
import { writeDocumentAbstractionsFiles } from "../../../../../plugins/laminar/skills/review/scripts/document/abstractions/DocumentAbstractionsStep.mjs";
import { convertStoredFile } from "../version-5/convert-stored-run.mjs";
import { replaceRunFolders } from "./RunComparison.mjs";

const OUTLINE_FILE = "outline.json";
const EXTRACTION_FOLDER = "extraction";
const ABSTRACTIONS_FILE = "abstractions.json";
const ENRICHMENTS_FILE = "enrichments.json";
const WRITTEN_FILES = [ABSTRACTIONS_FILE, ENRICHMENTS_FILE, "coverage.json", "coverage.md", "found.md"];

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

const sortTheKeys = (key, value) => (value !== null && typeof value === "object" && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).sort()) : value);

const formatComparedJson = content => JSON.stringify(content, sortTheKeys, 1);

function createComparedTexts(textByFileMap) {
  const comparedTextByFileMap = new Map(textByFileMap);
  const storedFile = textByFileMap.has(ABSTRACTIONS_FILE) ? convertStoredFile(JSON.parse(textByFileMap.get(ABSTRACTIONS_FILE))) : undefined;
  if (storedFile !== undefined) comparedTextByFileMap.set(ABSTRACTIONS_FILE, formatComparedJson(storedFile.abstractionsFile));
  const enrichments = storedFile?.enrichments?.convertToJson() ?? (textByFileMap.has(ENRICHMENTS_FILE) ? JSON.parse(textByFileMap.get(ENRICHMENTS_FILE)) : undefined);
  if (enrichments !== undefined) comparedTextByFileMap.set(ENRICHMENTS_FILE, formatComparedJson(enrichments));
  return comparedTextByFileMap;
}

function createDocumentInput(storedFolder, name) {
  const storedRun = path.join(storedFolder, name, "run");
  if (!fs.existsSync(path.join(storedRun, OUTLINE_FILE))) return undefined;

  const { sourceRoot } = readJson(path.join(storedRun, OUTLINE_FILE));
  return { storedRun, sourceRoot, sourceFolderName: path.basename(sourceRoot) };
}

export const listExtractionInputs = (storedFolder, runNames) => new Map(runNames.map(name => [name, createDocumentInput(storedFolder, name)]).filter(([, input]) => input !== undefined));

function replayDocumentExtraction({ storedRun, sourceRoot, sourceFolderName }, runFolder) {
  for (const input of [OUTLINE_FILE, EXTRACTION_FOLDER]) fs.cpSync(path.join(storedRun, input), path.join(runFolder, input), { recursive: true });

  const storedSourceFolder = path.join(storedRun, "..", sourceFolderName);
  if (fs.existsSync(storedSourceFolder)) {
    const copiedSourceRoot = path.join(runFolder, "..", sourceFolderName);
    fs.cpSync(storedSourceFolder, copiedSourceRoot, { recursive: true });
    const outline = readJson(path.join(storedRun, OUTLINE_FILE));
    fs.writeFileSync(path.join(runFolder, OUTLINE_FILE), JSON.stringify({ ...outline, sourceRoot: copiedSourceRoot }));
  } else if (!fs.existsSync(sourceRoot)) {
    throw new Error(`the source root ${sourceRoot} of the run is gone`);
  }
  writeDocumentAbstractionsFiles(runFolder);
}

export function replayExtraction(input, runFolder) {
  fs.mkdirSync(runFolder, { recursive: true });
  replayDocumentExtraction(input, runFolder);
}

export function readExtractedTexts(runsFolder, name, { sourceRoot, sourceFolderName }) {
  const runFolder = path.join(runsFolder, name, "run");
  const written = WRITTEN_FILES.filter(file => fs.existsSync(path.join(runFolder, file)));
  const texts = written.map(file => {
    let text = replaceRunFolders(fs.readFileSync(path.join(runFolder, file), "utf8"), [path.join(runsFolder, name)]);
    if (sourceRoot !== undefined) text = text.split(sourceRoot).join(`<run>/${sourceFolderName}`);
    return [file, text];
  });
  return createComparedTexts(new Map(texts));
}
