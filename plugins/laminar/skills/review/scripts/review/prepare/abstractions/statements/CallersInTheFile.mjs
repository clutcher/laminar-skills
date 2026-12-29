import { findCallsOnLine, findDiffDriver, isACommentLine } from "../../../../code/index.mjs";
import { RelationKind } from "../../../../abstractions/Abstraction.mjs";
import { holdsLine } from "./CodeNode.mjs";
import { findLastLineOfTheHead, hideTexts, joinLines, listLineNumbers } from "./CodeText.mjs";

const MAXIMUM_LINES_OF_A_CALLER = 12;

const LINES_BEFORE_THE_CALL = 3;

const RECEIVER_SIGN_PATTERN = /(?:\.|->|::)$/;

const OWN_RECEIVER_PATTERN = /(?:\bthis|\bself|\bcls|\bsuper|\$this|\bstatic)\s*[?!]?(?:\.|->|::)$/;

const readEnclosingName = ({ qualifiedName }) => qualifiedName.split("#")[0].split(".").at(-1);

function isCalledOnItsOwnObject(textBeforeTheName, enclosingName) {
  if (!RECEIVER_SIGN_PATTERN.test(textBeforeTheName)) return true;
  return OWN_RECEIVER_PATTERN.test(textBeforeTheName) || textBeforeTheName.endsWith(`${enclosingName}.`);
}

function callsTheMethod(text, method, diffDriver) {
  if (isACommentLine(text)) return false;
  const code = hideTexts(text);
  return findCallsOnLine(code, diffDriver)
    .some(({ callee, col }) => callee === method.name && isCalledOnItsOwnObject(code.slice(0, col).trimEnd(), readEnclosingName(method)));
}

function chooseLinesAroundTheCall({ from, to }, lineOfTheCall) {
  const latestStart = Math.max(from, to - MAXIMUM_LINES_OF_A_CALLER + 1);
  const start = Math.max(from, Math.min(lineOfTheCall - LINES_BEFORE_THE_CALL, latestStart));
  return { from: start, to: Math.min(to, start + MAXIMUM_LINES_OF_A_CALLER - 1) };
}

function findLineOfTheCall(caller, method, fileLines) {
  const lastLineOfTheHead = findLastLineOfTheHead(fileLines, caller.lines);
  const from = lastLineOfTheHead < caller.lines.to ? lastLineOfTheHead + 1 : caller.lines.from;
  const diffDriver = findDiffDriver(caller.path);
  return listLineNumbers({ from, to: caller.lines.to })
    .find(line => !holdsLine(method, line) && callsTheMethod(fileLines[line - 1] ?? "", method, diffDriver));
}

function createUse(caller, method, lineOfTheCall, fileLines) {
  const lines = chooseLinesAroundTheCall(caller.lines, lineOfTheCall);
  return { relation: RelationKind.DEPENDS, fromRef: caller.ref, toRef: method.ref, path: caller.path, lines, text: joinLines(fileLines, lines) };
}

export function listUsesInTheFile(reviewedMethods, methods, readFileLines) {
  const methodsByPathMap = Map.groupBy(methods, ({ path }) => path);
  return reviewedMethods.flatMap(method => (methodsByPathMap.get(method.path) ?? [])
    .filter(caller => caller.ref !== method.ref && caller.name !== method.name)
    .flatMap(caller => {
      const fileLines = readFileLines(caller.path);
      const lineOfTheCall = findLineOfTheCall(caller, method, fileLines);
      return lineOfTheCall === undefined ? [] : [createUse(caller, method, lineOfTheCall, fileLines)];
    }));
}
