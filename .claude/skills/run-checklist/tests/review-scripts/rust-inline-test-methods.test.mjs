import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WalkedExtract } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));

const FARES = "trams/src/fares.rs";
const TICKETS = "trams/src/tickets.rs";

const FARES_BASE = [
  "pub enum FareZone {",
  "    Inner,",
  "    Outer,",
  "}",
  "",
  "pub fn fare_for(zone: FareZone) -> u32 {",
  "    match zone {",
  "        FareZone::Inner => 2,",
  "        FareZone::Outer => 3,",
  "    }",
  "}",
  "",
  "#[cfg(test)]",
  "mod tests {",
  "    use super::*;",
  "",
  "    #[test]",
  "    fn charges_three_in_the_outer_zone() {",
  "        assert_eq!(fare_for(FareZone::Outer), 3);",
  "    }",
  "}",
];

const FARES_CHANGED = [
  "pub enum FareZone {",
  "    Inner,",
  "    Outer,",
  "}",
  "",
  "pub fn fare_for(zone: FareZone) -> u32 {",
  "    match zone {",
  "        FareZone::Inner => 2,",
  "        FareZone::Outer => 4,",
  "    }",
  "}",
  "",
  "#[cfg(test)]",
  "mod tests {",
  "    use super::*;",
  "",
  "    #[test]",
  "    fn charges_four_in_the_outer_zone() {",
  "        let zone = FareZone::Outer;",
  "        assert!(matches!(zone, FareZone::Outer));",
  "        assert_eq!(fare_for(zone), 4);",
  "    }",
  "}",
];

const TICKETS_BASE = [
  "use crate::fares::FareZone;",
  "",
  "pub fn needs_a_transfer(zone: &FareZone) -> bool {",
  "    matches!(zone, FareZone::Outer)",
  "}",
];

const BASE = { [FARES]: FARES_BASE, [TICKETS]: TICKETS_BASE };

const CHANGE = { [FARES]: FARES_CHANGED };

const TEST_FUNCTION = "tests#charges_four_in_the_outer_zone";

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryOf = (base, change) => {
  const repository = createTemporaryFolder("laminar-rust-test-methods-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, base);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, change);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  return repository;
};

const trams = repositoryOf(BASE, CHANGE);
const runFolder = createTemporaryFolder("laminar-rust-test-methods-run-");
const step = new WalkedExtract(ChangeReader.createFromRevisions(trams, "main...change", [], []));
const extracted = step.writeTo(runFolder, step.run());
const prepared = new PrepareStep(extracted).run();
prepared.writeTo(runFolder);

test.after(() => {
  for (const folder of [trams, runFolder]) fs.rmSync(folder, { recursive: true, force: true });
});

const codeUnderReviewOf = displayName => prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.displayName === displayName);

const checksOf = displayName => codeUnderReviewOf(displayName).flatMap(codeUnderReview => codeUnderReview.checks.map(check => check.id)).sort();

const testMethodCodeUnderReviewText = () => {
  const testMethodCodeUnderReview = codeUnderReviewOf(TEST_FUNCTION).find(codeUnderReview => codeUnderReview.judgeType === "judge-correctness-simplicity-test-method");
  return fs.readFileSync(path.join(runFolder, "code-under-review", `${testMethodCodeUnderReview.id}-judge-correctness-simplicity-test-method.md`), "utf8");
};

test("should judge a changed Rust test function as test code on the checks a test method gets", () => {
  // given
  const displayName = TEST_FUNCTION;

  // when
  const everyCodeUnderReview = codeUnderReviewOf(displayName);

  // then
  assert.ok(everyCodeUnderReview.length > 0);
  assert.ok(everyCodeUnderReview.every(codeUnderReview => codeUnderReview.isTest));
  assert.deepEqual(checksOf(displayName), ["CD2", "S2", "S5"]);
});

test("should list the enum value a Rust test function names under its declarations", () => {
  // given
  const text = testMethodCodeUnderReviewText();

  // when
  const listed = text.split("\n").filter(line => line.startsWith("- `"));

  // then
  assert.ok(text.includes(`Repository root: ${trams}\nDeclarations:\n- `));
  assert.ok(listed.includes(`- \`Outer\` · ${FARES}:3: Outer,`));
});

test("should list the production line that reads the enum value and no line of the test module", () => {
  // given
  const testMethodCodeUnderReview = codeUnderReviewOf(TEST_FUNCTION).find(codeUnderReview => codeUnderReview.judgeType === "judge-correctness-simplicity-test-method");
  const readAtFile = path.join(runFolder, "code-under-review", `${testMethodCodeUnderReview.id}-judge-correctness-simplicity-test-method-read-at.md`);

  // when
  const readAt = fs.readFileSync(readAtFile, "utf8");

  // then
  assert.match(testMethodCodeUnderReviewText(), /\nRead at: .*-read-at\.md · \d+ lines? · 1 page\n/);
  assert.ok(readAt.includes(`${FARES}:9: FareZone::Outer => 4,`));
  assert.ok(readAt.includes(`${TICKETS}:4: matches!(zone, FareZone::Outer)`));
  assert.ok(!readAt.includes(`${FARES}:20:`));
});

test("should keep a changed function outside the test module as production code", () => {
  // given
  const displayName = "fares#fare_for";

  // when
  const everyCodeUnderReview = codeUnderReviewOf(displayName);

  // then
  assert.ok(everyCodeUnderReview.length > 0);
  assert.ok(everyCodeUnderReview.every(codeUnderReview => !codeUnderReview.isTest));
  assert.deepEqual(checksOf(displayName), ["CP1", "CP3", "CP4", "CP7", "P2", "P3", "P4", "S1", "S2", "S5"]);
});
