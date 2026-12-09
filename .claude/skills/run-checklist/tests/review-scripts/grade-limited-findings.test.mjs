import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const grader = path.resolve(here, "../../../../../plugins/laminar/evals/grade.mjs");

const EXPECTATION = [
  "# tide-tables",
  "",
  "## Simplicity",
  "",
  "### Production code",
  "",
  "1. Method `BerthPlan#nextFreeBerth`",
  "   - Incomplete Mental Model",
  "",
  "## Must not appear",
  "",
  "Method `TideTable#highWaterAt` or Class `TideTable`, Incomplete Mental Model, at most 1 at Low confidence, because each application keeps its own tide table",
  "Any other finding, because the case holds 1 repeated decision",
  "",
].join("\n");

const itemOf = (number, kind, name, enclosingName, confidence) => [
  `${number}. ${kind} \`${name}\`${enclosingName ? ` in \`${enclosingName}\`` : ""}`,
  "   - Incomplete Mental Model: The same rule decides the tide in another place.",
  "   - Direction: Give the rule 1 owner.",
  `   - Confidence: ${confidence}`,
  "",
];

const reviewOf = items => ["## Simplicity", "", "### Production code", "", ...items.flat()].join("\n");

const THE_EXPECTED_ITEM = itemOf(1, "Method", "nextFreeBerth", "BerthPlan", "Low. To confirm: whether both ports must agree on a berth.");

const graded = review => {
  const folder = createTemporaryFolder("laminar-grade-limit-test-");
  const caseDir = path.join(folder, "tide-tables");
  fs.mkdirSync(caseDir);
  fs.writeFileSync(path.join(caseDir, "expected.md"), EXPECTATION);
  fs.writeFileSync(path.join(folder, "review.md"), review);
  const run = spawnSync(process.execPath, [grader, caseDir, path.join(folder, "review.md")], { encoding: "utf8" });
  fs.rmSync(folder, { recursive: true, force: true });
  return { status: run.status, lines: run.stdout.trim().split("\n") };
};

const THE_LIMIT_HEAD = "Method TideTable#highWaterAt or Class TideTable, Incomplete Mental Model, at most 1 at low confidence";

test("should pass 1 low finding on the copies when the case allows at most 1 at low confidence", () => {
  // given
  const review = reviewOf([THE_EXPECTED_ITEM, itemOf(2, "Method", "highWaterAt", "TideTable", "Low. To confirm: whether both ports must read the same tide.")]);

  // when
  const result = graded(review);

  // then
  assert.equal(result.status, 0);
  assert.ok(result.lines.includes(`PASS  ${THE_LIMIT_HEAD} — 1 finding(s) raised`));
  assert.ok(result.lines.includes("PASS  Any other finding — none raised"));
});

test("should fail 2 low findings on the copies when the case allows at most 1", () => {
  // given
  const review = reviewOf([
    THE_EXPECTED_ITEM,
    itemOf(2, "Method", "highWaterAt", "TideTable", "Low. To confirm: whether both ports must read the same tide."),
    itemOf(3, "Class", "TideTable", "", "Low. To confirm: whether both ports must keep the same table."),
  ]);

  // when
  const result = graded(review);

  // then
  assert.equal(result.status, 1);
  assert.ok(result.lines.includes(`FAIL  ${THE_LIMIT_HEAD} — 2 finding(s) raised`));
  assert.ok(result.lines.includes("PASS  Any other finding — none raised"));
});

test("should fail 1 moderate finding on the copies when the case allows only low confidence", () => {
  // given
  const review = reviewOf([THE_EXPECTED_ITEM, itemOf(2, "Method", "highWaterAt", "TideTable", "Moderate. To confirm: whether both ports must read the same tide.")]);

  // when
  const result = graded(review);

  // then
  assert.equal(result.status, 1);
  assert.ok(result.lines.includes(`FAIL  ${THE_LIMIT_HEAD} — raised at confidence moderate`));
});
