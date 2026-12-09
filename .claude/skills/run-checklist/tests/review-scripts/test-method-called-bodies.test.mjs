import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { extractedChange, removeScratchRepositories, scripts } from "./scratch-change.mjs";

const { selectSectionsReadByTheChecks } = await import(path.join(scripts, "review/prepare/selection/SectionsByCheck.mjs"));

test.after(removeScratchRepositories);

const TAX = "shop/src/main/java/com/example/shop/tax";
const TAX_RATE_TABLE_JAVA = `${TAX}/TaxRateTable.java`;
const THE_BASE = { "shop/README.md": ["# Shop"] };
const TAX_RATE_TABLE_TEST_JAVA = "shop/src/test/java/com/example/shop/tax/TaxRateTableTest.java";

const taxRateTableWith = rateLines => [
  "package com.example.shop.tax;",
  "",
  "import java.util.Map;",
  "",
  "public class TaxRateTable {",
  "",
  "    private static final Map<String, Double> TAX_RATE_BY_COUNTRY_CODE_MAP = Map.of(",
  ...rateLines,
  "",
  "    public double getTaxRate(String countryCode) {",
  "        Double taxRate = TAX_RATE_BY_COUNTRY_CODE_MAP.get(countryCode);",
  "        if (taxRate == null) {",
  "            throw new UnknownCountryException(countryCode);",
  "        }",
  "        return taxRate;",
  "    }",
  "",
  "    public boolean isKnownCountry(String countryCode) {",
  "        return TAX_RATE_BY_COUNTRY_CODE_MAP.containsKey(countryCode);",
  "    }",
  "}",
];

const fourRates = ['            "AT", 0.20,', '            "DE", 0.19,', '            "FR", 0.20,', '            "NL", 0.21);'];

const tenRates = ["AT", "BE", "DE", "DK", "ES", "FI", "FR", "IT", "NL", "SE"]
  .map((code, index, codes) => `            "${code}", 0.2${index}${index === codes.length - 1 ? ");" : ","}`);

const taxRateTableTest = [
  "package com.example.shop.tax;",
  "",
  "import static org.assertj.core.api.Assertions.assertThat;",
  "",
  "import org.junit.jupiter.api.Test;",
  "",
  "class TaxRateTableTest {",
  "",
  "    private final TaxRateTable taxRateTable = new TaxRateTable();",
  "",
  "    @Test",
  "    void shouldReturnNineteenPercentWhenCountryIsGermany() {",
  "        // given",
  '        String germanCountryCode = "DE";',
  "",
  "        // when",
  "        double taxRate = taxRateTable.getTaxRate(germanCountryCode);",
  "",
  "        // then",
  "        assertThat(taxRate).isEqualTo(0.19);",
  "    }",
  "}",
];

const testMethodOf = tree => tree.listEveryAbstraction().find(abstraction => abstraction.scale === "METHOD" && abstraction.name === "shouldReturnNineteenPercentWhenCountryIsGermany");

const calledBodiesOf = abstraction => (abstraction.slice.sections.find(section => section.section === "calledBodies") || { lines: [] }).lines;

const placed = (line, text) => `${TAX_RATE_TABLE_JAVA}:${line}: ${text}`;

test("should show the called method and the rate table it reads when a test asserts the rate of a country", () => {
  // given
  const tree = extractedChange(THE_BASE, { [TAX_RATE_TABLE_JAVA]: taxRateTableWith(fourRates), [TAX_RATE_TABLE_TEST_JAVA]: taxRateTableTest });

  // when
  const shown = calledBodiesOf(testMethodOf(tree));

  // then
  assert.deepEqual(shown, [
    placed(7, "private static final Map<String, Double> TAX_RATE_BY_COUNTRY_CODE_MAP = Map.of("),
    placed(8, '"AT", 0.20,'),
    placed(9, '"DE", 0.19,'),
    placed(10, '"FR", 0.20,'),
    placed(11, '"NL", 0.21);'),
    placed(13, "public double getTaxRate(String countryCode) {"),
    placed(14, "Double taxRate = TAX_RATE_BY_COUNTRY_CODE_MAP.get(countryCode);"),
    placed(15, "if (taxRate == null) {"),
    placed(16, "throw new UnknownCountryException(countryCode);"),
    placed(17, "}"),
    placed(18, "return taxRate;"),
    placed(19, "}"),
  ]);
});

test("should show the called method without the rate table when the table does not fit in the lines of a called body", () => {
  // given
  const tree = extractedChange(THE_BASE, { [TAX_RATE_TABLE_JAVA]: taxRateTableWith(tenRates), [TAX_RATE_TABLE_TEST_JAVA]: taxRateTableTest });

  // when
  const shown = calledBodiesOf(testMethodOf(tree));

  // then
  assert.equal(shown.length, 7);
  assert.equal(shown[0], placed(19, "public double getTaxRate(String countryCode) {"));
});

test("should give the called bodies only to the test method judge", () => {
  // given
  const tree = extractedChange(THE_BASE, { [TAX_RATE_TABLE_JAVA]: taxRateTableWith(fourRates), [TAX_RATE_TABLE_TEST_JAVA]: taxRateTableTest });
  const testMethod = testMethodOf(tree);
  const codeUnderReviewFor = judgeType => ({ judgeType, checks: [{ id: "CD2" }, { id: "S2" }], slice: testMethod.slice });

  // when
  const readByTheTestMethodJudge = selectSectionsReadByTheChecks(codeUnderReviewFor("judge-correctness-simplicity-test-method"));
  const readByTheMethodJudge = selectSectionsReadByTheChecks(codeUnderReviewFor("judge-simplicity-method"));

  // then
  assert.ok(readByTheTestMethodJudge.slice.sections.some(section => section.section === "calledBodies"));
  assert.ok(!readByTheMethodJudge.slice.sections.some(section => section.section === "calledBodies"));
});
