import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { readPlannedItems } from "../../../../../plugins/laminar/skills/review/scripts/review/judges/PlannedItems.mjs";

export const REPOSITORIES = Object.freeze([
  { name: "opentelemetry-java", url: "https://github.com/open-telemetry/opentelemetry-java.git", language: "Java", licence: "Apache-2.0" },
  { name: "conductor", url: "https://github.com/conductor-oss/conductor.git", language: "Java", licence: "Apache-2.0" },
  { name: "apollo", url: "https://github.com/apolloconfig/apollo.git", language: "Java", licence: "Apache-2.0" },
  { name: "thunderbird-android", url: "https://github.com/thunderbird/thunderbird-android.git", language: "Kotlin", licence: "Apache-2.0" },
  { name: "Exposed", url: "https://github.com/JetBrains/Exposed.git", language: "Kotlin", licence: "Apache-2.0" },
  { name: "detekt", url: "https://github.com/detekt/detekt.git", language: "Kotlin", licence: "Apache-2.0" },
  { name: "actual", url: "https://github.com/actualbudget/actual.git", language: "TypeScript", licence: "MIT" },
  { name: "excalidraw", url: "https://github.com/excalidraw/excalidraw.git", language: "TypeScript", licence: "MIT" },
  { name: "immich", url: "https://github.com/immich-app/immich.git", language: "TypeScript", licence: "AGPL-3.0" },
  { name: "netbox", url: "https://github.com/netbox-community/netbox.git", language: "Python", licence: "Apache-2.0" },
  { name: "wagtail", url: "https://github.com/wagtail/wagtail.git", language: "Python", licence: "BSD-3-Clause" },
  { name: "paperless-ngx", url: "https://github.com/paperless-ngx/paperless-ngx.git", language: "Python", licence: "GPL-3.0" },
]);

export const FOLDER_KINDS = Object.freeze({
  FILE_ADDED: { name: "file added to a large folder", folderCount: 3, fileCountBeforeTheCommit: 8 },
  FOLDER_CREATED: { name: "folder created", folderCount: 2, fileCountAtTheCommit: 4 },
});

const SOURCE_EXTENSIONS_BY_LANGUAGE_MAP = Object.freeze({
  Java: [".java"],
  Kotlin: [".kt"],
  TypeScript: [".ts", ".tsx"],
  Python: [".py"],
});

const NON_PRODUCTION_SEGMENT = /^(\..*|tests?|__tests__|testing|testdata|testFixtures|test-?utils|fixtures|e2e|specs?|__mocks__|mocks?|examples?|samples?|demos?|docs?|benchmarks?|jmh|scripts?|migrations|generated|build|dist|node_modules|vendor|buildSrc|build-logic)$/i;
const TEST_SEGMENT_ENDING = /([a-z0-9]Tests?|[-_.]tests?)$/;
const NON_PRODUCTION_FILE = /(\.(test|spec|stories)\.tsx?|\.d\.ts|(^|\/)(test_[^/]*|[^/]*_test|conftest)\.py|Tests?\.(java|kt))$/;

const FIRST_CASE_NUMBER = 600;
const MODULE_JUDGE_TYPE = "judge-simplicity-module";
const COMMIT_MARK = "\u0001";
const LARGEST_GIT_OUTPUT = 1024 * 1024 * 1024;
const RUN_REVIEW = fileURLToPath(new URL("../../../../../plugins/laminar/skills/review/scripts/runReview.mjs", import.meta.url));
const USAGE = "usage: choose-folders.mjs --clones <folder> (--repository <name> --runs <folder> --inputs <folder> | --write-list <file>)";

export function isProductionFile(filePath, language) {
  const folders = filePath.split("/").slice(0, -1);

  return SOURCE_EXTENSIONS_BY_LANGUAGE_MAP[language].includes(path.posix.extname(filePath))
    && !NON_PRODUCTION_FILE.test(filePath)
    && !folders.some(segment => NON_PRODUCTION_SEGMENT.test(segment) || TEST_SEGMENT_ENDING.test(segment));
}

function readGit(repositoryFolder, args) {
  const finished = spawnSync("git", ["-C", repositoryFolder, "-c", "core.quotepath=false", ...args], { encoding: "utf8", maxBuffer: LARGEST_GIT_OUTPUT });

  if (finished.status !== 0) {
    throw new Error(`git ${args.join(" ")} failed in ${repositoryFolder}: ${finished.stderr || finished.error?.message}`);
  }

  return finished.stdout;
}

function readCommitsNewestFirst(repositoryFolder) {
  const log = readGit(repositoryFolder, ["log", "--no-merges", "--date-order", "-M", "--diff-filter=AR", "--name-status", `--format=${COMMIT_MARK}%H%x09%P%x09%cs`]);

  return log.split(COMMIT_MARK).filter(Boolean).map(block => {
    const [head, ...changes] = block.split("\n").filter(Boolean);
    const [commit, parentCommit, date] = head.split("\t");
    const addedFiles = changes.filter(change => change.startsWith("A\t")).map(change => change.split("\t")[1]);

    return { commit, parentCommit, date, addedFiles };
  }).filter(commit => commit.parentCommit);
}

function listFiles(repositoryFolder, revision, folder, language) {
  return readGit(repositoryFolder, ["ls-tree", "-z", revision, "--", `${folder}/`])
    .split("\0")
    .filter(entry => entry.split(" ")[1] === "blob")
    .map(entry => entry.split("\t")[1])
    .filter(filePath => isProductionFile(filePath, language));
}

function isFolderAbsent(repositoryFolder, revision, folder) {
  return readGit(repositoryFolder, ["ls-tree", revision, "--", `${folder}/`]) === "";
}

function matchesKind(repositoryFolder, { commit, parentCommit }, folder, language, kind) {
  if (kind === FOLDER_KINDS.FILE_ADDED) {
    return listFiles(repositoryFolder, parentCommit, folder, language).length >= kind.fileCountBeforeTheCommit;
  }

  return isFolderAbsent(repositoryFolder, parentCommit, folder)
    && listFiles(repositoryFolder, commit, folder, language).length >= kind.fileCountAtTheCommit;
}

function listFoldersWithAddedFiles(commit, language) {
  const folders = commit.addedFiles
    .filter(filePath => isProductionFile(filePath, language))
    .map(filePath => path.posix.dirname(filePath))
    .filter(folder => folder !== ".");

  return [...new Set(folders)].sort();
}

export function* findCandidateFolders(repositoryFolder, language, kind) {
  for (const commit of readCommitsNewestFirst(repositoryFolder)) {
    for (const folder of listFoldersWithAddedFiles(commit, language)) {
      if (matchesKind(repositoryFolder, commit, folder, language, kind)) {
        yield { commit: commit.commit, parentCommit: commit.parentCommit, date: commit.date, path: folder };
      }
    }
  }
}

function runReviewStep(args, workingFolder) {
  const finished = spawnSync(process.execPath, [RUN_REVIEW, ...args], { cwd: workingFolder, encoding: "utf8", maxBuffer: LARGEST_GIT_OUTPUT });

  if (finished.status !== 0) {
    throw new Error(`runReview ${args[0]} failed: ${finished.stderr.slice(-2000)}`);
  }
}

export function buildModuleInput(repositoryFolder, candidate, runsFolder) {
  const runFolder = path.join(runsFolder, `${candidate.commit.slice(0, 12)}-${candidate.path.replaceAll("/", "_").slice(-80)}`);
  fs.mkdirSync(runFolder, { recursive: true });
  runReviewStep(["extract", "--run", runFolder, "--repo", repositoryFolder, "--range", `${candidate.parentCommit}..${candidate.commit}`], runsFolder);
  runReviewStep(["plan", "--run", runFolder, "--scales", "module", "--paths", candidate.path], runsFolder);

  return findModuleInput(runFolder, candidate.path);
}

function findModuleInput(runFolder, folder) {
  return readPlannedItems(runFolder).items
    .filter(({ judgeType }) => judgeType === MODULE_JUDGE_TYPE)
    .map(({ readTexts }) => readTexts()[0])
    .find(text => text.split("\n")[0].endsWith(` module \`${folder}\``));
}

function readInnerAbstractionCount(input) {
  const counted = input.match(/^inner abstractions: (\d+) · /m);

  return counted ? Number(counted[1]) : null;
}

function chooseFoldersOfKind(repositoryFolder, repository, kind, chosen, folders) {
  let taken = 0;

  for (const candidate of findCandidateFolders(repositoryFolder, repository.language, kind)) {
    const isRepeated = chosen.some(folder => folder.path === candidate.path || folder.commit === candidate.commit);

    if (isRepeated) {
      continue;
    }

    const input = buildModuleInput(repositoryFolder, candidate, folders.runs);

    if (!input) {
      console.log(`no module input: ${candidate.commit} ${candidate.path}`);
      continue;
    }

    chosen.push({ ...candidate, kind: kind.name, input });
    console.log(`chosen: ${kind.name} ${candidate.commit} ${candidate.path}`);
    taken++;

    if (taken === kind.folderCount) {
      return;
    }
  }

  console.log(`fewer than the rule asks: ${repository.name} has ${taken} of ${kind.folderCount} for ${kind.name}`);
}

function findRepositoryFile(clonesFolder, repository) {
  return path.join(clonesFolder, `chosen-${repository.name}.json`);
}

function chooseFolders(repositoryName, clonesFolder, folders) {
  const repositoryIndex = REPOSITORIES.findIndex(repository => repository.name === repositoryName);
  const repository = REPOSITORIES[repositoryIndex];
  const repositoryFolder = path.join(clonesFolder, repository.name);
  const chosen = [];
  fs.mkdirSync(folders.runs, { recursive: true });
  fs.mkdirSync(folders.inputs, { recursive: true });

  for (const kind of Object.values(FOLDER_KINDS)) {
    chooseFoldersOfKind(repositoryFolder, repository, kind, chosen, folders);
  }

  const folderCountPerRepository = Object.values(FOLDER_KINDS).reduce((total, kind) => total + kind.folderCount, 0);
  const head = readGit(repositoryFolder, ["rev-parse", "HEAD"]).trim();
  const listed = chosen.map(({ input, parentCommit, ...folder }, index) => {
    const caseNumber = FIRST_CASE_NUMBER + repositoryIndex * folderCountPerRepository + index;
    fs.writeFileSync(path.join(folders.inputs, `case-${caseNumber}.md`), input);

    return { case: caseNumber, repository: repository.name, url: repository.url, language: repository.language, licence: repository.licence, head, ...folder, innerAbstractionCount: readInnerAbstractionCount(input) };
  });
  fs.writeFileSync(findRepositoryFile(clonesFolder, repository), JSON.stringify(listed, null, 2));
}

function writeList(clonesFolder, listFile) {
  const listed = REPOSITORIES.flatMap(repository => JSON.parse(fs.readFileSync(findRepositoryFile(clonesFolder, repository), "utf8")));
  fs.writeFileSync(listFile, `${JSON.stringify(listed, null, 2)}\n`);
  console.log(`${listed.length} folders written to ${listFile}`);
}

function readArguments(argumentList) {
  const optionsByFlagMap = new Map();

  for (let index = 0; index < argumentList.length; index += 2) {
    optionsByFlagMap.set(argumentList[index], argumentList[index + 1]);
  }

  return optionsByFlagMap;
}

function runCommand() {
  const optionsByFlagMap = readArguments(process.argv.slice(2));
  const clonesFolder = optionsByFlagMap.get("--clones");
  const repositoryName = optionsByFlagMap.get("--repository");
  const listFile = optionsByFlagMap.get("--write-list");
  const folders = { runs: optionsByFlagMap.get("--runs"), inputs: optionsByFlagMap.get("--inputs") };

  if (clonesFolder && listFile) {
    writeList(path.resolve(clonesFolder), path.resolve(listFile));
    return;
  }

  if (!clonesFolder || !folders.runs || !folders.inputs || !REPOSITORIES.some(repository => repository.name === repositoryName)) {
    console.error(USAGE);
    process.exitCode = 2;
    return;
  }

  chooseFolders(repositoryName, path.resolve(clonesFolder), { runs: path.resolve(folders.runs), inputs: path.resolve(folders.inputs) });
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCommand();
}
