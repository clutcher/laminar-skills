import { compareByPathAndLine, formatCallPlaceKey, formatPlaceKey } from "../../../../code/index.mjs";
import { LOOPS_THROUGH_THE_METHOD } from "../../../../enrichments/declarations/LoopsThroughTheMethod.mjs";

const readPlaceOf = ({ source, fromLine }) => ({ path: source, line: fromLine });

const readNameOfTheCall = ({ items }) => items.findByRole("call").name;

const createHop = hop => ({ ...readPlaceOf(hop.place), call: readNameOfTheCall(hop) });

const createEndCall = endCall => ({ line: endCall.place.fromLine, col: endCall.items.findByRole("column").value, call: readNameOfTheCall(endCall) });

const createWay = (loop, { place, items }) => ({
  loop: { ...readPlaceOf(loop.place), form: loop.kind },
  end: { path: place.source, from: place.fromLine, to: place.toLine },
  hops: items.listByRole("hop").map(createHop),
  endCalls: items.listByRole("endCall").map(createEndCall),
});

const listWaysOfTheEnrichment = ({ items }) => items.listByRole("loop").flatMap(loop => loop.items.listByRole("endMethod").map(endMethod => createWay(loop, endMethod)));

const standsInTheEndMethod = ({ path, line }, end) => path === end.path && end.from <= line && line <= end.to;

const createKeyOfTheEndMethod = ({ end }) => `${end.path}:${end.from}`;

const createKeyOfTheCall = (path, { line, col }) => `${path}:${formatCallPlaceKey(line, col)}`;

const compareByCallPlace = (left, right) => left.line - right.line || left.col - right.col;

const compareByHopsThenPlace = (left, right) => left.hops.length - right.hops.length || compareByPathAndLine(left.loop, right.loop);

const keepOneOfEachKey = (values, createKey) => [...new Map(values.toReversed().map(value => [createKey(value), value])).values()].toReversed();

// Of the ways from 1 loop over 1 last call, the shortest one stands for all, and the first of 2 with the same length.
function joinTheWaysOfTheLastCall(ways) {
  const waysOfEachLoop = Map.groupBy(ways, ({ loop }) => formatPlaceKey(loop));
  return [...waysOfEachLoop.values()].map(waysOfTheLoop => waysOfTheLoop.reduce((shortest, way) => (way.hops.length < shortest.hops.length ? way : shortest))).sort(compareByHopsThenPlace);
}

function joinTheWaysOfTheEndMethod(ways) {
  const [{ end }] = ways;
  const waysOfEachLastCall = Map.groupBy(ways, ({ hops }) => formatPlaceKey(hops.at(-1)));
  const calls = keepOneOfEachKey(ways.flatMap(({ endCalls }) => endCalls), call => createKeyOfTheCall(end.path, call)).sort(compareByCallPlace);
  const reachingCalls = [...waysOfEachLastCall.values()]
    .map(waysOfTheCall => ({ lastHop: waysOfTheCall[0].hops.at(-1), loops: joinTheWaysOfTheLastCall(waysOfTheCall) }))
    .sort((left, right) => compareByPathAndLine(left.lastHop, right.lastHop));
  return { end, calls, reachingCalls };
}

// The loops through the methods that the filter of the run keeps, joined for each end method. The line of the loop around a call is read before the join, because only there each loop stands with its own calls.
export class LoopsOfTheMethods {
  #waysByEndMethod;
  #loopLineByCallMap;

  constructor(enrichments, keepsTheMethod) {
    const ways = enrichments.listEnrichments(LOOPS_THROUGH_THE_METHOD).filter(({ target }) => keepsTheMethod(target.ids[0])).flatMap(listWaysOfTheEnrichment);
    this.#waysByEndMethod = [...Map.groupBy(ways, createKeyOfTheEndMethod).values()];
    const waysInsideTheEndMethod = ways.filter(({ loop, hops, end }) => loop.path === end.path && hops.every(hop => standsInTheEndMethod(hop, end)));
    this.#loopLineByCallMap = new Map(waysInsideTheEndMethod.flatMap(({ loop, end, endCalls }) => endCalls.map(call => [createKeyOfTheCall(end.path, call), loop.line])));
  }

  listLoopsByTheEndMethod() {
    return this.#waysByEndMethod.map(joinTheWaysOfTheEndMethod);
  }

  findLoopLineOfTheCall = ({ path, ...call }) => this.#loopLineByCallMap.get(createKeyOfTheCall(path, call));
}
