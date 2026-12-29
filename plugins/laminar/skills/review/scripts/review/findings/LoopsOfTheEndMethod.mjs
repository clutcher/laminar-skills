import { LOOPS_THROUGH_THE_METHOD } from "../../enrichments/declarations/LoopsThroughTheMethod.mjs";
import { ReportedCode } from "./JudgedCode.mjs";
import { createFileAndLineKey } from "./names/PlaceKeys.mjs";

const createKeyOf = ({ place }) => createFileAndLineKey(place.source, place.fromLine);

const listLoopsAndTheirEnds = code => code.listItemsOfEachAbstraction(LOOPS_THROUGH_THE_METHOD).flatMap(items => items.listByRole("loop"))
  .flatMap(loop => loop.items.listByRole("endMethod").map(endMethod => ({ loop, endMethod })));

function readKeyOfTheEndMethod({ judgeCall, abstractionsFile }) {
  const { places: [place] } = abstractionsFile.findAbstractionOrDecision(judgeCall.target.aboutId);
  return createKeyOf({ place });
}

function readChangedCall(loop, hops, changedNames) {
  return loop.items.findByRole("direction").value === "up" ? hops.find(({ name }) => changedNames.has(name)) : undefined;
}

function readLoop({ loop, endMethod }, changedNames) {
  const hops = endMethod.items.listByRole("hop");
  return { place: loop.place, direction: loop.items.findByRole("direction").value, changedCallPlace: readChangedCall(loop, hops, changedNames)?.place, hops, reachingCallKey: createKeyOf(hops.at(-1)) };
}

function keepTheShortestWays(loops) {
  const loopByKeyMap = new Map();
  for (const loop of loops) {
    const key = `${loop.reachingCallKey}|${createKeyOf(loop)}`;
    const known = loopByKeyMap.get(key);
    if (known === undefined || loop.hops.length < known.hops.length) loopByKeyMap.set(key, loop);
  }
  return [...loopByKeyMap.values()];
}

// What the judge of the loops was asked about: the end method, and the loops of the changed methods that reach it, 1 time for each call that reaches it.
export function readEndMethodOfTheLoops(code) {
  const everyReached = listLoopsAndTheirEnds(code);
  const endKey = readKeyOfTheEndMethod(code);
  const reached = everyReached.filter(({ endMethod }) => createKeyOf(endMethod) === endKey);
  const changedNames = new Set(code.abstractions.map(({ id }) => new ReportedCode([id], code).shownName));
  const [first] = reached;
  return {
    name: first?.endMethod.name,
    loops: keepTheShortestWays(reached.map(each => readLoop(each, changedNames))),
    files: [...new Set(reached.flatMap(({ loop, endMethod }) => [loop, endMethod, ...endMethod.items.listByRole("hop"), ...endMethod.items.listByRole("endCall")]).map(({ place }) => place.source))],
  };
}
