import test, { after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { extractedChange, abstractionsOf, removeScratchRepositories, scripts } from "./scratch-change.mjs";

const { collectTestHeadFacts } = await import(path.join(scripts, "code/extract/abstractions/method/generic/testing/TestKinds.mjs"));

after(removeScratchRepositories);

const JUNIT_READING = Object.freeze({
  testOpeners: [/@Test\b/, /@ParameterizedTest\b/],
  hookMarks: [/@BeforeEach\b/],
  isATestCall: () => false,
  isAConstructor: () => false,
});

const testKindsOfMethods = (tree, filePath) => Object.fromEntries(abstractionsOf(tree, filePath)
  .filter(abstraction => abstraction.scale === "METHOD")
  .map(abstraction => [abstraction.name, abstraction.testKind]));

test("should not take a hook annotation of a missed declaration as a mark of the test below it", () => {
  // given
  const lines = [
    "    @BeforeEach",
    "    void clearTheFares() { fares.clear(); }",
    "",
    "    @Test",
    "    void shouldChargeTheBaseFare() {",
    "    }",
  ];
  const declarations = [{ scale: "METHOD", name: "shouldChargeTheBaseFare", line: 5, indent: 4 }];

  // when
  const testHeadFacts = collectTestHeadFacts(declarations, lines, JUNIT_READING);

  // then
  assert.deepEqual(testHeadFacts.testHeads, [5]);
  assert.deepEqual(testHeadFacts.hookHeads, []);
});

test("should read a test with a multi-line annotation and a test with stacked attributes as tests", () => {
  // given
  const fareTest = "src/test/java/com/acme/FareTest.java";
  const fareTests = "tests/Fares/FareTests.cs";
  const change = {
    [fareTest]: [
      "package com.acme;", "", "import org.junit.jupiter.api.Test;", "import org.junit.jupiter.params.ParameterizedTest;", "import org.junit.jupiter.params.provider.CsvSource;", "",
      "class FareTest {", "", "    @Test", "    void shouldChargeTheBaseFare() {", "        int fare = 1;", "    }", "",
      "    @ParameterizedTest", "    @CsvSource({", "        \"adult, 10\",", "        \"child, 5\"", "    })", "    void shouldChargeByAge(String age, int fare) {", "        int paid = fare;", "    }", "",
      "    private int fareOf(String age) {", "        return 1;", "    }", "}",
    ],
    [fareTests]: [
      "using Xunit;", "", "namespace Fares;", "", "public class FareTests", "{", "    [Fact]", "    public void ShouldChargeTheBaseFare()", "    {", "        var fare = 1;", "    }", "",
      "    [Theory]", "    [InlineData(\"adult\", 10)]", "    public void ShouldChargeByAge(string age, int fare)", "    {", "        var paid = fare;", "    }", "",
      "    private int FareOf(string age)", "    {", "        return 1;", "    }", "}",
    ],
  };

  // when
  const tree = extractedChange({ "README.txt": ["Fares"] }, change);

  // then
  assert.deepEqual(testKindsOfMethods(tree, fareTest), { shouldChargeTheBaseFare: "TEST", shouldChargeByAge: "TEST", fareOf: "HELPER" });
  assert.deepEqual(testKindsOfMethods(tree, fareTests), { ShouldChargeTheBaseFare: "TEST", ShouldChargeByAge: "TEST", FareOf: "HELPER" });
});
