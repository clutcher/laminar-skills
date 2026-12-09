import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { asText, extractedChange, abstractionsOf, removeScratchRepositories, scripts, fileReadingOf } from "./scratch-change.mjs";

const { readDeclarations } = await import(path.join(scripts, "code/extract/walk/SourceWalk.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));
const { SourceText } = await import(path.join(scripts, "code/inputs/source/SourceText.mjs"));

test.after(removeScratchRepositories);

const tagsOf = (filePath, lines) => {
  const reading = fileReadingOf(filePath, lines);
  return reading.tags.map(tag => `${tag.scale} ${tag.scope || "-"} ${tag.name} ${reading.readSpan(tag).from}-${reading.readSpan(tag).to}`);
};

const indexedOf = (filePath, lines) => readDeclarations(SourceText.createForFile(filePath, lines, findDriver(filePath))).map(found => `${found.line} ${found.scale} ${found.name}`);

const CROSSING_MODEL = "harbour/core/server/models/crossing.js";

const crossingModel = ({ fetchCall = "return this.forge(data).fetch(options);" } = {}) => [
  "const Crossing = harbourBookshelf.Model.extend({",
  "    tableName: 'crossings',",
  "",
  "    defaults() {",
  "        return {status: 'scheduled'};",
  "    },",
  "",
  "    findOne: async function (data, options) {",
  `        ${fetchCall}`,
  "    },",
  "",
  "    cancel: function cancel(unfilteredOptions) {",
  "        return this.save({status: 'cancelled'});",
  "    }",
  "}, {",
  "    permittedOptions: function permittedOptions(methodName) {",
  "        return ['filter'];",
  "    }",
  "});",
  "",
  "module.exports = {Crossing};",
];

test("should read a function held by a key of an object literal as a method named by its key and owned by the value that holds the object", () => {
  // given
  const lines = crossingModel();

  // when
  const tags = tagsOf(CROSSING_MODEL, lines);
  const indexed = indexedOf(CROSSING_MODEL, lines);

  // then
  assert.deepEqual(tags, [
    "VARIABLE - Crossing 1-19",
    "METHOD Crossing defaults 4-6",
    "METHOD Crossing findOne 8-10",
    "METHOD Crossing cancel 12-14",
    "METHOD Crossing permittedOptions 16-18",
  ]);
  assert.deepEqual(indexed, ["1 VARIABLE Crossing", "4 METHOD defaults", "8 METHOD findOne", "12 METHOD cancel", "16 METHOD permittedOptions"]);
});

test("should give a change inside a function held by a key of an object literal to that function", () => {
  // given
  const base = { [CROSSING_MODEL]: crossingModel() };
  const change = { [CROSSING_MODEL]: crossingModel({ fetchCall: "return this.forge(data).fetch({...options, require: true});" }) };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(abstractionsOf(tree, CROSSING_MODEL).map(asText), [
    "CLASS crossing INTERNALS_CHANGED 1-22",
    "METHOD Crossing#findOne INTERNALS_CHANGED 8-10",
  ]);
});

const BERTH_SIZES = "harbour/web/src/berths/berthSizes.ts";

const berthSizes = extraSizes => [
  "export const BERTH_SIZES = {",
  "  small: { length: 20, draught: 2 },",
  "  large: { length: 60, draught: 5 },",
  ...extraSizes,
  "};",
  "",
  "export const HARBOURS = [",
  "  'Northport',",
  "  'Eastbay',",
  "];",
  "",
  "export const DEFAULT_SIZE = 'small';",
];

test("should give a change inside a top-level constant whose value runs over several lines to that constant, with a range that ends at the line that closes the value", () => {
  // given
  const base = { [BERTH_SIZES]: berthSizes([]) };
  const change = { [BERTH_SIZES]: berthSizes(["  medium: { length: 40, draught: 3 },"]) };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(abstractionsOf(tree, BERTH_SIZES).map(asText), [
    "CLASS berthSizes INTERNALS_CHANGED 1-13",
    "VARIABLE berthSizes#BERTH_SIZES BOUNDARY_CHANGED 1-5",
  ]);
});

const FERRY_CARD = "harbour/web/src/ferries/FerryCard.tsx";

const ferryCard = label => [
  "export const FerryCard = memo(({ ferry }: FerryCardProps) => {",
  "  const berth = useBerth(ferry.id);",
  `  return <Card title={${label}} berth={berth} />;`,
  "});",
];

test("should read a top-level constant whose value wraps a function as a method, and give a change inside the function to it", () => {
  // given
  const base = { [FERRY_CARD]: ferryCard("ferry.name") };
  const change = { [FERRY_CARD]: ferryCard("ferry.displayName") };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(abstractionsOf(tree, FERRY_CARD).filter(abstraction => abstraction.scale !== "VARIABLE").map(asText), [
    "CLASS FerryCard INTERNALS_CHANGED 1-5",
    "METHOD FerryCard#FerryCard INTERNALS_CHANGED 1-4",
  ]);
});

const FERRY_ROW = "harbour/web/src/ferries/FerryRow.tsx";

const ferryRow = label => [
  "export const FerryRow = memo(",
  "  ({",
  "    ferry,",
  "  }: {",
  "    ferry: Ferry;",
  "  }) => {",
  `    return <Row label={${label}} />;`,
  "  }",
  ");",
];

test("should read a top-level constant whose value wraps a function that starts on the next line as a method", () => {
  // given
  const base = { [FERRY_ROW]: ferryRow("ferry.name") };
  const change = { [FERRY_ROW]: ferryRow("ferry.displayName") };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(abstractionsOf(tree, FERRY_ROW).filter(abstraction => abstraction.scale !== "VARIABLE").map(asText), [
    "CLASS FerryRow INTERNALS_CHANGED 1-10",
    "METHOD FerryRow#FerryRow INTERNALS_CHANGED 1-9",
  ]);
});
