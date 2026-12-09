import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { createArgumentCountField, collectCallGraphFacts } = await import(path.join(scripts, "code/graph/relations/Reference.mjs"));

test("should save the loop, the single call, the end and the outside names of a call read in a loop over passengers", () => {
  // given
  const call = { argumentCount: 1, loop: { head: 14, form: "for", extra: "dropped" }, once: true, end: true, outsideNames: ["PassengerRepository"] };

  // when
  const saved = { ...createArgumentCountField(call), ...collectCallGraphFacts(call) };

  // then
  assert.deepEqual(saved, { argumentCount: 1, loop: { head: 14, form: "for" }, once: true, end: true, outsideNames: ["PassengerRepository"] });
});

test("should leave out every call field that holds nothing when createBoardingPass is called plainly", () => {
  // given
  const call = { argumentCount: null, loop: null, once: false, end: false, outsideNames: null };

  // when
  const saved = { ...createArgumentCountField(call), ...collectCallGraphFacts(call) };

  // then
  assert.deepEqual(saved, {});
});

test("should keep an argument count of zero when getPassengersWithCheckIn takes no arguments", () => {
  // given
  const call = { argumentCount: 0 };

  // when
  const saved = createArgumentCountField(call);

  // then
  assert.deepEqual(saved, { argumentCount: 0 });
});
