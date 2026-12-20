import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { readCurrentTree } = await import(path.join(scripts, "migration/CurrentTree.mjs"));

const FILE = "src/shelfLabels.ts";

const createMethod = (name, parameters) => ({ name, parameters: parameters.map(([parameterName, type]) => ({ name: parameterName, type })) });

const holdsTheSignatureOf = (source, method) => {
  const repositoryRoot = createTemporaryFolder("design-nested-type-parameters-");
  fs.mkdirSync(path.join(repositoryRoot, "src"));
  fs.writeFileSync(path.join(repositoryRoot, FILE), source);
  return readCurrentTree(repositoryRoot).holdsTheSignature(FILE, method);
};

test("should match a signature when an arrow function has a type parameter bound by a generic type", () => {
  // given
  const source = "export const listShelves = <TShelf extends Record<string, unknown>>(shelves: TShelf[]) => shelves;";

  // when
  const holds = holdsTheSignatureOf(source, createMethod("listShelves", [["shelves", "TShelf[]"]]));

  // then
  assert.equal(holds, true);
});

test("should match a signature when an arrow function has a type parameter bound by a function type", () => {
  // given
  const source = "export const runLabel = <TLabeler extends () => void>(labeler: TLabeler) => labeler();";

  // when
  const holds = holdsTheSignatureOf(source, createMethod("runLabel", [["labeler", "TLabeler"]]));

  // then
  assert.equal(holds, true);
});

test("should match a signature when a function expression has a type parameter bound by a generic type", () => {
  // given
  const source = "export const countShelves = function <TShelf extends Map<string, Array<number>>>(shelves: TShelf) { return shelves.size; };";

  // when
  const holds = holdsTheSignatureOf(source, createMethod("countShelves", [["shelves", "TShelf"]]));

  // then
  assert.equal(holds, true);
});

test("should match a signature when a function declaration has a type parameter", () => {
  // given
  const source = "export function listShelves<TShelf>(shelves: TShelf[]): TShelf[] {\n  return shelves;\n}";

  // when
  const holds = holdsTheSignatureOf(source, createMethod("listShelves", [["shelves", "TShelf[]"]]));

  // then
  assert.equal(holds, true);
});

test("should match a signature when a class method has a type parameter bound by a generic type", () => {
  // given
  const source = "export class ShelfCount {\n  count<TShelf extends Record<string, unknown>>(shelves: TShelf[]): number {\n    return shelves.length;\n  }\n}";

  // when
  const holds = holdsTheSignatureOf(source, createMethod("count", [["shelves", "TShelf[]"]]));

  // then
  assert.equal(holds, true);
});

test("should not match a signature when the name only stands in a comparison before a bracket", () => {
  // given
  const source = "export const isShort = (count: number, limit: number) => count < limit && (limit > 0);";

  // when
  const holds = holdsTheSignatureOf(source, createMethod("count", [["limit", "number"]]));

  // then
  assert.equal(holds, false);
});

test("should match a signature when an arrow function has 2 type parameters with a default", () => {
  // given
  const source = "export const pairShelves = <TShelf, TKey extends keyof TShelf = keyof TShelf>(shelf: TShelf, key: TKey) => shelf[key];";

  // when
  const holds = holdsTheSignatureOf(source, createMethod("pairShelves", [["shelf", "TShelf"], ["key", "TKey"]]));

  // then
  assert.equal(holds, true);
});
