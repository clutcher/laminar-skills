import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LOCAL_SETTINGS_KEYS, LOCAL_SETTINGS_PATH, PROJECTS_FOLDER_PATH, SHARED_SETTINGS_PATH, findProjectRepository, readMaintainerSettings } from "../../scripts/settings/MaintainerSettings.mjs";

const REPOSITORY_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");
const LIVE_SHARED_SETTINGS_TEXT = fs.readFileSync(path.join(REPOSITORY_ROOT, SHARED_SETTINGS_PATH), "utf8");
const FIXTURE_HOME = "/tmp/laminar-review/fixture-home";
const FOLDER_PREFIX = "maintainer-settings-";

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

function runGit(folder, gitArguments) {
  execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", ...gitArguments], { cwd: folder, stdio: "ignore" });
}

function writeFile(root, relativePath, text) {
  const file = path.join(root, relativePath);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

function createRepositoryWithTheSharedSettings(context) {
  const repositoryRoot = path.join(createTemporaryFolder(context), "repository");
  fs.mkdirSync(repositoryRoot);
  runGit(repositoryRoot, ["init", "--quiet", "--initial-branch=main"]);
  writeFile(repositoryRoot, SHARED_SETTINGS_PATH, LIVE_SHARED_SETTINGS_TEXT);
  return repositoryRoot;
}

function writeLocalSettings(root, localSettings) {
  writeFile(root, LOCAL_SETTINGS_PATH, JSON.stringify(localSettings));
}

function createProjectRepository(folder, remoteUrl) {
  fs.mkdirSync(folder, { recursive: true });
  runGit(folder, ["init", "--quiet"]);
  runGit(folder, ["remote", "add", "origin", remoteUrl]);
}

test("should read the shared defaults when no local settings exist", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);
  const sharedSettings = JSON.parse(LIVE_SHARED_SETTINGS_TEXT);

  // when
  const settings = readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // then
  assert.equal(settings.localSettingsFile, null);
  assert.equal(settings.projectsRoot, path.resolve(settings.mainWorktreeRoot, sharedSettings.projectsRoot));
  assert.deepEqual(settings.spending, sharedSettings.spending);
  assert.deepEqual(settings.clientWords, []);
  assert.deepEqual(settings.projects, []);
  assert.equal(settings.excluded, null);
  assert.deepEqual(settings.bannedStrings, []);
  assert.equal(settings.book.found, false);
  assert.equal(settings.reviewScripts.folder, path.join(repositoryRoot, "plugins/laminar/skills/review/scripts"));
});

test("should let the local settings override the shared settings and expand each path under the home folder", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);
  writeLocalSettings(repositoryRoot, {
    projectsRoot: "~/repositories",
    gateFolder: "~/gate",
    measurementSetFolder: "/srv/measurement-set",
    excluded: { folder: "~/never-in-the-tree", bannedStrings: ["a marker string"] },
    forbiddenReferences: ["quartermaster-notes"],
    spending: { abTestOrReplayDollarsWithoutAsking: 50 },
    evalCasesAtOnce: 12,
  });

  // when
  const settings = readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // then
  assert.equal(settings.localSettingsFile, path.join(repositoryRoot, LOCAL_SETTINGS_PATH));
  assert.equal(settings.projectsRoot, path.join(FIXTURE_HOME, "repositories"));
  assert.equal(settings.gateFolder, path.join(FIXTURE_HOME, "gate"));
  assert.equal(settings.measurementSetFolder, "/srv/measurement-set");
  assert.deepEqual(settings.excluded, { folder: path.join(FIXTURE_HOME, "never-in-the-tree"), namesThatAreNotExcludedFiles: [] });
  assert.deepEqual(settings.bannedStrings, ["a marker string"]);
  assert.deepEqual(settings.forbiddenReferences.slice(-1), ["quartermaster-notes"]);
  assert.ok(settings.forbiddenReferences.includes(".workspace/"));
  assert.equal(settings.spending.abTestOrReplayDollarsWithoutAsking, 50);
  assert.equal(settings.spending.fullSuiteNeedsGo, JSON.parse(LIVE_SHARED_SETTINGS_TEXT).spending.fullSuiteNeedsGo);
  assert.equal(settings.evalCasesAtOnce, 12);
});

test("should read the local settings and the project folders of the main worktree when it reads from a linked worktree", (context) => {
  // given
  const mainRoot = createRepositoryWithTheSharedSettings(context);
  const linkedRoot = path.join(path.dirname(mainRoot), "linked");
  writeFile(mainRoot, "README.md", "# Fixture\n");
  runGit(mainRoot, ["add", "README.md"]);
  runGit(mainRoot, ["commit", "--quiet", "-m", "fixture"]);
  runGit(mainRoot, ["worktree", "add", "--quiet", "-b", "linked", linkedRoot]);
  writeFile(linkedRoot, SHARED_SETTINGS_PATH, LIVE_SHARED_SETTINGS_TEXT);
  writeLocalSettings(mainRoot, { gateFolder: "~/gate-of-the-main-worktree" });
  writeLocalSettings(linkedRoot, { gateFolder: "~/gate-of-the-linked-worktree" });
  writeFile(mainRoot, `${PROJECTS_FOLDER_PATH}/acmecorp/words.txt`, "ledgerline\n");

  // when
  const settings = readMaintainerSettings({ repositoryRoot: linkedRoot, home: FIXTURE_HOME });

  // then
  assert.equal(fs.realpathSync(settings.mainWorktreeRoot), fs.realpathSync(mainRoot));
  assert.equal(settings.gateFolder, path.join(FIXTURE_HOME, "gate-of-the-main-worktree"));
  assert.deepEqual(settings.clientWords.map((clientWord) => clientWord.word), ["acmecorp", "ledgerline"]);
});

test("should resolve a relative book root from the main worktree when it reads from a linked worktree", (context) => {
  // given
  const mainRoot = createRepositoryWithTheSharedSettings(context);
  const linkedRoot = path.join(path.dirname(mainRoot), "linked");
  const bookRoot = path.join(path.dirname(mainRoot), "the-book");
  writeFile(mainRoot, "README.md", "# Fixture\n");
  runGit(mainRoot, ["add", "README.md"]);
  runGit(mainRoot, ["commit", "--quiet", "-m", "fixture"]);
  runGit(mainRoot, ["worktree", "add", "--quiet", "-b", "linked", linkedRoot]);
  writeFile(linkedRoot, SHARED_SETTINGS_PATH, LIVE_SHARED_SETTINGS_TEXT);
  fs.mkdirSync(path.join(bookRoot, "manuscript"), { recursive: true });
  writeLocalSettings(mainRoot, { book: { root: "../the-book" } });

  // when
  const settings = readMaintainerSettings({ repositoryRoot: linkedRoot, home: FIXTURE_HOME });

  // then
  assert.equal(settings.book.found, true);
  assert.equal(fs.realpathSync(settings.book.root), fs.realpathSync(bookRoot));
});

test("should read a book root with no book.yaml and no manuscript folder, that holds md files, as the manuscript folder itself", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);
  const bookRoot = path.join(path.dirname(repositoryRoot), "flat-book");
  writeFile(bookRoot, "010-chapter.md", "# Chapter\n");
  writeLocalSettings(repositoryRoot, { book: { root: bookRoot } });

  // when
  const settings = readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // then
  assert.equal(settings.book.found, true);
  assert.equal(settings.book.manuscriptFolder, bookRoot);
});

test("should keep the manuscript folder of the book.yaml layout and not read a book root with no md file as flat", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);
  const layeredBookRoot = path.join(path.dirname(repositoryRoot), "layered-book");
  const emptyBookRoot = path.join(path.dirname(repositoryRoot), "empty-book");
  writeFile(layeredBookRoot, "book.yaml", "version: 1\n");
  writeFile(layeredBookRoot, "README.md", "# Readme\n");
  fs.mkdirSync(path.join(layeredBookRoot, "manuscript"));
  fs.mkdirSync(emptyBookRoot);

  // when
  writeLocalSettings(repositoryRoot, { book: { root: layeredBookRoot } });
  const layered = readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });
  writeLocalSettings(repositoryRoot, { book: { root: emptyBookRoot } });
  const empty = readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // then
  assert.equal(layered.book.manuscriptFolder, path.join(layeredBookRoot, "manuscript"));
  assert.equal(empty.book.found, false);
});

test("should read the local settings of the linked worktree when the main worktree holds none", (context) => {
  // given
  const mainRoot = createRepositoryWithTheSharedSettings(context);
  const linkedRoot = path.join(path.dirname(mainRoot), "linked");
  writeFile(mainRoot, "README.md", "# Fixture\n");
  runGit(mainRoot, ["add", "README.md"]);
  runGit(mainRoot, ["commit", "--quiet", "-m", "fixture"]);
  runGit(mainRoot, ["worktree", "add", "--quiet", "-b", "linked", linkedRoot]);
  writeFile(linkedRoot, SHARED_SETTINGS_PATH, LIVE_SHARED_SETTINGS_TEXT);
  writeLocalSettings(linkedRoot, { gateFolder: "~/gate-of-the-linked-worktree" });

  // when
  const settings = readMaintainerSettings({ repositoryRoot: linkedRoot, home: FIXTURE_HOME });

  // then
  assert.equal(settings.gateFolder, path.join(FIXTURE_HOME, "gate-of-the-linked-worktree"));
});

test("should take the folder name, the owner and name of the origin remote and each line of words.txt as client words of the project with its alias", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);
  const projectsRoot = path.join(path.dirname(repositoryRoot), "work");
  createProjectRepository(path.join(projectsRoot, "acmecorp-ledger"), "git@git.example.com:acmecorp/ledger-service.git");
  writeLocalSettings(repositoryRoot, { projectsRoot });
  writeFile(repositoryRoot, `${PROJECTS_FOLDER_PATH}/acmecorp-ledger/project.json`, JSON.stringify({ alias: "p1" }));
  writeFile(repositoryRoot, `${PROJECTS_FOLDER_PATH}/acmecorp-ledger/words.txt`, "Ledgerline\n\nACMECORP\n");

  // when
  const settings = readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // then
  assert.deepEqual(settings.projects.map((project) => [project.alias, project.isRegistered]), [["p1", true]]);
  assert.deepEqual(settings.clientWords, [
    { word: "acmecorp-ledger", source: "its folder name", projectAlias: "project p1" },
    { word: "acmecorp", source: "its origin remote", projectAlias: "project p1" },
    { word: "ledger-service", source: "its origin remote", projectAlias: "project p1" },
    { word: "Ledgerline", source: "word 1 of its words.txt", projectAlias: "project p1" },
  ]);
});

test("should read the repository of a project from the path of its project file when it stands outside the projects root", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);
  const projectRepository = path.join(path.dirname(repositoryRoot), "elsewhere", "orbitfreight");
  createProjectRepository(projectRepository, "https://git.example.com/orbit-group/orbitfreight-api.git");
  writeFile(repositoryRoot, `${PROJECTS_FOLDER_PATH}/orbitfreight/project.json`, JSON.stringify({ alias: "p2", path: projectRepository }));

  // when
  const settings = readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // then
  assert.deepEqual(settings.clientWords.map((clientWord) => clientWord.word), ["orbitfreight", "orbit-group", "orbitfreight-api"]);
});

test("should register a project by its folder alone when the folder holds neither project.json nor words.txt", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);
  const projectsRoot = path.join(path.dirname(repositoryRoot), "work");
  createProjectRepository(path.join(projectsRoot, "hooli", "search-api"), "git@git.example.com:hooli-xyz/search-api.git");
  createProjectRepository(path.join(projectsRoot, "hooli", "mail-api"), "git@git.example.com:hooli-xyz/mail-api.git");
  writeLocalSettings(repositoryRoot, { projectsRoot });
  writeFile(repositoryRoot, `${PROJECTS_FOLDER_PATH}/hooli/notes/run-1.md`, "a note\n");

  // when
  const settings = readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // then
  assert.deepEqual(settings.projects.map((project) => [project.alias, project.isRegistered, project.repositories.length]), [[null, true, 2]]);
  assert.deepEqual(settings.clientWords.map((clientWord) => clientWord.word), ["hooli", "mail-api", "search-api", "hooli-xyz"]);
});

function createClientFolderOfTwoRepositories(repositoryRoot) {
  const projectsRoot = path.join(path.dirname(repositoryRoot), "work");
  const clientFolder = path.join(projectsRoot, "globex");
  createProjectRepository(path.join(clientFolder, "billing-api"), "git@git.example.com:globex-inc/billing-api.git");
  createProjectRepository(path.join(clientFolder, "services", "ledger"), "https://git.example.com/globex-inc/ledger-service.git");
  writeFile(clientFolder, "services/ledger/src/inner/README.md", "not searched\n");
  createProjectRepository(path.join(clientFolder, "services", "ledger", "vendored"), "git@git.example.com:other/vendored.git");
  writeLocalSettings(repositoryRoot, { projectsRoot });
  writeFile(repositoryRoot, `${PROJECTS_FOLDER_PATH}/globex/words.txt`, "Globexline\n");
  return clientFolder;
}

test("should read every repository below a client folder, a nested one too, as 1 project and stop at the first .git of each branch", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);
  const clientFolder = createClientFolderOfTwoRepositories(repositoryRoot);

  // when
  const settings = readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // then
  assert.deepEqual(settings.projects.map((project) => [project.isRegistered, project.repositories.map((repository) => repository.relativePath)]), [[true, ["billing-api", path.join("services", "ledger")]]]);
  assert.equal(settings.projects[0].repositories[1].path, path.join(clientFolder, "services", "ledger"));
});

test("should take the repository names, the remote words of each repository and words.txt as client words of a client folder", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);
  createClientFolderOfTwoRepositories(repositoryRoot);

  // when
  const settings = readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // then
  assert.deepEqual(settings.clientWords.map((clientWord) => clientWord.word), ["globex", "billing-api", "ledger", "globex-inc", "ledger-service", "Globexline"]);
});

function createLinkedWorktree(folder, mainRepository) {
  runGit(mainRepository, ["worktree", "add", "--quiet", "-b", path.basename(folder), folder]);
}

test("should read only the clones of a client folder and skip linked worktrees, hidden, node_modules and vendor folders", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);
  const projectsRoot = path.join(path.dirname(repositoryRoot), "work");
  const clientFolder = path.join(projectsRoot, "globex");
  createProjectRepository(path.join(clientFolder, "billing-api"), "git@git.example.com:globex-inc/billing-api.git");
  runGit(path.join(clientFolder, "billing-api"), ["commit", "--quiet", "--allow-empty", "-m", "initial"]);
  createLinkedWorktree(path.join(clientFolder, "billing-api-worktrees", "198341"), path.join(clientFolder, "billing-api"));
  createProjectRepository(path.join(clientFolder, "node_modules", "left-pad"), "git@git.example.com:other/left-pad.git");
  createProjectRepository(path.join(clientFolder, "vendor", "ledger-lib"), "git@git.example.com:other/ledger-lib.git");
  createProjectRepository(path.join(clientFolder, ".cache", "mirror"), "git@git.example.com:other/mirror.git");
  writeLocalSettings(repositoryRoot, { projectsRoot });
  writeFile(repositoryRoot, `${PROJECTS_FOLDER_PATH}/globex/words.txt`, "");

  // when
  const settings = readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // then
  assert.deepEqual(settings.projects[0].repositories.map((repository) => repository.relativePath), ["billing-api"]);
  assert.equal(settings.clientWords.some((clientWord) => clientWord.word === "198341"), false);
});

test("should keep the whole repository name as 1 client word and never take a generic word alone as a client word", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);
  const projectsRoot = path.join(path.dirname(repositoryRoot), "work");
  const clientFolder = path.join(projectsRoot, "globex");
  createProjectRepository(path.join(clientFolder, "Globex.Components"), "git@git.example.com:globex-inc/Globex.Components.git");
  createProjectRepository(path.join(clientFolder, "services"), "git@git.example.com:globex-inc/services.git");
  createProjectRepository(path.join(clientFolder, "api"), "git@git.example.com:globex-inc/api.git");
  writeLocalSettings(repositoryRoot, { projectsRoot });
  writeFile(repositoryRoot, `${PROJECTS_FOLDER_PATH}/globex/words.txt`, "");

  // when
  const settings = readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // then
  assert.deepEqual(settings.clientWords.map((clientWord) => clientWord.word), ["globex", "Globex.Components", "globex-inc"]);
});

test("should read 1 repository as a project with 1 repository whose relative path is empty", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);
  const projectsRoot = path.join(path.dirname(repositoryRoot), "work");
  createProjectRepository(path.join(projectsRoot, "initech"), "git@git.example.com:initech/portal.git");
  writeLocalSettings(repositoryRoot, { projectsRoot });
  writeFile(repositoryRoot, `${PROJECTS_FOLDER_PATH}/initech/words.txt`, "");

  // when
  const settings = readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // then
  assert.deepEqual(settings.projects[0].repositories.map((repository) => [repository.name, repository.relativePath]), [["initech", ""]]);
  assert.equal(findProjectRepository(settings.projects, "initech").path, path.join(projectsRoot, "initech"));
  assert.equal(findProjectRepository(settings.projects, "initech/initech").path, path.join(projectsRoot, "initech"));
});

test("should pick 1 repository of a client folder by name or by path and ask for name/repo where the project holds several", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);
  const clientFolder = createClientFolderOfTwoRepositories(repositoryRoot);
  const { projects } = readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // when
  const byName = findProjectRepository(projects, "globex/ledger");
  const byPath = findProjectRepository(projects, "globex/services/ledger");

  // then
  assert.equal(byName.path, path.join(clientFolder, "services", "ledger"));
  assert.equal(byPath.path, byName.path);
  assert.throws(() => findProjectRepository(projects, "globex"), /holds 2 repositories, so ask for <name>\/<repo>/);
  assert.throws(() => findProjectRepository(projects, "globex/payments"), /holds no repository payments/);
  assert.throws(() => findProjectRepository(projects, "umbrella"), /no registered project umbrella/);
});

test("should add the words of the legacy words file under the alias legacy", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);
  const legacyWordsFile = path.join(path.dirname(repositoryRoot), "legacy-words.txt");
  fs.writeFileSync(legacyWordsFile, "acmecorp\n");
  writeLocalSettings(repositoryRoot, { legacyClientWordsFile: legacyWordsFile });

  // when
  const settings = readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // then
  assert.deepEqual(settings.clientWords, [{ word: "acmecorp", source: "word 1 of the legacy words file", projectAlias: "project legacy" }]);
});

test("should refuse local settings that hold an unknown key", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);
  writeLocalSettings(repositoryRoot, { legacyClientWordFile: "~/words.txt" });

  // when
  const readSettings = () => readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // then
  assert.throws(readSettings, /holds the unknown key\(s\) legacyClientWordFile/);
});

test("should refuse a legacy words file that does not exist", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);
  writeLocalSettings(repositoryRoot, { legacyClientWordsFile: "~/no-such-words.txt" });

  // when
  const readSettings = () => readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // then
  assert.throws(readSettings, /legacy words file .* does not exist/);
});

test("should return settings that no reader can change", (context) => {
  // given
  const repositoryRoot = createRepositoryWithTheSharedSettings(context);

  // when
  const settings = readMaintainerSettings({ repositoryRoot, home: FIXTURE_HOME });

  // then
  assert.equal(Object.isFrozen(settings), true);
  assert.equal(Object.isFrozen(settings.spending), true);
  assert.equal(Object.isFrozen(settings.shipped.prose), true);
});

const SCHEMA_FILE = ".claude/maintainer-settings.schema.json";
const EXAMPLE_FILE = ".claude/maintainer-settings.local.example.json";

function readRepositoryJson(relativePath) {
  return JSON.parse(fs.readFileSync(path.join(REPOSITORY_ROOT, relativePath), "utf8"));
}

async function compileSchemaPart(schemaReference) {
  const { default: Ajv2020 } = await import("ajv/dist/2020.js");
  const ajv = new Ajv2020({ allErrors: true, strict: false });
  ajv.addSchema(readRepositoryJson(SCHEMA_FILE));
  return ajv.getSchema(schemaReference);
}

test("should hold shared settings that the schema accepts", async () => {
  // given
  const validateSharedSettings = await compileSchemaPart("maintainer-settings.schema.json");

  // when
  const isValid = validateSharedSettings(JSON.parse(LIVE_SHARED_SETTINGS_TEXT));

  // then
  assert.deepEqual(validateSharedSettings.errors ?? [], []);
  assert.equal(isValid, true);
});

test("should hold an example of the local settings that the schema accepts", async () => {
  // given
  const validateLocalSettings = await compileSchemaPart("maintainer-settings.schema.json#/$defs/localSettings");

  // when
  const isValid = validateLocalSettings(readRepositoryJson(EXAMPLE_FILE));

  // then
  assert.deepEqual(validateLocalSettings.errors ?? [], []);
  assert.equal(isValid, true);
});

test("should accept in the loader exactly the keys of the local settings that the schema lists", () => {
  // given
  const schemaKeys = Object.keys(readRepositoryJson(SCHEMA_FILE).$defs.localSettings.properties);

  // when
  const loaderKeys = [...LOCAL_SETTINGS_KEYS];

  // then
  assert.deepEqual(loaderKeys.sort(), schemaKeys.sort());
});
