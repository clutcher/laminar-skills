import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { findFrozenAbstractionsProblem, listCaseFolders, listFrozenAbstractionsProblems } from "../scripts/abstraction-eval/FrozenAbstractions.mjs";

const VALID_FILE = { version: 5, sourceRoot: ".", sources: [{ path: "document.md", lineCount: 3 }], abstractions: [], decisions: [], changes: [], relations: [] };

let scratchFolder;

const createCaseFolder = (name, frozenText) => {
  const caseFolder = path.join(scratchFolder, name);
  fs.mkdirSync(caseFolder);
  fs.writeFileSync(path.join(caseFolder, "expected.md"), "# case\n");
  if (frozenText !== undefined) fs.writeFileSync(path.join(caseFolder, "abstractions.json"), frozenText);
  return caseFolder;
};

before(() => {
  scratchFolder = fs.mkdtempSync(path.join(os.tmpdir(), "frozen-abstractions-"));
});

after(() => {
  fs.rmSync(scratchFolder, { recursive: true });
});

test("should fail a case folder with no abstractions file", () => {
  const caseFolder = createCaseFolder("no-file");
  assert.match(findFrozenAbstractionsProblem(caseFolder), /holds no abstractions\.json/);
});

test("should fail a case folder whose abstractions file is not of the current form", () => {
  const caseFolder = createCaseFolder("old-form", JSON.stringify({ version: 1 }));
  assert.match(findFrozenAbstractionsProblem(caseFolder), /not an abstractions file of the current form/);
});

test("should pass a case folder with an abstractions file of the current form", () => {
  const caseFolder = createCaseFolder("good", JSON.stringify(VALID_FILE));
  assert.equal(findFrozenAbstractionsProblem(caseFolder), undefined);
});

test("should list the problems of the case folders of an evals folder", () => {
  const caseFolders = listCaseFolders(scratchFolder);
  assert.equal(caseFolders.length, 3);
  assert.equal(listFrozenAbstractionsProblems(caseFolders).length, 2);
});
