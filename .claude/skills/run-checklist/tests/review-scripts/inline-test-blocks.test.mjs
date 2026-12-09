import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { collectInlineTests } = await import(path.join(scripts, "code/extract/abstractions/method/generic/testing/InlineTests.mjs"));

const RUST_TESTS = { testModule: /#\[cfg\(test\)\]/, testFunction: /#\[test\]/, functionName: /fn\s+(\w+)/ };

test("should hold the whole test module of a Rust invoice file as one inline test region", () => {
  // given
  const lines = [
    "pub fn total(lines: &[Line]) -> u64 { lines.iter().map(|line| line.amount).sum() }",
    "#[cfg(test)]",
    "mod tests {",
    "    #[test]",
    "    fn sums_the_lines_of_an_invoice() {",
    "        assert_eq!(total(&[]), 0);",
    "    }",
    "}",
  ];

  // when
  const inline = collectInlineTests(RUST_TESTS, lines);

  // then
  assert.deepEqual(inline.regions, [{ from: 2, to: 8 }]);
  assert.deepEqual(inline.names, ["sums_the_lines_of_an_invoice"]);
});

test("should find no region when the marked item ends as a statement before any block opens", () => {
  // given
  const lines = ["#[cfg(test)]", "use crate::invoice::total;", "pub fn tax() -> u64 { 0 }"];

  // when
  const inline = collectInlineTests(RUST_TESTS, lines);

  // then
  assert.deepEqual(inline.regions, []);
});
