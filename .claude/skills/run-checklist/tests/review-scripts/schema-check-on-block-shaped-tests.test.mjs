import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { IoRuleCache } = await import(path.join(scripts, "review/prepare/io/IoRuleCache.mjs"));
const { countPhaseMarks } = await import(path.join(scripts, "code/index.mjs"));

const POM = "harbour/pom.xml";
const POM_LINES = ["<project><dependencies><dependency><groupId>org.junit.jupiter</groupId><artifactId>junit-jupiter</artifactId></dependency></dependencies></project>"];
const MOORING = "harbour/src/main/java/org/harbour/Mooring.java";
const MOORING_TEST = "harbour/src/test/java/org/harbour/MooringTest.java";

const MOORING_SOURCE = [
  "package org.harbour;",
  "",
  "public class Mooring {",
  "    public int feeFor(int lengthInMetres, int nights) {",
  "        return lengthInMetres * nights * 3;",
  "    }",
  "}",
];

const MOORING_TESTS = [
  "package org.harbour;",
  "",
  "import static org.junit.jupiter.api.Assertions.assertEquals;",
  "",
  "import org.junit.jupiter.api.Test;",
  "",
  "class MooringTest {",
  "    private final Mooring mooring = new Mooring();",
  "",
  "    @Test",
  "    void shouldChargeThreeEurosPerMetrePerNightWhenAYachtStaysTwoNights() {",
  "        // given",
  "        int yachtLength = 12;",
  "        // when",
  "        int fee = mooring.feeFor(yachtLength, 2);",
  "        // then",
  "        assertEquals(72, fee);",
  "    }",
  "",
  "    @Test",
  "    void shouldChargeNothingWhenTheYachtStaysNoNight() {",
  "        int yachtLength = 12;",
  "",
  "        int fee = mooring.feeFor(yachtLength, 0);",
  "",
  "        assertEquals(0, fee);",
  "    }",
  "",
  "    @Test",
  "    void shouldChargeTheFeeOfOneNightWhenADinghyStaysOneNight() {",
  "        assertEquals(9, mooring.feeFor(3, 1));",
  "    }",
  "}",
];

const MOORING_TS = "marina/src/mooring.mjs";
const MOORING_TS_TEST = "marina/test/mooring.test.mjs";

const MOORING_TS_SOURCE = [
  "export const feeFor = (lengthInMetres, nights) => lengthInMetres * nights * 3;",
];

const MOORING_TS_TESTS = [
  "import { it } from \"node:test\";",
  "import assert from \"node:assert/strict\";",
  "import { feeFor } from \"../src/mooring.mjs\";",
  "",
  "it(\"charges the berth note of a long stay\", () => {",
  "  const note = `berth 4",
  "",
  "stay of 30 nights`;",
  "  assert.equal(feeFor(10, 30), 900, note);",
  "});",
];

const numbered = lines => lines.map((text, offset) => ({ line: offset + 1, text }));

const scratch = prefix => createTemporaryFolder(prefix);

const preparedOf = (base, change) => {
  const { repository } = scratchChange(base, change);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const extracted = step.writeTo(scratch("laminar-test-schema-extract-"), step.run());
  return new PrepareStep(extracted, { ruleCache: new IoRuleCache(scratch("laminar-test-schema-rules-")) }).run();
};

const selectedTestMethodsOf = prepared => prepared.codeUnderReview
  .filter(codeUnderReview => codeUnderReview.track === "TEST_METHOD")
  .map(codeUnderReview => `${codeUnderReview.displayName} ${codeUnderReview.checks.map(check => check.id).join(",")}`);

test.after(removeScratchRepositories);

test("should schedule the schema check only on the test whose phase comments name given, when and then, and never on a body grouped by blank lines alone", () => {
  // given
  const base = { [POM]: POM_LINES, [MOORING]: MOORING_SOURCE };
  const change = { [MOORING_TEST]: MOORING_TESTS };

  // when
  const prepared = preparedOf(base, change);

  // then
  assert.deepEqual(selectedTestMethodsOf(prepared), [
    "MooringTest#shouldChargeThreeEurosPerMetrePerNightWhenAYachtStaysTwoNights S2,S4,S5,CD2",
    "MooringTest#shouldChargeNothingWhenTheYachtStaysNoNight S2,S5,CD2",
    "MooringTest#shouldChargeTheFeeOfOneNightWhenADinghyStaysOneNight S2,S5,CD2",
  ]);
});

test("should schedule no schema check on a test whose only blank line stands inside a text", () => {
  // given
  const base = { "marina/package.json": ["{ \"name\": \"marina\", \"type\": \"module\" }"], [MOORING_TS]: MOORING_TS_SOURCE };
  const change = { [MOORING_TS_TEST]: MOORING_TS_TESTS };

  // when
  const prepared = preparedOf(base, change);

  // then
  assert.deepEqual(selectedTestMethodsOf(prepared), ["mooring.test#charges the berth note of a long stay S2,S5,CD2"]);
});

test("should count a phase comment that goes on with words as a mark of the block shape", () => {
  // given
  const body = numbered([
    "def test_charges_nothing_when_the_yacht_stays_no_night():",
    "    # Given a yacht of twelve metres",
    "    yacht_length = 12",
    "    assert fee_for(yacht_length, 0) == 0",
  ]);

  // when
  const marks = countPhaseMarks(body, "harbour/tests/test_mooring.py");

  // then
  assert.equal(marks, 1);
});

test("should count no mark on a body whose comments name arrange, act and assert", () => {
  // given
  const body = numbered([
    "def test_charges_nothing_when_the_yacht_stays_no_night():",
    "    # arrange",
    "    yacht_length = 12",
    "",
    "    # act",
    "    fee = fee_for(yacht_length, 0)",
    "",
    "    # assert",
    "    assert fee == 0",
  ]);

  // when
  const marks = countPhaseMarks(body, "harbour/tests/test_mooring.py");

  // then
  assert.equal(marks, 0);
});

test("should count no mark on a short test whose lines follow each other", () => {
  // given
  const body = numbered([
    "func TestChargesTheFeeOfOneNight(t *testing.T) {",
    "\tif FeeFor(3, 1) != 9 {",
    "\t\tt.Fatal(\"want 9\")",
    "\t}",
    "}",
  ]);

  // when
  const marks = countPhaseMarks(body, "harbour/mooring_test.go");

  // then
  assert.equal(marks, 0);
});
