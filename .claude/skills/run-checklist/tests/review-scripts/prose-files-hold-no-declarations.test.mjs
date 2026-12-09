import test, { after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { extractedChange, abstractionsOf, removeScratchRepositories, scripts } from "./scratch-change.mjs";

const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));

after(removeScratchRepositories);

const BERTH_GUIDE = "docs/berth-guide.md";

const BERTH_GUIDE_LINES = [
  "# Booking a berth",
  "",
  "The type of booking decides the fee.",
  "Each class of vessel has its own berth.",
  "The module of the harbour office handles the payment function (see below).",
];

test("should read no declaration in a line of prose that names a type, a class or a module", () => {
  // given
  const markdown = findDriver(BERTH_GUIDE);

  // when
  const declarations = BERTH_GUIDE_LINES.map(line => markdown.readDeclaration(line));

  // then
  assert.ok(declarations.every(declaration => declaration.scale === null), JSON.stringify(declarations));
});

test("should give a changed prose file no abstraction of its own", () => {
  // given
  const base = { [BERTH_GUIDE]: ["# Booking a berth", ""] };
  const change = { [BERTH_GUIDE]: BERTH_GUIDE_LINES };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(abstractionsOf(tree, BERTH_GUIDE).map(abstraction => abstraction.name), []);
});
