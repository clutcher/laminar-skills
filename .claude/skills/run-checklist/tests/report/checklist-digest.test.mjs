import test from "node:test";
import assert from "node:assert/strict";
import { writeChecklistDigest } from "../../scripts/report/ChecklistDigest.mjs";

const RULES_COMMAND = ">>> node check.mjs --all";
const TESTS_COMMAND = ">>> node --test";
const ADVISORY_ITEM = "docs/shop.md:4\tplain-word\t\"just\": cut it";

test("should leave out the passing tests and keep the failing one with its lines when a test fails", () => {
  // given
  const output = [TESTS_COMMAND, "✔ should add an item (1ms)", "✔ should drop an item (1ms)", "✖ should pay the order (2ms)", "  AssertionError: 3 !== 4", "ℹ fail 1", ""].join("\n");

  // when
  const digest = writeChecklistDigest(output, []);

  // then
  assert.equal(digest, [TESTS_COMMAND, "✖ should pay the order (2ms)", "  AssertionError: 3 !== 4", "ℹ fail 1", "2 passed line(s) left out", ""].join("\n"));
});

test("should show an advisory item only when its file changed", () => {
  // given
  const output = [RULES_COMMAND, ADVISORY_ITEM, "README.md:9\tplain-word\t\"thus\": write so", "TOTAL     0 defects, 0 informational, 2 advisory", ""].join("\n");

  // when
  const digest = writeChecklistDigest(output, ["docs/shop.md"]);

  // then
  assert.equal(digest, [RULES_COMMAND, ADVISORY_ITEM, "TOTAL     0 defects, 0 informational, 2 advisory", "1 item(s) that are no defect left out, in files with no change", ""].join("\n"));
});

test("should show every item when the command found a defect", () => {
  // given
  const output = [RULES_COMMAND, ADVISORY_ITEM, "TOTAL     1 defects, 0 informational, 0 advisory", ""].join("\n");

  // when
  const digest = writeChecklistDigest(output, []);

  // then
  assert.equal(digest, output);
});

test("should show every item when the command printed no total", () => {
  // given
  const output = [RULES_COMMAND, ADVISORY_ITEM, "Error: the settings are missing", ""].join("\n");

  // when
  const digest = writeChecklistDigest(output, []);

  // then
  assert.equal(digest, output);
});

test("should keep the summary and the stamp line", () => {
  // given
  const output = [TESTS_COMMAND, "✔ should add an item (1ms)", "", ">>> Summary", "CLEAN      node --test: pass 1, fail 0", "STAMP written", ""].join("\n");

  // when
  const digest = writeChecklistDigest(output, []);

  // then
  assert.match(digest, /1 passed line\(s\) left out\n\n>>> Summary\nCLEAN {6}node --test: pass 1, fail 0\nSTAMP written\n$/);
});
