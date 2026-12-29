import test from "node:test";
import assert from "node:assert/strict";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const PREVENTION_JUDGE = "judge-correctness-prevention";

const PERFORMANCE_JUDGE = "judge-performance-abstraction";

const TICKETING = "ticketing/src/main";

const listJudgeTypesAboutTheAddedClass = (name, filePath, lines) => planTheReviewOfAChange({ "README.md": ["ticketing"] }, { [filePath]: lines }).listJudgeTypesAbout(name);

test("should schedule no waste check on a schema type because it holds no behavior", () => {
  // given
  const sailing = ["type Sailing {", "  id: ID!", "}"];

  // when
  const judgeTypes = listJudgeTypesAboutTheAddedClass("Sailing", `${TICKETING}/resources/graphql/ticketing.graphqls`, sailing);

  // then
  assert.ok(!judgeTypes.includes(PERFORMANCE_JUDGE));
  assert.ok(judgeTypes.includes(PREVENTION_JUDGE));
});

test("should keep the waste check on a class that holds behavior", () => {
  // given
  const fareTable = ["package com.example.ticketing;", "", "public class FareTable {", "    public int fareOf(int km) {", "        return km * 2;", "    }", "}"];

  // when
  const judgeTypes = listJudgeTypesAboutTheAddedClass("FareTable", `${TICKETING}/java/com/example/ticketing/FareTable.java`, fareTable);

  // then
  assert.ok(judgeTypes.includes(PERFORMANCE_JUDGE));
});
