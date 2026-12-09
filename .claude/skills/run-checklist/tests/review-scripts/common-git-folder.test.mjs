import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { readCommonGitFolderOf } = await import(path.join(scripts, "code/inputs/repository/GitCommands.mjs"));

const leftovers = [];

test.after(() => {
  for (const folder of leftovers) fs.rmSync(folder, { recursive: true, force: true });
});

const temporaryFolder = prefix => {
  const folder = fs.realpathSync(createTemporaryFolder(prefix));
  leftovers.push(folder);
  return folder;
};

const gitIn = repository => (...args) => execFileSync("git",
  ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
  { cwd: repository, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

const harbourRepository = () => {
  const repository = temporaryFolder("laminar-common-git-");
  const git = gitIn(repository);
  git("init", "--quiet", "--initial-branch=main");
  fs.writeFileSync(path.join(repository, "Harbour.java"), "public class Harbour {}\n");
  git("add", "-A");
  git("commit", "--quiet", "-m", "the harbour");
  return { repository, git };
};

test("should name the git folder of the repository when asked from its top folder", () => {
  // given
  const { repository } = harbourRepository();

  // when
  const commonFolder = readCommonGitFolderOf(repository);

  // then
  assert.equal(commonFolder, path.join(repository, ".git"));
});

test("should name the same shared git folder when asked from a linked worktree of the repository", () => {
  // given
  const { repository, git } = harbourRepository();
  const worktree = path.join(temporaryFolder("laminar-common-git-worktree-"), "berths");
  git("worktree", "add", "--quiet", "--detach", worktree);

  // when
  const commonFolder = readCommonGitFolderOf(worktree);

  // then
  assert.equal(commonFolder, path.join(repository, ".git"));
});

test("should name no git folder when the folder is not in a repository", () => {
  // given
  const folder = temporaryFolder("laminar-common-git-plain-");

  // when
  const commonFolder = readCommonGitFolderOf(folder);

  // then
  assert.equal(commonFolder, null);
});
