import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { findGitTreeAround } from "./GitTreePlaces.mjs";

export const VERSION_FILE = "version.json";

export const PLUGIN_FOLDER = "plugins/laminar";

const EVALS_FOLDER = `${PLUGIN_FOLDER}/evals/`;

const HELD_OUT_PATH = /(^|\/)(held-out\.md|judges\/[^/]*-held-out\.md)$/;

const EXECUTABLE_GIT_MODE = "100755";

const GIT_OUTPUT_LIMIT = 256 * 1024 * 1024;

export class FreezeStop extends Error {}

const readFromGit = (repository, gitArguments) => execFileSync("git", gitArguments, { cwd: repository, maxBuffer: GIT_OUTPUT_LIMIT });

const listNulSeparated = output => output.toString("utf8").split("\0").filter(Boolean);

const hashOf = content => crypto.createHash("sha256").update(content).digest("hex");

function isKept(file, { keepsEvals, keepsHeldOut }) {
  if (HELD_OUT_PATH.test(file)) return keepsHeldOut;
  return keepsEvals || keepsHeldOut || !file.startsWith(EVALS_FOLDER);
}

function writeFileOfTheCopy(into, file, content, mode) {
  const target = path.join(into, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, content, { mode });
}

function listFilesOfTheCommit(repository, commit, folder) {
  return readFromGit(repository, ["cat-file", "-p", `${commit}:${folder}`]).toString("utf8").split("\n").filter(Boolean).flatMap(line => {
    const [description, name] = line.split("\t");
    const [mode, type] = description.split(" ");
    const file = `${folder}/${name}`;
    return type === "tree" ? listFilesOfTheCommit(repository, commit, file) : [{ mode, file }];
  });
}

function copyTheCommit(repository, commit, into, choices) {
  for (const { mode, file } of listFilesOfTheCommit(repository, commit, PLUGIN_FOLDER).filter(each => isKept(each.file, choices))) {
    const content = readFromGit(repository, ["cat-file", "blob", `${commit}:${file}`]);
    writeFileOfTheCopy(into, file, content, mode === EXECUTABLE_GIT_MODE ? 0o755 : 0o644);
  }
}

function copyTheTree(repository, into, choices) {
  const files = listNulSeparated(readFromGit(repository, ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", PLUGIN_FOLDER]));
  for (const file of files.filter(each => isKept(each, choices) && fs.existsSync(path.join(repository, each)))) {
    const source = path.join(repository, file);
    writeFileOfTheCopy(into, file, fs.readFileSync(source), fs.statSync(source).mode);
  }
}

function applyThePatch(into, patchFile) {
  try {
    execFileSync("patch", ["-p1", "--forward", "--batch", "--no-backup-if-mismatch", "-d", into, "-i", patchFile], { stdio: "pipe" });
  } catch (error) {
    throw new FreezeStop(`the patch ${patchFile} does not apply to the copy in ${into}:\n${error.stdout?.toString() ?? error.message}`);
  }
}

function hashTheCopy(into) {
  const root = path.join(into, PLUGIN_FOLDER);
  const files = fs.readdirSync(root, { recursive: true })
    .filter(file => fs.statSync(path.join(root, file)).isFile())
    .sort();
  return hashOf(files.map(file => `${file}\0${hashOf(fs.readFileSync(path.join(root, file)))}\n`).join(""));
}

function stopOnAFolderThatCannotTakeTheCopy(into) {
  const workingTree = findGitTreeAround(into);
  if (workingTree !== undefined) throw new FreezeStop(`the run root ${into} lies inside the git working tree ${workingTree}; give --into a folder outside every git tree`);
  if (fs.existsSync(into) && fs.readdirSync(into).length > 0) throw new FreezeStop(`the folder ${into} is not empty; a frozen version takes a new folder`);
}

export function freezeTheVersion({ repository, into, commit, patchFile, keepsEvals = false, keepsHeldOut = false }) {
  stopOnAFolderThatCannotTakeTheCopy(into);
  const commitHash = readFromGit(repository, ["rev-parse", "--verify", `${commit ?? "HEAD"}^{commit}`]).toString("utf8").trim();
  const choices = { keepsEvals, keepsHeldOut };
  fs.mkdirSync(into, { recursive: true });
  if (commit === undefined) copyTheTree(repository, into, choices);
  else copyTheCommit(repository, commitHash, into, choices);
  if (patchFile !== undefined) applyThePatch(into, patchFile);

  const version = {
    source: commit === undefined ? "tree" : "commit",
    commit: commitHash,
    patchHash: patchFile === undefined ? undefined : hashOf(fs.readFileSync(patchFile)),
    hash: hashTheCopy(into),
    keepsEvals: keepsEvals || keepsHeldOut,
    keepsHeldOut,
  };
  fs.writeFileSync(path.join(into, VERSION_FILE), `${JSON.stringify(version, null, 2)}\n`);
  return version;
}
