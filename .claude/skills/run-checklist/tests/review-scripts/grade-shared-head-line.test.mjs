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
  "# locker-fees",
  "",
  "## Simplicity",
  "",
  "1. Method `feeFor` in `LockerFees`",
  "   - Prediction Failure",
  "",
].join("\n");

const graded = review => {
  const folder = createTemporaryFolder("laminar-grade-shared-head-line-test-");
  const caseDir = path.join(folder, "locker-fees");
  fs.mkdirSync(caseDir);
  fs.writeFileSync(path.join(caseDir, "expected.md"), EXPECTATION);
  fs.writeFileSync(path.join(folder, "review.md"), review);
  const run = spawnSync(process.execPath, [grader, caseDir, path.join(folder, "review.md")], { encoding: "utf8" });
  fs.rmSync(folder, { recursive: true, force: true });
  return { status: run.status, lines: run.stdout.trim().split("\n") };
};

const reviewWithHeads = (...heads) => ["**Run**", "", "## Simplicity", "", "### Production code", "", ...heads.flatMap(head => [
  head,
  "   - Prediction Failure: The name promises a fee while the method also books the locker.",
  "   - Confidence: High.",
  "",
])].join("\n");

test("should match an expected finding when the run marks its head with the line of a second item of the same name", () => {
  // when
  const result = graded(reviewWithHeads("1. Method `feeFor` in `LockerFees` · line 14", "2. Method `feeFor` in `LockerFees` · line 31"));

  // then
  assert.equal(result.status, 0);
  assert.ok(result.lines.some(line => line.startsWith("PASS  Method feeFor in LockerFees, Prediction Failure")), result.lines.join("\n"));
});

test("should match an expected finding when the run marks its head with a line and as existing code", () => {
  // when
  const result = graded(reviewWithHeads("1. Method `feeFor` in `LockerFees` · line 14 · existing code"));

  // then
  assert.ok(result.lines.some(line => line.startsWith("PASS  Method feeFor in LockerFees, Prediction Failure")), result.lines.join("\n"));
});
