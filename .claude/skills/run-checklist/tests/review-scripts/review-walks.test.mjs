import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/index.mjs"));

const SCRATCH = createTemporaryFolder("laminar-review-walks-");

test.after(() => {
  removeScratchRepositories();
  fs.rmSync(SCRATCH, { recursive: true, force: true });
});

const FARES = "ferry/src/main/java/com/example/ferry/fares";

const fareCalculator = discountLines => [
  "package com.example.ferry.fares;",
  "",
  "public class FareCalculator {",
  "",
  "    public int fareFor(int crossingMinutes, int passengerAge) {",
  "        int fare = crossingMinutes * 10;",
  ...discountLines,
  "        return fare;",
  "    }",
  "}",
];

const BASE = {
  "ferry/pom.xml": ["<project><artifactId>ferry</artifactId></project>"],
  [`${FARES}/FareCalculator.java`]: fareCalculator([]),
};

const CHANGE = {
  [`${FARES}/FareCalculator.java`]: fareCalculator(["        if (passengerAge < 12) {", "            fare = fare / 2;", "        }"]),
};

const WALK_FIELDS = ["sameDecisionAt", "occurrences", "reachingTests", "ioReach", "slice", "openConstructs"];

const WALK_RELATIONS = ["chainGroups", "parameterRelations", "coreOperations", "entryBoundaries", "boundaryPaths"];

const review = (step, runFolder, targetArguments = []) => spawnSync("node", [path.join(scripts, "runReview.mjs"), step, "--run", runFolder, ...targetArguments],
  { encoding: "utf8", env: { ...process.env, XDG_CACHE_HOME: path.join(SCRATCH, "cache") } });

const treeOf = runFolder => JSON.parse(fs.readFileSync(path.join(runFolder, "review-abstractions.json"), "utf8"));

const methodNamed = (tree, name) => {
  const pending = [...tree.abstractions];
  while (pending.length) {
    const abstraction = pending.shift();
    if (abstraction.name === name) return abstraction;
    pending.push(...abstraction.children);
  }
  return null;
};

const extractedFareChange = () => {
  const { repository } = scratchChange(BASE, CHANGE);
  const runFolder = fs.mkdtempSync(path.join(SCRATCH, "run-"));
  const extracted = review("extract", runFolder, ["--repo", repository, "--range", "main...change"]);
  assert.equal(extracted.status, 0, extracted.stderr);
  return runFolder;
};

test("should leave the walk results out of the marks of the change extract writes for the changed fare method, and write no file of prepare", () => {
  // given
  const runFolder = extractedFareChange();

  // when
  const graph = JSON.parse(fs.readFileSync(path.join(runFolder, "code-graph.json"), "utf8"));

  // then
  const fareFor = graph.extractedReview.abstractions.find(extractedAbstraction => extractedAbstraction.scale === "METHOD" && extractedAbstraction.name === "fareFor");
  assert.deepEqual(WALK_FIELDS.filter(field => field in fareFor), []);
  assert.deepEqual(WALK_RELATIONS.filter(field => field in graph || field in graph.extractedReview), []);
  assert.equal(fs.existsSync(path.join(runFolder, "review-abstractions.json")), false);
});

test("should add the walk results of the changed fare method to the tree when prepare walks the code graph", () => {
  // given
  const runFolder = extractedFareChange();

  // when
  const prepared = review("prepare", runFolder);

  // then
  assert.equal(prepared.status, 0, prepared.stderr);
  const tree = treeOf(runFolder);
  const fareFor = methodNamed(tree, "fareFor");
  assert.deepEqual(WALK_FIELDS.filter(field => !(field in fareFor)), []);
  assert.ok(fareFor.slice.sections.some(section => section.section === "ownLines" && section.lines.includes("7:         if (passengerAge < 12) {")));
  assert.deepEqual(WALK_RELATIONS.filter(field => !(field in tree)), []);
});

test("should write the same tree and the same prepare file when prepare runs a second time on the fare change", () => {
  // given
  const runFolder = extractedFareChange();
  review("prepare", runFolder);
  const firstTree = fs.readFileSync(path.join(runFolder, "review-abstractions.json"), "utf8");
  const firstPrepare = fs.readFileSync(path.join(runFolder, "prepare.json"), "utf8");

  // when
  review("prepare", runFolder);

  // then
  assert.equal(fs.readFileSync(path.join(runFolder, "review-abstractions.json"), "utf8"), firstTree);
  assert.equal(fs.readFileSync(path.join(runFolder, "prepare.json"), "utf8"), firstPrepare);
});

test("should read back the changed fare file with its hunk and its lines from the change it wrote", () => {
  // given
  const { repository } = scratchChange(BASE, CHANGE);
  const change = ChangeReader.createFromRevisions(repository, "main...change", [], []);

  // when
  const readBack = ChangeReader.readBackFrom(JSON.parse(JSON.stringify(change.toJSON())));

  // then
  const [file] = readBack.files;
  assert.equal(readBack.mode, change.mode);
  assert.equal(readBack.target, change.target);
  assert.equal(file.path, `${FARES}/FareCalculator.java`);
  assert.deepEqual(file.hunks[0].numberedAddedLines, change.files[0].hunks[0].numberedAddedLines);
  assert.deepEqual(file.lines, change.files[0].lines);
  assert.equal(readBack.hunkCount, 1);
});
