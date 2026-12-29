import { findEndMethodOfTheCall } from "../io/EndMethodsOfTheRun.mjs";
import { readCall } from "../io/LoopsOfTheEndMethods.mjs";
import { ChangedLinesOfAMessage } from "./ChangedLinesOfAMessage.mjs";
import { formatSpanInItsSource } from "./RelationText.mjs";
import { formatPlace, formatRootLine, joinBlocks, quote } from "./ShownLines.mjs";

const EVERY_FILE_NAMED = "";

const formatHop = hop => `${formatPlace(hop.place)} · ${quote(hop.name)} · ${quote(readCall(hop))} · code: ${hop.text}`;

function formatLoop({ direction, loop, hops, changedMethod, changedCall }) {
  const [firstHop] = hops;
  return [
    `    - ${direction}`,
    formatPlace(loop.place),
    `loop ${quote(loop.kind)}`,
    `first hop: line ${firstHop.place.fromLine} ${quote(readCall(firstHop))}`,
    `depth: ${hops.length}`,
    `changed method ${quote(changedMethod.shownName)}`,
    ...(changedCall === undefined ? [] : [`changed call: ${formatPlace(changedCall.place)} ${quote(readCall(changedCall))}`]),
  ].join(" · ");
}

function formatReachingCall(reachingCall) {
  const loops = reachingCall.listLoops();
  const [example] = loops;
  return [
    `- ${formatHop(reachingCall.hop)}`,
    `  - Loops: ${loops.length}`,
    ...loops.map(formatLoop),
    "  - Example path:",
    `    - ${formatPlace(example.loop.place)} · loop ${quote(example.loop.kind)} · code: ${example.loop.text}`,
    ...example.hops.map(hop => `    - ${formatHop(hop)}`),
  ].join("\n");
}

const formatEndCall = ({ id, place, call, text }) => `- ${id} · line ${place.fromLine} · ${quote(call)} · code: ${text}`;

// The end method with the given end calls and every loop that reaches it. The report shows the same of an end method that nobody was asked about.
export function listBlocksOfAnEndMethod(endMethod, endCalls) {
  const reachingCalls = endMethod.listReachingCalls();
  const loopCount = reachingCalls.reduce((total, reachingCall) => total + reachingCall.listLoops().length, 0);
  return [
    `End method: ${endMethod.id} · ${formatSpanInItsSource(endMethod.place)} · ${quote(endMethod.name)}\nReaching calls: ${reachingCalls.length} · Loops: ${loopCount} · End calls: ${endCalls.length}`,
    ["End calls:", ...endCalls.map(formatEndCall)].join("\n"),
    ["Reaching calls:", ...reachingCalls.map(formatReachingCall)].join("\n"),
  ];
}

const listItemsOfALoop = ({ loop, hops, changedCall }) => [loop, hops[0], ...(changedCall === undefined ? [] : [changedCall])];

function listItemsOfAReachingCall(reachingCall) {
  const loops = reachingCall.listLoops();
  return [reachingCall.hop, ...loops.flatMap(listItemsOfALoop), ...loops[0].hops];
}

export function writeIoPathsText(target, judgeCall, given) {
  const endMethod = findEndMethodOfTheCall(judgeCall, given);
  const endCalls = endMethod.listEndCalls();
  const shownItems = [...endCalls, ...endMethod.listReachingCalls().flatMap(listItemsOfAReachingCall)];
  return joinBlocks([
    `### ${judgeCall.id} · end method ${quote(endMethod.name)}\n${formatRootLine(given.runFacts)}`,
    ...listBlocksOfAnEndMethod(endMethod, endCalls),
    new ChangedLinesOfAMessage(given.enrichments).formatLine(EVERY_FILE_NAMED, shownItems.map(({ place }) => place)),
  ]);
}

// The file of the end methods that nobody was asked about, because no rule answers an end call of them.
export function writeTextOfTheUnknownEndMethods(unknownEndMethods, given) {
  const endCallCount = unknownEndMethods.reduce((total, { endCalls }) => total + endCalls.length, 0);
  return joinBlocks([
    `I/O unknown end methods: ${unknownEndMethods.length} · End calls: ${endCallCount}\n${formatRootLine(given.runFacts)}`,
    ...unknownEndMethods.flatMap(({ endMethod, endCalls }) => [`### ${endMethod.id} · end method ${quote(endMethod.name)}`, ...listBlocksOfAnEndMethod(endMethod, endCalls)]),
  ]);
}
