import test from "node:test";
import assert from "node:assert/strict";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories } from "./scratch-change.mjs";

const COMMENT_JUDGE = "judge-simplicity-comment";

const LOANS = "library/src/main/java/com/example/library/LoanDesk.java";

const LOANS_TEST = "library/src/test/java/com/example/library/LoanDeskTest.java";

const createClass = (name, methodLines) => ["package com.example.library;", "", `public class ${name} {`, "", ...methodLines, "}"];

const SETTLE_LOAN = [
  "    public int settleLoan(Loan loan) {",
  "        // given",
  "        int fee = loan.days() * 2;",
  "        // when",
  "        loan.close();",
  "        // then",
  "        return fee;",
  "    }",
];

const SHOULD_CHARGE_NOTHING = ["    @Test", "    void shouldChargeNothingWhenTheLoanIsClosed() {", ...SETTLE_LOAN.slice(1, -2), "        assertThat(fee).isZero();", "    }"];

const RATE_FOR = ["    public int rateFor(Loan loan) {", "        // rates change every quarter", "        return loan.days() * 2;", "    }"];

const planTheReviewOf = (file, name, methodLines) => planTheReviewOfAChange({ "library/pom.xml": ["<project/>"] }, { [file]: createClass(name, methodLines) });

test.after(removeScratchRepositories);

test("should leave the phase comments of a production method to the script, which raises them itself", () => {
  // when
  const review = planTheReviewOf(LOANS, "LoanDesk", SETTLE_LOAN);

  // then
  assert.deepEqual(review.listJudgeCalls(COMMENT_JUDGE), []);
  assert.deepEqual(review.listFoundByTheScript("phaseCommentInProductionCode").map(({ shownName }) => shownName), ["LoanDesk#settleLoan"]);
});

test("should leave the phase comments of a test body unjudged because they show its schema", () => {
  // when
  const review = planTheReviewOf(LOANS_TEST, "LoanDeskTest", SHOULD_CHARGE_NOTHING);

  // then
  assert.deepEqual(review.listJudgeCalls(COMMENT_JUDGE), []);
  assert.deepEqual(review.listFoundByTheScript("phaseCommentInProductionCode"), []);
});

test("should judge every other comment of a production method as before", () => {
  // when
  const review = planTheReviewOf(LOANS, "LoanDesk", RATE_FOR);

  // then
  assert.deepEqual(review.listJudgeCalls(COMMENT_JUDGE).map(({ shownName }) => shownName), ["LoanDesk#rateFor"]);
});
