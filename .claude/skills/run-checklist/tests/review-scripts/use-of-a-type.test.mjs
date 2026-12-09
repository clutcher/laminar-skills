import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { CALL_FORMS, isAUseOfAType, readKindOfAResolvedReference } = await import(path.join(scripts, "code/graph/relations/Reference.mjs"));
const { RELATION_KINDS } = await import(path.join(scripts, "code/graph/relations/Relation.mjs"));

test("should count constructing a boarding pass as a use of its type", () => {
  // given
  const constructing = { kind: RELATION_KINDS.CALLS, name: "BoardingPass", form: CALL_FORMS.NEW };

  // when
  const usesTheType = isAUseOfAType(constructing);
  const resolvedKind = readKindOfAResolvedReference(constructing);

  // then
  assert.equal(usesTheType, true);
  assert.equal(resolvedKind, RELATION_KINDS.USES_TYPE);
});

test("should count naming the passenger type as a use of that type", () => {
  // given
  const naming = { kind: RELATION_KINDS.USES_TYPE, name: "Passenger", form: "" };

  // when
  const usesTheType = isAUseOfAType(naming);

  // then
  assert.equal(usesTheType, true);
});

test("should not count calling getPassengersWithCheckIn as a use of a type", () => {
  // given
  const calling = { kind: RELATION_KINDS.CALLS, name: "getPassengersWithCheckIn", form: CALL_FORMS.DOTTED };

  // when
  const usesTheType = isAUseOfAType(calling);

  // then
  assert.equal(usesTheType, false);
});
