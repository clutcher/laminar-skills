import { EnrichmentDeclaration } from "../EnrichmentDeclaration.mjs";
import { ANY_NUMBER_OF_TIMES } from "../EnrichmentItems.mjs";

const CALL = Object.freeze({ has: ["name"] });

const HOP = Object.freeze({ has: ["name", "place", "text"], items: { call: CALL } });

export const LOOPS_THAT_REACH_THE_END_METHOD = new EnrichmentDeclaration("loopsThatReachTheEndMethod", {
  endMethod: { has: ["id", "name", "place"] },
  endCall: {
    times: ANY_NUMBER_OF_TIMES,
    has: ["id", "place", "text"],
    items: {
      call: CALL,
      calledOn: { times: ANY_NUMBER_OF_TIMES, mayBeMissing: true, has: ["name"] },
      calledMethod: { mayBeMissing: true, has: ["name"] },
    },
  },
  reachingCall: {
    times: ANY_NUMBER_OF_TIMES,
    has: ["name", "place", "text"],
    items: {
      call: CALL,
      loop: {
        times: ANY_NUMBER_OF_TIMES,
        has: ["kind", "place", "text"],
        items: {
          direction: { has: ["value"] },
          changedMethod: { has: ["name"] },
          changedCall: { mayBeMissing: true, has: ["place"], items: { call: CALL } },
          hop: { ...HOP, times: ANY_NUMBER_OF_TIMES },
        },
      },
    },
  },
});
