import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { isUpperSnakeName, LanguageDriver } = await import(path.join(scripts, "code/index.mjs"));

test("should treat a constant like the maximum number of retries as an upper snake name", () => {
  // given
  const names = ["MAX_RETRIES", "TAX_RATE_2024", "MaxRetries", "MAX__RETRIES", "max_retries"];

  // when
  const upperSnake = names.filter(isUpperSnakeName);

  // then
  assert.deepEqual(upperSnake, ["MAX_RETRIES", "TAX_RATE_2024"]);
});

test("should read the same upper snake names in a line of code as the whole-name check accepts", () => {
  // given
  const driver = new LanguageDriver(null);
  const code = "if (attempts > MAX_RETRIES) delay = BASE_DELAY_MS * attempts;";

  // when
  const read = driver.findValueReferences(code).map(valueReference => valueReference.name);

  // then
  assert.ok(read.includes("MAX_RETRIES"));
  assert.ok(read.includes("BASE_DELAY_MS"));
  assert.ok(read.every(isUpperSnakeName));
});
