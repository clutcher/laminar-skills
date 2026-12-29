import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { readShapeModel } = await import(path.join(scripts, "code/inputs/shape/ShapeModel.mjs"));
const { ShapeAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/shape/ShapeAbstractions.mjs"));

const LIBRARY = "src/main/kotlin/org/library";
const CATALOG = `${LIBRARY}/catalog`;

const BASE_FILES = {
  [`${LIBRARY}/LibraryApplication.kt`]: "package org.library\n\nclass LibraryApplication\n",
  [`${CATALOG}/Book.kt`]: "package org.library.catalog\n\ndata class Book(val isbn: String)\n",
  [`${CATALOG}/LoanPolicy.kt`]: "package org.library.catalog\n\ninterface LoanPolicy\n",
};

function writeTheLibraryRepository() {
  const repository = createTemporaryFolder("shape-removed-folders-");
  for (const [filePath, text] of Object.entries(BASE_FILES)) {
    fs.mkdirSync(path.join(repository, path.dirname(filePath)), { recursive: true });
    fs.writeFileSync(path.join(repository, filePath), text);
  }
  return repository;
}

const readTheModuleKindsOf = shapeModel => {
  const reviewAbstractions = new ShapeAbstractions(readShapeModel({ version: 1, ...shapeModel }), writeTheLibraryRepository(), "catalog.json").buildReviewAbstractions();
  return Object.fromEntries(reviewAbstractions.abstractions.filter(abstraction => abstraction.scale === "MODULE").map(module => [module.path, module.changeKind]));
};

test("should judge the enclosing abstraction of the subfolder as a changed boundary when the shape removes its subfolder", () => {
  // given
  const shapeModel = { folders: [{ path: CATALOG, kind: "removed" }] };

  // when
  const moduleKinds = readTheModuleKindsOf(shapeModel);

  // then
  assert.deepEqual(moduleKinds, { [LIBRARY]: "BOUNDARY_CHANGED" });
});

test("should give the enclosing abstraction of the subfolder no module when its subfolder stays", () => {
  // given
  const shapeModel = { folders: [{ path: CATALOG, kind: "modified", innerAbstractions: [{ name: "Book.kt", kind: "modified" }] }] };

  // when
  const moduleKinds = readTheModuleKindsOf(shapeModel);

  // then
  assert.deepEqual(moduleKinds, { [CATALOG]: "INTERNALS_CHANGED" });
});
