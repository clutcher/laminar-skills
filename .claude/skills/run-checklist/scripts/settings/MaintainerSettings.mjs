import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { isGenericWord } from "./GenericWords.mjs";

export const SHARED_SETTINGS_PATH = ".claude/maintainer-settings.json";
export const LOCAL_SETTINGS_PATH = ".claude/maintainer-settings.local.json";
export const PROJECTS_FOLDER_PATH = ".workspace/projects";
export const LEGACY_PROJECT_ALIAS = "legacy";

const PROJECT_FILE_NAME = "project.json";
const PROJECT_WORDS_FILE_NAME = "words.txt";
const PROJECT_FILE_KEYS = ["alias", "path"];
export const LOCAL_SETTINGS_KEYS = Object.freeze([
  "$schema",
  "book",
  "projectsRoot",
  "gateFolder",
  "measurementSetFolder",
  "deciderRecordsFolder",
  "excluded",
  "forbiddenReferences",
  "spending",
  "effortArms",
  "evalCasesAtOnce",
  "leftOut",
  "legacyClientWordsFile",
]);
const REMOTE_NAME = "origin";
const GIT_ENTRY_NAME = ".git";
const FOLDERS_NEVER_SEARCHED = ["node_modules", "vendor", "vendors", "third_party"];
const DEFAULT_MANUSCRIPT_FOLDER = "manuscript";
const DEFAULT_GLOSSARY_FILE = "rules/glossary.md";
const HOME_PLACEHOLDER = "{home}";
const ALLOWANCE_KEYS = ["class", "file", "line", "lineStart", "reason"];
const LEFT_OUT_FILE_KEYS = ["path", "reason"];

export function readMaintainerSettings({ repositoryRoot, sharedSettingsFile = path.join(repositoryRoot, SHARED_SETTINGS_PATH), localSettingsFile, home = os.homedir() }) {
  const shared = readSharedSettings(sharedSettingsFile);
  const mainWorktreeRoot = findMainWorktreeRoot(repositoryRoot);
  const chosenLocalSettingsFile = localSettingsFile === undefined ? findLocalSettingsFile(repositoryRoot, mainWorktreeRoot) : localSettingsFile;
  const local = chosenLocalSettingsFile ? readLocalSettings(chosenLocalSettingsFile) : {};
  const projectsRoot = resolveFromMainWorktree(expandHome(local.projectsRoot ?? shared.projectsRoot, home), mainWorktreeRoot);
  const projects = readProjects(path.join(mainWorktreeRoot, PROJECTS_FOLDER_PATH), projectsRoot, home);
  const legacyClientWordsFile = expandHome(local.legacyClientWordsFile, home);

  return deepFrozen({
    repositoryRoot,
    mainWorktreeRoot,
    home,
    sharedSettingsFile,
    localSettingsFile: chosenLocalSettingsFile,
    book: findBook(resolveFromMainWorktree(expandHome(local.book?.root, home), mainWorktreeRoot)),
    projectsRoot,
    projects,
    legacyClientWordsFile,
    clientWords: clientWordsOf(projects, legacyClientWordsFile),
    excluded: excludedOf(local.excluded, home),
    bannedStrings: local.excluded?.bannedStrings ?? [],
    gateFolder: expandHome(local.gateFolder, home),
    measurementSetFolder: expandHome(local.measurementSetFolder, home),
    deciderRecordsFolder: expandHome(local.deciderRecordsFolder, home),
    subagents: shared.subagents,
    spending: { ...shared.spending, ...local.spending },
    effortArms: { ...shared.effortArms, ...local.effortArms },
    evalCasesAtOnce: local.evalCasesAtOnce ?? shared.evalCasesAtOnce,
    reviewScripts: readReviewScripts(repositoryRoot, shared.reviewScripts),
    shipped: shared.shipped,
    scopes: scopesWithLeftOutPaths(shared.scopes, local.leftOut ?? {}, sharedSettingsFile, chosenLocalSettingsFile),
    forbiddenReferences: [...shared.forbiddenReferences, ...(local.forbiddenReferences ?? [])].map((reference) => reference.replace(HOME_PLACEHOLDER, home)),
    forbiddenReferenceAllowances: shared.forbiddenReferenceAllowances ?? [],
    quoteMarks: shared.quoteMarks ?? [],
    limits: shared.limits,
    wordingTests: shared.wordingTests,
    vocabulary: shared.vocabulary,
    words: shared.words,
    bodyForm: shared.bodyForm,
    hostSpec: shared.hostSpec,
    hostConstructs: shared.hostConstructs ?? { defect: [], advisory: [] },
    allowances: checkedAllowances(shared.allowances ?? [], sharedSettingsFile),
    hooks: shared.hooks,
    editCheck: shared.hooks?.editCheck ?? {},
    checklist: shared.checklist ?? {},
    records: shared.records ?? {},
    checkSeverities: shared.checks,
    classSeverities: shared.classes ?? {},
  });
}

export function findRepositoryRoot(fromFolder) {
  let folder = path.resolve(fromFolder);

  while (!fs.existsSync(path.join(folder, SHARED_SETTINGS_PATH))) {
    const parentFolder = path.dirname(folder);

    if (parentFolder === folder) {
      throw new Error(`no folder above ${fromFolder} holds ${SHARED_SETTINGS_PATH}, so the repository root is unknown`);
    }

    folder = parentFolder;
  }

  return folder;
}

export function readSharedSettings(sharedSettingsFile) {
  return deepFrozen(JSON.parse(fs.readFileSync(sharedSettingsFile, "utf8")));
}

export function findMainWorktreeRoot(repositoryRoot) {
  try {
    const commonGitFolder = execFileSync("git", ["-C", repositoryRoot, "rev-parse", "--path-format=absolute", "--git-common-dir"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();

    return path.dirname(commonGitFolder);
  } catch {
    return repositoryRoot;
  }
}

export function projectAliasOf(project) {
  return project.alias ? `project ${project.alias}` : "a project with no alias";
}

// Provisional until the cut-over step that deletes the legacy words file: a worktree whose main worktree holds no local settings reads its own,
// so a setup from before the shared local settings keeps working until its local settings are copied into the main worktree.
function findLocalSettingsFile(repositoryRoot, mainWorktreeRoot) {
  return [mainWorktreeRoot, repositoryRoot]
    .map((root) => path.join(root, LOCAL_SETTINGS_PATH))
    .find((candidate) => fs.existsSync(candidate)) ?? null;
}

function readLocalSettings(localSettingsFile) {
  const local = JSON.parse(fs.readFileSync(localSettingsFile, "utf8"));
  const unknownKeys = Object.keys(local).filter((key) => !LOCAL_SETTINGS_KEYS.includes(key));

  if (unknownKeys.length > 0) {
    throw new Error(`${localSettingsFile} holds the unknown key(s) ${unknownKeys.join(", ")}; $defs/localSettings of maintainer-settings.schema.json lists the keys`);
  }

  if (local.excluded !== undefined && !isFilledText(local.excluded?.folder)) {
    throw new Error(`excluded of ${localSettingsFile} names no folder`);
  }

  if (local.legacyClientWordsFile !== undefined && !isFilledText(local.legacyClientWordsFile)) {
    throw new Error(`legacyClientWordsFile of ${localSettingsFile} is not a path`);
  }

  return local;
}

function readProjects(projectsFolder, projectsRoot, home) {
  if (!fs.existsSync(projectsFolder)) {
    return [];
  }

  return fs.readdirSync(projectsFolder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
    .map((entry) => entry.name)
    .sort()
    .map((projectName) => readProject(path.join(projectsFolder, projectName), projectsRoot, home));
}

function readProject(projectFolder, projectsRoot, home) {
  const projectName = path.basename(projectFolder);
  const projectFile = readProjectFile(path.join(projectFolder, PROJECT_FILE_NAME));
  const repositoryPath = projectFile.path ? expandHome(projectFile.path, home) : path.join(projectsRoot ?? "", projectName);
  const repositories = findRepositories(repositoryPath);
  const repositoryNameWords = repositories.map((repository) => ({ word: repository.name, source: "the name of one of its repositories" }));
  const remoteWords = repositories.flatMap((repository) => originRemoteWordsOf(repository.path));

  return {
    alias: projectFile.alias ?? null,
    folder: projectFolder,
    repositoryPath,
    repositories,
    isRegistered: repositories.length > 0,
    words: [
      ...[{ word: projectName, source: "its folder name" }, ...repositoryNameWords, ...remoteWords].filter((derivedWord) => !isGenericWord(derivedWord.word)),
      ...wordsFileWordsOf(path.join(projectFolder, PROJECT_WORDS_FILE_NAME), `its ${PROJECT_WORDS_FILE_NAME}`),
    ],
  };
}

// The target is 1 repository where it holds a .git entry; otherwise every clone below it, at any depth, belongs to the project. A clone holds
// a .git folder; a folder with a .git file is a linked worktree or a submodule, which a person did not clone, so it is no repository and is
// not searched. The search stops at the first .git of each branch and skips hidden, node_modules and vendor folders.
function findRepositories(targetPath) {
  if (!fs.existsSync(targetPath)) {
    return [];
  }

  if (fs.existsSync(path.join(targetPath, GIT_ENTRY_NAME))) {
    return [{ name: path.basename(targetPath), relativePath: "", path: targetPath }];
  }

  return findRepositoriesBelow(targetPath).map((repositoryPath) => ({ name: path.basename(repositoryPath), relativePath: path.relative(targetPath, repositoryPath), path: repositoryPath }));
}

function findRepositoriesBelow(folder) {
  return fs.readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith(".") && !FOLDERS_NEVER_SEARCHED.includes(entry.name))
    .map((entry) => path.join(folder, entry.name))
    .sort()
    .flatMap((childFolder) => {
      const gitEntryPath = path.join(childFolder, GIT_ENTRY_NAME);

      if (!fs.existsSync(gitEntryPath)) {
        return findRepositoriesBelow(childFolder);
      }

      return fs.statSync(gitEntryPath).isDirectory() ? [childFolder] : [];
    });
}

// A command that works on 1 repository gets it by <name>, where the project holds only 1, or by <name>/<repo>, where <repo> is the path of the
// repository below the project target, or only its name where no other repository of the project has that name.
export function findProjectRepository(projects, reference) {
  const separatorIndex = reference.indexOf("/");
  const projectName = separatorIndex < 0 ? reference : reference.slice(0, separatorIndex);
  const repositoryReference = separatorIndex < 0 ? "" : reference.slice(separatorIndex + 1).replace(/\/+$/, "");
  const project = projects.find((candidate) => path.basename(candidate.folder) === projectName);

  if (!project) {
    throw new Error(`no registered project ${projectName}; the folders under ${PROJECTS_FOLDER_PATH} name the projects`);
  }

  const matches = findMatchingRepositories(project.repositories, repositoryReference);
  const options = project.repositories.map((repository) => `${projectName}/${repository.relativePath || repository.name}`).join(", ");

  if (matches.length === 0) {
    throw new Error(`project ${projectName} holds no repository ${repositoryReference || "at all"}${options ? `; ask for one of ${options}` : ""}`);
  }

  if (matches.length > 1) {
    throw new Error(`project ${projectName} holds ${matches.length} repositories, so ask for <name>/<repo>, 1 of ${options}`);
  }

  return matches[0];
}

function findMatchingRepositories(repositories, repositoryReference) {
  if (repositoryReference === "") {
    return repositories;
  }

  const repositoriesAtThePath = repositories.filter((repository) => repository.relativePath === repositoryReference);

  return repositoriesAtThePath.length > 0 ? repositoriesAtThePath : repositories.filter((repository) => repository.name === repositoryReference);
}

function readProjectFile(projectFile) {
  if (!fs.existsSync(projectFile)) {
    return {};
  }

  const project = JSON.parse(fs.readFileSync(projectFile, "utf8"));
  const unknownKeys = Object.keys(project).filter((key) => !PROJECT_FILE_KEYS.includes(key));

  if (unknownKeys.length > 0) {
    throw new Error(`${projectFile} holds the unknown key(s) ${unknownKeys.join(", ")}; a project file holds only ${PROJECT_FILE_KEYS.join(", ")}`);
  }

  return project;
}

function originRemoteWordsOf(repositoryPath) {
  let remoteUrl;

  try {
    remoteUrl = execFileSync("git", ["-C", repositoryPath, "remote", "get-url", REMOTE_NAME], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return [];
  }

  return ownerAndNameOf(remoteUrl).map((word) => ({ word, source: `its ${REMOTE_NAME} remote` }));
}

function ownerAndNameOf(remoteUrl) {
  const scpLikeAddress = remoteUrl.match(/^[^/@:]+@[^:/]+:(.+)$/);
  const remotePath = scpLikeAddress ? scpLikeAddress[1] : pathOfUrl(remoteUrl);

  return remotePath.replace(/\/+$/, "").replace(/\.git$/, "").split("/").filter(Boolean).slice(-2);
}

function pathOfUrl(remoteUrl) {
  try {
    return new URL(remoteUrl).pathname;
  } catch {
    return remoteUrl;
  }
}

function wordsFileWordsOf(wordsFile, fileDescription) {
  if (!fs.existsSync(wordsFile)) {
    return [];
  }

  return fs.readFileSync(wordsFile, "utf8")
    .split("\n")
    .map((line, index) => ({ word: line.trim(), source: `word ${index + 1} of ${fileDescription}` }))
    .filter((fileWord) => fileWord.word !== "");
}

function clientWordsOf(projects, legacyClientWordsFile) {
  const projectWords = projects.flatMap((project) => project.words.map((projectWord) => ({ ...projectWord, projectAlias: projectAliasOf(project) })));
  const legacyWords = legacyClientWordsFile ? legacyWordsOf(legacyClientWordsFile) : [];
  const clientWordsByLowerCaseWord = new Map();

  for (const clientWord of [...projectWords, ...legacyWords]) {
    const lowerCaseWord = clientWord.word.toLowerCase();

    if (!clientWordsByLowerCaseWord.has(lowerCaseWord)) {
      clientWordsByLowerCaseWord.set(lowerCaseWord, clientWord);
    }
  }

  return [...clientWordsByLowerCaseWord.values()];
}

// Provisional until the switch-over: the words of the 1 client word file of the old setup count under the alias legacy,
// so the gate is not weaker before the switch-over than it was.
function legacyWordsOf(legacyClientWordsFile) {
  if (!fs.existsSync(legacyClientWordsFile)) {
    throw new Error("the legacy words file that legacyClientWordsFile of the local settings names does not exist");
  }

  return wordsFileWordsOf(legacyClientWordsFile, "the legacy words file").map((legacyWord) => ({ ...legacyWord, projectAlias: `project ${LEGACY_PROJECT_ALIAS}` }));
}

function excludedOf(excluded, home) {
  if (!excluded) {
    return null;
  }

  return { folder: expandHome(excluded.folder, home), namesThatAreNotExcludedFiles: excluded.namesThatAreNotExcludedFiles ?? [] };
}

function readReviewScripts(repositoryRoot, reviewScripts) {
  if (!reviewScripts) {
    return null;
  }

  const folder = path.join(repositoryRoot, reviewScripts.folder);

  return { folder, runner: path.join(folder, reviewScripts.runner) };
}

function scopesWithLeftOutPaths(scopes, localLeftOut, sharedSettingsFile, localSettingsFile) {
  const leftOutPathsOf = (scopeName, localName) => [
    ...checkedLeftOutFiles(scopes[scopeName] ?? [], `scopes.${scopeName}`, sharedSettingsFile),
    ...checkedLeftOutFiles(localLeftOut[localName] ?? [], `leftOut.${localName}`, localSettingsFile),
  ].map((leftOutFile) => leftOutFile.path);

  return {
    maintainerFiles: [],
    maintainerFilesLeftOut: [],
    evalReadmes: [],
    bannedStrings: ["**"],
    bannedStringsDefinedIn: [],
    homePaths: [],
    homePathsLeftOut: [],
    hardWrapMaintainer: [],
    hardWrapMaintainerLeftOut: [],
    ...scopes,
    clientWordsLeftOut: leftOutPathsOf("clientWordsLeftOut", "clientWords"),
    bannedStringsLeftOut: leftOutPathsOf("bannedStringsLeftOut", "bannedStrings"),
    manifests: checkedManifests(scopes.manifests, sharedSettingsFile),
  };
}

function checkedManifests(manifests, sharedSettingsFile) {
  const copilotManifest = manifests?.copilotPlugin;

  if (typeof copilotManifest?.path !== "string" || typeof copilotManifest?.required !== "boolean") {
    throw new Error(`scopes.manifests.copilotPlugin of ${sharedSettingsFile} is not { "path": <text>, "required": <true or false> }`);
  }

  return manifests;
}

function checkedLeftOutFiles(leftOutFiles, keyName, settingsFile) {
  leftOutFiles.forEach((leftOutFile, index) => {
    const missingKeys = LEFT_OUT_FILE_KEYS.filter((key) => !leftOutFile?.[key]);

    if (missingKeys.length > 0) {
      throw new Error(`entry ${index} of ${keyName} of ${settingsFile} has no ${missingKeys.join(", ")}; every entry holds ${LEFT_OUT_FILE_KEYS.join(", ")}`);
    }
  });

  return leftOutFiles;
}

function checkedAllowances(allowances, sharedSettingsFile) {
  allowances.forEach((allowance, index) => {
    const missingKeys = ALLOWANCE_KEYS.filter((key) => allowance[key] === undefined || allowance[key] === null || allowance[key] === "");

    if (missingKeys.length > 0) {
      throw new Error(`allowance ${index} of ${sharedSettingsFile} has no ${missingKeys.join(", ")}; every allowance holds ${ALLOWANCE_KEYS.join(", ")}`);
    }
  });

  return allowances;
}

function expandHome(configuredPath, home) {
  if (!configuredPath) {
    return null;
  }

  return configuredPath.startsWith("~/") ? path.join(home, configuredPath.slice(2)) : configuredPath;
}

function resolveFromMainWorktree(configuredPath, mainWorktreeRoot) {
  return configuredPath ? path.resolve(mainWorktreeRoot, configuredPath) : configuredPath;
}

function isFilledText(value) {
  return typeof value === "string" && value.trim() !== "";
}

function deepFrozen(value) {
  if (value === null || typeof value !== "object" || Object.isFrozen(value)) {
    return value;
  }

  Object.values(value).forEach(deepFrozen);

  return Object.freeze(value);
}

function findBook(bookRoot) {
  if (!bookRoot) {
    return { found: false, reason: "no book root set (book.root in .claude/maintainer-settings.local.json)" };
  }

  if (!fs.existsSync(bookRoot)) {
    return { found: false, reason: `no book root at ${bookRoot}` };
  }

  const bookSettingsFile = path.join(bookRoot, "book.yaml");
  const bookSettings = readBookSettings(bookSettingsFile);
  const manuscriptFolder = path.join(bookRoot, bookSettings.manuscript?.dir ?? DEFAULT_MANUSCRIPT_FOLDER);
  const glossaryFile = path.join(bookRoot, bookSettings.rules?.glossary ?? DEFAULT_GLOSSARY_FILE);

  if (isFlatBook(bookRoot, bookSettingsFile, manuscriptFolder)) {
    return { found: true, root: bookRoot, manuscriptFolder: bookRoot, glossaryFile, settingsFile: bookSettingsFile };
  }

  if (!fs.existsSync(manuscriptFolder)) {
    return { found: false, reason: `no manuscript folder at ${manuscriptFolder}` };
  }

  return { found: true, root: bookRoot, manuscriptFolder, glossaryFile, settingsFile: bookSettingsFile };
}

function isFlatBook(bookRoot, bookSettingsFile, manuscriptFolder) {
  if (fs.existsSync(bookSettingsFile) || fs.existsSync(manuscriptFolder)) {
    return false;
  }

  return fs.readdirSync(bookRoot, { withFileTypes: true }).some((entry) => entry.isFile() && entry.name.endsWith(".md"));
}

function readBookSettings(bookYamlFile) {
  if (!fs.existsSync(bookYamlFile)) {
    return {};
  }

  const sectionsByName = {};
  let currentSection = null;

  for (const line of fs.readFileSync(bookYamlFile, "utf8").split("\n")) {
    const sectionHead = line.match(/^([A-Za-z_]+):\s*(#.*)?$/);
    const sectionValue = line.match(/^\s+([A-Za-z_]+):\s*([^#]+?)\s*(#.*)?$/);

    if (sectionHead) {
      currentSection = sectionHead[1];
      sectionsByName[currentSection] = {};
    } else if (/^\S/.test(line)) {
      currentSection = null;
    } else if (currentSection && sectionValue) {
      sectionsByName[currentSection][sectionValue[1]] = withoutQuotes(sectionValue[2]);
    }
  }

  return sectionsByName;
}

function withoutQuotes(value) {
  return value.replace(/^(["'])(.*)\1$/, "$2");
}
