import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { runReviewCommand } from "./answered-review-fixture.mjs";
import { readPlannedReview } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";
import { readSliceSection } from "./slices-of-the-judges.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const { OPEN_CONSTRUCTS } = await import(path.join(scripts, "enrichments/declarations/OpenConstructs.mjs"));
const { SLICE } = await import(path.join(scripts, "enrichments/declarations/Slice.mjs"));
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

const review = async (step, runFolder, targetWords = []) => {
  const { exitCode, errorLines } = await runReviewCommand([step, "--run", runFolder, ...targetWords], SCRATCH);
  assert.equal(exitCode, 0, errorLines.join("\n"));
};

const extractedFareChange = async () => {
  const { repository } = scratchChange(BASE, CHANGE);
  const runFolder = path.join(fs.mkdtempSync(path.join(SCRATCH, "run-")), "run");
  await review("extract", runFolder, ["--repo", repository, "--range", "main...change"]);
  return runFolder;
};

const FILES_OF_THE_PLAN = ["abstractions.json", "enrichments.json", "run-facts.json"];

const readFilesOfThePlan = runFolder => FILES_OF_THE_PLAN.map(file => fs.readFileSync(path.join(runFolder, file), "utf8"));

test("should leave the walk results out of the marks of the change extract writes for the changed fare method, and write no file of prepare", async () => {
  // given
  const runFolder = await extractedFareChange();

  // when
  const graph = JSON.parse(fs.readFileSync(path.join(runFolder, "code-graph.json"), "utf8"));

  // then
  const fareFor = graph.extractedReview.abstractions.find(extractedAbstraction => extractedAbstraction.scale === "METHOD" && extractedAbstraction.name === "fareFor");
  assert.deepEqual(WALK_FIELDS.filter(field => field in fareFor), []);
  assert.deepEqual(WALK_RELATIONS.filter(field => field in graph || field in graph.extractedReview), []);
  assert.equal(fs.existsSync(path.join(runFolder, "abstractions.json")), false);
  assert.equal(fs.existsSync(path.join(runFolder, "enrichments.json")), false);
});

test("should add the walk results of the changed fare method to the enrichments when plan walks the code graph", async () => {
  // given
  const runFolder = await extractedFareChange();

  // when
  await review("plan", runFolder);

  // then
  const planned = readPlannedReview(runFolder);
  const { target } = planned.findJudgedAbstraction("FareCalculator#fareFor");
  assert.ok(planned.enrichments.findEnrichment(SLICE, target));
  assert.ok(planned.enrichments.findEnrichment(OPEN_CONSTRUCTS, target));
  assert.ok(readSliceSection(planned.findJudgeCall("judge-simplicity-method", "FareCalculator#fareFor").text, "ownLines").includes("7:         if (passengerAge < 12) {"));
});

test("should write the same files when plan runs a second time on the fare change", async () => {
  // given
  const runFolder = await extractedFareChange();
  await review("plan", runFolder);
  const firstFiles = readFilesOfThePlan(runFolder);

  // when
  await review("plan", runFolder);

  // then
  assert.deepEqual(readFilesOfThePlan(runFolder), firstFiles);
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
