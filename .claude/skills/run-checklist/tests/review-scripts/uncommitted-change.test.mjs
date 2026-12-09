import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createTemporaryFolder } from "./temporary-folders.mjs";
import { scripts, WalkedExtract } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { CachedSourceIndex } = await import(path.join(scripts, "code/inputs/repository/index/CachedSourceIndex.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { ReviewFilter } = await import(path.join(scripts, "review/prepare/selection/ReviewFilter.mjs"));

const writeFiles = (repository, filesByPath) => {
  for (const [file, lines] of Object.entries(filesByPath)) {
    fs.mkdirSync(path.dirname(path.join(repository, file)), { recursive: true });
    fs.writeFileSync(path.join(repository, file), `${lines.join("\n")}\n`);
  }
};

// A repository with 1 commit of the base files, and the given files written into its working tree with no commit.
const createRepositoryWithUncommittedFiles = (baseFilesByPath, uncommittedFilesByPath) => {
  const repository = createTemporaryFolder("laminar-uncommitted-");
  const git = (...args) => execFileSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args], { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeFiles(repository, baseFilesByPath);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  writeFiles(repository, uncommittedFilesByPath);
  return repository;
};

const LEDGER_LINES = ["package shop;", "", "class Ledger {", "  int countLoans() {", "    return 1;", "  }", "}"];

const SHELF_LINES = ["package shop;", "", "class Shelf {", "  String readShelfLabel(String code) {", "    return \"shelf \" + code.trim().toUpperCase();", "  }", "}"];

const statusesOf = change => change.files.map(file => `${file.status} ${file.path}${file.oldPath ? ` from ${file.oldPath}` : ""}`).sort();

test("should read a changed, a created, a removed and a moved file of the working tree against the head with --uncommitted", () => {
  // given
  const repository = createRepositoryWithUncommittedFiles({ "src/shop/Ledger.java": LEDGER_LINES, "src/shop/Shelf.java": SHELF_LINES, "src/shop/Old.java": ["package shop;", "", "class Old {", "}"] }, {
    "src/shop/Ledger.java": [...LEDGER_LINES.slice(0, 6), "  int countOpenLoans() {", "    return 2;", "  }", "}"],
    "src/shop/Desk.java": ["package shop;", "", "class Desk {", "  int countDesks() {", "    return 3;", "  }", "}"],
    "src/shop/shelves/Shelf.java": SHELF_LINES,
  });
  fs.rmSync(path.join(repository, "src/shop/Old.java"));
  fs.rmSync(path.join(repository, "src/shop/Shelf.java"));

  // when
  const change = ChangeReader.createFromUncommittedFiles(repository, ["src/shop/Ledger.java", "src/shop/Desk.java", "src/shop/Old.java", "src/shop/Shelf.java", "src/shop/shelves/Shelf.java"], []);

  // then
  assert.deepEqual(statusesOf(change), [
    "CHANGED src/shop/Ledger.java",
    "CREATED src/shop/Desk.java",
    "REMOVED src/shop/Old.java",
    "RENAMED src/shop/shelves/Shelf.java from src/shop/Shelf.java",
  ].sort());
  assert.equal(change.mode, "REPOSITORY");
});

test("should keep the mark that the search lists untracked files only on an uncommitted change, so the code graph of every other review stays as it was", () => {
  // given
  const repository = createRepositoryWithUncommittedFiles({ "src/shop/Ledger.java": LEDGER_LINES }, { "src/shop/Desk.java": ["package shop;", "", "class Desk {", "}"] });
  const uncommitted = ChangeReader.createFromUncommittedFiles(repository, ["src/shop/Desk.java"], []);
  const named = ChangeReader.createFromNamedFiles(repository, ["src/shop/Ledger.java"], []);

  // when
  const readBack = ChangeReader.readBackFrom(JSON.parse(JSON.stringify(uncommitted.toJSON())));

  // then
  assert.equal(readBack.listsUntrackedFiles, true);
  assert.equal("listsUntrackedFiles" in named.toJSON(), false);
  assert.equal(ChangeReader.readBackFrom(named.toJSON()).listsUntrackedFiles, false);
});

test("should list an untracked file that no group names in the search of an uncommitted change and in no other search", () => {
  // given
  const repository = createRepositoryWithUncommittedFiles({ "src/shop/Ledger.java": LEDGER_LINES }, { "src/shop/Desk.java": ["package shop;", "", "class Desk {", "}"] });
  const cacheFolder = createTemporaryFolder("laminar-uncommitted-cache-");

  // when
  const listedWithUntracked = new CachedSourceIndex(repository, { cacheFolder, listsUntrackedFiles: true }).readSourceIndex().readListedFiles();
  const listedTrackedOnly = new CachedSourceIndex(repository, { cacheFolder }).readSourceIndex().readListedFiles();

  // then
  assert.deepEqual([...listedWithUntracked].sort(), ["src/shop/Desk.java", "src/shop/Ledger.java"]);
  assert.deepEqual([...listedTrackedOnly], ["src/shop/Ledger.java"]);
});

test("should find the other place of a rule in an untracked file of an earlier group, so the decision judge of a later group reads it", () => {
  // given
  const earlierGroupShelf = ["package shop;", "", "class ShelfLabels {", "  String formatShelfLabel(String code) {", "    return \"shelf \" + code.trim().toUpperCase();", "  }", "}"];
  const laterGroupDesk = ["package shop;", "", "class Desk {", "  String formatDeskShelfLabel(String code) {", "    return \"shelf \" + code.trim().toUpperCase();", "  }", "}"];
  const repository = createRepositoryWithUncommittedFiles({ "src/shop/Ledger.java": LEDGER_LINES }, { "src/shop/ShelfLabels.java": earlierGroupShelf, "src/shop/Desk.java": laterGroupDesk });
  const runFolder = createTemporaryFolder("laminar-uncommitted-run-");
  const walked = new WalkedExtract(ChangeReader.createFromUncommittedFiles(repository, ["src/shop/Desk.java"], []), { indexCacheFolder: createTemporaryFolder("laminar-uncommitted-cache-") });
  walked.run();
  const extracted = walked.writeTo(runFolder);

  // when
  const prepared = new PrepareStep(extracted, { filter: new ReviewFilter({ judges: ["simplicity-decision"] }) }).run();

  // then
  const decisionCalls = prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.judgeType === "judge-simplicity-decision");
  assert.ok(decisionCalls.some(codeUnderReview => JSON.stringify(codeUnderReview).includes("src/shop/ShelfLabels.java")), JSON.stringify(decisionCalls.map(codeUnderReview => codeUnderReview.displayName)));
});
