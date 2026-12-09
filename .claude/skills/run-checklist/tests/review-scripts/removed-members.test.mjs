import test from "node:test";
import assert from "node:assert/strict";
import { asText, extractedChange, abstractionsOf, removeScratchRepositories } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

const LOAN_PERIOD = "library/src/main/java/com/example/library/LoanPeriod.java";

const FROM_TEXT = [
  "    public static LoanPeriod from(String text) {",
  "        int weeks = Integer.parseInt(text.trim());",
  "        return new LoanPeriod(weeks);",
  "    }",
];

const FROM_DAYS = [
  "    public static LoanPeriod from(int days) {",
  "        int weeks = days / 7;",
  "        return new LoanPeriod(weeks);",
  "    }",
];

const IN_DAYS = [
  "    public int inDays() {",
  "        return weeks * 7;",
  "    }",
];

const loanPeriodOf = (...methods) => [
  "package com.example.library;",
  "",
  "public class LoanPeriod {",
  "    private final int weeks;",
  "",
  "    LoanPeriod(int weeks) {",
  "        this.weeks = weeks;",
  "    }",
  ...methods.flatMap(method => ["", ...method]),
  "}",
];

const changedAbstractionsOf = tree => abstractionsOf(tree, LOAN_PERIOD).map(asText);

test("should mark the boundary of the class as changed when the change deletes a method", () => {
  // given
  const base = { [LOAN_PERIOD]: loanPeriodOf(FROM_TEXT, IN_DAYS) };
  const change = { [LOAN_PERIOD]: loanPeriodOf(FROM_TEXT) };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(changedAbstractionsOf(tree), ["CLASS LoanPeriod BOUNDARY_CHANGED 3-14"]);
});

test("should keep the remaining overload unchanged when the change removes the second of two overloads", () => {
  // given
  const base = { [LOAN_PERIOD]: loanPeriodOf(FROM_TEXT, FROM_DAYS) };
  const change = { [LOAN_PERIOD]: loanPeriodOf(FROM_TEXT) };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(changedAbstractionsOf(tree), ["CLASS LoanPeriod BOUNDARY_CHANGED 3-14"]);
});

test("should keep the remaining overload unchanged when the change removes the first of two overloads", () => {
  // given
  const base = { [LOAN_PERIOD]: loanPeriodOf(FROM_TEXT, FROM_DAYS) };
  const change = { [LOAN_PERIOD]: loanPeriodOf(FROM_DAYS) };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(changedAbstractionsOf(tree), ["CLASS LoanPeriod BOUNDARY_CHANGED 3-14"]);
});
