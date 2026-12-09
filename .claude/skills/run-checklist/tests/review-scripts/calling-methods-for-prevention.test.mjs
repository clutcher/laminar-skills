import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { extractedChange, removeScratchRepositories, scripts } from "./scratch-change.mjs";

const { selectSectionsReadByTheChecks } = await import(path.join(scripts, "review/prepare/selection/SectionsByCheck.mjs"));
const { buildScreenBatches } = await import(path.join(scripts, "review/prepare/agents/ScreenBatch.mjs"));

test.after(removeScratchRepositories);

const THE_BASE = { "greenhouse/README.md": ["# Greenhouse"] };
const WATERING_PLANNER = "greenhouse/src/main/java/com/example/greenhouse/watering/WateringPlanner.java";

const wateringPlanner = [
  "package com.example.greenhouse.watering;",
  "",
  "import java.util.List;",
  "import java.util.Map;",
  "",
  "public class WateringPlanner {",
  "",
  "    private final SoilSensorClient sensorClient;",
  "",
  "    public WateringPlanner(SoilSensorClient sensorClient) {",
  "        this.sensorClient = sensorClient;",
  "    }",
  "",
  "    public Map<String, Integer> planWatering(List<String> bedIds) {",
  "        if (bedIds.isEmpty()) {",
  "            return Map.of();",
  "        }",
  "        Map<String, Integer> moistureByBed = readMoisture(bedIds);",
  "        return moistureByBed;",
  "    }",
  "",
  "    private Map<String, Integer> readMoisture(List<String> bedIds) {",
  "        try {",
  "            return sensorClient.moistureOf(bedIds);",
  "        } catch (RuntimeException exception) {",
  "            return logTheMissingReading(bedIds);",
  "        }",
  "    }",
  "",
  "    private Map<String, Integer> logTheMissingReading(List<String> bedIds) {",
  "        System.err.println(\"No soil reading for beds \" + bedIds);",
  "        return Map.of();",
  "    }",
  "}",
];

const abstractionNamed = (tree, name) => tree.listEveryAbstraction().find(abstraction => abstraction.path === WATERING_PLANNER && abstraction.name === name);

const sectionsReadBy = (abstraction, judgeType, ...checkIds) => selectSectionsReadByTheChecks({ judgeType, checks: checkIds.map(id => ({ id })), slice: abstraction.slice }).slice.sections;

const linesOf = (sections, sectionName) => (sections.find(section => section.section === sectionName) || { lines: [] }).lines;

test("should show the planning method that calls the private moisture reading to the prevention judge answering fail fast", () => {
  // given
  const tree = extractedChange(THE_BASE, { [WATERING_PLANNER]: wateringPlanner });

  // when
  const sections = sectionsReadBy(abstractionNamed(tree, "readMoisture"), "judge-correctness-prevention", "CP7");

  // then
  assert.deepEqual(linesOf(sections, "callingMethods"), [
    "Caller in this file of `readMoisture`: `planWatering` · 14-20",
    "14:     public Map<String, Integer> planWatering(List<String> bedIds) {",
    "15:         if (bedIds.isEmpty()) {",
    "16:             return Map.of();",
    "17:         }",
    "18:         Map<String, Integer> moistureByBed = readMoisture(bedIds);",
    "19:         return moistureByBed;",
    "20:     }",
  ]);
});

test("should show the body of the logging method the moisture reading falls back to when the prevention judge answers fail fast", () => {
  // given
  const tree = extractedChange(THE_BASE, { [WATERING_PLANNER]: wateringPlanner });

  // when
  const sections = sectionsReadBy(abstractionNamed(tree, "readMoisture"), "judge-correctness-prevention", "CP7");

  // then
  assert.ok(linesOf(sections, "calledBodies").some(line => line.includes("System.err.println(\"No soil reading for beds \" + bedIds);")));
});

test("should show the planning method to the prevention judge answering remove edge cases", () => {
  // given
  const tree = extractedChange(THE_BASE, { [WATERING_PLANNER]: wateringPlanner });

  // when
  const sections = sectionsReadBy(abstractionNamed(tree, "readMoisture"), "judge-correctness-prevention", "CP4");

  // then
  assert.ok(linesOf(sections, "callingMethods").length > 0);
  assert.ok(linesOf(sections, "calledBodies").length > 0);
});

test("should keep the planning method from the prevention judge answering only exclude illegal states", () => {
  // given
  const tree = extractedChange(THE_BASE, { [WATERING_PLANNER]: wateringPlanner });

  // when
  const sections = sectionsReadBy(abstractionNamed(tree, "readMoisture"), "judge-correctness-prevention", "CP1");

  // then
  assert.deepEqual(linesOf(sections, "callingMethods"), []);
  assert.deepEqual(linesOf(sections, "calledBodies"), []);
});

test("should keep the planning method from the decision judge when no copy of the decision sits in another application", () => {
  // given
  const tree = extractedChange(THE_BASE, { [WATERING_PLANNER]: wateringPlanner });

  // when
  const sections = sectionsReadBy(abstractionNamed(tree, "readMoisture"), "judge-simplicity-decision", "S1");

  // then
  assert.deepEqual(linesOf(sections, "callingMethods"), []);
});

test("should keep the planning method out of the screen batch of the private moisture reading", () => {
  // given
  const tree = extractedChange(THE_BASE, { [WATERING_PLANNER]: wateringPlanner });
  const readMoisture = abstractionNamed(tree, "readMoisture");
  const codeUnderReview = { abstractionId: readMoisture.id, displayName: "WateringPlanner#readMoisture", scale: readMoisture.scale, path: readMoisture.path, checks: [{ id: "CP7", fields: ["recoversFromFailureInPlace"] }], slice: readMoisture.slice };

  // when
  const [batch] = buildScreenBatches([codeUnderReview]);

  // then
  assert.ok(linesOf(readMoisture.slice.sections, "callingMethods").length > 0);
  assert.deepEqual(batch.abstractions[0].slice.map(section => section.section), ["ownLines", "typeHeads", "callersInFile"]);
});
