import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { removeScratchRepositories, scratchChange, scripts, WalkedExtract } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));

const patchFolders = [];

test.after(() => {
  removeScratchRepositories();
  for (const folder of patchFolders) fs.rmSync(folder, { recursive: true, force: true });
});

const BERTH_REQUEST = "marina/src/main/kotlin/com/example/marina/berths/BerthRequest.kt";

const marinaBuildScript = springBootVersion => [
  "plugins {",
  `    id("org.springframework.boot") version "${springBootVersion}"`,
  "    kotlin(\"jvm\") version \"2.0.21\"",
  "}",
  "",
  "dependencies {",
  "    implementation(\"org.springframework.boot:spring-boot-starter-web\")",
  "}",
];

const berthRequest = fields => [
  "package com.example.marina.berths",
  "",
  `data class BerthRequest(${fields})`,
];

const MARINA_BASE = {
  "settings.gradle.kts": ["rootProject.name = \"harbour\"", "include(\"marina\")"],
  "marina/build.gradle.kts": marinaBuildScript("3.3.4"),
  [BERTH_REQUEST]: berthRequest("val boatName: String"),
};

const MARINA_CHANGE = {
  "marina/build.gradle.kts": marinaBuildScript("3.3.5"),
  [BERTH_REQUEST]: berthRequest("val boatName: String, val lengthInMetres: Int"),
};

const extractTheRange = repository => new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));

const extractThePatch = diff => {
  const patchFolder = createTemporaryFolder("laminar-build-scripts-");
  patchFolders.push(patchFolder);
  const patchFile = path.join(patchFolder, "change.diff");
  fs.writeFileSync(patchFile, diff);
  return new WalkedExtract(ChangeReader.createFromPatch(patchFile, null, []));
};

const pathsOfTheWalkedSources = extract => {
  extract.run();
  return extract.step.walk.listEveryFile().map(file => file.path).sort();
};

test("should leave the unchanged Gradle settings script of the harbour out of the code graph in repository mode", () => {
  // given
  const extract = extractTheRange(scratchChange(MARINA_BASE, MARINA_CHANGE).repository);
  extract.run();

  // when
  const settingsScript = extract.codeGraphOf().findFileClassAt("settings.gradle.kts");

  // then
  assert.equal(settingsScript, null);
});

test("should walk the berth request as source and not the Gradle scripts of the harbour in repository mode", () => {
  // given
  const extract = extractTheRange(scratchChange(MARINA_BASE, MARINA_CHANGE).repository);

  // when
  const walkedSources = pathsOfTheWalkedSources(extract);

  // then
  assert.deepEqual(walkedSources, [BERTH_REQUEST]);
});

test("should walk the berth request as source and not the Gradle script the change edits beside it in patch mode", () => {
  // given
  const extract = extractThePatch(scratchChange(MARINA_BASE, MARINA_CHANGE).diff);

  // when
  const walkedSources = pathsOfTheWalkedSources(extract);

  // then
  assert.deepEqual(walkedSources, [BERTH_REQUEST]);
});
