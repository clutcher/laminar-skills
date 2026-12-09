import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { findDriver } = await import(path.join(scripts, "code/index.mjs"));

const valuesReadIn = (filePath, code) => findDriver(filePath).findValueReferences(code).map(valueReference => valueReference.name);

test("should not read a member after the PHP arrow as a value of its own", () => {
  // given
  const code = "$limit = $cart->Limits;";

  // when
  const values = valuesReadIn("src/Cart.php", code);

  // then
  assert.ok(!values.includes("Limits"));
});

test("should still read a type named after a Java dot qualifier as a value", () => {
  // given
  const code = "var rate = TaxRates.Standard;";

  // when
  const values = valuesReadIn("src/Invoice.java", code);

  // then
  assert.ok(values.includes("Standard"));
});
