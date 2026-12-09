import test from "node:test";
import assert from "node:assert/strict";
import { extractedChange, extractedPatch, extractedPatchText, abstractionsOf, removeScratchRepositories, scratchChange } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const STANDARD_CONTEXT = ["-U3"];
const WHOLE_FILE_CONTEXT = ["-U999"];
const FUNCTION_CONTEXT = ["-W"];

const VESSEL_JAVA = "ferry/src/main/java/com/example/harbourferry/fleet/domain/Vessel.java";
const BERTH_PY = "harbour/berths/berth.py";
const TIMETABLE_JAVA = "ferry/src/main/java/com/example/harbourferry/schedule/Timetable.java";
const BOARDING_JAVA = "ferry/src/main/java/com/example/harbourferry/boarding/Boarding.java";
const TIDES_PY = "harbour/tides/tides.py";
const FARES_TS = "ferry-web/src/fares/fares.ts";
const BACKFILL_PY = "scripts/backfill-crossing-times.py";

const vesselJava = ({ approvalField = [], approvalParameter = "", approvalAssignment = [], approvalQuery = [] } = {}) => [
  "package com.example.harbourferry.fleet.domain;",
  "",
  "import java.util.Objects;",
  "public class Vessel {",
  "    private final String name;",
  "    private final int passengerCapacity;",
  "    private final boolean active;",
  ...approvalField,
  "",
  `    public Vessel(String name, int passengerCapacity, boolean active${approvalParameter}) {`,
  "        this.name = name;",
  "        this.passengerCapacity = passengerCapacity;",
  "        this.active = active;",
  ...approvalAssignment,
  "    }",
  "",
  "    public String name() {",
  "        return name;",
  "    }",
  "",
  "    public int passengerCapacity() {",
  "        return passengerCapacity;",
  "    }",
  "",
  "    public boolean isActive() {",
  "        return active;",
  "    }",
  ...approvalQuery,
  "}",
];

const vesselWithHazmatApproval = () => vesselJava({
  approvalField: ["    private final boolean hazmatApproved;"],
  approvalParameter: ", boolean hazmatApproved",
  approvalAssignment: ["        this.hazmatApproved = hazmatApproved;"],
  approvalQuery: [
    "",
    "    public boolean mayCarryHazardousCargo() {",
    "        return active && hazmatApproved;",
    "    }",
  ],
});

const berthPy = ({ depthAttribute = [], depthQuery = [] } = {}) => [
  "from dataclasses import dataclass",
  "",
  "",
  "class Berth:",
  "    def __init__(self, code, length_metres):",
  "        self.code = code",
  "        self.length_metres = length_metres",
  ...depthAttribute,
  "",
  "    def fits(self, vessel_length):",
  "        return vessel_length <= self.length_metres",
  ...depthQuery,
];

const berthWithDepth = () => berthPy({
  depthAttribute: ["        self.depth_metres = 12"],
  depthQuery: [
    "",
    "    def is_deep_water(self):",
    "        return self.depth_metres >= 10",
  ],
});

const timetableJava = ({ extraImport = [], departureRule = "return hour >= 6;", newQuery = [] } = {}) => [
  "package com.example.harbourferry.schedule;",
  "",
  "import java.time.LocalTime;",
  ...extraImport,
  "",
  "public class Timetable {",
  "    private final LocalTime firstSailing;",
  "",
  "    public Timetable(LocalTime firstSailing) {",
  "        this.firstSailing = firstSailing;",
  "    }",
  "",
  "    public boolean departsAt(int hour) {",
  `        ${departureRule}`,
  "    }",
  "",
  "    public LocalTime firstSailing() {",
  "        return firstSailing;",
  "    }",
  "",
  "    public String harbourName() {",
  "        return \"North Quay\";",
  "    }",
  ...newQuery,
  "}",
];

const timetableWithLateSailings = () => timetableJava({
  extraImport: ["import java.time.Duration;"],
  departureRule: "return hour >= 6 && hour <= 23;",
  newQuery: [
    "",
    "    public Duration serviceDay() {",
    "        return Duration.ofHours(17);",
    "    }",
  ],
});

const everyAbstractionOf = (tree, filePath) => abstractionsOf(tree, filePath).map(abstraction => `${abstraction.scale} ${abstraction.displayName} ${abstraction.changeKind}`);

const withoutHunkHeaderText = diff => diff.replace(/^(@@ [^@]+ @@).*$/gm, "$1");

test("should give the class and its new method the same change kinds when the patch shows the whole file as one hunk", () => {
  // given
  const base = { [VESSEL_JAVA]: vesselJava() };
  const change = { [VESSEL_JAVA]: vesselWithHazmatApproval() };

  // when
  const standard = extractedPatch(base, change, STANDARD_CONTEXT);
  const wholeFile = extractedPatch(base, change, WHOLE_FILE_CONTEXT);

  // then
  assert.deepEqual(everyAbstractionOf(standard, VESSEL_JAVA), [
    "CLASS Vessel BOUNDARY_CHANGED",
    "VARIABLE Vessel#hazmatApproved CREATED",
    "METHOD Vessel#Vessel BOUNDARY_CHANGED",
    "METHOD Vessel#mayCarryHazardousCargo CREATED",
  ]);
  assert.deepEqual(everyAbstractionOf(wholeFile, VESSEL_JAVA), everyAbstractionOf(standard, VESSEL_JAVA));
});

test("should give the class the same change kind when the hunk starts above the class head, as a function-context patch does", () => {
  // given
  const base = { [VESSEL_JAVA]: vesselJava() };
  const change = { [VESSEL_JAVA]: vesselWithHazmatApproval() };

  // when
  const standard = extractedPatch(base, change, STANDARD_CONTEXT);
  const functionContext = extractedPatch(base, change, FUNCTION_CONTEXT);

  // then
  assert.deepEqual(everyAbstractionOf(functionContext, VESSEL_JAVA), everyAbstractionOf(standard, VESSEL_JAVA));
});

test("should keep the class boundary change a new public method makes when a hunk header names no declaration", () => {
  // given
  const { diff } = scratchChange({ [VESSEL_JAVA]: vesselJava() }, { [VESSEL_JAVA]: vesselWithHazmatApproval() });

  // when
  const tree = extractedPatchText(withoutHunkHeaderText(diff));

  // then
  assert.deepEqual(everyAbstractionOf(tree, VESSEL_JAVA), [
    "CLASS Vessel BOUNDARY_CHANGED",
    "METHOD Vessel#Vessel BOUNDARY_CHANGED",
    "METHOD Vessel#mayCarryHazardousCargo CREATED",
  ]);
});

test("should keep the method whose body changed when one whole-file hunk also changes an import and adds a method", () => {
  // given
  const base = { [TIMETABLE_JAVA]: timetableJava() };
  const change = { [TIMETABLE_JAVA]: timetableWithLateSailings() };

  // when
  const standard = extractedPatch(base, change, STANDARD_CONTEXT);
  const wholeFile = extractedPatch(base, change, WHOLE_FILE_CONTEXT);

  // then
  assert.deepEqual(everyAbstractionOf(standard, TIMETABLE_JAVA), [
    "CLASS Timetable BOUNDARY_CHANGED",
    "METHOD Timetable#serviceDay CREATED",
    "METHOD Timetable#departsAt INTERNALS_CHANGED",
  ]);
  assert.deepEqual(everyAbstractionOf(wholeFile, TIMETABLE_JAVA), everyAbstractionOf(standard, TIMETABLE_JAVA));
});

test("should give a python class and its new method the same change kinds when the patch shows the whole file as one hunk", () => {
  // given
  const base = { [BERTH_PY]: berthPy() };
  const change = { [BERTH_PY]: berthWithDepth() };

  // when
  const standard = extractedPatch(base, change, STANDARD_CONTEXT);
  const wholeFile = extractedPatch(base, change, WHOLE_FILE_CONTEXT);

  // then
  assert.deepEqual(everyAbstractionOf(wholeFile, BERTH_PY), everyAbstractionOf(standard, BERTH_PY));
});

const boardingJava = ({ fieldAbove = [], queryAbove = [], admissionRule = ["        return passengers <= capacity;"] } = {}) => [
  "package com.example.harbourferry.boarding;",
  "",
  "public class Boarding {",
  "    private final int capacity;",
  ...fieldAbove,
  "",
  "    public Boarding(int capacity) {",
  "        this.capacity = capacity;",
  "    }",
  "",
  ...queryAbove,
  "    public boolean admits(int passengers) {",
  ...admissionRule,
  "    }",
  "",
  "    public int capacity() {",
  "        return capacity;",
  "    }",
  "}",
];

const isFullQuery = [
  "    public boolean isFull(int passengers) {",
  "        return passengers >= capacity;",
  "    }",
  "",
];

const tidesPy = ({ functionAbove = [], highWaterRule = "return level >= 4.2" } = {}) => [
  "def depth_at(chart_depth, level):",
  "    return chart_depth + level",
  "",
  "",
  ...functionAbove,
  "def is_high_water(level):",
  `    ${highWaterRule}`,
  "",
  "",
  "def is_low_water(level):",
  "    return level <= 0.8",
];

const faresTs = ({ functionAbove = [], childRule = "return adultFare / 2;" } = {}) => [
  "export function adultFare(distanceKm: number): number {",
  "  return 3 + distanceKm * 0.4;",
  "}",
  "",
  ...functionAbove,
  "export function childFare(adultFare: number): number {",
  `  ${childRule}`,
  "}",
  "",
  "export function seniorFare(adultFare: number): number {",
  "  return adultFare * 0.7;",
  "}",
];

const everyItemOf = (tree, filePath) => abstractionsOf(tree, filePath).map(abstraction => `${abstraction.scale} ${abstraction.displayName} ${abstraction.changeKind}`);

test("should keep the method whose body changed when a new method above it shares its hunk", () => {
  // given
  const base = { [BOARDING_JAVA]: boardingJava() };
  const change = { [BOARDING_JAVA]: boardingJava({ queryAbove: isFullQuery, admissionRule: ["        return passengers > 0 && passengers <= capacity;"] }) };

  // when
  const patch = extractedPatch(base, change, STANDARD_CONTEXT);
  const repository = extractedChange(base, change);

  // then
  assert.deepEqual(everyItemOf(patch, BOARDING_JAVA), [
    "CLASS Boarding BOUNDARY_CHANGED",
    "METHOD Boarding#isFull CREATED",
    "METHOD Boarding#admits INTERNALS_CHANGED",
  ]);
  assert.deepEqual(everyItemOf(repository, BOARDING_JAVA), everyItemOf(patch, BOARDING_JAVA));
});

test("should keep the method whose body changed when a new field above it shares its hunk", () => {
  // given
  const base = { [BOARDING_JAVA]: boardingJava() };
  const change = { [BOARDING_JAVA]: boardingJava({ fieldAbove: ["    private final int crewSeats = 4;"], admissionRule: ["        return passengers <= capacity - crewSeats;"] }) };

  // when
  const patch = extractedPatch(base, change, STANDARD_CONTEXT);
  const repository = extractedChange(base, change);

  // then
  assert.deepEqual(everyItemOf(patch, BOARDING_JAVA), [
    "CLASS Boarding BOUNDARY_CHANGED",
    "VARIABLE Boarding#crewSeats CREATED",
    "METHOD Boarding#admits INTERNALS_CHANGED",
  ]);
  assert.deepEqual(everyItemOf(repository, BOARDING_JAVA), everyItemOf(patch, BOARDING_JAVA));
});

test("should keep the method that only lost a line when a new method above it shares its hunk", () => {
  // given
  const base = { [BOARDING_JAVA]: boardingJava({ admissionRule: ["        int onBoard = passengers;", "        return passengers <= capacity;"] }) };
  const change = { [BOARDING_JAVA]: boardingJava({ queryAbove: isFullQuery }) };

  // when
  const patch = extractedPatch(base, change, STANDARD_CONTEXT);
  const repository = extractedChange(base, change);

  // then
  assert.deepEqual(everyItemOf(patch, BOARDING_JAVA), [
    "CLASS Boarding BOUNDARY_CHANGED",
    "METHOD Boarding#isFull CREATED",
    "METHOD Boarding#admits INTERNALS_CHANGED",
  ]);
  assert.deepEqual(everyItemOf(repository, BOARDING_JAVA), everyItemOf(patch, BOARDING_JAVA));
});

test("should keep the method whose body changed when a method removed above it shares its hunk", () => {
  // given
  const base = { [BOARDING_JAVA]: boardingJava({ queryAbove: isFullQuery }) };
  const change = { [BOARDING_JAVA]: boardingJava({ admissionRule: ["        return passengers > 0 && passengers <= capacity;"] }) };

  // when
  const patch = extractedPatch(base, change, STANDARD_CONTEXT);
  const repository = extractedChange(base, change);

  // then
  assert.deepEqual(everyItemOf(patch, BOARDING_JAVA), [
    "CLASS Boarding BOUNDARY_CHANGED",
    "METHOD Boarding#admits INTERNALS_CHANGED",
  ]);
  assert.deepEqual(everyItemOf(repository, BOARDING_JAVA), everyItemOf(patch, BOARDING_JAVA));
});

test("should keep the python function whose body changed when a new function above it shares its hunk", () => {
  // given
  const base = { [TIDES_PY]: tidesPy() };
  const change = { [TIDES_PY]: tidesPy({
    functionAbove: ["def is_slack_water(level, previous_level):", "    return abs(level - previous_level) < 0.05", "", ""],
    highWaterRule: "return level >= 4.5",
  }) };

  // when
  const patch = extractedPatch(base, change, STANDARD_CONTEXT);
  const repository = extractedChange(base, change);

  // then
  assert.deepEqual(everyItemOf(patch, TIDES_PY), [
    "CLASS tides BOUNDARY_CHANGED",
    "METHOD tides#is_slack_water CREATED",
    "METHOD tides#is_high_water INTERNALS_CHANGED",
  ]);
  assert.deepEqual(everyItemOf(repository, TIDES_PY), everyItemOf(patch, TIDES_PY));
});

test("should keep the typescript function whose body changed when a new function above it shares its hunk", () => {
  // given
  const base = { [FARES_TS]: faresTs() };
  const change = { [FARES_TS]: faresTs({
    functionAbove: ["export function infantFare(): number {", "  return 0;", "}", ""],
    childRule: "return Math.round(adultFare / 2);",
  }) };

  // when
  const patch = extractedPatch(base, change, STANDARD_CONTEXT);
  const repository = extractedChange(base, change);

  // then
  assert.deepEqual(everyItemOf(patch, FARES_TS), [
    "CLASS fares BOUNDARY_CHANGED",
    "METHOD fares#infantFare CREATED",
    "METHOD fares#childFare INTERNALS_CHANGED",
  ]);
  assert.deepEqual(everyItemOf(repository, FARES_TS), everyItemOf(patch, FARES_TS));
});

test("should count only the steps of a new function when the main block of the script follows it", () => {
  // given
  const script = [
    "import csv",
    "import sys",
    "",
    "",
    "def crossing_minutes(row):",
    "    return int(row[\"arrived\"]) - int(row[\"departed\"])",
    "",
    "",
    "if __name__ == \"__main__\":",
    "    for row in csv.DictReader(sys.stdin):",
    "        print(crossing_minutes(row))",
  ];

  // when
  const created = extractedPatch({ [TIDES_PY]: tidesPy() }, { [BACKFILL_PY]: script }, STANDARD_CONTEXT);

  // then
  const crossingMinutes = abstractionsOf(created, BACKFILL_PY).find(abstraction => abstraction.name === "crossing_minutes");
  assert.equal(crossingMinutes.measures.explicitBranchCount, 0);
  assert.equal(crossingMinutes.measures.stepCount, 1);
});
