import test from "node:test";
import assert from "node:assert/strict";
import { removeScratchRepositories } from "./scratch-change.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { listLinesOfTheWholeSlice, readSliceSection, writeTextForTheChecks } from "./slices-of-the-judges.mjs";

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

const theReview = planTheReviewOfAChange(THE_BASE, { [WATERING_PLANNER]: wateringPlanner });

const readForTheChecks = (judgeType, ...checkIds) => writeTextForTheChecks(theReview, "WateringPlanner#readMoisture", judgeType, checkIds);

test("should show the planning method that calls the private moisture reading to the prevention judge answering fail fast", () => {
  // when
  const text = readForTheChecks("judge-correctness-prevention", "CP7");

  // then
  assert.deepEqual(readSliceSection(text, "callingMethods"), [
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
  // when
  const text = readForTheChecks("judge-correctness-prevention", "CP7");

  // then
  assert.ok(readSliceSection(text, "calledBodies").some(line => line.includes("System.err.println(\"No soil reading for beds \" + bedIds);")));
});

test("should show the planning method to the prevention judge answering remove edge cases", () => {
  // when
  const text = readForTheChecks("judge-correctness-prevention", "CP4");

  // then
  assert.ok(readSliceSection(text, "callingMethods").length > 0);
  assert.ok(readSliceSection(text, "calledBodies").length > 0);
});

test("should keep the planning method from the prevention judge answering only exclude illegal states", () => {
  // when
  const text = readForTheChecks("judge-correctness-prevention", "CP1");

  // then
  assert.deepEqual(readSliceSection(text, "callingMethods"), []);
  assert.deepEqual(readSliceSection(text, "calledBodies"), []);
});

test("should keep the planning method from the decision judge when no copy of the decision sits in another application", () => {
  // when
  const text = readForTheChecks("judge-simplicity-decision", "S1");

  // then
  assert.deepEqual(readSliceSection(text, "callingMethods"), []);
});

test("should keep the planning method out of the screen batch of the private moisture reading", () => {
  // when
  const [batchText] = theReview.listTextsOfTheScreenBatches();

  // then
  const { target } = theReview.findJudgedAbstraction("WateringPlanner#readMoisture");
  const { slice } = JSON.parse(batchText).abstractions.find(({ abstractionId }) => abstractionId === target.ids[0]);
  assert.ok(listLinesOfTheWholeSlice(theReview.findJudgedAbstraction("WateringPlanner#readMoisture"), "callingMethods").length > 0);
  assert.deepEqual(slice.map(({ section }) => section), ["ownLines", "typeHeads", "callersInFile"]);
});
