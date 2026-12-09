import test from "node:test";
import assert from "node:assert/strict";
import { extractedChange, extractedPatch, extractedPatchText, abstractionsOf, removeScratchRepositories, scratchChange } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const STANDARD_CONTEXT = ["-U3"];
const WHOLE_FILE_CONTEXT = ["-U999"];
const FUNCTION_CONTEXT = ["-W"];

const BERTH_STORE_PY = "harbour/berths/berth_store.py";
const FARE_TABLE_TS = "ferry-web/src/fares/fare-table.ts";
const DOCKS_PY = "harbour/berths/docks.py";

const berthSteps = prefix => ["tide", "pilot", "crane", "tug"].flatMap(step => [`    def ${prefix}_${step}(self):`, `        return "${step}"`, ""]);

const berthStorePy = lengthRule => [
  "import os",
  "",
  "",
  "class Berth:",
  "    def __init__(self, code):",
  "        self.code = code",
  "",
  ...berthSteps("book"),
  "    def fits(self, vessel_length):",
  "        limit_metres = 120",
  `        return ${lengthRule}`,
  "",
  ...berthSteps("release"),
];

const fareSteps = ["adult", "child", "senior", "cycle"].flatMap(fare => [`  ${fare}Fare(): number {`, `    return this.base;`, "  }", ""]);

const fareTableTs = amountRule => [
  "import { Currency } from './currency';",
  "",
  "export class FareTable {",
  "  constructor(private readonly base: number) {}",
  "",
  ...fareSteps,
  "  accepts(amount: number): boolean {",
  "    const floor = 0;",
  `    return ${amountRule};`,
  "  }",
  "}",
];

const docksPy = lengthRule => [
  "class Berth:",
  "    def __init__(self, code):",
  "        self.code = code",
  "",
  ...berthSteps("book"),
  "",
  "class Dock:",
  ...berthSteps("open"),
  "    def fits(self, vessel_length):",
  "        limit_metres = 120",
  `        return ${lengthRule}`,
  "",
  ...berthSteps("close"),
];

const displayNamesOf = (tree, filePath) => abstractionsOf(tree, filePath).map(abstraction => `${abstraction.scale} ${abstraction.displayName} ${abstraction.changeKind}`);

const withoutHunkHeaderContext = diff => diff.replace(/^(@@ [^@]+ @@).*$/gm, "$1");

test("should name a python class and its changed method as the repository does when the patch shows the class head", () => {
  // given
  const base = { [BERTH_STORE_PY]: berthStorePy("vessel_length <= limit_metres") };
  const change = { [BERTH_STORE_PY]: berthStorePy("0 < vessel_length <= limit_metres") };

  // when
  const repository = displayNamesOf(extractedChange(base, change), BERTH_STORE_PY);
  const patches = [STANDARD_CONTEXT, WHOLE_FILE_CONTEXT, FUNCTION_CONTEXT].map(context => displayNamesOf(extractedPatch(base, change, context), BERTH_STORE_PY));

  // then
  assert.deepEqual(repository, ["CLASS Berth INTERNALS_CHANGED", "METHOD Berth#fits INTERNALS_CHANGED"]);
  for (const patch of patches) assert.deepEqual(patch, repository);
});

test("should name a typescript class and its changed method as the repository does when the patch shows the class head", () => {
  // given
  const base = { [FARE_TABLE_TS]: fareTableTs("amount > floor") };
  const change = { [FARE_TABLE_TS]: fareTableTs("amount > floor && amount < this.base * 10") };

  // when
  const repository = displayNamesOf(extractedChange(base, change), FARE_TABLE_TS);
  const patches = [STANDARD_CONTEXT, WHOLE_FILE_CONTEXT, FUNCTION_CONTEXT].map(context => displayNamesOf(extractedPatch(base, change, context), FARE_TABLE_TS));

  // then
  assert.deepEqual(repository, ["CLASS FareTable INTERNALS_CHANGED", "METHOD FareTable#accepts INTERNALS_CHANGED"]);
  for (const patch of patches) assert.deepEqual(patch, repository);
});

test("should give the changed method the class that holds it when the python module holds two classes", () => {
  // given
  const base = { [DOCKS_PY]: docksPy("vessel_length <= limit_metres") };
  const change = { [DOCKS_PY]: docksPy("0 < vessel_length <= limit_metres") };

  // when
  const patch = displayNamesOf(extractedPatch(base, change, STANDARD_CONTEXT), DOCKS_PY);

  // then
  assert.ok(patch.includes("METHOD Dock#fits INTERNALS_CHANGED"), patch.join("\n"));
});

test("should name the class after the file when the patch shows neither the class head nor a hunk header", () => {
  // given
  const base = { [BERTH_STORE_PY]: berthStorePy("vessel_length <= limit_metres") };
  const change = { [BERTH_STORE_PY]: berthStorePy("0 < vessel_length <= limit_metres") };
  const diff = withoutHunkHeaderContext(scratchChange(base, change, STANDARD_CONTEXT).diff);

  // when
  const patch = displayNamesOf(extractedPatchText(diff), BERTH_STORE_PY);

  // then
  assert.deepEqual(patch, ["CLASS berth_store INTERNALS_CHANGED", "METHOD berth_store#fits INTERNALS_CHANGED"]);
});
