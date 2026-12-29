import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";

const { readBlock } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "readers/ReaderRegistry.mjs"));

const readPlantUml = lines => readBlock({ formWord: "plantuml", lines: ["@startuml", ...lines, "@enduml"], firstLine: 1 });

const readMermaid = lines => readBlock({ formWord: "mermaid", lines: ["sequenceDiagram", ...lines], firstLine: 1 });

const listCalls = ({ relations }) => relations.map(({ text }) => text.text);

const listAnswers = ({ returnMessages = [] }) => returnMessages.map(({ text }) => text.text);

test("should read a dashed arrow of PlantUML as a call inside the loop when no call waits for it", () => {
  // when
  const { relations } = readPlantUml(["participant Job", "participant Mail", "loop each customer", "Job --> Mail : send the letter", "end"]);

  // then
  assert.deepEqual(relations.map(({ relation, text, around }) => [relation, text.text, around]), [["calls", "send the letter", [{ word: "loop", text: "each customer" }]]]);
});

test("should read a dashed arrow of Mermaid as a call when no call waits for it", () => {
  // when
  const reading = readMermaid(["Job--)Mail: send the letter", "Job-->>Mail: send the bill"]);

  // then
  assert.deepEqual(listCalls(reading), ["send the letter", "send the bill"]);
  assert.deepEqual(listAnswers(reading), []);
});

test("should read a dashed arrow as an answer when it goes back along an open call", () => {
  // when
  const reading = readPlantUml(["participant Job", "Job -> Shop : ask", "Shop -> Stock : count", "Stock --> Shop : 3", "Job <-- Shop : in stock"]);

  // then
  assert.deepEqual(listCalls(reading), ["ask", "count"]);
  assert.deepEqual(listAnswers(reading), ["3", "in stock"]);
});

test("should read a dashed arrow as a call when the call before it has its answer", () => {
  // when
  const reading = readMermaid(["Shop->>Job: start", "Job-->>Shop: started", "loop each parcel", "Job-->>Shop: tell the state", "end"]);

  // then
  assert.deepEqual(listCalls(reading), ["start", "tell the state"]);
  assert.deepEqual(listAnswers(reading), ["started"]);
});

test("should read the answer of each branch when only the first branch holds the call", () => {
  // when
  const reading = readMermaid(["alt card accepted", "Shop->>Bank: charge", "Bank-->>Shop: paid", "else bank is late", "Bank-->>Shop: not paid", "end"]);

  // then
  assert.deepEqual(listAnswers(reading), ["paid", "not paid"]);
});

test("should read an answer after a branch when the branch may not run", () => {
  // when
  const reading = readMermaid(["Shop->>Bank: charge", "opt card is blocked", "Bank-->>Shop: refused", "end", "Bank-->>Shop: paid"]);

  // then
  assert.deepEqual(listAnswers(reading), ["refused", "paid"]);
});

test("should take the word return as the answer of the latest call", () => {
  // when
  const reading = readPlantUml(["participant Job", "Job -> Mail ++ : send", "return done", "Mail --> Job : report the bounce"]);

  // then
  assert.deepEqual(listCalls(reading), ["send", "report the bounce"]);
});
