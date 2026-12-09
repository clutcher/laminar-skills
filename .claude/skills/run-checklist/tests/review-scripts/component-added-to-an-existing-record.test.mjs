import test from "node:test";
import assert from "node:assert/strict";
import { abstractionsOf, asText, extractedChange, extractedPatch, removeScratchRepositories } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const HIVE_REPORT = "apiary/src/main/java/com/example/apiary/inspection/HiveReport.java";

const hiveReportWith = queenComponents => [
  "package com.example.apiary.inspection;",
  "",
  "public record HiveReport(",
  "    String hiveId,",
  "    Queen queen,",
  "    Integer frameCount",
  ") {",
  "",
  "    public HiveReport withFrameCount(Integer frameCount) {",
  "        return new HiveReport(hiveId, queen, frameCount);",
  "    }",
  "",
  "    public record Queen(",
  ...queenComponents,
  "    ) {}",
  "}",
];

const variablesOf = tree => abstractionsOf(tree, HIVE_REPORT).filter(abstraction => abstraction.scale === "VARIABLE").map(asText);

test("should make a variable of a component the change added to an existing nested record", () => {
  // given
  const base = { [HIVE_REPORT]: hiveReportWith(["        String breed,", "        Integer ageInMonths"]) };
  const change = { [HIVE_REPORT]: hiveReportWith(["        String breed,", "        String markingColour,", "        Integer ageInMonths"]) };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(variablesOf(tree), ["VARIABLE Queen#markingColour CREATED 15-15"]);
});

test("should make a variable of a component the change added to the head of an existing record", () => {
  // given
  const base = { [HIVE_REPORT]: hiveReportWith(["        String breed"]) };
  const change = { [HIVE_REPORT]: hiveReportWith(["        String breed"]).map(line => (line === "    Integer frameCount" ? "    Integer frameCount,\n    Boolean swarming" : line)).flatMap(line => line.split("\n")) };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(variablesOf(tree), ["VARIABLE HiveReport#swarming CREATED 7-7"]);
});

test("should mark a component whose type the change replaced in an existing record as a changed boundary", () => {
  // given
  const base = { [HIVE_REPORT]: hiveReportWith(["        String breed,", "        String ageInMonths"]) };
  const change = { [HIVE_REPORT]: hiveReportWith(["        String breed,", "        Integer ageInMonths"]) };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(variablesOf(tree), ["VARIABLE Queen#ageInMonths BOUNDARY_CHANGED 15-15"]);
});

test("should make a variable of a component added to an existing record when only the patch is read", () => {
  // given
  const base = { [HIVE_REPORT]: hiveReportWith(["        String breed,", "        Integer ageInMonths"]) };
  const change = { [HIVE_REPORT]: hiveReportWith(["        String breed,", "        String markingColour,", "        Integer ageInMonths"]) };

  // when
  const tree = extractedPatch(base, change);

  // then
  assert.deepEqual(variablesOf(tree), ["VARIABLE Queen#markingColour CREATED 15-15"]);
});
