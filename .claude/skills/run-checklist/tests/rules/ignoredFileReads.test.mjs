import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { RepositoryFiles } from "../../scripts/files/RepositoryFiles.mjs";

const FIRST_PATH = ".workspace/first.md";
const SECOND_PATH = ".workspace/second.md";
const TEXT_BEFORE_THE_FIRST_IS_TAKEN = "second file, as written before the scan";
const TEXT_AFTER_THE_FIRST_IS_TAKEN = "second file, as written after the first was taken";

function createRepositoryFolderWithIgnoredFiles() {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "ignored-reads-"));
  writeFile(folder, FIRST_PATH, "first file");
  writeFile(folder, SECOND_PATH, TEXT_BEFORE_THE_FIRST_IS_TAKEN);
  return folder;
}

function writeFile(folder, relativePath, text) {
  const filePath = path.join(folder, relativePath);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, text);
}

function removeFolder(folder) {
  if (path.dirname(folder) === os.tmpdir() && path.basename(folder).startsWith("ignored-reads-")) {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

function createRepositoryFilesOf(folder) {
  return new RepositoryFiles({
    repositoryRoot: folder,
    mode: "all",
    candidatePaths: [],
    readText: () => null,
    ignoredMaintainerPaths: [FIRST_PATH, SECOND_PATH],
  });
}

test("should read the next ignored file only after the check has taken the one before it", (context) => {
  // given
  const folder = createRepositoryFolderWithIgnoredFiles();
  context.after(() => removeFolder(folder));
  const taken = [];

  // when
  for (const file of createRepositoryFilesOf(folder).textFilesWithIgnoredMaintainerFilesIn([".workspace/*.md"])) {
    if (taken.length === 0) {
      writeFile(folder, SECOND_PATH, TEXT_AFTER_THE_FIRST_IS_TAKEN);
    }

    taken.push(file);
  }

  // then
  assert.deepEqual(taken.map((file) => file.path), [FIRST_PATH, SECOND_PATH]);
  assert.equal(taken[1].text, TEXT_AFTER_THE_FIRST_IS_TAKEN);
});
