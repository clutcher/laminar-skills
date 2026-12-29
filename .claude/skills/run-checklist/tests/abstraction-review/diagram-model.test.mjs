import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { DiagramModel, ArrowKind } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/diagrams/DiagramModel.mjs"));

const createModel = () => new DiagramModel({ lines: [], firstLine: 1 });

const createText = (text, line = 1) => ({ text, fromLine: line, toLine: line });

const listBoxes = reading => reading.abstractions.map(({ key, name, enclosingKey }) => [key, name.text, enclosingKey]);

test("should name a box by its label and, with no label, by its alias", () => {
  // given
  const model = createModel();
  model.addBox({ alias: createText("cart"), label: createText("Cart service"), reason: "box" });
  model.addBox({ alias: createText("shop"), reason: "box" });

  // when
  const reading = model.createReading();

  // then
  assert.deepEqual(listBoxes(reading), [["cart", "Cart service", undefined], ["shop", "shop", undefined]]);
});

test("should take the whole label as the name with 1 space for each line break mark", () => {
  // given
  const model = createModel();
  model.addBox({ alias: createText("a"), label: createText("Cart service<br/><br/>(Java)"), reason: "box" });
  model.addBox({ alias: createText("b"), label: createText("Order\\nservice"), reason: "box" });

  // when
  const reading = model.createReading();

  // then
  assert.deepEqual(reading.abstractions.map(({ name, visiblePart }) => [name.text, visiblePart]), [["Cart service (Java)", undefined], ["Order service", undefined]]);
});

test("should make a boundary that holds a box an abstraction that encloses it", () => {
  // given
  const model = createModel();
  model.openBoundary({ alias: createText("shop"), label: createText("Cheese shop"), reason: "group" });
  model.addBox({ alias: createText("cart"), reason: "box" });
  model.closeBoundary();

  // when
  const reading = model.createReading();

  // then
  assert.deepEqual(listBoxes(reading), [["shop", "Cheese shop", undefined], ["cart", "cart", "shop"]]);
});

test("should give no abstraction for a boundary that holds no box", () => {
  // given
  const model = createModel();
  model.openBoundary({ alias: createText("shop"), reason: "group" });
  model.closeBoundary();

  // when
  const reading = model.createReading();

  // then
  assert.deepEqual(reading.abstractions, []);
});

test("should give depends to an arrow with no words and leave an arrow with words open", () => {
  // given
  const model = createModel();
  model.addArrow({ from: createText("a"), to: createText("b"), line: { text: "a --> b", number: 1 }, reason: "box" });
  model.addArrow({ from: createText("a", 2), to: createText("b", 2), words: createText("saves", 2), line: { text: "a --> b : saves", number: 2 }, reason: "box" });

  // when
  const reading = model.createReading();

  // then
  assert.deepEqual(reading.relations.map(({ relation, text }) => [relation, text.text]), [["depends", "a --> b"], [undefined, "saves"]]);
});

test("should give calls to a message and leave a message to a data store open", () => {
  // given
  const model = createModel();
  model.addBox({ alias: createText("db"), reason: "box", isDataStore: true });
  for (const to of ["b", "db"]) model.addArrow({ from: createText("a"), to: createText(to), kind: ArrowKind.MESSAGE, line: { text: `a->${to}`, number: 1 }, reason: "box" });

  // when
  const reading = model.createReading();

  // then
  assert.deepEqual(reading.relations.map(({ relation, toKey }) => [relation, toKey]), [["calls", "b"], [undefined, "db"]]);
});

test("should keep the same alias of 2 diagrams as 2 boxes", () => {
  // given
  const models = [createModel(), createModel()];
  for (const model of models) model.addBox({ alias: createText("cart"), reason: "box" });

  // when
  const readings = models.map(model => model.createReading());

  // then
  assert.deepEqual(readings.map(reading => reading.abstractions.length), [1, 1]);
});

test("should keep every box when 2 groups hold each other", () => {
  // given
  const model = createModel();
  for (const [group, inner] of [["orders", ["stock"]], ["stock", ["orders", "lamp"]]]) {
    model.openBoundary({ alias: createText(group), reason: "group" });
    for (const name of inner) model.addBox({ alias: createText(name), reason: "box" });
    model.closeBoundary();
  }

  // when
  const reading = model.createReading();

  // then
  assert.deepEqual(listBoxes(reading), [["orders", "orders", undefined], ["stock", "stock", "orders"], ["lamp", "lamp", "stock"]]);
});

test("should keep every box and list the line as not read when a part is also the whole of its whole", () => {
  // given
  const model = createModel();
  const pairs = [["order", "line"], ["line", "price"], ["price", "order"]];
  for (const [index, [whole, part]] of pairs.entries()) model.addWhole({ whole: createText(whole), part: createText(part), line: { text: `${whole} *-- ${part}`, number: index + 1 }, reason: "box" });

  // when
  const reading = model.createReading();

  // then
  assert.deepEqual(listBoxes(reading), [["order", "order", undefined], ["line", "line", "order"], ["price", "price", "line"]]);
  assert.deepEqual(reading.unread.map(({ fromLine }) => fromLine), [3]);
});
