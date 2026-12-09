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

const MAIN = "harbour/src/main/java/com/example/harbour/berth";

const BERTH_SERVICE = `${MAIN}/BerthService.java`;

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const foldersToRemove = [];

test.after(() => {
  for (const folder of foldersToRemove) fs.rmSync(folder, { recursive: true, force: true });
});

const reviewOf = (base, change) => {
  const repository = createTemporaryFolder("laminar-comment-owners-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, { "harbour/README.md": ["# harbour"], ...base });
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, change);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  const runFolder = createTemporaryFolder("laminar-comment-owners-run-");
  foldersToRemove.push(repository, runFolder);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const extracted = step.writeTo(runFolder, step.run());
  const prepared = new PrepareStep(extracted).run();
  prepared.writeTo(runFolder);
  return { extracted, prepared, runFolder };
};


const commentedAbstractionsOf = review => Object.fromEntries(review.prepared.codeUnderReview
  .filter(codeUnderReview => codeUnderReview.judgeType === "judge-simplicity-comment")
  .map(codeUnderReview => [codeUnderReview.displayName, codeUnderReview.comments.map(comment => comment.from)]));

const judgeTypesOn = (review, displayName) => review.prepared.codeUnderReview
  .filter(codeUnderReview => codeUnderReview.displayName === displayName)
  .map(codeUnderReview => codeUnderReview.judgeType);

const berthServiceWith = methodLines => [
  "package com.example.harbour.berth;",
  "",
  "public class BerthService {",
  "",
  "    public Berth assign(Vessel vessel) {",
  "        return berthFor(vessel, registry.freeBerths());",
  "    }",
  "",
  ...methodLines,
  "}",
];

const WRAPPED_HEAD_WITH_A_COMMENT = [
  "    // The harbour office sends no berth for a vessel it cannot place,",
  "    // so a berth that carries only that failure is added.",
  "    private static Berth berthFor(",
  "        Vessel vessel, List<Berth> freeBerths",
  "    ) {",
  "        return freeBerths.stream().findFirst().orElse(Berth.unplaced(vessel));",
  "    }",
];

test("should give a comment directly above a method whose head spans lines to that method", () => {
  // given
  const change = { [BERTH_SERVICE]: berthServiceWith(WRAPPED_HEAD_WITH_A_COMMENT) };

  // when
  const review = reviewOf({}, change);

  // then
  assert.deepEqual(commentedAbstractionsOf(review), { "BerthService#berthFor": [9] });
});

const UNCOMMENTED_METHOD = [
  "    private static Berth berthFor(Vessel vessel, List<Berth> freeBerths) {",
  "        return freeBerths.stream().findFirst().orElse(Berth.unplaced(vessel));",
  "    }",
];

const COMMENTED_METHOD = [
  "    // A vessel the harbour office cannot place gets an unplaced berth.",
  ...UNCOMMENTED_METHOD,
];

test("should schedule only the comment judge on an unchanged method when the change adds only a comment above it", () => {
  // given
  const base = { [BERTH_SERVICE]: berthServiceWith(UNCOMMENTED_METHOD) };
  const change = { [BERTH_SERVICE]: berthServiceWith(COMMENTED_METHOD) };

  // when
  const review = reviewOf(base, change);

  // then
  assert.deepEqual(commentedAbstractionsOf(review), { "BerthService#berthFor": [9] });
  assert.deepEqual(judgeTypesOn(review, "BerthService#berthFor"), ["judge-simplicity-comment"]);
});

test("should give a comment directly above a method to that method when an annotation stands between them", () => {
  // given
  const base = { [BERTH_SERVICE]: berthServiceWith(UNCOMMENTED_METHOD) };
  const change = { [BERTH_SERVICE]: berthServiceWith([
    "    // A vessel the harbour office cannot place gets an unplaced berth.",
    "    @Deprecated",
    ...UNCOMMENTED_METHOD,
  ]) };

  // when
  const review = reviewOf(base, change);

  // then
  assert.deepEqual(commentedAbstractionsOf(review), { "BerthService#berthFor": [9] });
});

test("should give a comment that a blank line parts from the method below to the class that encloses it", () => {
  // given
  const base = { [BERTH_SERVICE]: berthServiceWith(UNCOMMENTED_METHOD) };
  const change = { [BERTH_SERVICE]: berthServiceWith([
    "    // A vessel the harbour office cannot place gets an unplaced berth.",
    "",
    ...UNCOMMENTED_METHOD,
  ]) };

  // when
  const review = reviewOf(base, change);

  // then
  assert.deepEqual(commentedAbstractionsOf(review), { BerthService: [9] });
  assert.deepEqual(judgeTypesOn(review, "BerthService#berthFor"), []);
});

test("should give a comment the change adds inside an unchanged method to that method", () => {
  // given
  const base = { [BERTH_SERVICE]: berthServiceWith(UNCOMMENTED_METHOD) };
  const change = { [BERTH_SERVICE]: berthServiceWith([
    "    private static Berth berthFor(Vessel vessel, List<Berth> freeBerths) {",
    "        // the first free berth is the nearest to the harbour mouth",
    "        return freeBerths.stream().findFirst().orElse(Berth.unplaced(vessel));",
    "    }",
  ]) };

  // when
  const review = reviewOf(base, change);

  // then
  assert.deepEqual(commentedAbstractionsOf(review), { "BerthService#berthFor": [10] });
});
