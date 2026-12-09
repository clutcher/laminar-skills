import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { scratchChange, removeScratchRepositories, scripts } from "./scratch-change.mjs";

const A_LITERAL_META_BLOCK = /^export const meta = \{\n  name: "[a-z-]+",\n  description: "[^"]+",\n\}\n/;

const BOOKING = "ferry/src/main/java/org/harbour/ferry/booking";

const FERRY_CHANGE = {
  [`${BOOKING}/FareTable.java`]: [
    "package org.harbour.ferry.booking;",
    "",
    "public class FareTable {",
    "",
    "    public int fareCentsFor(String routeCode) {",
    "        if (routeCode.equals(\"KH-OS-NIGHT\")) {",
    "            return 2400;",
    "        }",
    "        return 1850;",
    "    }",
    "}",
  ],
};

const scratchFolders = [];

test.after(() => {
  removeScratchRepositories();
  for (const folder of scratchFolders) fs.rmSync(folder, { recursive: true, force: true });
});

const preparedAndMergedFerryChange = () => {
  const { repository } = scratchChange({ "README.md": ["# Ferry"] }, FERRY_CHANGE);
  const runFolder = createTemporaryFolder("laminar-workflow-return-");
  scratchFolders.push(runFolder);
  const review = (...args) => execFileSync("node", [path.join(scripts, "runReview.mjs"), ...args, "--run", runFolder], { encoding: "utf8" });
  const possibleFindingsFile = path.join(runFolder, "returns", "possible-findings.json");
  review("extract", "--repo", repository, "--range", "main...change");
  review("prepare");
  fs.writeFileSync(possibleFindingsFile, JSON.stringify({ findings: [], notRun: [] }));
  review("merge", "--findings", possibleFindingsFile);
  return runFolder;
};

const runAsAChildWorkflow = async scriptPath => {
  const source = fs.readFileSync(scriptPath, "utf8");
  const body = source.replace(A_LITERAL_META_BLOCK, "");
  return new Function(`return (async () => { ${body} })()`)();
};

const readJson = filePath => JSON.parse(fs.readFileSync(filePath, "utf8"));

test("should return the prepare return as a child workflow when the prepare command wrote its run folder", async () => {
  // given
  const runFolder = preparedAndMergedFerryChange();
  const scriptPath = path.join(runFolder, "prepare-return.workflow.js");

  // when
  const returned = await runAsAChildWorkflow(scriptPath);

  // then
  assert.match(fs.readFileSync(scriptPath, "utf8"), A_LITERAL_META_BLOCK);
  assert.deepEqual(returned, readJson(path.join(runFolder, "prepare-return.json")));
  assert.equal(returned.step, "prepare");
});

test("should return the merge return as a child workflow when the merge command wrote its run folder", async () => {
  // given
  const runFolder = preparedAndMergedFerryChange();
  const scriptPath = path.join(runFolder, "merge-return.workflow.js");

  // when
  const returned = await runAsAChildWorkflow(scriptPath);

  // then
  assert.match(fs.readFileSync(scriptPath, "utf8"), A_LITERAL_META_BLOCK);
  assert.deepEqual(returned, readJson(path.join(runFolder, "merge-return.json")));
  assert.equal(returned.step, "merge");
});
