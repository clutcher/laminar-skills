import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ARCHIVE, ARCHIVE_OF_FOLDERS } from "./archive-fixture.mjs";
import { runCommand } from "./asked-stages-fixture.mjs";
import { removeScratchRepositories, scratchChange } from "./scratch-change.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

test.after(removeScratchRepositories);

const FILES_WITH_LINES_OF_THE_SOURCES = Object.freeze(["abstractions.json", "code-graph.json", "enrichments.json"]);

const FOLDERS_WITH_LINES_OF_THE_SOURCES = Object.freeze(["given-files", "source"]);

const listFilesOfTheFolder = (run, folder) => fs.readdirSync(path.join(run, folder), { recursive: true, withFileTypes: true }).filter(entry => entry.isFile()).map(entry => path.join(entry.parentPath, entry.name));

const readModeOf = file => (fs.statSync(file).mode & 0o777).toString(8);

test("should let only the owner read each file that holds lines of the sources, also one that an earlier review left open to everyone", { skip: process.platform === "win32" }, async () => {
  // given
  const { repository } = scratchChange({ "README.md": ["# Archive"] }, { [ARCHIVE]: ARCHIVE_OF_FOLDERS });
  const run = path.join(createTemporaryFolder("modes-"), "run");
  fs.mkdirSync(run);
  for (const file of FILES_WITH_LINES_OF_THE_SOURCES) fs.writeFileSync(path.join(run, file), "{}", { mode: 0o644 });

  // when
  await runCommand(["extract", "--run", run, "--repo", repository, "--files", ARCHIVE], repository);
  await runCommand(["plan", "--run", run], repository);
  await runCommand(["next", "--run", run, "--approved"], repository);

  // then
  const files = [...FILES_WITH_LINES_OF_THE_SOURCES.map(file => path.join(run, file)), ...FOLDERS_WITH_LINES_OF_THE_SOURCES.flatMap(folder => listFilesOfTheFolder(run, folder))];
  assert.ok(files.length > FILES_WITH_LINES_OF_THE_SOURCES.length + FOLDERS_WITH_LINES_OF_THE_SOURCES.length);
  assert.deepEqual(files.filter(file => readModeOf(file) !== "600").map(file => path.relative(run, file)), []);
});
