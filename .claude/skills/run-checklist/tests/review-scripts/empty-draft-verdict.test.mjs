import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories, scripts } from "./scratch-change.mjs";

const { AbstractionsFile } = await import(path.join(scripts, "abstractions/file/AbstractionsFile.mjs"));
const { formatChangeSummary } = await import(path.join(scripts, "review/render/sections/ChangeSummary.mjs"));

test.after(removeScratchRepositories);

const INVOICE_FILE = "billing/src/main/java/com/example/billing/InvoiceTotals.java";

const BILLING = "billing/src/main/java/com/example/billing";

const LEGACY_TOTALS_FILE = `${BILLING}/LegacyTotals.java`;

const javaFile = (...lines) => ["package com.example.billing;", "", ...lines];

const sumOf = factor => ["    public int sum(int amount) {", `        int total = amount * ${factor};`, "        return total;", "    }"];

const roundOf = step => ["    public int round(int amount) {", `        return amount / ${step} * ${step};`, "    }"];

const invoiceTotalsOf = (...members) => ["public class InvoiceTotals {", "", ...members, "}"];

const INVOICE_BASE = {
  [INVOICE_FILE]: javaFile(...invoiceTotalsOf(...sumOf(2), "", ...roundOf(5))),
  [LEGACY_TOTALS_FILE]: javaFile("class LegacyTotals {", "    int total;", "}"),
};

const TAX_RATE = ["", "class TaxRate {", "}"];

const INVOICE_CHANGE = {
  [INVOICE_FILE]: javaFile(...invoiceTotalsOf(...sumOf(3), "", ...roundOf(10)), ...TAX_RATE),
  [LEGACY_TOTALS_FILE]: null,
};

const TOTAL_BEFORE_TAX = { check: "S2", summary: "The name states the invoice total while the value holds the total before tax.", confidence: "high", evidence: [{ file: INVOICE_FILE, lines: [6] }], prediction: "the total", found: "the total before tax" };

const reviewTheInvoices = (base, change) => answerTheReview(planTheReviewOfAChange(base, change));

const reviewTheInvoicesWithAFinding = () => {
  const planned = planTheReviewOfAChange(INVOICE_BASE, INVOICE_CHANGE);
  return answerTheReview(planned, { findings: [{ ...TOTAL_BEFORE_TAX, judgeCallId: planned.findJudgeCall("judge-simplicity-method", "InvoiceTotals#sum").id }] });
};

const readChangeLine = review => review.split("\n\n")[1];

const THE_INVOICE_CHANGE_LINE = "The change created class `TaxRate` and removed class `LegacyTotals`. It changed method `InvoiceTotals#sum` and method `InvoiceTotals#round`, in 2 files.";

test("should write the change line from what the change created, removed and changed, naming the largest abstraction it created", async () => {
  // when
  const { review, evidence } = await reviewTheInvoicesWithAFinding();

  // then
  assert.ok(review.includes(`\n\n${THE_INVOICE_CHANGE_LINE}\n\n`), review);
  assert.ok(evidence.includes(`## The change\n\n${THE_INVOICE_CHANGE_LINE}`));
});

test("should write the same change line whether or not the draft held an item", async () => {
  // when
  const reviewed = [await reviewTheInvoicesWithAFinding(), await reviewTheInvoices(INVOICE_BASE, INVOICE_CHANGE)];

  // then
  assert.deepEqual(reviewed.map(({ groupsOfTheJudges }) => groupsOfTheJudges.length), [1, 0]);
  assert.deepEqual(reviewed.map(({ review }) => readChangeLine(review)), [THE_INVOICE_CHANGE_LINE, THE_INVOICE_CHANGE_LINE]);
});

test("should say the change created nothing when it only changed the inside of a method", async () => {
  // given
  const base = { [INVOICE_FILE]: javaFile(...invoiceTotalsOf("    public int sum(int amount) {", "        return amount * 2;", "    }")) };
  const change = { [INVOICE_FILE]: javaFile(...invoiceTotalsOf("    public int sum(int amount) {", "        return amount * 3;", "    }")) };

  // when
  const { review } = await reviewTheInvoices(base, change);

  // then
  assert.equal(readChangeLine(review), "The change created, moved and removed no abstraction. It changed method `InvoiceTotals#sum`, in 1 file.");
});

test("should name 3 abstractions and count the rest when the change created more", async () => {
  // given
  const change = Object.fromEntries(["TaxRate", "TaxBand", "TaxZone", "TaxYear", "TaxCode"].map(name => [`${BILLING}/${name}.java`, javaFile(`public class ${name} {`, "}")]));

  // when
  const { review } = await reviewTheInvoices(INVOICE_BASE, change);

  // then
  assert.match(readChangeLine(review), /^The change created class `\w+`, class `\w+`, class `\w+` and 2 more\. It changed no other abstraction, in 5 files\.$/);
});

test("should name the field a class gained and leave out the local variables a method gained", async () => {
  // given
  const base = { [INVOICE_FILE]: javaFile(...invoiceTotalsOf("    public int sum(int amount) {", "        return amount * 2;", "    }")) };
  const change = { [INVOICE_FILE]: javaFile(...invoiceTotalsOf("    private int taxRate;", "", "    public int sum(int amount) {", "        int subtotal = amount * 2;", "        return subtotal;", "    }")) };

  // when
  const { review } = await reviewTheInvoices(base, change);

  // then
  assert.equal(readChangeLine(review), "The change created variable `InvoiceTotals#taxRate`. It changed method `InvoiceTotals#sum`, in 1 file.");
});

test("should name the changed files when the change touched no abstraction above a local variable", () => {
  // given
  const { given, built } = planTheReviewOfAChange(INVOICE_BASE, INVOICE_CHANGE);
  const { abstractions } = built.abstractionsFile;
  const changes = abstractions.map(({ id, scale }) => ({ abstractionId: id, ...(scale === "variable" ? { kind: "created" } : { kind: "internals changed", isReferencedByTheChange: true }) }));
  const onlyLocals = new AbstractionsFile({ ...built.abstractionsFile, changes });

  // when
  const summary = formatChangeSummary({ ...given, abstractionsFile: onlyLocals }, [INVOICE_FILE]);

  // then
  assert.equal(summary, `The change created, moved and removed no abstraction. It changed \`${INVOICE_FILE}\`.`);
});
