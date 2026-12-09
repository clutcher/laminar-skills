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

const replaced = (lines, from, to) => lines.map(line => line.replace(from, to));

const methodsOf = tree => abstractionsOf(tree, LOAN_PERIOD).filter(abstraction => abstraction.scale === "METHOD").map(asText).sort();

test("should keep the edited overload beside the added one when a change adds an overload and edits the existing method of the same name", () => {
  // given
  const base = { [LOAN_PERIOD]: loanPeriodOf(FROM_TEXT) };
  const change = { [LOAN_PERIOD]: loanPeriodOf(replaced(FROM_TEXT, "text.trim()", "text.strip()"), FROM_DAYS) };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(methodsOf(tree), [
    "METHOD LoanPeriod#from CREATED 15-18",
    "METHOD LoanPeriod#from INTERNALS_CHANGED 10-13",
  ]);
});

test("should mark the edited second overload and not the first when a change edits only the body of the second overload", () => {
  // given
  const base = { [LOAN_PERIOD]: loanPeriodOf(FROM_TEXT, FROM_DAYS) };
  const change = { [LOAN_PERIOD]: loanPeriodOf(FROM_TEXT, replaced(FROM_DAYS, "days / 7", "Math.max(1, days / 7)")) };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(methodsOf(tree), ["METHOD LoanPeriod#from INTERNALS_CHANGED 15-18"]);
});

test("should mark the added overload as created when the same change also changes the signature of the existing method of the same name", () => {
  // given
  const base = { [LOAN_PERIOD]: loanPeriodOf(FROM_TEXT) };
  const newSignature = replaced(replaced(FROM_TEXT, "String text", "CharSequence text"), "text.trim()", "text.toString().trim()");
  const change = { [LOAN_PERIOD]: loanPeriodOf(newSignature, FROM_DAYS) };

  // when
  const tree = extractedChange(base, change);

  // then
  assert.deepEqual(methodsOf(tree), [
    "METHOD LoanPeriod#from BOUNDARY_CHANGED 10-13",
    "METHOD LoanPeriod#from CREATED 15-18",
  ]);
});
