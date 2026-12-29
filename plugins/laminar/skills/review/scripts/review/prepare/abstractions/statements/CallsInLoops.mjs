import { RelationKind } from "../../../../abstractions/Abstraction.mjs";
import { LOOP_FORMS } from "../../../../code/index.mjs";
import { findPlaceOfTheChain } from "./CallChain.mjs";
import { CodeForm, findInnermostMethodHolding } from "./CodeNode.mjs";

const AROUND_WORD_OF_A_LOOP = "loop";

const AROUND_WORD_OF_A_CALL = "call";

const createRefOfTheCalled = name => `called:${name}`;

const compareByCallsBetween = (left, right) => left.callsBetween.length - right.callsBetween.length;

const compareByPlace = (left, right) => left.line - right.line || left.col - right.col;

const isInsideTheEndMethod = ({ path, line }, end) => path === end.path && end.from <= line && line <= end.to;

function repeatsTheEndCall({ loop, callsBetween, leavingCall }, findLoopLineOfTheCall) {
  if (callsBetween.length > 0 || loop.form === LOOP_FORMS.RECURSION) return true;
  return findLoopLineOfTheCall(leavingCall) === loop.line;
}

function listLoopPathsOfTheEndCall({ end, reachingCalls }, { line, col, call }) {
  const leavingCall = { path: end.path, line, col, call };
  return reachingCalls.flatMap(reachingCall => reachingCall.loops)
    .map(({ loop, hops }) => ({ loop, callsBetween: hops.filter(hop => !isInsideTheEndMethod(hop, end)), leavingCall }));
}

const listLoopPaths = (loopsByTheEndMethod, findLoopLineOfTheCall) => loopsByTheEndMethod
  .flatMap(loopsOfTheEndMethod => loopsOfTheEndMethod.calls.flatMap(endCall => listLoopPathsOfTheEndCall(loopsOfTheEndMethod, endCall)))
  .filter(loopPath => repeatsTheEndCall(loopPath, findLoopLineOfTheCall));

const findCallingMethod = (reviewedMethods, { loop, callsBetween, leavingCall }) =>
  [loop, ...callsBetween, leavingCall].map(place => findInnermostMethodHolding(reviewedMethods, place)).find(Boolean);

const readLine = (readFileLines, { path, line }) => readFileLines(path)?.[line - 1]?.trim() ?? "";

function groupTheCallsOfOneChain(loopPaths, readFileLines) {
  const createKeyOfTheChain = ({ callingMethod, leavingCall }) => {
    const { line, col } = findPlaceOfTheChain(readFileLines(leavingCall.path), leavingCall);
    return `${callingMethod.ref} ${leavingCall.path}:${line}:${col}`;
  };
  return [...Map.groupBy(loopPaths, createKeyOfTheChain).values()];
}

function readLinesOfTheChain(callsOfTheChain, readFileLines) {
  const [firstCall] = callsOfTheChain;
  const lastLine = callsOfTheChain.at(-1).line;
  if (firstCall.line === lastLine) return { from: lastLine, to: lastLine };
  return { from: findPlaceOfTheChain(readFileLines(firstCall.path), firstCall).line, to: lastLine };
}

const readTextOfTheLines = (readFileLines, path, { from, to }) => readFileLines(path).slice(from - 1, to).map(line => line.trim()).join(" ");

function createCall(loopPathsOfTheChain, readFileLines) {
  const [{ callingMethod, loop, callsBetween }] = loopPathsOfTheChain;
  const callsOfTheChain = loopPathsOfTheChain.map(({ leavingCall }) => leavingCall).sort(compareByPlace);
  const [leavingCall] = callsOfTheChain;
  const lines = readLinesOfTheChain(callsOfTheChain, readFileLines);
  const text = readTextOfTheLines(readFileLines, leavingCall.path, lines);
  const name = text.includes(leavingCall.call) ? leavingCall.call : text;
  const aroundTheCalls = callsBetween.map(between => ({ word: AROUND_WORD_OF_A_CALL, text: readLine(readFileLines, between) }));
  return {
    relation: RelationKind.CALLS,
    fromRef: callingMethod.ref,
    toRef: createRefOfTheCalled(name),
    nameOfTheCalled: name,
    path: leavingCall.path,
    line: leavingCall.line,
    lines,
    text,
    around: [{ word: AROUND_WORD_OF_A_LOOP, text: readLine(readFileLines, loop) }, ...aroundTheCalls],
  };
}

export function listCallsInLoops({ loopsByTheEndMethod, findLoopLineOfTheCall }, reviewedMethods, readFileLines) {
  const shortestPathsFirst = listLoopPaths(loopsByTheEndMethod, findLoopLineOfTheCall).sort(compareByCallsBetween)
    .map(loopPath => ({ ...loopPath, callingMethod: findCallingMethod(reviewedMethods, loopPath) }))
    .filter(({ callingMethod, leavingCall }) => callingMethod !== undefined && readLine(readFileLines, leavingCall) !== "");
  return groupTheCallsOfOneChain(shortestPathsFirst, readFileLines).map(loopPathsOfTheChain => createCall(loopPathsOfTheChain, readFileLines));
}

export function listCalledOperations(calls) {
  const callByRefMap = new Map(calls.map(call => [call.toRef, call]));
  return [...callByRefMap.values()].map(({ toRef, nameOfTheCalled, path, line }) => ({
    form: CodeForm.CALLED_OPERATION,
    ref: toRef,
    name: nameOfTheCalled,
    path,
    lines: { from: line, to: line },
    isReviewed: false,
    isHidden: false,
  }));
}
