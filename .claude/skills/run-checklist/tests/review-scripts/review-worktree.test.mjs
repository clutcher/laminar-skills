import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { buildWorktreeKey } = await import(path.join(scripts, "code/inputs/worktree/ReviewWorktree.mjs"));
const { LAST_USED_FILE } = await import(path.join(scripts, "code/inputs/worktree/LastUsedMarker.mjs"));

const temporaryFolder = prefix => createTemporaryFolder(prefix);
const leftovers = [];

test.after(() => {
  for (const folder of leftovers) fs.rmSync(folder, { recursive: true, force: true });
});

const cacheHome = temporaryFolder("laminar-worktree-cache-");
leftovers.push(cacheHome);

const FARES_MAIN = "ferries/src/main/java/com/example/ferries";
const FARE_CALCULATOR = `${FARES_MAIN}/FareCalculator.java`;

const fareCalculatorOf = methodLines => [
  "package com.example.ferries;",
  "",
  "public class FareCalculator {",
  "",
  "    public int baseFare(int crossingMinutes) {",
  "        return 300 + crossingMinutes * 5;",
  "    }",
  ...methodLines,
  "}",
];

const DISCOUNTED_FARE = [
  "",
  "    public int discountedFare(int crossingMinutes, int passengerAge) {",
  "        int fare = baseFare(crossingMinutes);",
  "        return passengerAge < 12 ? fare / 2 : fare;",
  "    }",
];

const FAMILY_FARE = [
  "",
  "    public int familyFare(int crossingMinutes, int children) {",
  "        return baseFare(crossingMinutes) * 2 + discountedFare(crossingMinutes, 6) * children;",
  "    }",
];

const SEASONAL_SURCHARGE = [
  "",
  "    public int seasonalSurcharge(int month) {",
  "        int summerSurcharge = 150;",
  "        int winterSurcharge = 0;",
  "        boolean isSummer = month >= 6 && month <= 8;",
  "        return isSummer ? summerSurcharge : winterSurcharge;",
  "    }",
];

const BUILD_FILE = ["<project><artifactId>ferries</artifactId></project>"];

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const gitIn = repository => (...args) => execFileSync("git",
  ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
  { cwd: repository, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

const commitOn = (git, repository, branch, files, message) => {
  git("checkout", "--quiet", branch);
  writeAll(repository, files);
  git("add", "-A");
  git("commit", "--quiet", "-m", message);
};

const ferryRepository = () => {
  const repository = fs.realpathSync(temporaryFolder("laminar-worktree-"));
  leftovers.push(repository);
  const git = gitIn(repository);
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, { "ferries/pom.xml": BUILD_FILE, [FARE_CALCULATOR]: fareCalculatorOf([]) });
  git("add", "-A");
  git("commit", "--quiet", "-m", "the fare calculator");
  git("branch", "feature/Discounted-Fares");
  git("branch", "release/Summer");
  git("branch", "surcharges");
  commitOn(git, repository, "feature/Discounted-Fares", { [FARE_CALCULATOR]: fareCalculatorOf(DISCOUNTED_FARE) }, "a discounted fare for children");
  commitOn(git, repository, "release/Summer", { [FARE_CALCULATOR]: fareCalculatorOf(SEASONAL_SURCHARGE) }, "a summer release");
  commitOn(git, repository, "surcharges", { [FARE_CALCULATOR]: fareCalculatorOf([...SEASONAL_SURCHARGE, ...SEASONAL_SURCHARGE.map(line => line.replace("seasonalSurcharge", "harbourSurcharge"))]) }, "surcharges");
  return { repository, git };
};

const extractOf = (repository, revisions) => {
  const runFolder = temporaryFolder("laminar-worktree-run-");
  leftovers.push(runFolder);
  const finished = spawnSync("node", [path.join(scripts, "runReview.mjs"), "extract", "--run", runFolder, "--repo", repository, "--range", revisions],
    { encoding: "utf8", env: { ...process.env, XDG_CACHE_HOME: cacheHome } });
  if (finished.status === 0) spawnSync("node", [path.join(scripts, "runReview.mjs"), "prepare", "--run", runFolder], { encoding: "utf8", env: { ...process.env, XDG_CACHE_HOME: cacheHome } });
  const treeFile = path.join(runFolder, "review-abstractions.json");
  const tree = fs.existsSync(treeFile) ? JSON.parse(fs.readFileSync(treeFile, "utf8")) : null;
  return { status: finished.status, stdout: finished.stdout, stderr: finished.stderr, tree };
};

const namesOf = tree => {
  const found = [];
  const visit = abstraction => { found.push(abstraction.name); for (const child of abstraction.children) visit(child); };
  for (const root of tree.abstractions) visit(root);
  return found;
};

const abstractionNamed = (tree, name) => {
  let found = null;
  const visit = abstraction => { if (abstraction.name === name) found = abstraction; for (const child of abstraction.children) visit(child); };
  for (const root of tree.abstractions) visit(root);
  return found;
};

const ownLinesOf = abstraction => (abstraction.slice.sections.find(section => section.section === "ownLines") || { lines: [] }).lines;

const shortHashOf = text => crypto.createHash("sha256").update(text).digest("hex").slice(0, 6);

const worktreeFolderOf = (repository, head) => path.join(repository, ".claude", "worktrees", `laminar-review-${buildWorktreeKey(head, "")}`);

const reviewWorktreesOf = repository => {
  const folder = path.join(repository, ".claude", "worktrees");
  return fs.existsSync(folder) ? fs.readdirSync(folder).filter(name => name.startsWith("laminar-review-")) : [];
};

const setLastUsedBack = (worktree, days) => {
  const adminFolder = gitIn(worktree)("rev-parse", "--absolute-git-dir");
  const before = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  fs.writeFileSync(path.join(adminFolder, LAST_USED_FILE), `${before.toISOString()}\n`);
  fs.utimesSync(adminFolder, before, before);
};

test("should read the branch head from its own worktree when the checkout sits on another branch", () => {
  // given
  const { repository, git } = ferryRepository();
  git("checkout", "--quiet", "surcharges");

  // when
  const extracted = extractOf(repository, "main...feature/Discounted-Fares");

  // then
  const worktree = worktreeFolderOf(repository, "feature/Discounted-Fares");
  assert.equal(extracted.status, 0, extracted.stderr);
  assert.equal(extracted.tree.target, worktree.split(path.sep).join("/"));
  assert.match(extracted.tree.modeReason, /^the worktree \.claude\/worktrees\/laminar-review-feature-discounted-fares-[0-9a-f]{6} at [0-9a-f]{12}$/);
  assert.ok(namesOf(extracted.tree).includes("discountedFare"));
  assert.ok(!namesOf(extracted.tree).includes("seasonalSurcharge"));
  assert.equal(ownLinesOf(abstractionNamed(extracted.tree, "discountedFare"))[0], "9:     public int discountedFare(int crossingMinutes, int passengerAge) {");
});

test("should move the same worktree to the new head when the branch gains a commit", () => {
  // given
  const { repository, git } = ferryRepository();
  git("checkout", "--quiet", "surcharges");
  extractOf(repository, "main...feature/Discounted-Fares");
  commitOn(git, repository, "feature/Discounted-Fares", { [FARE_CALCULATOR]: fareCalculatorOf([...DISCOUNTED_FARE, ...FAMILY_FARE]) }, "a family fare");
  git("checkout", "--quiet", "surcharges");
  const newHead = git("rev-parse", "feature/Discounted-Fares");

  // when
  const extracted = extractOf(repository, "main...feature/Discounted-Fares");

  // then
  const worktree = worktreeFolderOf(repository, "feature/Discounted-Fares");
  assert.equal(extracted.status, 0, extracted.stderr);
  assert.equal(gitIn(worktree)("rev-parse", "HEAD"), newHead);
  assert.deepEqual(reviewWorktreesOf(repository), [path.basename(worktree)]);
  assert.ok(namesOf(extracted.tree).includes("familyFare"));
});

test("should remove an old review worktree and keep an old worktree of another owner when the sweep runs", () => {
  // given
  const { repository, git } = ferryRepository();
  git("checkout", "--quiet", "surcharges");
  extractOf(repository, "main...release/Summer");
  const oldReviewWorktree = worktreeFolderOf(repository, "release/Summer");
  const otherWorktree = path.join(repository, ".claude", "worktrees", "tidy-imports");
  git("worktree", "add", "--quiet", "--detach", otherWorktree, "main");
  setLastUsedBack(oldReviewWorktree, 15);
  setLastUsedBack(otherWorktree, 15);

  // when
  const extracted = extractOf(repository, "main...feature/Discounted-Fares");

  // then
  assert.equal(extracted.status, 0, extracted.stderr);
  assert.ok(!fs.existsSync(oldReviewWorktree));
  assert.ok(fs.existsSync(otherWorktree));
  assert.deepEqual(reviewWorktreesOf(repository), [path.basename(worktreeFolderOf(repository, "feature/Discounted-Fares"))]);
});

test("should keep a review worktree used within the last days when the sweep runs", () => {
  // given
  const { repository, git } = ferryRepository();
  git("checkout", "--quiet", "surcharges");
  extractOf(repository, "main...release/Summer");
  const recentReviewWorktree = worktreeFolderOf(repository, "release/Summer");
  setLastUsedBack(recentReviewWorktree, 13);

  // when
  extractOf(repository, "main...feature/Discounted-Fares");

  // then
  assert.ok(fs.existsSync(recentReviewWorktree));
});

test("should add the worktrees folder to the local exclude file and leave the checkout clean when the folder is not ignored", () => {
  // given
  const { repository, git } = ferryRepository();
  git("checkout", "--quiet", "surcharges");

  // when
  extractOf(repository, "main...feature/Discounted-Fares");
  extractOf(repository, "main...release/Summer");

  // then
  const exclude = fs.readFileSync(path.join(repository, ".git", "info", "exclude"), "utf8");
  assert.equal(exclude.split("\n").filter(line => line === "/.claude/worktrees/").length, 1);
  assert.ok(exclude.endsWith("\n"));
  assert.equal(git("status", "--porcelain"), "");
});

test("should stop with exit code 2 and make no worktree when the head commit is not in the repository", () => {
  // given
  const { repository } = ferryRepository();

  // when
  const extracted = extractOf(repository, "main...origin/fare-caps");

  // then
  assert.equal(extracted.status, 2);
  assert.match(extracted.stderr, /the head commit origin\/fare-caps is not in the repository .*fetch it first/);
  assert.deepEqual(reviewWorktreesOf(repository), []);
});

test("should stop with exit code 2 and keep the folder when a folder of that name is not a worktree", () => {
  // given
  const { repository } = ferryRepository();
  const strayFolder = worktreeFolderOf(repository, "feature/Discounted-Fares");
  writeAll(strayFolder, { "notes.txt": ["crossing times for the summer timetable"] });

  // when
  const extracted = extractOf(repository, "main...feature/Discounted-Fares");

  // then
  assert.equal(extracted.status, 2);
  assert.match(extracted.stderr, /exists but is not a worktree/);
  assert.ok(fs.existsSync(path.join(strayFolder, "notes.txt")));
});

test("should read the checkout when the range has one end", () => {
  // given
  const { repository, git } = ferryRepository();
  git("checkout", "--quiet", "feature/Discounted-Fares");

  // when
  const extracted = extractOf(repository, "main");

  // then
  assert.equal(extracted.status, 0, extracted.stderr);
  assert.equal(extracted.tree.target, repository.split(path.sep).join("/"));
  assert.equal(extracted.tree.modeReason, "the tree holds every path of the change");
  assert.deepEqual(reviewWorktreesOf(repository), []);
  assert.ok(namesOf(extracted.tree).includes("discountedFare"));
});

test("should name the worktree by a lower case slug and a hash of the ref when the head is a ref with slashes and capitals", () => {
  // given
  const head = "origin/Feature/Fare-Caps";

  // when
  const key = buildWorktreeKey(head, "263444ec5427b1f0c9d2e8a7f6b5c4d3e2f1a0b9");

  // then
  assert.equal(key, `origin-feature-fare-caps-${shortHashOf(head)}`);
});

test("should keep refs apart when they differ only by case", () => {
  // given
  const sha = "263444ec5427b1f0c9d2e8a7f6b5c4d3e2f1a0b9";

  // when
  const lowerKey = buildWorktreeKey("origin/fare-caps", sha);
  const upperKey = buildWorktreeKey("origin/Fare-Caps", sha);

  // then
  assert.notEqual(lowerKey, upperKey);
});

test("should name the worktree by the first 12 characters of the commit when the head is a commit id", () => {
  // given
  const sha = "263444ec5427b1f0c9d2e8a7f6b5c4d3e2f1a0b9";

  // when
  const key = buildWorktreeKey("263444ec", sha);

  // then
  assert.equal(key, "263444ec5427");
});
