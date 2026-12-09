import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { scratchChange, removeScratchRepositories, scripts } from "./scratch-change.mjs";

const { computePrepareFingerprint } = await import(path.join(scripts, "review/prepare/PrepareFingerprint.mjs"));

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

const FINGERPRINT_OF_ANOTHER_PREPARE = "0123456789ab";

const NO_FINGERPRINT = "";

test.after(() => removeScratchRepositories());

const readJson = filePath => JSON.parse(fs.readFileSync(filePath, "utf8"));

const runReview = (runFolder, ...args) => spawnSync("node", [path.join(scripts, "runReview.mjs"), ...args, "--run", runFolder], { encoding: "utf8" });

const prepareTheFerryChange = () => {
  const { repository } = scratchChange({ "README.md": ["# Ferry"] }, FERRY_CHANGE);
  const runFolder = createTemporaryFolder("laminar-another-prepare-");
  runReview(runFolder, "extract", "--repo", repository, "--range", "main...change");
  runReview(runFolder, "prepare");
  return runFolder;
};

const writeReturnsFile = (runFolder, name, prepareFingerprint) => {
  const returnsFile = path.join(runFolder, "returns", name);
  const fingerprintField = prepareFingerprint ? { prepareFingerprint } : {};
  fs.writeFileSync(returnsFile, JSON.stringify({ findings: [], covered: [], notRun: [], ...fingerprintField }));
  return returnsFile;
};

const mergeReturnsFiles = (runFolder, returnsFiles) => runReview(runFolder, "merge", "--findings", returnsFiles.join(","));

const readThePreparedFingerprint = runFolder => readJson(path.join(runFolder, "prepare-return.json")).prepareFingerprint;

test("should merge the judge returns when they carry the fingerprint of the prepare of the run folder", () => {
  // given
  const runFolder = prepareTheFerryChange();
  const returnsFile = writeReturnsFile(runFolder, "possible-findings.json", readThePreparedFingerprint(runFolder));

  // when
  const merged = mergeReturnsFiles(runFolder, [returnsFile]);

  // then
  assert.equal(merged.status, 0, merged.stderr);
  assert.equal(readThePreparedFingerprint(runFolder), computePrepareFingerprint(readJson(path.join(runFolder, "prepare.json")).codeUnderReview));
  assert.doesNotMatch(merged.stdout, /taken unchecked/);
  assert.equal("returnsFilesTakenUnchecked" in readJson(path.join(runFolder, "merge.json")).counts, false);
});

test("should stop before it writes merge.json and name both prepares when the judge returns carry the fingerprint of another prepare", () => {
  // given
  const runFolder = prepareTheFerryChange();
  const returnsFile = writeReturnsFile(runFolder, "possible-findings.json", FINGERPRINT_OF_ANOTHER_PREPARE);

  // when
  const merged = mergeReturnsFiles(runFolder, [returnsFile]);

  // then
  assert.equal(merged.status, 2);
  assert.match(merged.stderr, new RegExp(`^merge: ${returnsFile} holds judge returns planned from the prepare ${FINGERPRINT_OF_ANOTHER_PREPARE}, but prepare.json of .+ is the prepare ${readThePreparedFingerprint(runFolder)};`, "m"));
  assert.equal(fs.existsSync(path.join(runFolder, "merge.json")), false);
});

test("should merge the judge returns and count the file taken unchecked when the judge returns carry no prepare fingerprint", () => {
  // given
  const runFolder = prepareTheFerryChange();
  const returnsFile = writeReturnsFile(runFolder, "possible-findings.json", NO_FINGERPRINT);

  // when
  const merged = mergeReturnsFiles(runFolder, [returnsFile]);

  // then
  assert.equal(merged.status, 0, merged.stderr);
  assert.match(merged.stdout, /, 1 judge returns file\(s\) with no prepare fingerprint taken unchecked, written to merge\.json/);
  assert.equal(readJson(path.join(runFolder, "merge.json")).counts.returnsFilesTakenUnchecked, 1);
});

test("should stop and name the file of the wave planned from another prepare when only 1 of 2 wave files carries another fingerprint", () => {
  // given
  const runFolder = prepareTheFerryChange();
  const firstWaveFile = writeReturnsFile(runFolder, "possible-findings-1.json", readThePreparedFingerprint(runFolder));
  const secondWaveFile = writeReturnsFile(runFolder, "possible-findings-2.json", FINGERPRINT_OF_ANOTHER_PREPARE);

  // when
  const merged = mergeReturnsFiles(runFolder, [firstWaveFile, secondWaveFile]);

  // then
  assert.equal(merged.status, 2);
  assert.match(merged.stderr, new RegExp(`^merge: ${secondWaveFile} holds judge returns planned from the prepare ${FINGERPRINT_OF_ANOTHER_PREPARE},`, "m"));
  assert.equal(fs.existsSync(path.join(runFolder, "merge.json")), false);
});
