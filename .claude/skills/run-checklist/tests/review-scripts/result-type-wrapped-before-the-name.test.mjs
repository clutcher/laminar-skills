import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts, fileReadingOf } from "./scratch-change.mjs";

const { buildCallGraph } = await import(path.join(scripts, "code/extract/calls/CallGraphBuilder.mjs"));
const { readDeclarations } = await import(path.join(scripts, "code/extract/walk/SourceWalk.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));
const { SourceText } = await import(path.join(scripts, "code/inputs/source/SourceText.mjs"));

const TIDE_TABLE_JAVA = "harbour/src/main/java/com/example/tides/TideTable.java";

const TIDE_TABLE_LINES = [
  "package com.example.tides;",
  "",
  "public class TideTable {",
  "    private static",
  "    Map<Harbour, List<TideReading>> groupByHarbour(List<TideReading> readings) {",
  "        return readings.stream().collect(Collectors.groupingBy(TideReading::harbour));",
  "    }",
  "",
  "    private static Map<Harbour,",
  "            List<TideReading>> keepHighWaters(List<TideReading> readings) {",
  "        return groupByHarbour(readings);",
  "    }",
  "",
  "    public Map<Harbour, List<TideReading>>",
  "            findLowWaters(",
  "            List<TideReading> readings) {",
  "        return keepHighWaters(readings);",
  "    }",
  "",
  "    public void publish(List<TideReading> readings) {",
  "        notices.post(findLowWaters(readings));",
  "    }",
  "}",
];

const tagsOf = (filePath, lines) => fileReadingOf(filePath, lines).tags.map(tag => `${tag.line} ${tag.scale} ${tag.scope || "-"} ${tag.name}`);

const callGraphOf = (filePath, lines) => buildCallGraph("jvm", [{ path: filePath, lines, declarations: readDeclarations(SourceText.createForFile(filePath, lines, findDriver(filePath))) }]);

test("should read a Java method as a declaration when its name stands on the line after its modifiers or after a result type that wraps over lines", () => {
  // given
  const lines = TIDE_TABLE_LINES;

  // when
  const tags = tagsOf(TIDE_TABLE_JAVA, lines);

  // then
  assert.deepEqual(tags, [
    "3 CLASS - TideTable",
    "5 METHOD TideTable groupByHarbour",
    "10 METHOD TideTable keepHighWaters",
    "15 METHOD TideTable findLowWaters",
    "20 METHOD TideTable publish",
  ]);
});

test("should keep the modifiers written before a wrapped result type in the head of the method, so a private method reads as private", () => {
  // given
  const lines = TIDE_TABLE_LINES;

  // when
  const heads = fileReadingOf(TIDE_TABLE_JAVA, lines).tags.filter(tag => tag.scale === "METHOD").map(tag => `${tag.indent} ${tag.text}`);

  // then
  assert.deepEqual(heads, [
    "4     private static Map<Harbour, List<TideReading>> groupByHarbour(List<TideReading> readings) {",
    "4     private static Map<Harbour, List<TideReading>> keepHighWaters(List<TideReading> readings) {",
    "4     public Map<Harbour, List<TideReading>> findLowWaters(",
    "4     public void publish(List<TideReading> readings) {",
  ]);
});

test("should read the whole result type of a Java method whose result type wraps before its name", () => {
  // given
  const lines = TIDE_TABLE_LINES;

  // when
  const graph = callGraphOf(TIDE_TABLE_JAVA, lines);

  // then
  assert.deepEqual(graph.methods.map(method => `${method.name} ${(method.returns || []).join(" ")}`), [
    "groupByHarbour Map<Harbour, List<TideReading>>",
    "keepHighWaters Map<Harbour, List<TideReading>>",
    "findLowWaters Map<Harbour, List<TideReading>>",
    "publish ",
  ]);
});

test("should read no declaration in a statement whose call stands on the line after a return or an assignment", () => {
  // given
  const lines = [
    "public class TideTable {",
    "    public Tide next(Harbour harbour) {",
    "        Tide tide =",
    "            forecast(harbour);",
    "        return",
    "            tide.after(clock.now());",
    "    }",
    "}",
  ];

  // when
  const tags = tagsOf(TIDE_TABLE_JAVA, lines);

  // then
  assert.deepEqual(tags, ["1 CLASS - TideTable", "2 METHOD TideTable next"]);
});
