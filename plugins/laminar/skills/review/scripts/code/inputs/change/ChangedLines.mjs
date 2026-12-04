import { FILE_STATUS, holdsANonBlankLine } from "./Hunk.mjs";
import { countBranchesOfLine } from "../../extract/abstractions/method/generic/measures/MethodMeasures.mjs";
import { listReceiverOnlyLines } from "./ReceiverOnlyLines.mjs";

const isAPureRemoval = hunk => hunk.newCount === 0 && holdsANonBlankLine(hunk.removedLines);

export const findAddedLinesOfTheFile = (addedLinesByPathMap, filePath) => addedLinesByPathMap.get(filePath) || new Set();

export const holdsAnAddedLine = (added, from, to) => [...added].some(line => line >= from && line <= to);

const compareByNumber = (left, right) => left - right;

export function countChangedBranches(numberedLines, changedLines) {
  let counted = 0;
  let onChangedLines = 0;
  const lines = [];
  for (const { line, text } of numberedLines) {
    const branchCount = countBranchesOfLine(text);
    if (!branchCount) continue;
    counted += branchCount;
    if (!changedLines.has(line)) continue;
    onChangedLines += branchCount;
    lines.push(line);
  }
  return { counted, onChangedLines, lines };
}

export const groupIntoSpans = numbers => {
  const spans = [];
  for (const number of [...numbers].sort(compareByNumber)) {
    const last = spans[spans.length - 1];
    if (last && number === last[1] + 1) last[1] = number;
    else spans.push([number, number]);
  }
  return spans;
};

const listTheNumbersOfTheSpans = spans => spans.flatMap(([from, to]) => Array.from({ length: to - from + 1 }, (_, offset) => from + offset));

const readTheReceiverOnlyLines = file => {
  const receiverOnly = listReceiverOnlyLines(file);
  return receiverOnly.length ? { receiverOnlyLines: groupIntoSpans(receiverOnly) } : {};
};

const readChangesOfAFile = (file, namesWholeFiles) => ({
  lines: groupIntoSpans(new Set(file.hunks.flatMap(hunk => hunk.numberedAddedLines).map(addedLine => addedLine.line))),
  removedAfter: file.hunks.filter(isAPureRemoval).map(hunk => hunk.newStart),
  added: !namesWholeFiles && file.status === FILE_STATUS.CREATED,
  ...readTheReceiverOnlyLines(file),
});

const holdsAChange = changes => changes.lines.length > 0 || changes.removedAfter.length > 0 || changes.added;

export const readChangedLinesOfTheChange = (files, { namesWholeFiles = false } = {}) => Object.fromEntries(files
  .map(file => [file.path, readChangesOfAFile(file, namesWholeFiles)])
  .filter(([, changes]) => holdsAChange(changes)));

const leaveOutTheReceiverOnlyLinesOfAFile = changes => {
  if (!changes.receiverOnlyLines) return changes;

  const receiverOnly = new Set(listTheNumbersOfTheSpans(changes.receiverOnlyLines));
  return { ...changes, lines: groupIntoSpans(listTheNumbersOfTheSpans(changes.lines).filter(line => !receiverOnly.has(line))) };
};

const NO_CHANGES = Object.freeze({ lines: [], removedAfter: [] });

export class ChangedLines {
  constructor(changesByPathMap) {
    this.changedLinesByPathMap = changesByPathMap || {};
  }

  readChanges(file) {
    return this.changedLinesByPathMap[file] || NO_CHANGES;
  }

  // The in-the-change mark of the merge reads a receiver-only line as unchanged, while the judges still read it as changed.
  leaveOutTheReceiverOnlyLines() {
    return new this.constructor(Object.fromEntries(Object.entries(this.changedLinesByPathMap)
      .map(([file, changes]) => [file, leaveOutTheReceiverOnlyLinesOfAFile(changes)])));
  }

  isAdded(file) {
    return Boolean(this.readChanges(file).added);
  }

  isChanged(file, line) {
    return this.readChanges(file).lines.some(([from, to]) => line >= from && line <= to);
  }

  touches(listed) {
    return Object.keys(this.changedLinesByPathMap).some(file => file === listed || file.startsWith(`${listed}/`));
  }

  holdsAnyChange() {
    return Object.keys(this.changedLinesByPathMap).length > 0;
  }

  isRemovedAround(file, line) {
    return this.readChanges(file).removedAfter.some(removedAfter => line === removedAfter || line === removedAfter + 1);
  }

  listThePathsEndingIn(folder, ending) {
    return Object.keys(this.changedLinesByPathMap).filter(file => file.startsWith(`${folder}/`) && file.endsWith(`/${ending}`));
  }

  meetsTheChange(file, lines) {
    if (!lines.length) return this.touches(file);
    return lines.some(line => this.isChanged(file, line) || this.isRemovedAround(file, line));
  }
}

export const NO_CHANGED_LINES = new ChangedLines({});
