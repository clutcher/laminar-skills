import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ReviewFilter } = await import(path.join(scripts, "review/prepare/selection/ReviewFilter.mjs"));

const temporaryFolder = prefix => createTemporaryFolder(prefix);
const leftovers = [];

test.after(() => {
  for (const folder of leftovers) fs.rmSync(folder, { recursive: true, force: true });
});

const cacheHome = temporaryFolder("laminar-portable-cache-");
leftovers.push(cacheHome);

const RESERVATION_RULES = "réservations/règlesDeTarif.ts";
const CABIN_RULES = "cabins/cabinRules.ts";
const TAB_NAMED_RULES = "cabins/deck\trules.ts";

const fareRulesOf = surcharge => [
  "export function seasonalFare(baseFare: number, month: number): number {",
  `  const surcharge = month >= 6 && month <= 8 ? ${surcharge} : 0;`,
  "  return baseFare + surcharge;",
  "}",
];

const cabinRulesOf = berths => [
  "export function cabinCapacity(cabinKind: string): number {",
  `  return cabinKind === "family" ? ${berths} : 2;`,
  "}",
];

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const gitIn = repository => (...args) => execFileSync("git",
  ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", "-c", "commit.gpgsign=false", ...args],
  { cwd: repository, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

const ferryRepository = (before, after, config = {}) => {
  const repository = fs.realpathSync(temporaryFolder("laminar-portable-"));
  leftovers.push(repository);
  const git = gitIn(repository);
  git("init", "--quiet", "--initial-branch=main");
  for (const [name, value] of Object.entries(config)) git("config", name, value);
  writeAll(repository, before);
  git("add", "-A");
  git("commit", "--quiet", "--no-verify", "-m", "the fare rules");
  git("checkout", "--quiet", "-b", "summer-fares");
  writeAll(repository, after);
  git("add", "-A");
  git("commit", "--quiet", "--no-verify", "-m", "summer fares");
  git("checkout", "--quiet", "main");
  return { repository, git };
};

const extractOf = (repository, ...options) => {
  const runFolder = temporaryFolder("laminar-portable-run-");
  leftovers.push(runFolder);
  const finished = spawnSync("node", [path.join(scripts, "runReview.mjs"), "extract", "--run", runFolder, "--repo", repository, ...options],
    { encoding: "utf8", env: { ...process.env, XDG_CACHE_HOME: cacheHome } });
  const resultLine = finished.stdout.split("\n").find(line => line.startsWith("RESULT "));
  const result = resultLine ? JSON.parse(resultLine.slice("RESULT ".length)) : null;
  const codeGraphFile = path.join(runFolder, "code-graph.json");
  const codeGraphText = fs.existsSync(codeGraphFile) ? fs.readFileSync(codeGraphFile, "utf8") : "";
  return { status: finished.status, stderr: finished.stderr, result, codeGraphText };
};

const mentionsPath = (codeGraphText, given) => codeGraphText.includes(JSON.stringify(given));

test("should read the changed file with an accented name when the repository config drops or renames the diff prefixes", () => {
  // given
  const { repository } = ferryRepository(
    { [RESERVATION_RULES]: fareRulesOf(150) },
    { [RESERVATION_RULES]: fareRulesOf(180) },
    { "diff.noprefix": "true", "diff.mnemonicPrefix": "true", "core.quotePath": "true", "diff.relative": "true" });

  // when
  const extracted = extractOf(repository, "--range", "main...summer-fares");

  // then
  assert.equal(extracted.status, 0, extracted.stderr);
  assert.equal(extracted.result.counts.files, 1);
  assert.equal(extracted.result.mode, "REPOSITORY");
  assert.ok(mentionsPath(extracted.codeGraphText, RESERVATION_RULES));
});

test("should read the changed file whose name holds a tab when git quotes its name in the diff header", { skip: process.platform === "win32" }, () => {
  // given
  const { repository } = ferryRepository(
    { [TAB_NAMED_RULES]: cabinRulesOf(4) },
    { [TAB_NAMED_RULES]: cabinRulesOf(6) });

  // when
  const extracted = extractOf(repository, "--range", "main...summer-fares");

  // then
  assert.equal(extracted.status, 0, extracted.stderr);
  assert.equal(extracted.result.counts.files, 1);
  assert.equal(extracted.result.counts.hunks, 1);
  assert.ok(mentionsPath(extracted.codeGraphText, TAB_NAMED_RULES));
});

test("should leave out the excluded folder when the exclude list names it with backslashes", () => {
  // given
  const { repository } = ferryRepository(
    { [RESERVATION_RULES]: fareRulesOf(150), [CABIN_RULES]: cabinRulesOf(4) },
    { [RESERVATION_RULES]: fareRulesOf(180), [CABIN_RULES]: cabinRulesOf(6) });

  // when
  const extracted = extractOf(repository, "--range", "main...summer-fares", "--exclude", "cabins\\");

  // then
  assert.equal(extracted.status, 0, extracted.stderr);
  assert.equal(extracted.result.counts.files, 1);
  assert.ok(mentionsPath(extracted.codeGraphText, RESERVATION_RULES));
});

test("should keep only the cabin rules when the path filter names their folder with backslashes", () => {
  // given
  const filter = new ReviewFilter({ paths: [".\\cabins\\"] });

  // when
  const keepsCabinRules = filter.keepsPath(CABIN_RULES);
  const keepsReservationRules = filter.keepsPath(RESERVATION_RULES);

  // then
  assert.equal(keepsCabinRules, true);
  assert.equal(keepsReservationRules, false);
});

test("should read the named files from the tree when the repository given is a subfolder of the checkout", () => {
  // given
  const { repository } = ferryRepository(
    { [CABIN_RULES]: cabinRulesOf(4) },
    { [CABIN_RULES]: cabinRulesOf(6) });

  // when
  const extracted = extractOf(path.join(repository, "cabins"), "--files", "cabinRules.ts");

  // then
  assert.equal(extracted.status, 0, extracted.stderr);
  assert.equal(extracted.result.mode, "REPOSITORY");
  assert.equal(extracted.result.counts.files, 1);
});

test("should run no hook of the repository when the review worktree is checked out at the head", () => {
  // given
  const { repository, git } = ferryRepository(
    { [CABIN_RULES]: cabinRulesOf(4) },
    { [CABIN_RULES]: cabinRulesOf(6) });
  const hookMarker = path.join(repository, "..", `${path.basename(repository)}-post-checkout-ran`);
  leftovers.push(hookMarker);
  const hooksFolder = path.join(repository, "team-hooks");
  fs.mkdirSync(hooksFolder);
  fs.writeFileSync(path.join(hooksFolder, "post-checkout"), `#!/bin/sh\ntouch "${hookMarker}"\n`, { mode: 0o755 });
  git("config", "core.hooksPath", hooksFolder);

  // when
  const extracted = extractOf(repository, "--range", "main...summer-fares");

  // then
  assert.equal(extracted.status, 0, extracted.stderr);
  assert.equal(extracted.result.counts.files, 1);
  assert.ok(!fs.existsSync(hookMarker));
});
