import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ORDER_OF_THE_REVIEW_SCRIPTS } from "./ModuleOrder.mjs";

const SCRIPTS_FOLDER = path.resolve(import.meta.dirname, "../../../../../plugins/laminar/skills/review/scripts");

const CHECKS_FOLDER = path.join(SCRIPTS_FOLDER, "../analyse-abstractions");

const IMPORTED_FILE = /(?:\bfrom\s*|^import\s*|\bimport\(\s*)["'](\.{1,2}\/[^"']+)["']/gm;

const listScriptFiles = folder => fs.readdirSync(folder, { recursive: true }).filter(file => file.endsWith(".mjs")).map(file => path.join(folder, file));

const nameTheFile = filePath => (filePath.startsWith(CHECKS_FOLDER) ? path.relative(path.dirname(CHECKS_FOLDER), filePath) : path.relative(SCRIPTS_FOLDER, filePath)).split(path.sep).join("/");

const listImportsOfTheFile = filePath => [...fs.readFileSync(filePath, "utf8").matchAll(IMPORTED_FILE)]
  .map(([, imported]) => ({ fromFile: nameTheFile(filePath), toFile: nameTheFile(path.resolve(path.dirname(filePath), imported)) }));

const SCRIPT_FILES = [...listScriptFiles(SCRIPTS_FOLDER), ...listScriptFiles(CHECKS_FOLDER)];

test("should find no import against the order when it reads the review scripts", () => {
  // when
  const imports = SCRIPT_FILES.flatMap(listImportsOfTheFile);

  // then
  assert.ok(imports.length > SCRIPT_FILES.length);
  assert.deepEqual(ORDER_OF_THE_REVIEW_SCRIPTS.listImportsAgainstTheOrder(imports), []);
});

test("should find every module in the order when it reads the review scripts", () => {
  // when
  const modulesOutside = ORDER_OF_THE_REVIEW_SCRIPTS.listModulesOutsideTheOrder(SCRIPT_FILES.map(nameTheFile));

  // then
  assert.deepEqual(modulesOutside, []);
});

for (const [form, toFile] of [["a module on a line above", "cli/RunFolders.mjs"], ["another module on the same line", "review/prepare/ReviewFilter.mjs"], ["a module that the order does not name", "shop/Basket.mjs"]]) {
  test(`should find an import when it names ${form}`, () => {
    // given
    const wrongImport = { fromFile: "results/Finding.mjs", toFile };
    const rightImport = { fromFile: "results/Finding.mjs", toFile: "checks/Slots.mjs" };

    // when
    const found = ORDER_OF_THE_REVIEW_SCRIPTS.listImportsAgainstTheOrder([wrongImport, rightImport]);

    // then
    assert.deepEqual(found, [wrongImport]);
  });
}

test("should find a module when a file stands in a folder that the order does not name", () => {
  // when
  const modulesOutside = ORDER_OF_THE_REVIEW_SCRIPTS.listModulesOutsideTheOrder(["results/Finding.mjs", "shop/Basket.mjs", "review/basket/Total.mjs"]);

  // then
  assert.deepEqual(modulesOutside, ["shop", "review/basket"]);
});
