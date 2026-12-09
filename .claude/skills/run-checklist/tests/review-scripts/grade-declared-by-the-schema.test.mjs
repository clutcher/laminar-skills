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
  "# seat-request",
  "",
  "## Design",
  "",
  "1. Class `SeatRequest`",
  "   - Scoped Parameters",
  "   - Declared by the schema: `ferry-api:SeatRequest`",
  "",
].join("\n");

const graded = review => {
  const folder = createTemporaryFolder("laminar-grade-declared-by-the-schema-test-");
  const caseDir = path.join(folder, "seat-request");
  fs.mkdirSync(caseDir);
  fs.writeFileSync(path.join(caseDir, "expected.md"), EXPECTATION);
  fs.writeFileSync(path.join(folder, "review.md"), review);
  const run = spawnSync(process.execPath, [grader, caseDir, path.join(folder, "review.md")], { encoding: "utf8" });
  fs.rmSync(folder, { recursive: true, force: true });
  return { status: run.status, lines: run.stdout.trim().split("\n") };
};

const reviewWithPoints = (...points) => ["**Run**", "", "## Design", "", "### Production code", "", "1. Class `SeatRequest`",
  "   - Prediction Failure / Incomplete Mental Model (Scoped Parameters): SeatRequest carries the cabin class that no seat count reads.",
  ...points, "   - Confidence: Moderate.", ""].join("\n");

test("should pass an expected finding when the run names the schema type that declares its abstraction", () => {
  // when
  const result = graded(reviewWithPoints("   - Declared by the schema: `ferry-api:SeatRequest` · ferry-api/src/main/resources/graphql/sailing.graphqls:10"));

  // then
  assert.equal(result.status, 0);
  assert.ok(result.lines.some(line => line.startsWith("PASS  Class SeatRequest, Scoped Parameters")), result.lines.join("\n"));
});

test("should fail an expected finding when the run names no schema type that declares its abstraction", () => {
  // when
  const result = graded(reviewWithPoints());

  // then
  assert.equal(result.status, 1);
  assert.ok(result.lines.some(line => line.startsWith("FAIL  Class SeatRequest, Scoped Parameters") && line.includes("ferry-api:SeatRequest")), result.lines.join("\n"));
});
