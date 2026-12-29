import path from "node:path";
import { isTestPath, readStatementAt } from "../../../../code/index.mjs";
import { CodeForm, findInnermostMethodHolding } from "./CodeNode.mjs";
import { holdsTheName, listLineNumbers } from "./CodeText.mjs";

const readFileStem = filePath => path.posix.basename(filePath).replace(/\.[^.]+$/, "");

const listInOutPlaces = inOutOperations => inOutOperations.flatMap(({ path: filePath, name, decisionLines }) =>
  decisionLines.map(line => ({ path: filePath, line, nameOfTheDecider: name, lastShownLine: line })));

const listReadPlaces = entryBoundaries => entryBoundaries.flatMap(({ callers }) => callers ?? [])
  .flatMap(({ reached = [], readPlaces = [] }) => [...reached, ...readPlaces])
  .filter(({ decision }) => decision)
  .map(({ path: filePath, line, displayName, lines = [] }) => ({ path: filePath, line, nameOfTheDecider: displayName || readFileStem(filePath), lastShownLine: lines.at(-1)?.line ?? line }));

function createDeciderOutsideTheTree({ path: filePath, line, nameOfTheDecider, lastShownLine }, fileLines) {
  const lineOfTheName = listLineNumbers({ from: 1, to: line }).findLast(candidate => holdsTheName(fileLines[candidate - 1] ?? "", nameOfTheDecider));
  if (lineOfTheName === undefined) return undefined;

  return {
    form: CodeForm.METHOD,
    ref: `${filePath}#decider:${lineOfTheName}`,
    name: nameOfTheDecider,
    path: filePath,
    lines: { from: lineOfTheName, to: lastShownLine },
    isReviewed: false,
    isHidden: false,
  };
}

function createDecidingLine(place, statement, decider) {
  return {
    form: CodeForm.DECIDING_LINE,
    ref: `${place.path}#deciding-line:${statement.from}`,
    enclosingRef: decider?.ref,
    name: statement.text.trim(),
    path: place.path,
    lines: { from: statement.from, to: statement.to },
    isReviewed: true,
    isHidden: false,
    decider,
  };
}

export function listDecidingLines({ inOutOperations = [], entryBoundaries = [] }, methods, readFileLines) {
  const decidingLineByRefMap = new Map();
  for (const place of [...listInOutPlaces(inOutOperations), ...listReadPlaces(entryBoundaries)]) {
    const fileLines = isTestPath(place.path) ? undefined : readFileLines(place.path);
    if (!fileLines?.[place.line - 1]) continue;

    const statement = readStatementAt(fileLines, place.line);
    const decider = findInnermostMethodHolding(methods, place) ?? createDeciderOutsideTheTree(place, fileLines);
    const decidingLine = createDecidingLine(place, statement, decider);
    if (!decidingLineByRefMap.has(decidingLine.ref)) decidingLineByRefMap.set(decidingLine.ref, decidingLine);
  }
  return [...decidingLineByRefMap.values()];
}
