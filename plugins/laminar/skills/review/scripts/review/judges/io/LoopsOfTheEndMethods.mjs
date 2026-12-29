import { LOOPS_THROUGH_THE_METHOD } from "../../../enrichments/declarations/LoopsThroughTheMethod.mjs";
import { compareByPathAndLine } from "../../../code/index.mjs";
import { listNames } from "../messages/ShownLines.mjs";

const UP = "up";

const createPlaceKey = ({ source, fromLine }) => `${source}:${fromLine}`;

const compareByPlace = (left, right) => compareByPathAndLine({ path: left.place.source, line: left.place.fromLine }, { path: right.place.source, line: right.place.fromLine });

const readColumn = endCall => endCall.items.findByRole("column").value;

const compareByLineThenColumn = (left, right) => left.place.fromLine - right.place.fromLine || left.column - right.column;

export const readCall = item => item.items.findByRole("call").name;

const createEndCall = endCall => ({
  place: endCall.place,
  text: endCall.text,
  column: readColumn(endCall),
  call: readCall(endCall),
  callee: endCall.items.findByRole("calledMethod")?.name,
  on: listNames(endCall, "calledOn"),
});

// 1 loop on its way to an end method, as the changed method that it runs through sees it.
function createReachingLoop(judged, loop, hops) {
  const direction = loop.items.findByRole("direction").value;
  const changedCall = direction === UP ? hops.find(({ name }) => name === judged.shownName) : undefined;
  return { direction, changedMethod: judged, changedCall, loop, hops };
}

const compareByDepthThenPlace = (left, right) => left.hops.length - right.hops.length || compareByPlace(left.loop, right.loop);

class ReachingCall {
  #loopByKeyMap = new Map();

  constructor(lastHop) {
    this.hop = lastHop;
    this.place = lastHop.place;
  }

  // The shortest way of a loop is the one that a reader follows, so a longer way of the same loop is left out.
  add(reachingLoop) {
    const key = createPlaceKey(reachingLoop.loop.place);
    const known = this.#loopByKeyMap.get(key);
    if (known === undefined || known.hops.length > reachingLoop.hops.length) this.#loopByKeyMap.set(key, reachingLoop);
  }

  listLoops() {
    return [...this.#loopByKeyMap.values()].sort(compareByDepthThenPlace);
  }
}

// A method whose call leaves the code of the repository, with every loop of the review that reaches it.
class EndMethod {
  #endCallByKeyMap = new Map();
  #reachingCallByKeyMap = new Map();
  #changedMethodIds = new Set();

  constructor({ name, place }, number) {
    this.id = `E${number}`;
    this.name = name;
    this.place = place;
  }

  add(judged, loop, endMethod) {
    const hops = endMethod.items.listByRole("hop");
    const lastHop = hops.at(-1);
    this.#changedMethodIds.add(judged.id);
    for (const endCall of endMethod.items.listByRole("endCall").map(createEndCall)) {
      const key = `${endCall.place.fromLine}:${endCall.column}`;
      if (!this.#endCallByKeyMap.has(key)) this.#endCallByKeyMap.set(key, endCall);
    }
    const key = createPlaceKey(lastHop.place);
    if (!this.#reachingCallByKeyMap.has(key)) this.#reachingCallByKeyMap.set(key, new ReachingCall(lastHop));
    this.#reachingCallByKeyMap.get(key).add(createReachingLoop(judged, loop, hops));
  }

  listChangedMethodIds() {
    return [...this.#changedMethodIds];
  }

  listEndCalls() {
    return [...this.#endCallByKeyMap.values()].sort(compareByLineThenColumn).map((endCall, index) => ({ id: `${this.id}.${index + 1}`, ...endCall }));
  }

  listReachingCalls() {
    return [...this.#reachingCallByKeyMap.values()].sort(compareByPlace);
  }
}

// The end methods that the loops through the given changed methods reach, each with an id in the order in which they are met.
export function listEndMethods(changedMethods) {
  const endMethodByKeyMap = new Map();
  for (const judged of changedMethods) {
    for (const loop of judged.listItems(LOOPS_THROUGH_THE_METHOD, "loop")) {
      for (const reached of loop.items.listByRole("endMethod")) {
        const key = createPlaceKey(reached.place);
        if (!endMethodByKeyMap.has(key)) endMethodByKeyMap.set(key, new EndMethod(reached, endMethodByKeyMap.size + 1));
        endMethodByKeyMap.get(key).add(judged, loop, reached);
      }
    }
  }
  return [...endMethodByKeyMap.values()];
}
