import path from "node:path";
import { CHANGE_MODES, ChangedLines, chooseRepositoryToRead, CODE_GRAPH_FILE, PublicChangeKinds } from "../../code/index.mjs";
import { readStoredCodeGraphIfPresent } from "../abstractions/StoredCodeGraph.mjs";
import { NamesOfLines } from "./names/NamesOfLines.mjs";
import { ShownLines } from "./lines/ShownLines.mjs";

const MODES_WITH_NO_EARLIER_STATE = Object.freeze([CHANGE_MODES.SHAPE, CHANGE_MODES.DOCUMENT]);

const readExtractedReview = runFolder => readStoredCodeGraphIfPresent(path.join(runFolder, CODE_GRAPH_FILE), {}).extractedReview ?? {};

export const listChangedFiles = runFolder => Object.keys(readExtractedReview(runFolder).changedLinesOfTheChange ?? {}).sort();

// The mark of a finding in the change leaves out the lines that differ only in the receiver of a call, and only the code graph names these lines.
function readTheChangedLinesOfTheMark(runFolder) {
  const extractedReview = readExtractedReview(runFolder);
  return new ChangedLines(extractedReview.changedLinesOfTheKindBase ?? extractedReview.changedLinesOfTheChange).leaveOutTheReceiverOnlyLines();
}

// What each finding of 1 run is placed, named and marked with. given.runFolder is the folder of the run.
class FactsOfTheRun {
  constructor(given) {
    const { runFolder, runFacts } = given;
    this.mode = runFacts.mode;
    this.isWhollyNew = MODES_WITH_NO_EARLIER_STATE.includes(runFacts.mode);
    this.repository = chooseRepositoryToRead(runFacts.mode, runFacts.target) || "";
    this.applicationRoots = runFacts.applicationRoots ?? [];
    this.names = new NamesOfLines(runFolder, given);
    this.shownLines = new ShownLines(given);
    this.changedLines = this.isWhollyNew ? new ChangedLines({}) : readTheChangedLinesOfTheMark(runFolder);
    this.publicChangeKinds = PublicChangeKinds.createFromJSON(runFacts.publicChangeKinds);
  }
}

const factsByAbstractionsFileMap = new WeakMap();

export function readFactsOfTheRun(given) {
  if (!factsByAbstractionsFileMap.has(given.abstractionsFile)) factsByAbstractionsFileMap.set(given.abstractionsFile, new FactsOfTheRun(given));
  return factsByAbstractionsFileMap.get(given.abstractionsFile);
}
