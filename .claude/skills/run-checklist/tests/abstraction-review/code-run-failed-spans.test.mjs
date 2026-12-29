import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { listAbstractionFields } from "./handBuiltFilesFixture.mjs";
import { convertChange } from "./codeRunFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { removeScratchRepositories, scratchChange, scripts } from "../review-scripts/scratch-change.mjs";

const { readAbstractionsAskedByFailure } = await import(path.join(scripts, "run-files/abstractions/AbstractionsWithTheirEnrichments.mjs"));

const { runReviewCommandLine } = await import(path.join(scripts, "cli/commands/ReviewCommandLine.mjs"));

const BASE = Object.freeze({ "src/orders.js": ["export function countOrders(orders) {", "  return orders.length;", "}"] });

const FUNCTION_OF_A_MEMBER = Object.freeze(["window.checkPrices = function(prices) {", "  const count = prices.length;", "  return count > 0;", "};"]);

after(removeScratchRepositories);

const readJson = (folder, fileName) => JSON.parse(fs.readFileSync(path.join(folder, fileName), "utf8"));

function renameInTheFile(folder, fileName, oldName, newName) {
  const filePath = path.join(folder, fileName);
  fs.writeFileSync(filePath, fs.readFileSync(filePath, "utf8").replaceAll(oldName, newName));
}

const createRunFolder = () => path.join(createTemporaryFolder("failed-spans-"), "run");

async function runOrFail(words) {
  const lines = [];
  const errorLines = [];
  const exitCode = await runReviewCommandLine(words, createTemporaryFolder("failed-spans-shell-"), () => "", line => lines.push(line), line => errorLines.push(line));
  assert.equal(exitCode, 0, errorLines.join("\n"));
  return lines.join("\n").split("\n");
}

async function extractTheChange(change) {
  const { repository } = scratchChange(BASE, change);
  const runFolder = createRunFolder();
  await runOrFail(["extract", "--by-failure", "--run", runFolder, "--repo", repository, "--range", "main...change"]);
  return runFolder;
}

test("should keep the source of each call when 2 files that no abstraction stands for make the same call", () => {
  // given
  const createSaver = name => [`export async function ${name}(database, order) {`, "  await database.query('insert', order);", "}"];
  const base = { ...BASE, "src/storage/orders/save.js": createSaver("saveOrder"), "src/storage/copies/copy.js": createSaver("copyOrder") };
  const change = { "src/shop/import/importOrders.js": [
    "import { saveOrder } from '../../storage/orders/save.js';",
    "import { copyOrder } from '../../storage/copies/copy.js';",
    "export async function importOrders(database, orders) {",
    "  for (const order of orders) {",
    "    await saveOrder(database, order);",
    "    await copyOrder(database, order);",
    "  }",
    "}",
  ] };

  // when
  const { abstractionsFile, runFolder } = convertChange(base, change);

  // then
  const sourcesOfTheCalls = abstractionsFile.relations.filter(({ kind }) => kind === "calls").map(({ statement }) => statement.place.source).sort();
  assert.deepEqual(sourcesOfTheCalls, ["src/storage/copies/copy.js", "src/storage/orders/save.js"]);
  for (const source of sourcesOfTheCalls) {
    assert.ok(abstractionsFile.sources.some(({ path: sourcePath }) => sourcePath === source), source);
    assert.ok(fs.existsSync(path.join(runFolder, "source", source)), source);
  }
});

test("should keep a value when its name is only an underscore", () => {
  // when
  const { findNamed, coverageJson } = convertChange(BASE, { "src/carts.js": ["export function countCarts(carts) {", "  const _ = carts.length;", "  return _;", "}"] });

  // then
  assert.equal(findNamed("_").namePlace.fromLine, 2);
  assert.deepEqual(coverageJson.failedSpans, []);
});

test("should read the line of the name and every step when a function is assigned to a member", () => {
  // when
  const { abstractionsFile, findMethod } = convertChange(BASE, { "src/prices.js": FUNCTION_OF_A_MEMBER });

  // then
  const method = findMethod("checkPrices");
  assert.equal(method.namePlace.fromLine, 1);
  assert.equal(method.visiblePart.text, "window.checkPrices = function(prices)");
  assert.deepEqual(listAbstractionFields(abstractionsFile, method.id).innerAbstractions.map(({ name }) => name), ["const count = prices.length;", "return count > 0;"]);
});

test("should leave out the failed span, keep the rest and list what it left out when a name does not stand in the source", async () => {
  // given
  const runFolder = await extractTheChange({ "src/carts.js": ["export function countCarts(carts) {", "  return carts.length;", "}", "", "export function findCart(carts) {", "  return carts[0];", "}"] });
  renameInTheFile(runFolder, "code-graph.json", '"name": "countCarts"', '"name": "countBaskets"');

  // when
  const lines = await runOrFail(["plan", "--run", runFolder]);

  // then
  const askedNames = readAbstractionsAskedByFailure(runFolder).createAbstractionsFile().abstractions.map(({ name }) => name);
  assert.ok(askedNames.includes("findCart"));
  assert.equal(askedNames.includes("countBaskets"), false);
  const leftOutLines = lines.filter(line => line.startsWith("left out: "));
  assert.ok(leftOutLines.some(line => line.includes('"countBaskets" does not stand word for word')), lines.join("\n"));
  assert.equal(leftOutLines.length, readJson(runFolder, "coverage.json").failedSpans.length);
  assert.ok(fs.readFileSync(path.join(runFolder, "coverage.md"), "utf8").includes('"countBaskets" does not stand word for word'));
});

test("should print no line on what it left out when every span stands in the source", async () => {
  // given
  const runFolder = await extractTheChange({ "src/prices.js": FUNCTION_OF_A_MEMBER });

  // when
  const lines = await runOrFail(["plan", "--run", runFolder]);

  // then
  assert.equal(lines.some(line => line.startsWith("left out: ")), false);
});
