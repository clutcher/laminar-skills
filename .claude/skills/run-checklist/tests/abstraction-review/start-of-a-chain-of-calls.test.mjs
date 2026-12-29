import test, { after } from "node:test";
import assert from "node:assert/strict";
import { listAbstractionFields } from "./handBuiltFilesFixture.mjs";
import { removeScratchRepositories } from "../review-scripts/scratch-change.mjs";
import { convertChange } from "./codeRunFixture.mjs";

const SHELF_FILE = "src/shelf/shelfLabels.ts";

const BASE = { [SHELF_FILE]: ["export const LABEL_WIDTH = 40;"] };

const CHANGE = {
  [SHELF_FILE]: [
    "export const LABEL_WIDTH = 40;",
    "",
    "export function listLabels(jars: Jar[]): Label[] {",
    "  return jars",
    "    .filter(jar => jar.isSealed)",
    "    .map(jar => createLabel(jar));",
    "}",
    "",
    "export function listSortedNames(jars: Jar[]): string[] {",
    "  const names = jars",
    "    .map(jar => jar.name);",
    "  names.sort();",
    "  return names;",
    "}",
    "",
    "export function listOpenJars(cellar: Cellar): Jar[] {",
    "  return cellar.listJars()",
    "    .filter(jar => jar.isOpen);",
    "}",
  ],
};

const shelf = convertChange(BASE, CHANGE);

const readSteps = methodName => listAbstractionFields(shelf.abstractionsFile, shelf.findMethod(methodName).id).innerAbstractions
  .map(({ name, visiblePart }) => [name, visiblePart?.replace(/\s+/g, " ").trim()]);

after(removeScratchRepositories);

test("should list the first call of a chain with the value it starts from, when no call stands before it", () => {
  // when
  const steps = readSteps("listLabels");

  // then
  assert.deepEqual(steps, [["filter", "return jars .filter(jar => jar.isSealed)"], ["map", ".map(jar => createLabel(jar));"]]);
});

test("should keep the steps after the chain apart, when a local takes the result of the chain", () => {
  // when
  const steps = readSteps("listSortedNames");

  // then
  assert.deepEqual(steps, [["map", "const names = jars .map(jar => jar.name);"], ["sort", "names.sort();"], ["return names;", undefined]]);
});

test("should keep the first line as a step of its own, when it holds a call", () => {
  // when
  const steps = readSteps("listOpenJars");

  // then
  assert.deepEqual(steps, [["listJars", "return cellar.listJars()"], ["filter", ".filter(jar => jar.isOpen);"]]);
});
