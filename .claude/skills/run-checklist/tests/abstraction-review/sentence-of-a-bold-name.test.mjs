import test from "node:test";
import assert from "node:assert/strict";
import { findEnclosingIdOf, listStatementsOf, readTheMuseum } from "./museumFixture.mjs";

const HORN_SOUNDS = "The **Fog horn** sounds 3 times when the fog comes in.";

const VISITORS_HEAR_IT = "Visitors hear it in the yard.";

const createLines = sentence => ["# Lighthouse museum", "", "## Signals", "", `${sentence} ${VISITORS_HEAR_IT}`];

const NAMES = [["Fog horn", 5]];

test("should give a bold name its sentence as a statement when the sentence states a rule", () => {
  // when
  const { abstractionsFile } = readTheMuseum(createLines(HORN_SOUNDS), { names: NAMES, ruleTexts: [HORN_SOUNDS] });

  // then
  assert.deepEqual(listStatementsOf(abstractionsFile, "design:/fog-horn"), [HORN_SOUNDS]);
  assert.equal(findEnclosingIdOf(abstractionsFile, "design:/fog-horn"), "document:/signals");
});

test("should leave the sentence of a bold name out of the own text of its heading", () => {
  // when
  const { abstractionsFile } = readTheMuseum(createLines(HORN_SOUNDS), { names: NAMES, ruleTexts: [HORN_SOUNDS] });

  // then
  assert.deepEqual(listStatementsOf(abstractionsFile, "document:/signals"), [VISITORS_HEAR_IT]);
});

test("should keep the sentence of a name that is not bold as own text of its heading", () => {
  // given
  const plainSentence = HORN_SOUNDS.replaceAll("**", "");
  const statements = [{ sentence: plainSentence, name: "Fog horn", says: "does" }];

  // when
  const { abstractionsFile } = readTheMuseum(createLines(plainSentence), { names: NAMES, statements });

  // then
  assert.deepEqual(listStatementsOf(abstractionsFile, "document:/signals"), [plainSentence, VISITORS_HEAR_IT]);
});
