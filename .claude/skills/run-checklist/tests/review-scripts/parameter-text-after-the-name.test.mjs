import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { NO_PARAMETER_TEXT, findParameterTextAfterTheName } = await import(path.join(scripts, "code/index.mjs"));

test("should read the parameters after the method name and not the parentheses of an annotation on the same line", () => {
  // given
  const head = "@GetMapping(\"/orders/{id}\") fun findOrder(id: Long, currency: String): Order {";

  // when
  const parameters = findParameterTextAfterTheName(head, "findOrder");

  // then
  assert.equal(parameters, "id: Long, currency: String");
});

test("should find no parameter text when the parameter list of the head never closes", () => {
  // given
  const head = "public Invoice createInvoice(Customer customer, List<OrderLine> lines,";

  // when
  const parameters = findParameterTextAfterTheName(head, "createInvoice");

  // then
  assert.equal(parameters, NO_PARAMETER_TEXT);
});

test("should find no parameter text when the method is written without parentheses", () => {
  // given
  const head = "def total";

  // when
  const parameters = findParameterTextAfterTheName(head, "total");

  // then
  assert.equal(parameters, NO_PARAMETER_TEXT);
});
