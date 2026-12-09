import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { asText, extractedChange, extractedPatch, abstractionsOf, removeScratchRepositories, graphOfFiles, fileReadingOf, scripts } from "./scratch-change.mjs";

const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));
const { buildCallGraph } = await import(path.join(scripts, "code/extract/calls/CallGraphBuilder.mjs"));

test.after(removeScratchRepositories);

const SEED_TRAY_KT = "nursery/src/main/kotlin/com/example/nursery/SeedTray.kt";

const seedTrayBefore = [
  "package com.example.nursery",
  "",
  "class SeedTray(val label: String) {",
  "    fun cellCount(): Int = ROWS * 6",
  "",
  "    companion object {",
  "        val EMPTY = SeedTray(\"empty\")",
  "",
  "        fun forCrop(crop: String): SeedTray = SeedTray(crop)",
  "    }",
  "}",
];

const seedTrayAfter = [
  "package com.example.nursery",
  "",
  "class SeedTray(val label: String) {",
  "    fun cellCount(): Int = ROWS * 6",
  "",
  "    companion object {",
  "        val EMPTY = SeedTray(\"empty\")",
  "        const val ROWS = 4",
  "",
  "        fun forCrop(crop: String): SeedTray = SeedTray(crop)",
  "    }",
  "}",
];

test("should read the members of an unnamed companion object as members of the class around it", () => {
  // given
  const lines = seedTrayAfter;

  // when
  const tags = fileReadingOf(SEED_TRAY_KT, lines).tags.map(tag => `${tag.line} ${tag.scale} ${tag.scope || "-"} ${tag.name}`);

  // then
  assert.deepEqual(tags, [
    "3 CLASS - SeedTray",
    "4 METHOD SeedTray cellCount",
    "6 CLASS SeedTray Companion",
    "10 METHOD SeedTray forCrop",
    "7 VARIABLE SeedTray EMPTY",
    "8 VARIABLE SeedTray ROWS",
  ]);
});

test("should end a one-line function before the companion object below it", () => {
  // given
  const lines = seedTrayAfter;

  // when
  const cellCount = fileReadingOf(SEED_TRAY_KT, lines).tags.find(tag => tag.name === "cellCount");

  // then
  assert.deepEqual(cellCount.span, { from: 4, to: 4 });
});

test("should name a constant added to an unnamed companion object after the class around it, in a branch review and in a patch review", () => {
  // given
  const change = [{ [SEED_TRAY_KT]: seedTrayBefore }, { [SEED_TRAY_KT]: seedTrayAfter }];

  // when
  const inTheBranch = abstractionsOf(extractedChange(...change), SEED_TRAY_KT).map(asText);
  const inThePatch = abstractionsOf(extractedPatch(...change), SEED_TRAY_KT).map(asText);

  // then
  assert.deepEqual(inTheBranch, ["CLASS SeedTray BOUNDARY_CHANGED 3-12", "VARIABLE SeedTray#ROWS CREATED 8-8"]);
  assert.deepEqual(inThePatch, ["CLASS SeedTray BOUNDARY_CHANGED 1-11", "VARIABLE SeedTray#ROWS CREATED 8-8"]);
});

test("should place the members of an unnamed companion object under the class around it in the code graph", () => {
  // given
  const files = { [SEED_TRAY_KT]: seedTrayAfter };

  // when
  const names = graphOfFiles(files).findAbstractionsIn(SEED_TRAY_KT).map(abstraction => `${abstraction.scale.name} ${abstraction.qualifiedName}`);

  // then
  assert.deepEqual(names, [
    "CLASS SeedTray",
    "METHOD SeedTray#cellCount",
    "CLASS SeedTray.Companion",
    "METHOD SeedTray#forCrop",
    "VARIABLE SeedTray#EMPTY",
    "VARIABLE SeedTray#ROWS",
  ]);
});

test("should read the class around an unnamed companion object as the type that holds its named values", () => {
  // given
  const driver = findDriver(SEED_TRAY_KT);

  // when
  const declared = [driver.findValueDeclaredAt(seedTrayAfter, 7, "EMPTY"), driver.findValueDeclaredAt(seedTrayAfter, 8, "ROWS")];

  // then
  assert.deepEqual(declared, [{ enclosingTypeName: "SeedTray" }, { enclosingTypeName: "SeedTray" }]);
});

test("should resolve a call through the class name to a function of its unnamed companion object", () => {
  // given
  const benchKt = "nursery/src/main/kotlin/com/example/nursery/PottingBench.kt";
  const files = [
    { path: SEED_TRAY_KT, lines: seedTrayAfter },
    { path: benchKt, lines: ["package com.example.nursery", "", "class PottingBench {", "    fun fillFor(crop: String): SeedTray {", "        return SeedTray.forCrop(crop)", "    }", "}"] },
  ];

  // when
  const graph = buildCallGraph("jvm", files.map(file => ({ ...file, declarations: fileReadingOf(file.path, file.lines).tags })));
  const fillFor = graph.methods.find(method => method.name === "fillFor");

  // then
  assert.deepEqual(fillFor.calls.flatMap(call => call.targets.map(target => `${graph.methods[target].enclosingTypeName}#${graph.methods[target].name}`)), ["SeedTray#forCrop"]);
});
