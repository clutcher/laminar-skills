import { createTemporaryFolder } from "../../../run-checklist/tests/review-scripts/temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const reader = path.resolve(here, "../../scripts/one-shot/read-run-state.mjs");

const runGit = (repository, gitArguments) => {
  const result = spawnSync("git", ["-C", repository, "-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...gitArguments], { encoding: "utf8" });
  assert.equal(result.status, 0, result.stderr);
  return result.stdout.trim();
};

const writeFile = (folder, relativePath, text) => {
  fs.mkdirSync(path.dirname(path.join(folder, relativePath)), { recursive: true });
  fs.writeFileSync(path.join(folder, relativePath), text);
};

const createRunWithTwoGroups = () => {
  const temporaryFolder = createTemporaryFolder("read-run-state-");
  const repository = path.join(temporaryFolder, "repo");
  const results = path.join(temporaryFolder, "results");
  fs.mkdirSync(repository);
  runGit(repository, ["init", "-q"]);
  writeFile(repository, "README.md", "base");
  runGit(repository, ["add", "."]);
  runGit(repository, ["commit", "-q", "-m", "base"]);
  const planCommit = runGit(repository, ["rev-parse", "HEAD"]);
  writeFile(results, "plans/1/plan-commit.txt", planCommit);
  writeFile(results, "plans/1/outcome.json", JSON.stringify({ plan: 1, outcome: "ready" }));
  const groups = [{ group: 1, files: ["src/One.java"] }, { group: 2, files: ["src/Two.java"] }];
  writeFile(results, "plans/1/migration.workflow.js", `export const meta = { name: "migration-return" }\n\nreturn ${JSON.stringify({ repository, groups })}\n`);
  return { repository, results };
};

const writeReviewRun = (folder, { review = true, failed = 0, notVerified = 0 }) => {
  writeFile(folder, "plan.json", "{}");
  if (review) writeFile(folder, "review.md", "done");
  const checkResults = [{ state: "pass" }, ...Array.from({ length: failed }, () => ({ state: "not judged" }))];
  const missingLooks = Array.from({ length: notVerified }, (_, index) => ({ resultId: `finding-${index}`, slot: "verify" }));
  writeFile(folder, "results.json", JSON.stringify({ checkResults, missingLooks }));
};

const readState = ({ results, repository }) => {
  const run = spawnSync(process.execPath, [reader, results, repository], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
  return run.stdout.trimEnd().split("\n");
};

test("should name the first writer group as next when no group has a commit or a file", () => {
  const run = createRunWithTwoGroups();

  const lines = readState(run);

  assert.deepEqual(lines.slice(-2), ["last finished\tplan 1", "next\twriter group 1\tnot started"]);
});

test("should report a cut writer group as call again with its uncommitted files", () => {
  const run = createRunWithTwoGroups();
  writeFile(run.repository, "src/One.java", "half");

  const lines = readState(run);

  assert.equal(lines.at(-1), "next\twriter group 1\tcut: call again with its uncommitted files: src/One.java");
});

test("should count a group as finished where its commit stands and name its self-check as next", () => {
  const run = createRunWithTwoGroups();
  writeFile(run.repository, "src/One.java", "whole");
  runGit(run.repository, ["add", "."]);
  runGit(run.repository, ["commit", "-q", "-m", "group 1"]);

  const lines = readState(run);

  assert.ok(lines.includes("writer group 1\tfinished"));
  assert.equal(lines.at(-1), "next\tself-check group 1\tnot started");
});

test("should name the next group after a finished group with a complete self-check", () => {
  const run = createRunWithTwoGroups();
  writeFile(run.repository, "src/One.java", "whole");
  runGit(run.repository, ["add", "."]);
  runGit(run.repository, ["commit", "-q", "-m", "group 1"]);
  writeReviewRun(path.join(run.results, "plans/1/self-check/group-1"), {});

  const lines = readState(run);

  assert.deepEqual(lines.slice(-2), ["last finished\tself-check group 1", "next\twriter group 2\tnot started"]);
});

test("should count a self-check with checks not judged as cut and not finished", () => {
  const run = createRunWithTwoGroups();
  writeFile(run.repository, "src/One.java", "whole");
  runGit(run.repository, ["add", "."]);
  runGit(run.repository, ["commit", "-q", "-m", "group 1"]);
  writeReviewRun(path.join(run.results, "plans/1/self-check/group-1"), { failed: 4 });

  const lines = readState(run);

  assert.equal(lines.at(-1), "next\tself-check group 1\tcut, 4 check(s) not judged and 0 finding(s) not verified: run plan, next and results again, which keep each saved answer");
});

test("should count a shape run with a plan and no review as planned and name it as next", () => {
  const run = createRunWithTwoGroups();
  writeReviewRun(path.join(run.results, "shape-runs/1"), {});
  writeReviewRun(path.join(run.results, "shape-runs/2"), { review: false });
  fs.rmSync(path.join(run.results, "plans/1/outcome.json"));

  const lines = readState(run);

  assert.deepEqual(lines.slice(-2), ["last finished\tshape run 1", "next\tshape run 2\tplanned and not judged: run next until no stage is open, and then results"]);
});

test("should count a shape run whose second look missed a finding as cut", () => {
  const run = createRunWithTwoGroups();
  writeReviewRun(path.join(run.results, "shape-runs/1"), { notVerified: 2 });

  const lines = readState(run);

  assert.equal(lines.at(-1), "next\tshape run 1\tcut, 0 check(s) not judged and 2 finding(s) not verified: run plan, next and results again, which keep each saved answer");
});

test("should name no step as next when every shape run, group and self-check is finished", () => {
  const run = createRunWithTwoGroups();
  writeReviewRun(path.join(run.results, "shape-runs/1"), {});
  for (const group of [1, 2]) {
    writeFile(run.repository, `src/${group === 1 ? "One" : "Two"}.java`, "whole");
    runGit(run.repository, ["add", "."]);
    runGit(run.repository, ["commit", "-q", "-m", `group ${group}`]);
    writeReviewRun(path.join(run.results, `plans/1/self-check/group-${group}`), {});
  }

  const lines = readState(run);

  assert.deepEqual(lines.slice(-2), ["last finished\tself-check group 2", "next\tnone"]);
});

test("should end with no next step when the plan ended with a question", () => {
  const run = createRunWithTwoGroups();
  writeFile(run.results, "plans/1/outcome.json", JSON.stringify({ plan: 1, outcome: "question" }));

  const lines = readState(run);

  assert.deepEqual(lines.slice(-2), ["last finished\tplan 1", "next\tnone"]);
});
