import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { declaresAnUpperSnakeValueIn } = await import(path.join(scripts, "code/index.mjs"));

test("should read an assigned tax rate constant as a declared upper snake value", () => {
  // given
  const code = "  STANDARD_TAX_RATE: Decimal = Decimal(\"0.21\")";

  // when
  const declares = declaresAnUpperSnakeValueIn(code, "STANDARD_TAX_RATE");

  // then
  assert.equal(declares, true);
});

test("should read an enum entry that opens a line as a declared upper snake value", () => {
  // given
  const code = "    EXPRESS_DELIVERY(2, \"express\"),";

  // when
  const declares = declaresAnUpperSnakeValueIn(code, "EXPRESS_DELIVERY");

  // then
  assert.equal(declares, true);
});

test("should not read a comparison with a constant as its declaration", () => {
  // given
  const code = "if (attempts == MAX_RETRIES) return;";

  // when
  const declares = declaresAnUpperSnakeValueIn(code, "MAX_RETRIES");

  // then
  assert.equal(declares, false);
});

test("should read a local total of an order as a declaration of the name", async () => {
  // given
  const { buildAnyValueDeclarationPattern } = await import(path.join(scripts, "code/index.mjs"));
  const line = "    final BigDecimal orderTotal = lines.stream().map(Line::amount).reduce(ZERO, BigDecimal::add);";

  // when
  const declares = buildAnyValueDeclarationPattern("orderTotal").test(line);

  // then
  assert.equal(declares, true);
});
