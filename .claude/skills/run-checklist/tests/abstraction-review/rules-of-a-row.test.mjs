import test from "node:test";
import assert from "node:assert/strict";
import { DOME, STAR_MAP, createRuleAnswers, createStated, readAnswersOfStage2 } from "./skyWatchersFixture.mjs";

const TELESCOPE_TURNS = { ...createStated("the large telescope turns 5 degrees at most", 7), columnName: "Use" };

const DOME_KEY = "dome in line 7";

const listRules = reading => reading.abstractions.filter(each => each.decision !== undefined).map(rule => [rule.decision, rule.enclosingKey]);

const RULE_OF_THE_ROW = Object.freeze(createRuleAnswers([{ number: 3, rule: "states" }]));

const createStatementsOfTheRow = statements => ["EA6-what-is-said-of-each-thing", { statements: statements.map(([thing, says]) => ({ sentence: 3, name: thing.number, says })) }];

test("should keep the rule of the words of a row when another answer only says what the row is for", () => {
  // when
  const reading = readAnswersOfStage2([...RULE_OF_THE_ROW, createStatementsOfTheRow([[DOME, "is for"]])]);

  // then
  assert.deepEqual(listRules(reading), [[TELESCOPE_TURNS, DOME_KEY]]);
  assert.equal(reading.abstractions.find(each => each.key === DOME_KEY).visiblePart, undefined);
});

test("should keep the rule of a row in the row and say its words of the other thing that they are about", () => {
  // when
  const reading = readAnswersOfStage2([...RULE_OF_THE_ROW, createStatementsOfTheRow([[DOME, "is for"], [STAR_MAP, "does"]])]);

  // then
  assert.deepEqual(listRules(reading), [[TELESCOPE_TURNS, DOME_KEY]]);
  assert.deepEqual(reading.abstractions.find(each => each.key === "star map").internals, TELESCOPE_TURNS);
});
