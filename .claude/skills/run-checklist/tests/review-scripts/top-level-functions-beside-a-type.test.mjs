import test from "node:test";
import assert from "node:assert/strict";
import { extractedChange, graphOfFiles, removeScratchRepositories } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const FEE_DESK_TS = "web/src/fees/fee-desk.ts";
const FEE_DESK_PY = "fees/fee_desk.py";
const FEE_DESK_KT = "fees/src/main/kotlin/com/example/fees/FeeDesk.kt";
const FEE_DESK_GO = "fees/desk.go";
const FEE_DESK_JAVA = "fees/src/main/java/com/example/fees/FeeDesk.java";

const feeDeskInTypeScript = [
  "import { Fee } from './fee';",
  "",
  "export function roundFee(amount: number): number {",
  "  return Math.round(amount);",
  "}",
  "",
  "const toCents = (amount: number): number => amount * 100;",
  "",
  "export class FeeDesk {",
  "  charge(amount: number): number {",
  "    return roundFee(amount);",
  "  }",
  "}",
  "",
  "function isFirstOccurrence(value: string, index: number, values: string[]): boolean {",
  "  return values.indexOf(value) === index;",
  "}",
  "",
  "export const formatFee = (fee: Fee): string => `${toCents(fee.amount)}`;",
];

const feeDeskInPython = [
  "def round_fee(amount):",
  "    return round(amount)",
  "",
  "",
  "class FeeDesk:",
  "    def charge(self, amount):",
  "        return round_fee(amount)",
  "",
  "",
  "def to_cents(amount):",
  "    return amount * 100",
];

const feeDeskInKotlin = [
  "package com.example.fees",
  "",
  "class FeeDesk {",
  "    fun charge(amount: Double): Long {",
  "        return roundFee(amount)",
  "    }",
  "}",
  "",
  "fun roundFee(amount: Double): Long {",
  "    return Math.round(amount)",
  "}",
];

const feeDeskInGo = [
  "package fees",
  "",
  "func NewFeeDesk(rate float64) *FeeDesk {",
  "\treturn &FeeDesk{rate: rate}",
  "}",
  "",
  "type FeeDesk struct {",
  "\trate float64",
  "}",
  "",
  "func (desk *FeeDesk) Charge(amount float64) float64 {",
  "\treturn amount * desk.rate",
  "}",
  "",
  "type Refund struct{}",
  "",
  "func (refund Refund) Issue() {}",
];

const feeDeskInJava = [
  "package com.example.fees;",
  "",
  "public class FeeDesk {",
  "    private final double rate = 2;",
  "",
  "    public double charge(double amount) {",
  "        return amount * rate;",
  "    }",
  "}",
];

const enclosingNamesIn = (graph, filePath) => Object.fromEntries(graph.findAbstractionsIn(filePath)
  .filter(abstraction => abstraction.scale.name !== "CLASS")
  .map(abstraction => [abstraction.name, abstraction.enclosingAbstraction.name]));

test("should hold the functions and values written beside a TypeScript class in the file and not in the class", () => {
  // given
  const graph = graphOfFiles({ [FEE_DESK_TS]: feeDeskInTypeScript });

  // when
  const enclosingNames = enclosingNamesIn(graph, FEE_DESK_TS);

  // then
  assert.deepEqual(enclosingNames, { roundFee: "fee-desk", toCents: "fee-desk", charge: "FeeDesk", isFirstOccurrence: "fee-desk", formatFee: "fee-desk" });
});

test("should hold a module-level Python function after a class in the module and not in the class", () => {
  // given
  const graph = graphOfFiles({ [FEE_DESK_PY]: feeDeskInPython });

  // when
  const enclosingNames = enclosingNamesIn(graph, FEE_DESK_PY);

  // then
  assert.deepEqual(enclosingNames, { round_fee: "fee_desk", charge: "FeeDesk", to_cents: "fee_desk" });
});

test("should name the holder of a top-level Kotlin function by the file name when the file stem names the class", () => {
  // given
  const graph = graphOfFiles({ [FEE_DESK_KT]: feeDeskInKotlin });

  // when
  const enclosingNames = enclosingNamesIn(graph, FEE_DESK_KT);

  // then
  assert.deepEqual(enclosingNames, { charge: "FeeDesk", roundFee: "FeeDesk.kt" });
});

test("should hold a Go method in its receiver type and a Go function in the file", () => {
  // given
  const graph = graphOfFiles({ [FEE_DESK_GO]: feeDeskInGo });

  // when
  const enclosingNames = enclosingNamesIn(graph, FEE_DESK_GO);

  // then
  assert.deepEqual(enclosingNames, { NewFeeDesk: "desk", Charge: "FeeDesk", Issue: "Refund" });
});

test("should keep every member of a Java class in the class", () => {
  // given
  const graph = graphOfFiles({ [FEE_DESK_JAVA]: feeDeskInJava });

  // when
  const enclosingNames = enclosingNamesIn(graph, FEE_DESK_JAVA);

  // then
  assert.deepEqual(enclosingNames, { rate: "FeeDesk", charge: "FeeDesk" });
});

test("should name a changed TypeScript function beside a class by the file and not by the class", () => {
  // given
  const tree = extractedChange({ "web/src/fees/fee.ts": ["export interface Fee { amount: number }"] }, { [FEE_DESK_TS]: feeDeskInTypeScript });

  // when
  const displayNames = tree.listEveryAbstraction().filter(abstraction => abstraction.path === FEE_DESK_TS && abstraction.scale === "METHOD").map(abstraction => abstraction.displayName);

  // then
  assert.deepEqual(displayNames.sort(), ["FeeDesk#charge", "fee-desk#formatFee", "fee-desk#isFirstOccurrence", "fee-desk#roundFee", "fee-desk#toCents"]);
});
