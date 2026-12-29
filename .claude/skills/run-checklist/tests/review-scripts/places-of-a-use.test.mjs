import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { mapToUses, OCCURRENCE_KINDS } = await import(path.join(scripts, "review/prepare/abstractions/walks/decisions/SameDecisionWalk.mjs"));

test("should keep the module of a decision out of a use when both come from 1 found place", () => {
  // given
  const foundPlace = { path: "locker/src/parcels.mjs", line: 4, text: "return chooseFee(weight);" };
  const [use] = mapToUses([{ key: "chooseFee", kind: OCCURRENCE_KINDS.IDENTIFIER, places: [foundPlace] }]);

  // when
  foundPlace.moduleRoot = "locker";

  // then
  assert.deepEqual(use.places, [{ path: "locker/src/parcels.mjs", line: 4, text: "return chooseFee(weight);" }]);
});
