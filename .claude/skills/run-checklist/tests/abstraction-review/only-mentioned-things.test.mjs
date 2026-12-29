import test from "node:test";
import assert from "node:assert/strict";
import { DOME, SKY_WATCHERS_LINES, STAR_MAP, VISITOR, createStated, readAnswersOfStage2 } from "./skyWatchersFixture.mjs";

const VISITOR_IS_ONLY_MENTIONED = Object.freeze({ things: [{ number: 1, part: "described" }, { number: 2, part: "around" }] });

const VISITOR_IS_DESCRIBED = Object.freeze({ things: [{ number: 1, part: "around" }, { number: 2, part: "described" }] });

const VISITOR_READS_THE_STAR_MAP = createStated(SKY_WATCHERS_LINES[2], 3);

const sayOfTheVisitor = says => ({ statements: [{ sentence: 2, name: VISITOR.number, says }] });

const findThing = (reading, name) => reading.abstractions.find(each => each.name.text === name);

test("should keep a thing with no statement as an end of a relation when the text only mentions it", () => {
  // given
  const relations = [{ sentence: 2, from: VISITOR.number, relation: "reads", to: STAR_MAP.number }];

  // when
  const reading = readAnswersOfStage2([
    ["EA6-what-is-said-of-each-thing", sayOfTheVisitor("does")],
    ["EA5-how-things-relate", { relations }],
    ["EA7-which-things-are-described", VISITOR_IS_ONLY_MENTIONED],
  ]);

  // then
  assert.equal(findThing(reading, "visitor").internals, undefined);
  assert.deepEqual(reading.relations.map(relation => [relation.relation, relation.fromKey, relation.toKey]), [["reads", "visitor", "star map"]]);
});

test("should keep the statement of a thing when 1 of 2 text groups describes it", () => {
  // given
  const answers = [["EA6-what-is-said-of-each-thing", sayOfTheVisitor("does")], ["EA7-which-things-are-described", VISITOR_IS_ONLY_MENTIONED]];
  const answersOfTheSecondGroup = [["EA7-which-things-are-described", VISITOR_IS_DESCRIBED]];

  // when
  const reading = readAnswersOfStage2(answers, answersOfTheSecondGroup);

  // then
  assert.deepEqual(findThing(reading, "visitor").internals, VISITOR_READS_THE_STAR_MAP);
});

test("should keep the change of a thing when the text only mentions it", () => {
  // given
  const answers = [["EA6-what-is-said-of-each-thing", sayOfTheVisitor("is new")], ["EA7-which-things-are-described", VISITOR_IS_ONLY_MENTIONED]];

  // when
  const reading = readAnswersOfStage2(answers);

  // then
  const visitor = findThing(reading, "visitor");
  assert.deepEqual([visitor.change, visitor.changeText], ["created", VISITOR_READS_THE_STAR_MAP]);
});
