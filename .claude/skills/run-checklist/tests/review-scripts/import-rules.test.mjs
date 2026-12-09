import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const AN_IMPORT = /(?:^|\n)\s*(?:import|export)\s[^;]*?\sfrom\s+"([^"]+)"|\bimport\(\s*"([^"]+)"\s*\)/g;

const CODE = "code";
const THE_BARREL = "code/index.mjs";
const THE_REVIEW_SIDE = ["review", "checks"];

const scriptFilesUnder = folder => fs.readdirSync(folder, { withFileTypes: true }).flatMap(child => {
  const childPath = path.join(folder, child.name);
  if (child.isDirectory()) return scriptFilesUnder(childPath);
  return child.name.endsWith(".mjs") ? [childPath] : [];
});

const asScriptPath = absolute => path.relative(scripts, absolute).split(path.sep).join("/");

const importsOf = file => [...fs.readFileSync(file, "utf8").matchAll(AN_IMPORT)]
  .map(match => match[1] || match[2])
  .filter(given => given.startsWith("."))
  .map(given => asScriptPath(path.resolve(path.dirname(file), given)));

const isInside = (scriptPath, folder) => scriptPath.startsWith(`${folder}/`);

const everyImport = () => scriptFilesUnder(scripts).flatMap(file => importsOf(file).map(imported => ({ from: asScriptPath(file), imported })));

test("should import nothing of code from outside it but the barrel code/index.mjs", () => {
  // given
  const imports = everyImport().filter(({ from }) => !isInside(from, CODE));

  // when
  const intoTheInside = imports.filter(({ imported }) => isInside(imported, CODE) && imported !== THE_BARREL);

  // then
  assert.ok(imports.some(({ imported }) => imported === THE_BARREL));
  assert.deepEqual(intoTheInside.map(({ from, imported }) => `${from} imports ${imported}`), []);
});

test("should import nothing of review or checks from inside code", () => {
  // given
  const imports = everyImport().filter(({ from }) => isInside(from, CODE));

  // when
  const intoALaterStep = imports.filter(({ imported }) => THE_REVIEW_SIDE.some(step => isInside(imported, step)));

  // then
  assert.ok(imports.length > 0);
  assert.deepEqual(intoALaterStep.map(({ from, imported }) => `${from} imports ${imported}`), []);
});
