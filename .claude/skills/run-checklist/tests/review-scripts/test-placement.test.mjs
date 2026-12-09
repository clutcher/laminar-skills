import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { TestPlacements, TEST_PLACEMENTS } = await import(path.join(scripts, "code/inputs/source/TestPlacement.mjs"));

const LIBRARY_FILES = [
  "src/lending/loan_desk.py",
  "src/lending/member.py",
  "tests/lending/test_loan_desk.py",
  "tests/lending/test_loan_desk_overdue_fines.py",
  "tests/lending/test_membership_card.py",
  "web/src/shelves/shelf-label.ts",
  "web/src/shelves/shelf-label-print.spec.ts",
  "catalog/src/main/kotlin/org/library/catalog/Shelf.kt",
  "catalog/src/test/kotlin/org/library/catalog/ShelfIT.kt",
  "catalog/src/test/kotlin/org/library/catalog/ShelvingTest.kt",
];

const placementsOfTheLibrary = new TestPlacements(LIBRARY_FILES);

test("should place a Python test in the mirror folder when its name opens with the stem of the module it tests", () => {
  // given
  const testPath = "tests/lending/test_loan_desk.py";

  // when
  const testPlacement = placementsOfTheLibrary.readPlacement(testPath);

  // then
  assert.deepEqual(testPlacement, { placement: TEST_PLACEMENTS.MIRROR, testedFile: "src/lending/loan_desk.py" });
});

test("should place a behavior test on the longest matching stem when the name goes on with the behavior", () => {
  // given
  const testPath = "tests/lending/test_loan_desk_overdue_fines.py";

  // when
  const testPlacement = placementsOfTheLibrary.readPlacement(testPath);

  // then
  assert.equal(testPlacement.testedFile, "src/lending/loan_desk.py");
});

test("should not place a test when its name only shares the opening letters of a word with a module", () => {
  // given
  const testPath = "tests/lending/test_membership_card.py";

  // when
  const testPlacement = placementsOfTheLibrary.readPlacement(testPath);

  // then
  assert.equal(testPlacement.placement, TEST_PLACEMENTS.NONE);
});

test("should place a kebab case spec beside the file it tests when the behavior follows a dash", () => {
  // given
  const testPath = "web/src/shelves/shelf-label-print.spec.ts";

  // when
  const testPlacement = placementsOfTheLibrary.readPlacement(testPath);

  // then
  assert.deepEqual(testPlacement, { placement: TEST_PLACEMENTS.BESIDE, testedFile: "web/src/shelves/shelf-label.ts" });
});

test("should place an integration test in the mirror folder when the Kotlin affix IT ends its name", () => {
  // given
  const testPath = "catalog/src/test/kotlin/org/library/catalog/ShelfIT.kt";

  // when
  const testPlacement = placementsOfTheLibrary.readPlacement(testPath);

  // then
  assert.equal(testPlacement.testedFile, "catalog/src/main/kotlin/org/library/catalog/Shelf.kt");
});

test("should not place a test when the class name runs on without a new word", () => {
  // given
  const testPath = "catalog/src/test/kotlin/org/library/catalog/ShelvingTest.kt";

  // when
  const testPlacement = placementsOfTheLibrary.readPlacement(testPath);

  // then
  assert.equal(testPlacement.placement, TEST_PLACEMENTS.NONE);
});

test("should not place an end-to-end test in the folder of the page objects it drives when a folder that is no source root stands between", () => {
  // given
  const placements = new TestPlacements(["journeys/src/pages/returns/returns-desk.ts", "journeys/tests/returns/returns-desk.test.ts"]);

  // when
  const testPlacement = placements.readPlacement("journeys/tests/returns/returns-desk.test.ts");

  // then
  assert.equal(testPlacement.placement, TEST_PLACEMENTS.NONE);
});

test("should place a Python test in the mirror folder when a package folder stands between the test tree and the module it tests", () => {
  // given
  const placements = new TestPlacements(["library/__init__.py", "library/lending/loan_desk.py", "tests/lending/test_loan_desk.py"]);

  // when
  const testPlacement = placements.readPlacement("tests/lending/test_loan_desk.py");

  // then
  assert.deepEqual(testPlacement, { placement: TEST_PLACEMENTS.MIRROR, testedFile: "library/lending/loan_desk.py" });
});

test("should not place a Python test in the mirror folder when the folder between holds no package opening file", () => {
  // given
  const placements = new TestPlacements(["library/lending/loan_desk.py", "tests/lending/test_loan_desk.py"]);

  // when
  const testPlacement = placements.readPlacement("tests/lending/test_loan_desk.py");

  // then
  assert.equal(testPlacement.placement, TEST_PLACEMENTS.NONE);
});

test("should place a Python test in the mirror folder when the package between opens no file of its own and the mirrored package does", () => {
  // given
  const placements = new TestPlacements(["library/lending/__init__.py", "library/lending/loan_desk.py", "tests/lending/test_loan_desk.py"]);

  // when
  const testPlacement = placements.readPlacement("tests/lending/test_loan_desk.py");

  // then
  assert.equal(testPlacement.placement, TEST_PLACEMENTS.MIRROR);
});

test("should not place a Python test at the root of a package in a subpackage of that package", () => {
  // given
  const placements = new TestPlacements(["library/__init__.py", "library/lending/__init__.py", "library/lending/loan_desk.py", "library/tests/test_loan_desk.py"]);

  // when
  const testPlacement = placements.readPlacement("library/tests/test_loan_desk.py");

  // then
  assert.equal(testPlacement.placement, TEST_PLACEMENTS.NONE);
});

test("should not place a test of a flat test folder whose file lies in a subfolder of the mirrored folder", () => {
  // given
  const placements = new TestPlacements(["greenhouse/app.py", "greenhouse/watering/watering_plan.py", "greenhouse/tests/test_unit_watering_plan.py"]);

  // when
  const testPlacement = placements.readPlacement("greenhouse/tests/test_unit_watering_plan.py");

  // then
  assert.equal(testPlacement.placement, TEST_PLACEMENTS.NONE);
});

const REGATTA_FILES = ["regatta/__init__.py", "regatta/scoring/__init__.py", "regatta/scoring/speed.py"];

const placementsOfTheRegatta = new TestPlacements(REGATTA_FILES, new Map([["regatta/scoring/speed.py", ["BoatSpeedCalculator"]]]));

test("should place a Python test in the mirror folder when its name is the class a file of another name declares", () => {
  // given
  const testPath = "tests/scoring/test_boat_speed_calculator.py";

  // when
  const testPlacement = placementsOfTheRegatta.readPlacement(testPath);

  // then
  assert.deepEqual(testPlacement, { placement: TEST_PLACEMENTS.MIRROR, testedFile: "regatta/scoring/speed.py" });
});

test("should place a Python test in the mirror folder when its name is the file and then the class", () => {
  // given
  const testPath = "tests/scoring/test_speed_boat_speed_calculator.py";

  // when
  const testPlacement = placementsOfTheRegatta.readPlacement(testPath);

  // then
  assert.equal(testPlacement.testedFile, "regatta/scoring/speed.py");
});

test("should place a Python test in the mirror folder when its name is the file alone", () => {
  // given
  const testPath = "tests/scoring/test_speed.py";

  // when
  const testPlacement = placementsOfTheRegatta.readPlacement(testPath);

  // then
  assert.equal(testPlacement.testedFile, "regatta/scoring/speed.py");
});
