import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { isACodeLineCarryingAMark } = await import(path.join(scripts, "code/inputs/source/lines/LineKinds.mjs"));

const REST_CONTROLLER = /@RestController\b/;
const RUST_TEST_MODULE = /#\[cfg\(test\)\]/;

test("should accept a line of code that carries the controller mark of an order service", () => {
  // given
  const line = "@RestController";

  // when
  const marked = isACodeLineCarryingAMark(line, [REST_CONTROLLER]);

  // then
  assert.equal(marked, true);
});

test("should refuse a mark that stands only inside a slash comment or a hash comment", () => {
  // given
  const slashComment = "// @RestController was moved to the order gateway";
  const hashComment = "# @RestController is not used in this script";

  // when
  const marks = [slashComment, hashComment].map(line => isACodeLineCarryingAMark(line, [REST_CONTROLLER]));

  // then
  assert.deepEqual(marks, [false, false]);
});

test("should read a Rust attribute as code rather than as a hash comment when it carries the test mark", () => {
  // given
  const line = "#[cfg(test)]";

  // when
  const marked = isACodeLineCarryingAMark(line, [RUST_TEST_MODULE]);

  // then
  assert.equal(marked, true);
});

test("should refuse a line of code that carries none of the marks", () => {
  // given
  const line = "public class InvoiceService {";

  // when
  const marked = isACodeLineCarryingAMark(line, [REST_CONTROLLER, RUST_TEST_MODULE]);

  // then
  assert.equal(marked, false);
});

test("should refuse a missing line instead of failing on it", () => {
  // given
  const line = undefined;

  // when
  const marked = isACodeLineCarryingAMark(line, [REST_CONTROLLER]);

  // then
  assert.equal(marked, false);
});
