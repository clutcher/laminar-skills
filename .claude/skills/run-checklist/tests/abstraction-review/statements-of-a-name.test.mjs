import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { MARKS_OF_A_HEADING, createAbstraction, createAbstractionsFile, createPlace, createStatedText, withTheEnrichments } from "./abstractionsFixture.mjs";
import { ASK_SCRIPTS_FOLDER } from "./planFixture.mjs";
import { createTextOnTheHeading } from "../../../../../plugins/laminar/skills/review/scripts/enrichments/declarations/TextOnTheHeading.mjs";

const { listAbstractionFields } = await import("./handBuiltFilesFixture.mjs");

const KILN_ID = "design:/kiln";

const createLimit = (text, columnName, line = 8) => ({ ...createStatedText(text, createPlace(line)), cell: { columnName } });

const createKiln = overrides => createAbstraction({ id: KILN_ID, name: "Kiln", ...overrides });

const createRuleInside = (enclosingAbstractionId, decision) =>
  createAbstraction({ id: `${enclosingAbstractionId}/rule`, name: decision.text, decision, namePlace: decision.place, places: [decision.place], enclosingAbstractionId });

const createHeading = (id, line, overrides) =>
  createAbstraction({ id, ...MARKS_OF_A_HEADING, name: id, namePlace: createPlace(line, line, id), places: [createPlace(line, line, id)], ...overrides });

const listStatementTexts = (abstractions, id, ...enrichments) =>
  listAbstractionFields(withTheEnrichments(createAbstractionsFile(abstractions), ...enrichments), id).statements.map(statement => statement.text);

test("should state each limit of a thing after its texts with the name of its column", () => {
  // given
  const kiln = createKiln({ visiblePart: createStatedText("bakes the clay", createPlace(8)), limits: [createLimit("1200 degrees", "Heat"), createLimit("9 hours", "Time")] });

  // when
  const texts = listStatementTexts([kiln], KILN_ID);

  // then
  assert.deepEqual(texts, ["bakes the clay", "Heat: 1200 degrees", "Time: 9 hours"]);
});

test("should state the same limit of 2 columns twice", () => {
  // given
  const kiln = createKiln({ limits: [createLimit("9 hours", "Heating"), createLimit("9 hours", "Cooling")] });

  // when
  const texts = listStatementTexts([kiln], KILN_ID);

  // then
  assert.deepEqual(texts, ["Heating: 9 hours", "Cooling: 9 hours"]);
});

test("should state a limit once when a rule inside the thing holds the same cell", () => {
  // given
  const limit = createLimit("9 hours", "Time");
  const rule = createRuleInside(KILN_ID, limit);
  const kiln = createKiln({ limits: [limit], innerAbstractionIds: [rule.id] });

  // when
  const texts = listStatementTexts([kiln, rule], KILN_ID);

  // then
  assert.deepEqual(texts, ["Time: 9 hours"]);
});

test("should state for a heading only the rule that stands in its own section", () => {
  // given
  const createRuleOfTheSection = (text, line, section) => ({ ...createRuleInside("document:/firing", createStatedText(text, createPlace(line, line, section))), id: `document:/firing/${line}` });
  const rules = [createRuleOfTheSection("A pot dries for 2 days.", 22, "document:/firing"), createRuleOfTheSection("A glaze needs 2 coats.", 42, "document:/glazing")];
  const firing = createHeading("document:/firing", 20, { innerAbstractionIds: rules.map(rule => rule.id) });
  const glazing = createHeading("document:/glazing", 40);

  // when
  const texts = listStatementTexts([firing, glazing, ...rules], "document:/firing", createTextOnTheHeading("document:/firing", []), createTextOnTheHeading("document:/glazing", []));

  // then
  assert.deepEqual(texts, ["A pot dries for 2 days."]);
});

test("should state no limit that is only the type of a field and keep the comment beside it", () => {
  // given
  const kiln = createKiln({ internals: createStatedText("set by the potter", createPlace(8)), declaredTypes: [createLimit("heat INT")], limits: [createLimit("CHECK (heat > 0)", undefined, 9)] });

  // when
  const texts = listStatementTexts([kiln], KILN_ID);

  // then
  assert.deepEqual(texts, ["set by the potter", "CHECK (heat > 0)"]);
});

test("should state neither the limit nor the rule of a cell that says nothing of the name", () => {
  // given
  const cell = { ...createLimit("9 hours", "Time"), saysNothingOfTheName: true };
  const rule = createRuleInside(KILN_ID, cell);
  const kiln = createKiln({ visiblePart: createStatedText("bakes the clay", createPlace(8)), limits: [cell], innerAbstractionIds: [rule.id] });

  // when
  const texts = listStatementTexts([kiln, rule], KILN_ID);

  // then
  assert.deepEqual(texts, ["bakes the clay"]);
});
