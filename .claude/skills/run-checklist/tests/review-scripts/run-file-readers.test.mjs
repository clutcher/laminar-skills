import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { scripts } from "./scratch-change.mjs";

const { readJsonFile, readJsonFileIfPresent } = await import(path.join(scripts, "files/jsonFile.mjs"));
const { RunFileStop } = await import(path.join(scripts, "files/runFile.mjs"));

const REVIEW_SCRIPT = path.join(scripts, "runReview.mjs");

const folders = [];

test.after(() => {
  for (const folder of folders) fs.rmSync(folder, { recursive: true, force: true });
});

const runFolderHolding = files => {
  const folder = createTemporaryFolder("laminar-run-file-");
  folders.push(folder);
  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(folder, name)), { recursive: true });
    fs.writeFileSync(path.join(folder, name), text);
  }
  return folder;
};

const stepRun = (step, folder, ...more) => spawnSync(process.execPath, [REVIEW_SCRIPT, step, "--run", folder, ...more], { encoding: "utf8" });

const A_CUT_TREE = "{\"mode\": \"PATCH\", \"abstractions\": [{\"reference\": \"Crossing#depart\"";

const A_PREPARED_CROSSING = JSON.stringify({ mode: "PATCH", target: "", counts: {}, codeUnderReview: [] });

const NO_FINDINGS = JSON.stringify({ findings: [], notRun: [] });

test("should stop the merge and name the file of prepare when that file was cut off while it was written", () => {
  // given
  const folder = runFolderHolding({ "review-abstractions.json": A_CUT_TREE, "prepare.json": A_PREPARED_CROSSING, "returns/possible-findings.json": NO_FINDINGS });

  // when
  const merged = stepRun("merge", folder, "--findings", path.join(folder, "returns/possible-findings.json"));

  // then
  assert.equal(merged.status, 2);
  assert.match(merged.stderr, new RegExp(`^merge: cannot parse ${path.join(folder, "review-abstractions.json")} as JSON: `));
  assert.equal(fs.existsSync(path.join(folder, "merge.json")), false);
});

test("should stop the prepare and name the graph file when the extract step wrote no graph", () => {
  // given
  const folder = runFolderHolding({});

  // when
  const prepared = stepRun("prepare", folder);

  // then
  assert.equal(prepared.status, 2);
  assert.match(prepared.stderr, new RegExp(`^prepare: cannot read ${path.join(folder, "code-graph.json")}: ENOENT`));
});

test("should stop the render and name the merge file when the run was never merged", () => {
  // given
  const folder = runFolderHolding({ "review-abstractions.json": "{}", "prepare.json": A_PREPARED_CROSSING, "returns/verdicts.json": JSON.stringify({ verifierVerdict: "", verdicts: [] }) });

  // when
  const rendered = stepRun("render", folder, "--verdicts", path.join(folder, "returns/verdicts.json"));

  // then
  assert.equal(rendered.status, 2);
  assert.match(rendered.stderr, new RegExp(`^render: cannot read ${path.join(folder, "merge.json")}: ENOENT`));
  assert.equal(fs.existsSync(path.join(folder, "review.md")), false);
});

test("should stop the merge and name the findings file when the return of the judges is not JSON", () => {
  // given
  const folder = runFolderHolding({ "review-abstractions.json": "{}", "prepare.json": A_PREPARED_CROSSING, "returns/possible-findings.json": "the judges returned nothing" });

  // when
  const merged = stepRun("merge", folder, "--findings", path.join(folder, "returns/possible-findings.json"));

  // then
  assert.equal(merged.status, 2);
  assert.match(merged.stderr, new RegExp(`^merge: cannot parse ${path.join(folder, "returns/possible-findings.json")} as JSON: `));
});

test("should give the fallback for a run file that is absent and stop on one that is present and broken", () => {
  // given
  const folder = runFolderHolding({ "cost-plan.json": "{\"calls\": " });

  // when
  const absent = readJsonFileIfPresent(path.join(folder, "cost-plan-full.json"), null);
  const readingTheBrokenFile = () => readJsonFileIfPresent(path.join(folder, "cost-plan.json"), null);

  // then
  assert.equal(absent, null);
  assert.throws(readingTheBrokenFile, error => error instanceof RunFileStop && error.message.includes("cost-plan.json"));
});

test("should read a whole run file as the value it holds", () => {
  // given
  const folder = runFolderHolding({ "prepare.json": A_PREPARED_CROSSING });

  // when
  const prepared = readJsonFile(path.join(folder, "prepare.json"));

  // then
  assert.deepEqual(prepared, { mode: "PATCH", target: "", counts: {}, codeUnderReview: [] });
});
