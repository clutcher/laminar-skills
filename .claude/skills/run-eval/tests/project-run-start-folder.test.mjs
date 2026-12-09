// Checks that a project run starts only in the chosen repository of a registered project, so the plugin reads its conventions by itself.
// usage: node --test .claude/skills/run-eval/tests/project-run-start-folder.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LOCAL_SETTINGS_PATH, PROJECTS_FOLDER_PATH, SHARED_SETTINGS_PATH, findRepositoryRoot, readMaintainerSettings } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import { checkStartFolder } from "../scripts/project-run/check-start-folder.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const LIVE_SHARED_SETTINGS_TEXT = fs.readFileSync(path.join(findRepositoryRoot(HERE), SHARED_SETTINGS_PATH), "utf8");
const CHECK_SCRIPT = path.join(HERE, "../scripts/project-run/check-start-folder.mjs");
const FOLDER_PREFIX = "project-run-start-folder-";
const EXIT_USAGE = 2;

function createTemporaryFolder(context) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), FOLDER_PREFIX));
  context.after(() => removeTemporaryFolder(folder));
  return folder;
}

function removeTemporaryFolder(folder) {
  if (path.dirname(folder) === os.tmpdir() && path.basename(folder).startsWith(FOLDER_PREFIX)) {
    fs.rmSync(folder, { recursive: true, force: true });
  }
}

function createRepository(folder) {
  fs.mkdirSync(folder, { recursive: true });
  execFileSync("git", ["init", "--quiet"], { cwd: folder, stdio: "ignore" });
}

function writeFile(root, relativePath, text) {
  const file = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

// A maintainer repository that registers the client folder globex, which holds the repositories billing-api and ledger, by its project folder alone.
function readProjectsOfAClientFolder(context) {
  const workspace = createTemporaryFolder(context);
  const maintainerRoot = path.join(workspace, "maintainer");
  const projectsRoot = path.join(workspace, "work");
  createRepository(maintainerRoot);
  writeFile(maintainerRoot, SHARED_SETTINGS_PATH, LIVE_SHARED_SETTINGS_TEXT);
  writeFile(maintainerRoot, LOCAL_SETTINGS_PATH, JSON.stringify({ projectsRoot }));
  fs.mkdirSync(path.join(maintainerRoot, PROJECTS_FOLDER_PATH, "globex"), { recursive: true });
  createRepository(path.join(projectsRoot, "globex", "billing-api"));
  createRepository(path.join(projectsRoot, "globex", "ledger"));

  return { projects: readMaintainerSettings({ repositoryRoot: maintainerRoot }).projects, clientFolder: path.join(projectsRoot, "globex"), maintainerRoot };
}

test("should return the chosen repository when the project run starts in it", (context) => {
  // given
  const { projects, clientFolder } = readProjectsOfAClientFolder(context);
  const ledgerFolder = path.join(clientFolder, "ledger");

  // when
  const repository = checkStartFolder(projects, "globex/ledger", ledgerFolder);

  // then
  assert.equal(repository.path, ledgerFolder);
});

test("should refuse a start in the maintainer repository and name the repository it expected", (context) => {
  // given
  const { projects, clientFolder, maintainerRoot } = readProjectsOfAClientFolder(context);

  // when
  const startInTheMaintainerRepository = () => checkStartFolder(projects, "globex/ledger", maintainerRoot);

  // then
  assert.throws(startInTheMaintainerRepository, new RegExp(`^Error: refused: a project run of globex/ledger starts in its repository ${path.join(clientFolder, "ledger")}, not in`));
});

test("should refuse a start in another repository of the same project", (context) => {
  // given
  const { projects, clientFolder } = readProjectsOfAClientFolder(context);

  // when
  const startInTheOtherRepository = () => checkStartFolder(projects, "globex/ledger", path.join(clientFolder, "billing-api"));

  // then
  assert.throws(startInTheOtherRepository, /^Error: refused: a project run of globex\/ledger starts in its repository/);
});

test("should refuse a start in a subfolder of the chosen repository", (context) => {
  // given
  const { projects, clientFolder } = readProjectsOfAClientFolder(context);
  const subfolder = path.join(clientFolder, "ledger", "src");
  fs.mkdirSync(subfolder);

  // when
  const startInTheSubfolder = () => checkStartFolder(projects, "globex/ledger", subfolder);

  // then
  assert.throws(startInTheSubfolder, /^Error: refused: a project run of globex\/ledger/);
});

test("should ask for name/repo when the project holds several repositories and none is named", (context) => {
  // given
  const { projects, clientFolder } = readProjectsOfAClientFolder(context);

  // when
  const startWithNoRepositoryNamed = () => checkStartFolder(projects, "globex", path.join(clientFolder, "ledger"));

  // then
  assert.throws(startWithNoRepositoryNamed, /holds 2 repositories, so ask for <name>\/<repo>/);
});

test("should refuse a project that is not registered", (context) => {
  // given
  const { projects, clientFolder } = readProjectsOfAClientFolder(context);

  // when
  const startInAnUnregisteredProject = () => checkStartFolder(projects, "umbrella", clientFolder);

  // then
  assert.throws(startInAnUnregisteredProject, /no registered project umbrella/);
});

test("should exit with the usage when the command names no project", () => {
  // when
  const run = spawnSync(process.execPath, [CHECK_SCRIPT], { encoding: "utf8" });

  // then
  assert.equal(run.status, EXIT_USAGE);
  assert.match(run.stderr, /usage: check-start-folder\.mjs --project/);
});
