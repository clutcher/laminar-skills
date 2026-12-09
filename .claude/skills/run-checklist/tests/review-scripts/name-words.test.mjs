import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { splitNameWords } = await import(path.join(scripts, "code/inputs/source/names/NameWords.mjs"));

test("should split a camel case booking name into its lower case words", () => {
  // given
  const name = "maxSeatsPerSailing";

  // when
  const words = splitNameWords(name);

  // then
  assert.deepEqual(words, ["max", "seats", "per", "sailing"]);
});

test("should keep an acronym and an upper snake constant as whole words", () => {
  // given
  const acronym = "HTTPRetryLimit";
  const constant = "MAX_RETRY_ATTEMPTS";

  // when
  const acronymWords = splitNameWords(acronym);
  const constantWords = splitNameWords(constant);

  // then
  assert.deepEqual(acronymWords, ["http", "retry", "limit"]);
  assert.deepEqual(constantWords, ["max", "retry", "attempts"]);
});

test("should give no words when there is no name", () => {
  // given
  const missing = undefined;

  // when
  const words = splitNameWords(missing);

  // then
  assert.deepEqual(words, []);
});
