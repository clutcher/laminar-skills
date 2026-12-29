import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { SHIPPED_CHECKS_FOLDER } from "./planFixture.mjs";

const SCRIPT_OF_A_FAILURE = /^[A-Z]{2}\.mjs$/;

const listFoldersIn = folder => fs.readdirSync(folder, { withFileTypes: true }).filter(entry => entry.isDirectory()).map(entry => path.join(folder, entry.name));

const listFailureFolders = checksFolder => listFoldersIn(checksFolder).flatMap(listFoldersIn);

const listFileNamesAtTheRoot = failureFolder => fs.readdirSync(failureFolder, { withFileTypes: true }).filter(entry => !entry.isDirectory()).map(entry => entry.name);

function listFilesBesideTheScripts(checksFolder) {
  return listFailureFolders(checksFolder).flatMap(failureFolder => listFileNamesAtTheRoot(failureFolder)
    .filter(fileName => !SCRIPT_OF_A_FAILURE.test(fileName))
    .map(fileName => path.relative(checksFolder, path.join(failureFolder, fileName)).split(path.sep).join("/")));
}

function writeEmptyFiles(folder, filePaths) {
  for (const filePath of filePaths) {
    fs.mkdirSync(path.dirname(path.join(folder, filePath)), { recursive: true });
    fs.writeFileSync(path.join(folder, filePath), "");
  }
}

test("should find only the script of the failure at the root of each failure folder when it reads the shipped checks folder", () => {
  // when
  const scriptCounts = listFailureFolders(SHIPPED_CHECKS_FOLDER).map(folder => listFileNamesAtTheRoot(folder).filter(fileName => SCRIPT_OF_A_FAILURE.test(fileName)).length);
  const filesBesideTheScripts = listFilesBesideTheScripts(SHIPPED_CHECKS_FOLDER);

  // then
  assert.ok(scriptCounts.length > 0);
  assert.deepEqual([...new Set(scriptCounts)], [1]);
  assert.deepEqual(filesBesideTheScripts, []);
});

test("should name a file when it stands beside the script of a failure and not in a subfolder", () => {
  // given
  const checksFolder = createTemporaryFolder("failure-folders-");
  writeEmptyFiles(checksFolder, ["Run.mjs", "simplicity/slow-door/SD.mjs", "simplicity/slow-door/DoorWords.mjs", "simplicity/slow-door/hinges/HingeWords.mjs"]);

  // when
  const filesBesideTheScripts = listFilesBesideTheScripts(checksFolder);

  // then
  assert.deepEqual(filesBesideTheScripts, ["simplicity/slow-door/DoorWords.mjs"]);
});
