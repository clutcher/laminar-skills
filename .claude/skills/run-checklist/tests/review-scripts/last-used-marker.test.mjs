import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { LAST_USED_FILE, markLastUsed, readLastUsedTime } = await import(path.join(scripts, "code/inputs/worktree/LastUsedMarker.mjs"));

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

const ferryWorktree = () => {
  const repository = temporaryFolder("laminar-last-used-");
  const git = gitIn(repository);
  git("init", "--quiet", "--initial-branch=main");
  fs.writeFileSync(path.join(repository, "Timetable.java"), "public class Timetable {}\n");
  git("add", "-A");
  git("commit", "--quiet", "-m", "the timetable");
  const worktree = path.join(temporaryFolder("laminar-last-used-worktree-"), "timetable-review");
  git("worktree", "add", "--quiet", "--detach", worktree);
  return worktree;
};

test("should read back the time a review worktree was last marked as used", () => {
  // given
  const worktree = ferryWorktree();
  const reviewedAt = Date.parse("2026-09-14T08:30:00.000Z");

  // when
  const marked = markLastUsed(worktree, reviewedAt);

  // then
  assert.equal(marked, true);
  assert.equal(readLastUsedTime(worktree), reviewedAt);
});

test("should fall back to the change time of the worktree's git folder when it was never marked", () => {
  // given
  const worktree = ferryWorktree();
  const adminFolder = gitIn(worktree)("rev-parse", "--absolute-git-dir");

  // when
  const lastUsed = readLastUsedTime(worktree);

  // then
  assert.equal(fs.existsSync(path.join(adminFolder, LAST_USED_FILE)), false);
  assert.equal(lastUsed, fs.statSync(adminFolder).mtimeMs);
});

test("should know no last use and mark nothing when the folder is not a git worktree", () => {
  // given
  const folder = temporaryFolder("laminar-last-used-plain-");

  // when
  const marked = markLastUsed(folder, Date.parse("2026-09-14T08:30:00.000Z"));

  // then
  assert.equal(marked, false);
  assert.equal(readLastUsedTime(folder), null);
});
