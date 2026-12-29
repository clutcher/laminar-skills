import fs from "node:fs";
import path from "node:path";

const RUN_FOLDER_MARK = "<run>";
const PREPARE_RETURN_FILE = "prepare-return.json";

export function listFiles(folder) {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder, { recursive: true })
    .filter(file => fs.statSync(path.join(folder, file)).isFile())
    .map(file => file.split(path.sep).join("/"))
    .sort();
}

export function listRunNames(folder, markerFile) {
  return listFiles(folder)
    .filter(file => file.endsWith(`/${markerFile}`))
    .map(file => file.slice(0, -markerFile.length - 1));
}

export function readOriginalRunFolder(runFolder) {
  const returnFile = path.join(runFolder, PREPARE_RETURN_FILE);
  if (!fs.existsSync(returnFile)) return runFolder;
  return JSON.parse(fs.readFileSync(returnFile, "utf8")).runFolder;
}

export function replaceRunFolders(text, runFolders) {
  return runFolders.reduce((replaced, runFolder) => replaced.split(runFolder).join(RUN_FOLDER_MARK), text);
}

export function readTexts(runFolder, isCompared) {
  const runFolders = [readOriginalRunFolder(runFolder), runFolder];
  const comparedFiles = listFiles(runFolder).filter(isCompared);
  return new Map(comparedFiles.map(file => [file, replaceRunFolders(fs.readFileSync(path.join(runFolder, file), "utf8"), runFolders)]));
}

export function addNamedFiles(message, namedFolder, readFolder = namedFolder) {
  const namedFiles = message.split("\n")
    .filter(line => line.startsWith(`${namedFolder}/`))
    .map(line => line.slice(namedFolder.length + 1))
    .filter(file => fs.existsSync(path.join(readFolder, file)));
  const namedTexts = namedFiles.map(file => `\n--- content of ${file}\n${fs.readFileSync(path.join(readFolder, file), "utf8")}`);
  return [message, ...namedTexts].join("");
}

function listDifferences({ expected, replayed }) {
  const files = [...new Set([...expected.keys(), ...replayed.keys()])].sort();
  return files.flatMap(file => {
    if (!replayed.has(file)) return [`${file}: only in the expected files`];
    if (!expected.has(file)) return [`${file}: only in the replayed files`];
    return expected.get(file) === replayed.get(file) ? [] : [`${file}: differs`];
  });
}

export function reportComparison(runs) {
  let differingRuns = 0;
  let comparedFiles = 0;
  let differingFiles = 0;
  for (const run of runs) {
    const differences = run.failure ? [run.failure] : listDifferences(run);
    comparedFiles += run.failure ? 0 : new Set([...run.expected.keys(), ...run.replayed.keys()]).size;
    if (!differences.length) continue;

    differingRuns++;
    differingFiles += run.failure ? 0 : differences.length;
    console.log(`DIFF ${run.name}`);
    for (const difference of differences) console.log(`  ${difference}`);
  }

  const failedRuns = runs.filter(run => run.failure).length;
  console.log(`\n${runs.length - differingRuns} run(s) same, ${differingRuns} differ, ${failedRuns} of them failed, ${comparedFiles} file(s) compared, ${differingFiles} file(s) differ`);
  process.exitCode = differingRuns || !comparedFiles ? 1 : 0;
}
