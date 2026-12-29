import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { CHANGE_FILE } from "../../../../../plugins/laminar/evals/code-case-lines.mjs";

export const ROUND_FILE = "round.json";

export const DONE_FILE = "done.json";

const RUN_NUMBER_DIGITS = 3;

export class RoundStop extends Error {}

export const readJsonOfTheFile = file => JSON.parse(fs.readFileSync(file, "utf8"));

export const writeJsonToTheFile = (file, content) => fs.writeFileSync(file, `${JSON.stringify(content, null, 2)}\n`);

const hashOfTheFile = file => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");

export function readDocumentOfTheCase(caseFolder) {
  const folder = path.resolve(caseFolder);
  const changeFile = path.join(folder, CHANGE_FILE);
  if (fs.existsSync(changeFile)) return { document: changeFile, caseFolder: folder, isACodeCase: true };

  const abstractionsFile = path.join(folder, "abstractions.json");
  return {
    document: path.join(folder, "document.md"),
    caseFolder: folder,
    abstractionsFile: fs.existsSync(abstractionsFile) ? abstractionsFile : undefined,
  };
}

export const readDocumentOfTheFile = file => ({ document: path.resolve(file) });

export function readTheRound(runRoot) {
  const roundFile = path.join(runRoot, ROUND_FILE);
  if (!fs.existsSync(roundFile)) throw new RoundStop(`${roundFile} is missing; give --run-root the run root of a round`);
  return readJsonOfTheFile(roundFile);
}

function stopOnAMissingDocument({ document }) {
  if (!fs.existsSync(document)) throw new RoundStop(`the document ${document} does not exist`);
}

function stopOnAChangedSetup(round, versionHash, checks) {
  if (round.versionHash !== versionHash) throw new RoundStop("the run root holds runs of another frozen version; a round keeps 1 version, so give a new run root");
  if (round.checks !== checks) throw new RoundStop(`the run root holds runs with the checks ${round.checks ?? "all"}; a round keeps its checks, so give a new run root`);
}

function addTheRunsOfTheDocument(round, givenDocument, repeats) {
  const documentHash = hashOfTheFile(givenDocument.document);
  const held = round.runs.filter(run => run.document === givenDocument.document);
  if (held.some(run => run.documentHash !== documentHash)) throw new RoundStop(`the document ${givenDocument.document} changed since its first run of this round; give a new run root`);

  for (let repeat = held.length + 1; repeat <= repeats; repeat++) {
    const folder = `run-${String(round.runs.length + 1).padStart(RUN_NUMBER_DIGITS, "0")}`;
    round.runs.push({ folder, repeat, documentHash, ...givenDocument });
  }
}

export function planTheRound({ runRoot, documents, repeats, checks, versionHash }) {
  documents.forEach(stopOnAMissingDocument);
  const roundFile = path.join(runRoot, ROUND_FILE);
  const round = fs.existsSync(roundFile) ? readJsonOfTheFile(roundFile) : { versionHash, checks, runs: [] };
  stopOnAChangedSetup(round, versionHash, checks);
  for (const givenDocument of documents) addTheRunsOfTheDocument(round, givenDocument, repeats);

  const documentPaths = new Set(documents.map(each => each.document));
  return { round, chosenRuns: round.runs.filter(run => documentPaths.has(run.document) && run.repeat <= repeats) };
}

export const saveTheRound = (runRoot, round) => writeJsonToTheFile(path.join(runRoot, ROUND_FILE), round);

export const isFinished = (runRoot, run) => fs.existsSync(path.join(runRoot, run.folder, DONE_FILE));
