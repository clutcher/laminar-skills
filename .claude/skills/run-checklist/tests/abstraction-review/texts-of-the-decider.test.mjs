import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createPlace } from "./abstractionsFixture.mjs";
import { ASK_SCRIPTS_FOLDER } from "./planFixture.mjs";

const { createFieldsWithTheDecider } = await import(path.join(ASK_SCRIPTS_FOLDER, "DeciderFields.mjs"));

const TRADE_IN_FORM = "Trade-in form";

const LINE_OF_THE_DECISION = 12;

const ANOTHER_LINE = 30;

const DECISION = "The trade-in form shows the price and takes 40% of it for an old guitar.";

const DECISION_FIELDS = Object.freeze({
  enclosing: {},
  sourceTextOfTheDecision: DECISION,
  placeByTextFieldNameMap: { decision: createPlace(LINE_OF_THE_DECISION) },
});

const createStatement = (text, line) => ({ text, sourceText: text, abstractionId: "trade-in-form", place: createPlace(line) });

const listTextsOfTheTradeInForm = statement =>
  createFieldsWithTheDecider(DECISION_FIELDS, TRADE_IN_FORM, [{ abstractionId: "trade-in-form", name: TRADE_IN_FORM, statements: [statement] }]).textsOfTheDecider.map(({ text }) => text);

test("should show a short statement about the decider when it stands on another line and the decision holds its words", () => {
  // given
  const statement = createStatement("shows the price", ANOTHER_LINE);

  // when
  const texts = listTextsOfTheTradeInForm(statement);

  // then
  assert.deepEqual(texts, ["shows the price"]);
});

for (const [condition, statement] of [
  ["it is a piece of the line of the decision", createStatement("shows the price", LINE_OF_THE_DECISION)],
  ["it states the whole decision on another line", createStatement(DECISION, ANOTHER_LINE)],
]) {
  test(`should leave out a statement about the decider when ${condition}`, () => {
    // when
    const texts = listTextsOfTheTradeInForm(statement);

    // then
    assert.deepEqual(texts, []);
  });
}
