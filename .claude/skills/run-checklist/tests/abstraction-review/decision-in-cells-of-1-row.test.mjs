import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstraction, createAbstractionsFile, createPlace } from "./abstractionsFixture.mjs";
import { ASK_SCRIPTS_FOLDER, readShippedChecks } from "./planFixture.mjs";

const { listAbstractionFields } = await import("./handBuiltFilesFixture.mjs");

const DECISION_IN_SEVERAL_PLACES = (await readShippedChecks()).find(check => check.id === "IM/decisionInSeveralPlaces");

const PRICE_TODAY_ID = "design:/bike-repair/price-today";

const OTHER_PRICE_ID = "design:/bike-repair/other-price";

const ROW_OF_THE_PRICE = 14;

const createDecision = (id, text, line, columnName) => createAbstraction({ id, name: id, namePlace: createPlace(line), places: [createPlace(line)], decision: { text, place: createPlace(line), cell: { columnName } } });

const CONTRADICTION = Object.freeze({
  whereElseItIsDecided: { samePoint: [1] },
  repeatsOrContradicts: { settles: "the price of a repair", holdsFor: "each repair", places: [{ place: 1, settles: "the price of a repair", holdsFor: "each repair", verdict: "contradicts" }] },
  whatItTells: { tells: "rule" },
  whetherBothCanHold: { places: [{ place: 1, moment: "when a repair is paid", canBothHold: false }] },
});

function decideOnThePrices(columnOfThePrice, lineOfTheOtherPrice, columnOfTheOtherPrice) {
  const abstractionsFile = createAbstractionsFile([
    createDecision(PRICE_TODAY_ID, "A repair costs 20 euros.", ROW_OF_THE_PRICE, columnOfThePrice),
    createDecision(OTHER_PRICE_ID, "A repair costs 25 euros.", lineOfTheOtherPrice, columnOfTheOtherPrice),
  ]);
  return DECISION_IN_SEVERAL_PLACES.decide(CONTRADICTION, listAbstractionFields(abstractionsFile, PRICE_TODAY_ID), () => undefined);
}

test("should pass when 2 cells of 1 table row give different answers", () => {
  // when
  const decision = decideOnThePrices("Today", ROW_OF_THE_PRICE, "Plan");

  // then
  assert.equal(decision, undefined);
});

for (const [condition, columnOfThePrice, lineOfTheOtherPrice, columnOfTheOtherPrice] of [
  ["the cells stand in 2 rows", "Today", ROW_OF_THE_PRICE + 1, "Plan"],
  ["1 cell holds both sentences", "Today", ROW_OF_THE_PRICE, "Today"],
  ["both sentences stand on 1 line outside a table", undefined, ROW_OF_THE_PRICE, undefined],
]) {
  test(`should find the contradiction when ${condition}`, () => {
    // when
    const decision = decideOnThePrices(columnOfThePrice, lineOfTheOtherPrice, columnOfTheOtherPrice);

    // then
    assert.deepEqual(decision.cites, { decision: [1], otherDecisions: [1] });
  });
}
