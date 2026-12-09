import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { readLiteralTables } = await import(path.join(scripts, "check/LiteralTables.mjs"));

const describeTable = table => (table.form === "keyed"
  ? `${table.closedSetName || "?"} ${[...table.valueOfMemberMap].map(([member, value]) => `${member}=${value}`).join(" ")}`
  : `set ${table.values.join(" ")}`);

const listTables = (codeText, file) => readLiteralTables(codeText, file).map(describeTable);

test("should read a keyed table of a frozen object with computed keys in JavaScript", () => {
  // given
  const codeText = "const BAGGAGE_KILOS_BY_FARE_CLASS_MAP = Object.freeze({ [FareClass.ECONOMY]: 23, [FareClass.FLEX]: 32 });";

  // when
  const tables = readLiteralTables(codeText, "BoardingPass.js");

  // then
  assert.deepEqual(tables.map(describeTable), ["FareClass ECONOMY=23 FLEX=32"]);
  assert.equal(tables[0].declaredName, "BAGGAGE_KILOS_BY_FARE_CLASS_MAP");
});

test("should read a keyed table of Map.of and of the arms of a switch in Java", () => {
  // given
  const codeText = "private static final Map<FareClass, Integer> BAGGAGE_KILOS_BY_FARE_CLASS = Map.of(FareClass.ECONOMY, 23, FareClass.FLEX, 32);\nint readKilos(FareClass fareClass) {\n  return switch (fareClass) { case ECONOMY -> 23; case FLEX -> 32; };\n}";

  // when
  const tables = listTables(codeText, "BoardingPass.java");

  // then
  assert.deepEqual(tables, ["FareClass ECONOMY=23 FLEX=32", "? ECONOMY=23 FLEX=32"]);
});

test("should read a keyed table of pairs and of the arms of a when in Kotlin", () => {
  // given
  const codeText = "private val BAGGAGE_KILOS = mapOf(\n    FareClass.ECONOMY to 23,\n    FareClass.FLEX to 32,\n)\nfun readKilos(fareClass: FareClass) = when (fareClass) {\n    FareClass.ECONOMY -> 23\n    FareClass.FLEX -> 32\n}";

  // when
  const tables = listTables(codeText, "BoardingPass.kt");

  // then
  assert.deepEqual(tables, ["FareClass ECONOMY=23 FLEX=32", "FareClass ECONOMY=23 FLEX=32"]);
});

test("should read a keyed table of a dict and a literal set in Python", () => {
  // given
  const codeText = "BAGGAGE_KILOS = {FareClass.ECONOMY: 23, FareClass.FLEX: 32}  # 500 in a comment\nPORTS = frozenset({'Dover', \"Calais\"})";

  // when
  const tables = listTables(codeText, "boarding_pass.py");

  // then
  assert.deepEqual(tables, ["FareClass ECONOMY=23 FLEX=32", 'set "Calais" "Dover"']);
});

test("should read the cases of a switch and the pairs of a Map in TypeScript", () => {
  // given
  const codeText = "const BAGGAGE_KILOS = new Map([[FareClass.ECONOMY, 23], [FareClass.FLEX, 32]]);\nswitch (fareClass) {\n  case FareClass.ECONOMY: return 23;\n  case FareClass.FLEX:\n    return 32;\n}";

  // when
  const tables = listTables(codeText, "boardingPass.ts");

  // then
  assert.deepEqual(tables, ["FareClass ECONOMY=23 FLEX=32", "FareClass ECONOMY=23 FLEX=32"]);
});

test("should read no table from a string, a comment, a ternary, plain numbers or 1 entry", () => {
  // given
  const codeText = "// the framework answers 500 and 404\nconst text = \"gold members may hold 10 titles, [FareClass.FLEX]: 32\";\nconst kilos = isFlex ? FareClass.FLEX : 23;\nconst STEPS = [0, 1];\nconst ONE = { [FareClass.ECONOMY]: 23 };\nconst SIZES = [23];";

  // when
  const tables = listTables(codeText, "checkInDesk.ts");

  // then
  assert.deepEqual(tables, []);
});

test("should read no table from a language it does not read", () => {
  // given
  const codeText = "var kilos = map[FareClass]int{FareClass.ECONOMY: 23, FareClass.FLEX: 32}";

  // when
  const tables = listTables(codeText, "boarding_pass.go");

  // then
  assert.deepEqual(tables, []);
});
