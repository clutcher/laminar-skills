import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { Scale } = await import(path.join(scripts, "code/index.mjs"));
const { SliceBuilder } = await import(path.join(scripts, "review/prepare/abstractions/slices/CodeSlice.mjs"));

const CALCULATOR_PATH = "src/main/java/shop/billing/InvoiceCalculator.java";

const calculatorLines = [
  "package shop.billing;",
  "",
  "public class InvoiceCalculator {",
  "",
  "  public Money totalOf(Invoice invoice) {",
  "    return invoice.lines().sum();",
  "  }",
  "}",
  "",
  "class TaxTable {",
  "  Rate rateFor(Country country) { return Rate.ZERO; }",
  "}",
];

const tagsOfTheCalculator = [
  { scale: Scale.CLASS.name, name: "InvoiceCalculator", line: 3, text: "public class InvoiceCalculator {", span: { from: 3, to: 8 } },
  { scale: Scale.METHOD.name, name: "totalOf", line: 5, text: "  public Money totalOf(Invoice invoice) {", span: { from: 5, to: 7 } },
  { scale: Scale.CLASS.name, name: "TaxTable", line: 10, text: "class TaxTable {", span: { from: 10, to: 12 } },
  { scale: Scale.METHOD.name, name: "rateFor", line: 11, text: "  Rate rateFor(Country country) { return Rate.ZERO; }", span: { from: 11, to: 11 } },
];

const readingOfTheCalculator = () => ({ tags: tagsOfTheCalculator, readSpan: tag => tag.span });

const sliceBuilderReadingTheCalculator = () => new SliceBuilder(
  { files: [] },
  filePath => (filePath === CALCULATOR_PATH ? calculatorLines : null),
  [],
  undefined,
  filePath => (filePath === CALCULATOR_PATH ? readingOfTheCalculator() : null),
);

test("should list the heads inside the class under test and leave out the other class of its file", () => {
  // given
  const testMethod = { classUnderTest: { path: CALCULATOR_PATH, name: "InvoiceCalculator" } };

  // when
  const heads = sliceBuilderReadingTheCalculator().listHeadsUnderTest(testMethod);

  // then
  assert.deepEqual(heads, [
    `${CALCULATOR_PATH}:3: public class InvoiceCalculator {`,
    `${CALCULATOR_PATH}:5: public Money totalOf(Invoice invoice) {`,
  ]);
});

test("should list no heads when the test names a class its file does not declare", () => {
  // given
  const testMethod = { classUnderTest: { path: CALCULATOR_PATH, name: "DiscountPolicy" } };

  // when
  const heads = sliceBuilderReadingTheCalculator().listHeadsUnderTest(testMethod);

  // then
  assert.deepEqual(heads, []);
});
