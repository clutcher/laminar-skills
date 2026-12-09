import test, { after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { extractedChange, abstractionsOf, removeScratchRepositories, scripts } from "./scratch-change.mjs";

const { isTestPath } = await import(path.join(scripts, "code/inputs/source/TestCode.mjs"));

after(removeScratchRepositories);

const testKindsOfMethods = (tree, filePath) => Object.fromEntries(abstractionsOf(tree, filePath)
  .filter(abstraction => abstraction.scale === "METHOD")
  .map(abstraction => [abstraction.name, abstraction.testKind]));

const LOAN_SERVICE_TEST = "src/test/java/com/acme/loans/LoanServiceTest.java";
const IN_MEMORY_LOAN_REPOSITORY = "src/test/java/com/acme/loans/InMemoryLoanRepository.java";
const FIXED_CLOCK_CONFIGURATION = "src/test/java/com/acme/loans/FixedClockConfiguration.java";

const LOAN_SERVICE_TEST_LINES = [
  "package com.acme.loans;", "",
  "import org.junit.jupiter.api.BeforeEach;", "import org.junit.jupiter.api.Test;", "",
  "class LoanServiceTest {", "",
  "    private final InMemoryLoanRepository loans = new InMemoryLoanRepository();", "",
  "    @BeforeEach", "    void clearTheLoans() {", "        loans.clear();", "    }", "",
  "    @Test", "    void shouldOpenALoanWhenTheAmountIsWithinTheLimit() {", "        loans.save(new Loan(\"L-1\", 500));", "    }",
  "}",
];

const IN_MEMORY_LOAN_REPOSITORY_LINES = [
  "package com.acme.loans;", "",
  "import java.util.HashMap;", "import java.util.Map;", "import java.util.Optional;", "",
  "class InMemoryLoanRepository implements LoanRepository {", "",
  "    private final Map<String, Loan> loansById = new HashMap<>();", "",
  "    public Loan save(Loan loan) {", "        loansById.put(loan.id(), loan);", "        return loan;", "    }", "",
  "    public Optional<Loan> findById(String id) {", "        return Optional.ofNullable(loansById.get(id));", "    }", "",
  "    public void clear() {", "        loansById.clear();", "    }",
  "}",
];

const FIXED_CLOCK_CONFIGURATION_LINES = [
  "package com.acme.loans;", "",
  "import java.time.Clock;", "import java.time.Instant;", "import java.time.ZoneOffset;", "",
  "class FixedClockConfiguration {", "",
  "    @Bean", "    Clock fixedClock() {", "        return Clock.fixed(Instant.parse(\"2026-01-01T00:00:00Z\"), ZoneOffset.UTC);", "    }",
  "}",
];

test("should read the methods of a fake repository beside a JUnit test as helpers when the repository declares no build file", () => {
  // given
  const change = {
    [LOAN_SERVICE_TEST]: LOAN_SERVICE_TEST_LINES,
    [IN_MEMORY_LOAN_REPOSITORY]: IN_MEMORY_LOAN_REPOSITORY_LINES,
  };

  // when
  const tree = extractedChange({ "README.txt": ["Loans"] }, change);

  // then
  assert.deepEqual(testKindsOfMethods(tree, IN_MEMORY_LOAN_REPOSITORY), { save: "HELPER", findById: "HELPER", clear: "HELPER" });
  assert.deepEqual(testKindsOfMethods(tree, LOAN_SERVICE_TEST), { clearTheLoans: "HOOK", shouldOpenALoanWhenTheAmountIsWithinTheLimit: "TEST" });
});

test("should read a configuration method in a test folder as a helper when its file carries no test mark and no test name", () => {
  // given
  const change = { [FIXED_CLOCK_CONFIGURATION]: FIXED_CLOCK_CONFIGURATION_LINES };

  // when
  const tree = extractedChange({ "README.txt": ["Loans"] }, change);

  // then
  assert.deepEqual(testKindsOfMethods(tree, FIXED_CLOCK_CONFIGURATION), { fixedClock: "HELPER" });
});

test("should read every method of a test-named file as a test when the file carries no known test mark", () => {
  // given
  const loanTests = "tests/LoanTests.swift";
  const change = {
    [loanTests]: [
      "import XCTest", "",
      "final class LoanTests: XCTestCase {", "",
      "    func testChargesInterestOnAnOpenLoan() {", "        XCTAssertEqual(interest(on: 500), 25)", "    }", "",
      "    func testRejectsALoanAboveTheLimit() {", "        XCTAssertNil(open(amount: 50000))", "    }",
      "}",
    ],
  };

  // when
  const tree = extractedChange({ "README.txt": ["Loans"] }, change);

  // then
  assert.deepEqual(testKindsOfMethods(tree, loanTests), { testChargesInterestOnAnOpenLoan: "TEST", testRejectsALoanAboveTheLimit: "TEST" });
});

test("should read a builder in a test folder of a dynamic language as a helper when it opens no test", () => {
  // given
  const loanFixtures = "tests/loan_fixtures.py";
  const loanBuilders = "src/__tests__/loanBuilders.ts";
  const change = {
    [loanFixtures]: [
      "from loans import Loan", "", "",
      "def build_open_loan(amount=500):", "    return Loan(loan_id=\"L-1\", amount=amount)",
    ],
    [loanBuilders]: [
      "import { Loan } from \"../loan\";", "",
      "export function buildOpenLoan(amount: number = 500): Loan {", "  return new Loan(\"L-1\", amount);", "}",
    ],
  };

  // when
  const tree = extractedChange({ "README.txt": ["Loans"] }, change);

  // then
  assert.deepEqual(testKindsOfMethods(tree, loanFixtures), { build_open_loan: "HELPER" });
  assert.deepEqual(testKindsOfMethods(tree, loanBuilders), { buildOpenLoan: "HELPER" });
});

test("should read a pytest test as a test and a fixture as a hook when the repository declares no build file", () => {
  // given
  const loanTests = "tests/test_loans.py";
  const change = {
    [loanTests]: [
      "import pytest", "", "from loans import Loan", "", "",
      "@pytest.fixture", "def open_loan():", "    return Loan(loan_id=\"L-1\", amount=500)", "", "",
      "def test_should_charge_interest_when_the_loan_is_open(open_loan):", "    assert open_loan.interest() == 25",
    ],
  };

  // when
  const tree = extractedChange({ "README.txt": ["Loans"] }, change);

  // then
  assert.deepEqual(testKindsOfMethods(tree, loanTests), { open_loan: "HOOK", test_should_charge_interest_when_the_loan_is_open: "TEST" });
});

test("should take an integration test and a spec as test paths when they sit outside a test folder", () => {
  // given
  const testPaths = ["src/it/java/com/acme/loans/LoanControllerIT.java", "src/it/kotlin/com/acme/loans/LoanSpec.kt", "lib/loans/loan_spec.rb", "src/it/scala/loans/LoanServiceSpec.scala"];
  const productionPaths = ["src/main/java/com/acme/loans/LoanAudit.java", "src/main/java/com/acme/loans/IT.java", "lib/loans/loan_specification.rb"];

  // when
  const readTestPaths = testPaths.filter(isTestPath);
  const readProductionPaths = productionPaths.filter(isTestPath);

  // then
  assert.deepEqual(readTestPaths, testPaths);
  assert.deepEqual(readProductionPaths, []);
});

test("should read an inline test as a test and its builder as a helper when both sit in an inline test module", () => {
  // given
  const fares = "src/fares.rs";
  const change = {
    [fares]: [
      "pub fn base_fare(distance: u32) -> u32 {", "    distance * 2", "}", "",
      "#[cfg(test)]", "mod tests {", "    use super::*;", "",
      "    fn long_distance() -> u32 {", "        400", "    }", "",
      "    #[test]", "    fn charges_twice_the_distance() {", "        assert_eq!(base_fare(long_distance()), 800);", "    }",
      "}",
    ],
  };

  // when
  const tree = extractedChange({ "README.txt": ["Fares"] }, change);

  // then
  assert.deepEqual(testKindsOfMethods(tree, fares), { base_fare: undefined, long_distance: "HELPER", charges_twice_the_distance: "TEST" });
});
