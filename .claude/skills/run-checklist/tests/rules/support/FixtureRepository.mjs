import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LOCAL_SETTINGS_PATH, PROJECTS_FOLDER_PATH, SHARED_SETTINGS_PATH, findRepositoryRoot } from "../../../scripts/settings/MaintainerSettings.mjs";
import { readWorkingTreeContent } from "../../../scripts/files/TreeContent.mjs";
import { writeCleanCheckStamp } from "../../../scripts/report/CleanCheckStamp.mjs";

const supportFolder = path.dirname(fileURLToPath(import.meta.url));
const checkScript = path.resolve(supportFolder, "../../../scripts/check.mjs");
const liveSharedSettingsFile = path.join(findRepositoryRoot(supportFolder), SHARED_SETTINGS_PATH);
const CHECKS_OF_ABSENT_FILES = ["manifest-versions", "vocabulary-consistency", "guide-records", "question-agents", "skill-inputs"];
const FIXTURE_HOME = "/tmp/laminar-review/fixture-home";

export const BANNED_PROMPT_SOURCE = "copied out of the vendor program";
export const BANNED_PROGRAM_SIZE = "318 MB";

export const BOOK_LINES = [
  "# How Abstraction Design Prevents Errors",
  "",
  "A boundary that hides its state controls every transition into it, so no caller can leave it half changed.",
  "The extra mapping into a separate set of classes is the price of the boundary, and it lets each module change its own classes without breaking the other.",
];

export class FixtureRepository {
  #localSettings;

  constructor() {
    this.folder = fs.mkdtempSync(path.join(os.tmpdir(), "rules-check-"));
    this.repositoryRoot = path.join(this.folder, "repository");
    this.bookRoot = path.join(this.folder, "book");
    this.excludedFolder = path.join(this.folder, "excluded");
    this.settingsFile = path.join(this.folder, "maintainer-settings.json");
    this.localSettingsFile = path.join(this.folder, "maintainer-settings.local.json");
    this.environment = { ...process.env, HOME: FIXTURE_HOME };
    fs.mkdirSync(this.repositoryRoot);
    this.#git(["init", "--quiet"]);
    this.writeConfig((config) => config);
    this.writeLocalSettings(() => ({
      book: { root: this.bookRoot },
      excluded: { folder: this.excludedFolder, namesThatAreNotExcludedFiles: ["README.md"], bannedStrings: [BANNED_PROMPT_SOURCE, BANNED_PROGRAM_SIZE] },
    }));
  }

  writeFile(relativePath, text) {
    const filePath = path.join(this.repositoryRoot, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, text);
    return this;
  }

  writeBook(lines = BOOK_LINES) {
    fs.mkdirSync(path.join(this.bookRoot, "manuscript"), { recursive: true });
    fs.writeFileSync(path.join(this.bookRoot, "book.yaml"), "version: 1\nbook:\n  title: Laminar Software Design\n");
    fs.writeFileSync(path.join(this.bookRoot, "manuscript", "180-chapter-8.md"), `${lines.join("\n")}\n`);
    return this;
  }

  writeBookFile(relativePath, text) {
    const filePath = path.join(this.bookRoot, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, text);
    return this;
  }

  writeExcludedFiles(names) {
    fs.mkdirSync(this.excludedFolder, { recursive: true });
    names.forEach((name) => fs.writeFileSync(path.join(this.excludedFolder, name), "private\n"));
    return this;
  }

  writeClientWords(words) {
    return this.writeProjectFolder("fixture-client", { words });
  }

  writeProjectFolder(projectName, { projectFile = null, words = [] } = {}) {
    const projectFolder = path.join(PROJECTS_FOLDER_PATH, projectName);

    if (projectFile) {
      this.writeFile(path.join(projectFolder, "project.json"), JSON.stringify(projectFile));
    }

    return this.writeFile(path.join(projectFolder, "words.txt"), `${words.join("\n")}\n`);
  }

  writeConfig(change) {
    const config = JSON.parse(fs.readFileSync(liveSharedSettingsFile, "utf8"));
    config.allowances = [];
    fs.writeFileSync(this.settingsFile, JSON.stringify(change(config), null, 2));
    return this;
  }

  writeConfigWithoutChecksOfAbsentFiles(change = (config) => config) {
    const checksOfAbsentFiles = Object.fromEntries(CHECKS_OF_ABSENT_FILES.map((checkName) => [checkName, "off"]));

    return this.writeConfig((config) => change({ ...config, checks: { ...config.checks, ...checksOfAbsentFiles } }));
  }

  writeLocalSettings(change) {
    this.#localSettings = change(this.#localSettings ?? {});
    fs.writeFileSync(this.localSettingsFile, JSON.stringify(this.#localSettings, null, 2));
    return this;
  }

  withoutLocalSettings() {
    this.localSettingsFile = null;
    return this;
  }

  writeSettingsIntoTheRepository() {
    this.writeFile(SHARED_SETTINGS_PATH, fs.readFileSync(this.settingsFile, "utf8"));
    return this.writeFile(LOCAL_SETTINGS_PATH, fs.readFileSync(this.localSettingsFile, "utf8"));
  }

  writeChecklistStamp(skippedChecks = []) {
    const { checklist } = JSON.parse(fs.readFileSync(this.settingsFile, "utf8"));
    writeCleanCheckStamp(path.join(this.repositoryRoot, checklist.stampFile), readWorkingTreeContent(this.repositoryRoot), skippedChecks);
    return this;
  }

  stage(relativePaths, { force = false } = {}) {
    this.#git(["add", ...(force ? ["-f"] : []), "--", ...relativePaths]);
    return this;
  }

  commit() {
    this.#git(["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", "commit", "--quiet", "--no-verify", "-m", "fixture"]);
    return this;
  }

  check(checkName, modeArguments = ["--all"]) {
    const result = spawnSync(
      process.execPath,
      [checkScript, ...modeArguments, "--format", "json", "--root", this.repositoryRoot, "--settings", this.settingsFile, ...this.#localSettingsArguments(), "--only", checkName],
      { cwd: this.repositoryRoot, env: this.environment, encoding: "utf8" },
    );

    if (result.status === 2) {
      throw new Error(`the check failed as a tool: ${result.stderr}`);
    }

    const output = JSON.parse(result.stdout);
    return { ...output, exitCode: result.status, places: output.items.map((item) => `${item.key} ${item.className}`) };
  }

  readFile(relativePath) {
    const filePath = path.join(this.repositoryRoot, relativePath);
    return fs.existsSync(filePath) ? fs.readFileSync(filePath, "utf8") : null;
  }

  remove() {
    if (path.dirname(this.folder) === os.tmpdir() && path.basename(this.folder).startsWith("rules-check-")) {
      fs.rmSync(this.folder, { recursive: true, force: true });
    }
  }

  #localSettingsArguments() {
    return this.localSettingsFile ? ["--local-settings", this.localSettingsFile] : [];
  }

  #git(gitArguments) {
    execFileSync("git", gitArguments, { cwd: this.repositoryRoot, stdio: "ignore" });
  }
}

export const FIXTURE_HOME_FOLDER = FIXTURE_HOME;
