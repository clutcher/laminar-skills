import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { removeScratchRepositories, scripts } from "./scratch-change.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";

const { COMMENTS_WITH_THE_CODE_BELOW } = await import(path.join(scripts, "enrichments/declarations/CommentsWithTheCodeBelow.mjs"));

const MAIN = "harbour/src/main/java/com/example/harbour/berth";

const BERTH_SERVICE = `${MAIN}/BerthService.java`;

const reviewOf = (base, change) => planTheReviewOfAChange({ "harbour/README.md": ["# harbour"], ...base }, change);

test.after(removeScratchRepositories);

const commentedAbstractionsOf = review => Object.fromEntries(review.listJudgeCalls("judge-simplicity-comment")
  .map(call => [call.shownName, call.judged.listItems(COMMENTS_WITH_THE_CODE_BELOW, "comment").map(({ place }) => place.fromLine)]));

const judgeTypesOn = (review, shownName) => review.listJudgeTypesAbout(shownName);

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
