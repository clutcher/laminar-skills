import test, { after } from "node:test";
import assert from "node:assert/strict";
import { convertChange } from "./codeRunFixture.mjs";
import { removeScratchRepositories } from "../review-scripts/scratch-change.mjs";

const BASE = Object.freeze({ "README.md": ["a harbour"] });

const VOYAGE_IN_JAVA = [
  "package com.harbour;",
  "",
  "public record Voyage(String id, PilotVisit lastVisit) {",
  "",
  "    public record PilotVisit(String pilotName, Instant boardedAt, Radio radio) {",
  "",
  "        public record Radio(int channel, String callSign) {",
  "        }",
  "    }",
  "}",
];

const PIER_IN_JAVA = [
  "package com.harbour;",
  "",
  "public class Pier {",
  "",
  "    private final String title;",
  "",
  "    public static class Crane {",
  "",
  "        private final int reach;",
  "        private final int load;",
  "    }",
  "",
  "    public enum Side {",
  "        NORTH,",
  "        SOUTH",
  "    }",
  "}",
];

const LOCK_IN_KOTLIN = [
  "package harbour",
  "",
  "data class Lock(val id: String, val keeper: Keeper) {",
  "",
  "    data class Keeper(val firstName: String, val phone: String)",
  "",
  "    enum class Gate { OPEN, SHUT }",
  "",
  "    class Chamber {",
  "        val width: Int = 1",
  "        val depth: Int = 2",
  "    }",
  "}",
];

const BUOY_IN_PYTHON = [
  "class Buoy:",
  "    weight: int",
  "",
  "    class Lamp:",
  "        colour: str",
  "",
  "        class Battery:",
  "            volts: int",
  "",
  "    class State(Enum):",
  "        LIT = 1",
  "        DARK = 2",
];

const DOCK_IN_CSHARP = [
  "public class Dock",
  "{",
  "    public string Title { get; set; }",
  "",
  "    public record Berth(string Row, int Length);",
  "",
  "    public enum Zone { Cold, Warm }",
  "",
  "    public class Winch",
  "    {",
  "        public int Force { get; set; }",
  "    }",
  "}",
];

const TIDES_IN_TYPESCRIPT = [
  "export namespace Tides {",
  "  export interface Reading {",
  "    height: number;",
  "    takenAt: string;",
  "  }",
  "  export enum Phase { EBB, FLOOD }",
  "}",
];

after(removeScratchRepositories);

const convertFile = (path, lines) => convertChange(BASE, { [path]: lines });

test("should give the outer record its nested record as 1 inner abstraction, at any depth", () => {
  // when
  const { listInnerNames } = convertFile("src/Voyage.java", VOYAGE_IN_JAVA);

  // then
  assert.deepEqual(listInnerNames("Voyage"), ["id", "lastVisit", "PilotVisit"]);
  assert.deepEqual(listInnerNames("PilotVisit"), ["pilotName", "boardedAt", "radio", "Radio"]);
  assert.deepEqual(listInnerNames("Radio"), ["channel", "callSign"]);
});

test("should judge the fields of a nested type like the fields of the outer type", () => {
  // when
  const { findNamed } = convertFile("src/Voyage.java", VOYAGE_IN_JAVA);

  // then
  assert.equal(findNamed("lastVisit").reviewScope, undefined);
  assert.equal(findNamed("pilotName").reviewScope, undefined);
  assert.equal(findNamed("channel").reviewScope, undefined);
});

test("should give a nested class and a nested enum their own members", () => {
  // when
  const { listInnerNames } = convertFile("src/Pier.java", PIER_IN_JAVA);

  // then
  assert.deepEqual(listInnerNames("Pier"), ["title", "Crane", "Side"]);
  assert.deepEqual(listInnerNames("Crane"), ["reach", "load"]);
  assert.deepEqual(listInnerNames("Side"), ["NORTH", "SOUTH"]);
});

test("should give each nested type of a Kotlin class its own members, also after a type with no body", () => {
  // when
  const { listInnerNames } = convertFile("src/Lock.kt", LOCK_IN_KOTLIN);

  // then
  assert.deepEqual(listInnerNames("Lock"), ["id", "keeper", "Keeper", "Gate", "Chamber"]);
  assert.deepEqual(listInnerNames("Keeper"), ["firstName", "phone"]);
  assert.deepEqual(listInnerNames("Gate"), ["OPEN", "SHUT"]);
  // The extract step lists each property of this class twice, once with the lines of the class.
  assert.deepEqual([...new Set(listInnerNames("Chamber"))], ["width", "depth"]);
});

test("should give each nested type of a Python class its own members", () => {
  // when
  const { listInnerNames } = convertFile("src/buoy.py", BUOY_IN_PYTHON);

  // then
  assert.deepEqual(listInnerNames("Buoy"), ["weight", "Lamp", "State"]);
  assert.deepEqual(listInnerNames("Lamp"), ["colour", "Battery"]);
  assert.deepEqual(listInnerNames("Battery"), ["volts"]);
  assert.deepEqual(listInnerNames("State"), ["LIT", "DARK"]);
});

test("should give each nested type of a C# class its own members", () => {
  // when
  const { listInnerNames } = convertFile("src/Dock.cs", DOCK_IN_CSHARP);

  // then
  assert.deepEqual(listInnerNames("Dock"), ["Title", "Berth", "Zone", "Winch"]);
  assert.deepEqual(listInnerNames("Berth"), ["Row", "Length"]);
  assert.deepEqual(listInnerNames("Zone"), ["Cold", "Warm"]);
  assert.deepEqual(listInnerNames("Winch"), ["Force"]);
});

test("should give each type of a TypeScript namespace its own members and put the type under its folder", () => {
  // when
  const { listInnerNames } = convertFile("src/tides.ts", TIDES_IN_TYPESCRIPT);

  // then
  assert.deepEqual(listInnerNames("Tides"), []);
  assert.deepEqual(["Reading", "Phase"].filter(name => listInnerNames("src").includes(name)), ["Reading", "Phase"]);
  assert.deepEqual(listInnerNames("Reading"), ["height", "takenAt"]);
  assert.deepEqual(listInnerNames("Phase"), ["EBB", "FLOOD"]);
});
