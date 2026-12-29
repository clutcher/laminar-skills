import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { DOCUMENT_SCRIPTS_FOLDER, createAbstraction, createHeading, createReading, createRelation, createText } from "./joinFixture.mjs";

const { ReadingOrigin, joinThings } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/ThingJoin.mjs"));
const { joinRelations } = await import(path.join(DOCUMENT_SCRIPTS_FOLDER, "join/RelationJoin.mjs"));

const HEADINGS = [createHeading("document:/", "Ski lift", 1)];

const PASS_TABLE = createAbstraction("passes", "passes", 3, { sourceWord: createText("table", 3) });

const GATE_AND_SKIS = [createAbstraction("gate", "Gate service", 6), createAbstraction("skis", "skis", 7, { enclosingKey: "passes" })];

const WRITES_ON_THE_SKIS = createRelation("writes", "gate", "skis", "the Gate service stamps the skis", 8);

const listWrittenNames = readings => {
  const { things } = joinThings(readings, HEADINGS);
  return joinRelations(readings, things, HEADINGS).relations.map(relation => things.find(thing => thing.ref === relation.toRef).name);
};

test("should leave the table unwritten when only a sentence puts the written thing into it", () => {
  // given
  const readings = [createReading(ReadingOrigin.SENTENCE, [PASS_TABLE, ...GATE_AND_SKIS], [WRITES_ON_THE_SKIS])];

  // when
  const writtenNames = listWrittenNames(readings);

  // then
  assert.deepEqual(writtenNames, ["skis"]);
});

test("should write on the table too when a list states the written field", () => {
  // given
  const readings = [
    createReading(ReadingOrigin.SENTENCE, [PASS_TABLE, ...GATE_AND_SKIS], [WRITES_ON_THE_SKIS]),
    createReading(ReadingOrigin.LIST, [createAbstraction("listed", "skis", 4)]),
  ];

  // when
  const writtenNames = listWrittenNames(readings);

  // then
  assert.deepEqual(writtenNames, ["skis", "passes"]);
});
