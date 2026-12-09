import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { FixtureRepository } from "../../run-checklist/tests/rules/support/FixtureRepository.mjs";
import { SLICE_PATH, sliceTextOf, writeVocabularyFixture } from "../../run-checklist/tests/rules/support/VocabularyFixture.mjs";
import { findRepositoryRoot, readMaintainerSettings } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import { execFileSync } from "node:child_process";
import { getBmadSettingsProblems } from "../scripts/check-bmad.mjs";
import { checkBmad, checkBmadInstall, checkClaudeCodeVersion, checkEnabledPlugins, checkNodeVersion, checkPythonVersion, checkUv, getLocalSettingsGiven, listProjects, runSetup, writeLocalSettings, writeProjectFiles } from "../scripts/setup.mjs";

const LIVE_ROOT = findRepositoryRoot(import.meta.dirname);
const SKILLS_TO_COPY = ["hook-scripts/scripts", "set-up-clone/scripts", "run-checklist/scripts"];
const LOCAL_SETTINGS_FILE = ".claude/maintainer-settings.local.json";

function copyTheToolsInto(repository) {
  for (const skillFolder of SKILLS_TO_COPY) {
    fs.cpSync(path.join(LIVE_ROOT, ".claude/skills", skillFolder), path.join(repository.repositoryRoot, ".claude/skills", skillFolder), { recursive: true, filter: (source) => !source.includes(`${path.sep}fake-run`) });
  }

  for (const file of [".claude/package.json", ".claude/settings.json"]) {
    repository.writeFile(file, fs.readFileSync(path.join(LIVE_ROOT, file), "utf8"));
  }

  return repository.writeSettingsIntoTheRepository();
}

function createCloneWithoutLocalSettings(context) {
  const repository = copyTheToolsInto(new FixtureRepository());
  context.after(() => repository.remove());
  fs.rmSync(path.join(repository.repositoryRoot, LOCAL_SETTINGS_FILE));

  return repository;
}

test("should give only the keys that were given a value", () => {
  assert.deepEqual(getLocalSettingsGiven({ "book-root": "/b" }), { book: { root: "/b" } });
  assert.deepEqual(getLocalSettingsGiven({}), {});
  assert.deepEqual(getLocalSettingsGiven({ "gate-folder": "/g", "excluded-folder": "/e" }), { gateFolder: "/g", excluded: { folder: "/e" } });
});

test("should write the local settings with the given keys only and no shared default", (context) => {
  const repository = createCloneWithoutLocalSettings(context);

  const result = writeLocalSettings(repository.repositoryRoot, { book: { root: "/b" } });

  assert.equal(result.written, true);
  assert.deepEqual(Object.keys(JSON.parse(repository.readFile(LOCAL_SETTINGS_FILE))), ["$schema", "book"]);
});

test("should never overwrite an existing local settings file", (context) => {
  const repository = createCloneWithoutLocalSettings(context);
  repository.writeFile(LOCAL_SETTINGS_FILE, "{\"evalCasesAtOnce\": 3}\n");

  const result = writeLocalSettings(repository.repositoryRoot, { book: { root: "/b" } });

  assert.equal(result.written, false);
  assert.equal(repository.readFile(LOCAL_SETTINGS_FILE), "{\"evalCasesAtOnce\": 3}\n");
});

test("should write nothing and say what to give where no value was given", (context) => {
  const repository = createCloneWithoutLocalSettings(context);

  const result = writeLocalSettings(repository.repositoryRoot, {});

  assert.equal(result.written, false);
  assert.match(result.text, /--book-root/);
  assert.equal(repository.readFile(LOCAL_SETTINGS_FILE), null);
});

test("should write a project file once and leave an existing one", (context) => {
  const repository = createCloneWithoutLocalSettings(context);

  const first = writeProjectFiles(repository.repositoryRoot, ["shop=/somewhere/shop"]);
  const second = writeProjectFiles(repository.repositoryRoot, ["shop=/elsewhere/shop"]);

  assert.match(first[0], /^READY/);
  assert.match(second[0], /^NOTE/);
  assert.equal(JSON.parse(repository.readFile(".workspace/projects/shop/project.json")).path, "/somewhere/shop");
});

test("should report a node that is older than the package file wants", (context) => {
  const repository = createCloneWithoutLocalSettings(context);

  assert.equal(checkNodeVersion(repository.repositoryRoot, "20.1.0").ready, false);
  assert.equal(checkNodeVersion(repository.repositoryRoot, "22.0.0").ready, true);
});

test("should report a python older than 3.11 as missing with a hint, and 3.11 or later as ready", () => {
  const olderVersion = checkPythonVersion("Python 3.10.12\n");

  assert.equal(olderVersion.ready, false);
  assert.match(olderVersion.text, /older than 3\.11; install Python 3\.11 or later/);
  assert.deepEqual(checkPythonVersion("Python 3.11.0\n"), { ready: true, text: "Python 3.11.0" });
  assert.equal(checkPythonVersion("Python 3.13.1").ready, true);
  assert.equal(checkPythonVersion("").ready, false);
});

test("should report a Claude Code that is older than 2.1.277, because it does not read AGENTS.md by default", () => {
  const olderVersion = checkClaudeCodeVersion("2.1.276 (Claude Code)");

  assert.equal(olderVersion.ready, false);
  assert.match(olderVersion.text, /older than 2\.1\.277 and does not read AGENTS\.md by default/);
  assert.equal(checkClaudeCodeVersion("2.0.999 (Claude Code)").ready, false);
  assert.equal(checkClaudeCodeVersion("2.1.277 (Claude Code)").ready, true);
  assert.equal(checkClaudeCodeVersion("2.10.0 (Claude Code)").ready, true);
});

test("should report a missing Claude Code when its version cannot be read", () => {
  const missingVersion = checkClaudeCodeVersion("");

  assert.equal(missingVersion.ready, false);
  assert.match(missingVersion.text, /gave no version/);
});

test("should write the local file, build no slice and report the tracked slice as ready in a clone with no book and no projects", (context) => {
  const repository = createCloneWithoutLocalSettings(context).writeFile(SLICE_PATH, sliceTextOf());

  const { lines } = runSetup(repository.repositoryRoot, { "skip-packages": true });

  assert.ok(lines.some((line) => /^NOTE {2}local settings: .*no value was given/.test(line)));
  assert.ok(lines.some((line) => /^READY {2}glossary slice: the tracked slice at .*book-glossary-slice\.md is used; building it is skipped/.test(line)));
  assert.ok(!lines.some((line) => /^MISSING {2}glossary slice/.test(line)));
  assert.ok(lines.some((line) => /^READY {2}hooks:/.test(line)));
  assert.equal(repository.readFile(SLICE_PATH), sliceTextOf());
});

test("should report a missing tracked slice when no glossary is found to build it", (context) => {
  const repository = createCloneWithoutLocalSettings(context);

  const { lines } = runSetup(repository.repositoryRoot, { "skip-packages": true });

  assert.ok(lines.some((line) => /^MISSING {2}glossary slice: the tracked slice .* is missing/.test(line)));
});

test("should build the slice from the glossary option of the build script and write no home path", (context) => {
  const repository = writeVocabularyFixture(createCloneWithoutLocalSettings(context));
  const glossaryFile = path.join(repository.bookRoot, "rules/glossary.md");

  execFileSync(process.execPath, [path.join(repository.repositoryRoot, ".claude/skills/set-up-clone/scripts/build-book-slice.mjs"), "--root", repository.repositoryRoot, "--glossary", glossaryFile], { encoding: "utf8" });

  assert.match(repository.readFile(SLICE_PATH), /^The glossary of the book, cut down to the term/);
  assert.ok(!repository.readFile(SLICE_PATH).includes(repository.bookRoot));
});

test("should keep the slice byte for byte when the entries are the same and rebuild it when an entry changes", (context) => {
  const repository = writeVocabularyFixture(createCloneWithoutLocalSettings(context));
  const glossaryFile = path.join(repository.bookRoot, "rules/glossary.md");
  const buildScript = path.join(repository.repositoryRoot, ".claude/skills/set-up-clone/scripts/build-book-slice.mjs");
  const buildSlice = () => execFileSync(process.execPath, [buildScript, "--root", repository.repositoryRoot, "--glossary", glossaryFile], { encoding: "utf8" });

  buildSlice();
  const firstText = repository.readFile(SLICE_PATH);
  buildSlice();

  assert.equal(repository.readFile(SLICE_PATH), firstText);

  fs.writeFileSync(path.join(repository.repositoryRoot, SLICE_PATH), repository.readFile(SLICE_PATH).replace(/\n\n/, "\n\nchanged entry\n\n"));
  buildSlice();

  assert.equal(repository.readFile(SLICE_PATH), firstText);
  assert.ok(!repository.readFile(SLICE_PATH).includes("changed entry"));
});

test("should write the local file with the book root and build the slice where the book is found", (context) => {
  const repository = writeVocabularyFixture(createCloneWithoutLocalSettings(context));

  const { lines } = runSetup(repository.repositoryRoot, { "skip-packages": true, "book-root": repository.bookRoot });

  assert.ok(lines.some((line) => /^READY {2}local settings: .*written/.test(line)));
  assert.deepEqual(Object.keys(JSON.parse(repository.readFile(LOCAL_SETTINGS_FILE))), ["$schema", "book"]);
  assert.ok(lines.some((line) => /^READY {2}glossary slice: glossary slice built/.test(line)));
});

test("should report a hook script that is missing", (context) => {
  const repository = createCloneWithoutLocalSettings(context);
  fs.rmSync(path.join(repository.repositoryRoot, ".claude/skills/hook-scripts/scripts/editCheck.mjs"));

  const { lines } = runSetup(repository.repositoryRoot, { "skip-packages": true, "skip-slice": true });

  assert.ok(lines.some((line) => /^MISSING {2}hooks: .*editCheck\.mjs does not exist/.test(line)));
});

function writeInstalledPlugins(context, versionsByName) {
  const configFolder = fs.mkdtempSync(path.join(os.tmpdir(), "claude-config-"));
  context.after(() => fs.rmSync(configFolder, { recursive: true, force: true }));
  fs.mkdirSync(path.join(configFolder, "plugins"));
  const plugins = Object.fromEntries(Object.entries(versionsByName).map(([name, version]) => [name, [{ scope: "user", version }]]));
  fs.writeFileSync(path.join(configFolder, "plugins/installed_plugins.json"), JSON.stringify({ version: 2, plugins }));

  return configFolder;
}

test("should report a required BMad plugin that is not installed", (context) => {
  const configFolder = writeInstalledPlugins(context, { "bmad-core-tools@bmad": "7.3.0" });

  const result = checkBmad(LIVE_ROOT, configFolder);

  assert.equal(result.ready, false);
  assert.match(result.text, /bmad-method@bmad is not installed/);
  assert.doesNotMatch(result.text, /bmad-core-tools@bmad is not installed/);
});

test("should accept BMad plugins of any version", (context) => {
  const configFolder = writeInstalledPlugins(context, { "bmad-method@bmad": "9.0.0", "bmad-core-tools@bmad": "7.2.1" });

  assert.equal(checkBmad(LIVE_ROOT, configFolder).ready, true);
});

test("should report a BMad marketplace without auto-update and a plugin that is not enabled", () => {
  const problems = getBmadSettingsProblems({ extraKnownMarketplaces: { bmad: { source: { source: "github", repo: "bmad-code-org/bmad-plugins" } } }, enabledPlugins: { "bmad-method@bmad": true } });

  assert.equal(problems.length, 2);
  assert.match(problems.join("; "), /bmad-core-tools@bmad is not enabled/);
  assert.match(problems.join("; "), /auto-update of the marketplace bmad is not on/);
});

test("should accept the project settings of this repository", () => {
  assert.deepEqual(getBmadSettingsProblems(JSON.parse(fs.readFileSync(path.join(LIVE_ROOT, ".claude/settings.json"), "utf8"))), []);
});

test("should list a single-repository project in 1 line and a client folder with its repositories, nested ones included", (context) => {
  const repository = createCloneWithoutLocalSettings(context);
  const projectsRoot = fs.mkdtempSync(path.join(os.tmpdir(), "setup-projects-"));
  context.after(() => fs.rmSync(projectsRoot, { recursive: true, force: true }));
  const initRepository = (folder) => {
    fs.mkdirSync(folder, { recursive: true });
    execFileSync("git", ["init", "--quiet"], { cwd: folder, stdio: "ignore" });
  };
  initRepository(path.join(projectsRoot, "initech"));
  initRepository(path.join(projectsRoot, "globex", "billing-api"));
  initRepository(path.join(projectsRoot, "globex", "services", "ledger"));
  for (const projectName of ["globex", "initech", "umbrella"]) {
    repository.writeProjectFolder(projectName, { projectFile: { path: path.join(projectsRoot, projectName) } });
  }

  const lines = listProjects(readMaintainerSettings({ repositoryRoot: repository.repositoryRoot, home: os.homedir() }));

  assert.deepEqual(lines, [
    `READY  project globex: 2 repositories at or below ${path.join(projectsRoot, "globex")}`,
    "READY    repository globex/billing-api",
    `READY    repository globex/${path.join("services", "ledger")}`,
    `READY  project initech: 1 repository at or below ${path.join(projectsRoot, "initech")}`,
    `MISSING  project umbrella: no git repository at or below ${path.join(projectsRoot, "umbrella")}`,
  ]);
});

test("should not call BMad ready when only the plugins are enabled and its project install is missing", (context) => {
  const repository = new FixtureRepository();
  context.after(() => repository.remove());

  const result = checkBmadInstall(repository.repositoryRoot);

  assert.equal(result.ready, false);
  assert.match(result.text, /run \/bmad setup/);
});

test("should call BMad ready when its project install exists", (context) => {
  const repository = new FixtureRepository().writeFile("_bmad/scripts/config_utils.py", "# BMad\n");
  context.after(() => repository.remove());

  assert.equal(checkBmadInstall(repository.repositoryRoot).ready, true);
});

test("should report a missing uv with the install hint and accept a version line", () => {
  const missing = checkUv("");

  assert.equal(missing.ready, false);
  assert.match(missing.text, /uv is missing.*install uv/);
  assert.equal(checkUv("uv 0.5.11 (abc 2025-01-01)").ready, true);
});

test("should report an enabled plugin that is not installed with its install command", () => {
  const listed = [{ id: "bmad-core-tools@bmad", scope: "local", enabled: true, projectPath: LIVE_ROOT }, { id: "bmad-method@bmad", scope: "project", enabled: true, projectPath: "/elsewhere" }];

  const result = checkEnabledPlugins(LIVE_ROOT, listed);

  assert.equal(result.ready, false);
  assert.match(result.text, /bmad-method@bmad is enabled .* not installed .*claude plugin marketplace add bmad-code-org\/bmad-plugins, then claude plugin install bmad-method@bmad --scope project, check git status after/);
  assert.doesNotMatch(result.text, /bmad-core-tools@bmad is enabled/);
});

test("should accept enabled plugins installed for this project or for the user", () => {
  const listed = [{ id: "bmad-core-tools@bmad", scope: "user", enabled: true }, { id: "bmad-method@bmad", scope: "project", enabled: true, projectPath: LIVE_ROOT }];

  assert.equal(checkEnabledPlugins(LIVE_ROOT, listed).ready, true);
  assert.equal(checkEnabledPlugins(LIVE_ROOT, null).ready, false);
});
