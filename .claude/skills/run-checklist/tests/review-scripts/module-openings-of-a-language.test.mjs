import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { TypeScriptModuleFinder } = await import(path.join(scripts, "code/extract/abstractions/module/typescript/TypeScriptModuleFinder.mjs"));
const { PythonModuleFinder } = await import(path.join(scripts, "code/extract/abstractions/module/python/PythonModuleFinder.mjs"));
const { opensTheFile } = await import(path.join(scripts, "code/extract/abstractions/module/generic/published/Openings.mjs"));

const folderOfThePath = filePath => filePath.split("/").slice(0, -1).join("/");

const readingOf = linesByPath => ({
  folderFiles: {
    listFiles: folder => Object.keys(linesByPath)
      .filter(filePath => folderOfThePath(filePath) === folder)
      .map(filePath => ({ path: filePath, name: filePath.split("/").pop() })),
    readFileLines: filePath => linesByPath[filePath] ?? [],
  },
});

const addedLinesOf = texts => texts.map((text, at) => ({ line: at + 1, text }));

const openedFoldersOf = openings => openings.map(opening => opening.opens);

test("should publish the types of a dotted service file when the barrel re-exports it", () => {
  // given
  const reading = readingOf({
    "src/orders/index.ts": ['export * from "./order.service";'],
    "src/orders/order.service.ts": ["export class OrderService {}"],
  });

  // when
  const openings = new TypeScriptModuleFinder().findLanguageOpenings(reading, "src/orders");

  // then
  assert.deepEqual(openedFoldersOf(openings), ["src/orders/order.service"]);
  assert.ok(opensTheFile(openings[0], "src/orders/order.service.ts"));
});

test("should still open the source file when the barrel names it with its script extension", () => {
  // given
  const reading = readingOf({
    "src/orders/index.ts": ['export { OrderService } from "./order.service.js";'],
  });

  // when
  const openings = new TypeScriptModuleFinder().findLanguageOpenings(reading, "src/orders");

  // then
  assert.ok(opensTheFile(openings[0], "src/orders/order.service.ts"));
});

test("should open nothing when a change adds the main, types and bin paths of a package file", () => {
  // given
  const packageLines = ['  "main": "./dist/index.js",', '  "types": "./dist/index.d.ts",', '  "bin": "./bin/cli.js",', '  "scripts": { "build": "./build.sh" },'];

  // when
  const openings = new TypeScriptModuleFinder().findLanguageOpeningsAddedBy("packages/orders/package.json", addedLinesOf(packageLines), packageLines);

  // then
  assert.deepEqual(openedFoldersOf(openings), []);
});

test("should open the export targets when a change adds the exports field of a package file", () => {
  // given
  const packageLines = ['  "main": "./dist/index.js",', '  "exports": {', '    ".": "./dist/index.js",', '    "./pricing": "./dist/pricing/index.js"', "  },"];

  // when
  const openings = new TypeScriptModuleFinder().findLanguageOpeningsAddedBy("packages/orders/package.json", addedLinesOf(packageLines), packageLines);

  // then
  assert.deepEqual(openings.map(opening => [opening.line, opening.opens]), [[3, "packages/orders/dist/index"], [4, "packages/orders/dist/pricing/index"]]);
});

test("should open the new target when a change adds 1 entry inside the exports field a package file already holds", () => {
  // given
  const packageLines = ["{", '  "name": "orders",', '  "exports": {', '    ".": "./dist/index.js",', '    "./pricing": "./dist/pricing/index.js",', '    "./refunds": "./dist/refunds/index.js"', "  }", "}"];
  const addedLines = [{ line: 6, text: packageLines[5] }];

  // when
  const openings = new TypeScriptModuleFinder().findLanguageOpeningsAddedBy("packages/orders/package.json", addedLines, packageLines);

  // then
  assert.deepEqual(openings.map(opening => [opening.line, opening.opens]), [[6, "packages/orders/dist/refunds/index"]]);
});

test("should open every target of an exports object written on one line", () => {
  // given
  const reading = readingOf({
    "packages/orders/package.json": ["{", '  "name": "orders",', '  "exports": { ".": "./dist/index.js", "./pricing": "./dist/pricing.js" }', "}"],
  });

  // when
  const openings = new TypeScriptModuleFinder().findLanguageOpenings(reading, "packages/orders");

  // then
  assert.deepEqual(openedFoldersOf(openings), ["packages/orders/dist/index", "packages/orders/dist/pricing"]);
});

test("should open the targets of an exports field whose brace stands on the next line", () => {
  // given
  const reading = readingOf({
    "packages/orders/package.json": ["{", '  "exports":', "  {", '    ".": "./dist/index.js"', "  }", "}"],
  });

  // when
  const openings = new TypeScriptModuleFinder().findLanguageOpenings(reading, "packages/orders");

  // then
  assert.deepEqual(openedFoldersOf(openings), ["packages/orders/dist/index"]);
});

test("should open the sibling package when an init file imports a name from its parent package", () => {
  // given
  const reading = readingOf({
    "shop/orders/__init__.py": ["from .. import pricing"],
  });

  // when
  const openings = new PythonModuleFinder().findLanguageOpenings(reading, "shop/orders");

  // then
  assert.deepEqual(openedFoldersOf(openings), ["shop/pricing"]);
});

test("should read every name of an import that runs over several lines of an init file", () => {
  // given
  const reading = readingOf({
    "shop/orders/__init__.py": ["from . import (", "    placing,  # the order placing", "    cancelling,", ")"],
  });

  // when
  const openings = new PythonModuleFinder().findLanguageOpenings(reading, "shop/orders");

  // then
  assert.deepEqual(openedFoldersOf(openings), ["shop/orders/placing", "shop/orders/cancelling"]);
});

test("should name every imported type when an added import of an init file runs over several lines", () => {
  // given
  const addedLines = addedLinesOf(["from .model import (", "    Order,", "    OrderLine as Line,", ")"]);

  // when
  const openings = new PythonModuleFinder().findLanguageOpeningsAddedBy("shop/orders/__init__.py", addedLines);

  // then
  assert.deepEqual(openings.map(opening => [opening.line, opening.opens, opening.names]), [[1, "shop/orders/model", ["Order", "OrderLine"]]]);
});
