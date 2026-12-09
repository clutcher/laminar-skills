import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { abstractionsOf, removeScratchRepositories, scratchChange, scripts, WalkedExtract } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));

const patchFolders = [];

test.after(() => {
  removeScratchRepositories();
  for (const folder of patchFolders) fs.rmSync(folder, { recursive: true, force: true });
});

const MARINA_BUILD_SCRIPT = "marina/build.gradle.kts";
const BERTH_REQUEST = "marina/src/main/kotlin/com/example/marina/berths/BerthRequest.kt";
const TIDES_SETUP = "tides/setup.py";
const DOCKS_PROJECT = "docks/mix.exs";
const FERRY_POM = "ferry/pom.xml";

const HARBOUR_BASE = {
  "settings.gradle.kts": ["rootProject.name = \"harbour\"", "include(\"marina\")"],
  [MARINA_BUILD_SCRIPT]: [
    "plugins {",
    "    kotlin(\"jvm\") version \"2.0.21\"",
    "}",
    "",
    "dependencies {",
    "    implementation(\"org.springframework.boot:spring-boot-starter-web:3.3.4\")",
    "}",
  ],
  [BERTH_REQUEST]: ["package com.example.marina.berths", "", "data class BerthRequest(val boatName: String)"],
  [TIDES_SETUP]: ["from setuptools import setup", "", "setup(name=\"tides\", version=\"1.0.0\", packages=[\"tides\"])"],
  "tides/tides/tide_table.py": ["def find_high_tide(readings):", "    return max(readings, key=lambda reading: reading.height)"],
  [DOCKS_PROJECT]: [
    "defmodule Docks.MixProject do",
    "  use Mix.Project",
    "",
    "  def project do",
    "    [app: :docks, version: \"0.1.0\", deps: deps()]",
    "  end",
    "",
    "  defp deps do",
    "    []",
    "  end",
    "end",
  ],
  "docks/lib/docks/slip.ex": ["defmodule Docks.Slip do", "  def free?(slip), do: slip.boat == nil", "end"],
  [FERRY_POM]: ["<project>", "  <artifactId>ferry</artifactId>", "  <version>1.0.0</version>", "</project>"],
  "ferry/src/main/java/com/example/ferry/Crossing.java": ["package com.example.ferry;", "", "public record Crossing(String from, String to) {", "}"],
};

const HARBOUR_CHANGE = {
  [MARINA_BUILD_SCRIPT]: [
    "plugins {",
    "    kotlin(\"jvm\") version \"2.0.21\"",
    "}",
    "",
    "fun versionOf(name: String): String {",
    "    val versions = mapOf(\"spring\" to \"3.3.5\", \"jackson\" to \"2.17.2\")",
    "    return versions[name] ?: error(\"no version for $name\")",
    "}",
    "",
    "dependencies {",
    "    implementation(\"org.springframework.boot:spring-boot-starter-web:${versionOf(\"spring\")}\")",
    "}",
  ],
  [BERTH_REQUEST]: ["package com.example.marina.berths", "", "data class BerthRequest(val boatName: String, val lengthInMetres: Int)"],
  [TIDES_SETUP]: [
    "from setuptools import setup",
    "",
    "",
    "def read_requirements(path):",
    "    with open(path) as requirements:",
    "        return [line.strip() for line in requirements if line.strip()]",
    "",
    "",
    "setup(name=\"tides\", version=\"1.1.0\", packages=[\"tides\"], install_requires=read_requirements(\"requirements.txt\"))",
  ],
  [DOCKS_PROJECT]: [
    "defmodule Docks.MixProject do",
    "  use Mix.Project",
    "",
    "  def project do",
    "    [app: :docks, version: \"0.2.0\", deps: deps()]",
    "  end",
    "",
    "  defp deps do",
    "    [{:jason, \"~> 1.4\"}]",
    "  end",
    "end",
  ],
  [FERRY_POM]: ["<project>", "  <artifactId>ferry</artifactId>", "  <version>1.1.0</version>", "</project>"],
};

const extractTheRange = repository => new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));

const extractThePatch = diff => {
  const patchFolder = createTemporaryFolder("laminar-build-files-");
  patchFolders.push(patchFolder);
  const patchFile = path.join(patchFolder, "change.diff");
  fs.writeFileSync(patchFile, diff);
  return new WalkedExtract(ChangeReader.createFromPatch(patchFile, null, []));
};

const extractTheHarbourRange = () => extractTheRange(scratchChange(HARBOUR_BASE, HARBOUR_CHANGE).repository);

const reviewAbstractionsOf = extract => {
  extract.run();
  return extract.walks.buildReviewAbstractions();
};

const NOT_PARSED_AS_A_BUILD_FILE = filePath => `${filePath}: the file is a build file, so it holds no abstraction`;

test("should give the Gradle build script no abstraction when the change adds a function to it", () => {
  // given
  const extract = extractTheHarbourRange();

  // when
  const tree = extract.run();

  // then
  assert.deepEqual(abstractionsOf(tree, MARINA_BUILD_SCRIPT), []);
});

test("should give the Gradle build script no abstraction in patch mode when the change adds a function to it", () => {
  // given
  const extract = extractThePatch(scratchChange(HARBOUR_BASE, HARBOUR_CHANGE).diff);

  // when
  const tree = extract.run();

  // then
  assert.deepEqual(abstractionsOf(tree, MARINA_BUILD_SCRIPT), []);
});

test("should give the Python setup script and the Mix project file no abstraction when the change adds a function and a dependency", () => {
  // given
  const extract = extractTheHarbourRange();

  // when
  const tree = extract.run();

  // then
  assert.deepEqual([...abstractionsOf(tree, TIDES_SETUP), ...abstractionsOf(tree, DOCKS_PROJECT)], []);
});

test("should still review the berth request the change widens beside the Gradle build script", () => {
  // given
  const extract = extractTheHarbourRange();

  // when
  const tree = extract.run();

  // then
  assert.deepEqual(abstractionsOf(tree, BERTH_REQUEST).map(abstraction => abstraction.displayName).sort(), ["BerthRequest", "BerthRequest#lengthInMetres"]);
});

test("should list every changed build file as left out for being a build file, the Maven file as well as the scripts", () => {
  // given
  const extract = extractTheHarbourRange();

  // when
  const { notParsed } = reviewAbstractionsOf(extract);

  // then
  assert.deepEqual([...notParsed].sort(), [DOCKS_PROJECT, FERRY_POM, MARINA_BUILD_SCRIPT, TIDES_SETUP].map(NOT_PARSED_AS_A_BUILD_FILE).sort());
});

test("should count the changed build files apart from the files no language driver reads", () => {
  // given
  const extract = extractTheHarbourRange();

  // when
  const { counts } = reviewAbstractionsOf(extract);

  // then
  assert.deepEqual({ buildFiles: counts.buildFiles, noLanguageDriver: counts.noLanguageDriver }, { buildFiles: 4, noLanguageDriver: 0 });
});
