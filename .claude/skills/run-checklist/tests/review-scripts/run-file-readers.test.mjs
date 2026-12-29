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

const FACTS_OF_A_CROSSING = JSON.stringify({ mode: "PATCH", modeReason: "no tree was given", target: "", counts: {}, excluded: [], notParsed: [], dependencies: { identity: "", files: [] }, publicChangeKinds: { kindBase: null, files: [], folders: [] } });

for (const [reason, codeGraph, message] of [
  ["was cut off while it was written", '{"abstractions": [{"id": "Crossing#depart"', "cannot parse FILE as JSON: "],
  ["holds the retired key parent", '{"abstractions":[{"id":"system"},{"id":"crossing","parent":"system"}]}', "FILE holds the retired key parent, as a review of 0.80.2 or earlier writes it; run the review again"],
  ["is missing", undefined, "cannot read FILE: ENOENT"],
]) {
  test(`should stop the plan in 1 line that names the code graph when that file ${reason}`, () => {
    // given
    const folder = runFolderHolding({ "run-facts.json": FACTS_OF_A_CROSSING, ...(codeGraph === undefined ? {} : { "code-graph.json": codeGraph }) });

    // when
    const planned = stepRun("plan", folder);

    // then
    assert.equal(planned.status, 1, planned.stdout);
    assert.equal(planned.stderr.trim().split("\n").length, 1, planned.stderr);
    assert.ok(planned.stderr.includes(message.replace("FILE", path.join(folder, "code-graph.json"))), planned.stderr);
    assert.equal(fs.existsSync(path.join(folder, "abstractions.json")), false);
  });
}

for (const command of ["plan", "next", "results"]) {
  test(`should stop the ${command} and ask for a new review when an earlier version wrote the run folder`, () => {
    // given
    const folder = runFolderHolding({ "review-abstractions.json": '{"abstractions":[]}', "prepare.json": '{"mode":"PATCH","codeUnderReview":[]}' });

    // when
    const finished = stepRun(command, folder);

    // then
    assert.equal(finished.status, 1, finished.stdout);
    assert.match(finished.stderr, /an earlier version of the plugin laminar started.*start the review again with a new run folder/);
    assert.deepEqual(fs.readdirSync(folder).sort(), ["prepare.json", "review-abstractions.json"]);
  });
}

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
  const folder = runFolderHolding({ "prepare.json": '{"mode":"PATCH","target":""}' });

  // when
  const prepared = readJsonFile(path.join(folder, "prepare.json"));

  // then
  assert.deepEqual(prepared, { mode: "PATCH", target: "" });
});
