import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { graphOfFiles, referencePlacesOfFiles, WalkedExtract } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { MAX_FRICTION_LINES, TestFrictionWalk } = await import(path.join(scripts, "review/prepare/abstractions/walks/testing/TestFrictionWalk.mjs"));

const JAVA_CLASS = "parcel-locker/src/main/java/com/example/lockerpost/shipment/domain/ShipmentPricingCalculator.java";
const JAVA_TEST = "parcel-locker/src/test/java/com/example/lockerpost/shipment/domain/ShipmentPricingCalculatorTest.java";

const TS_CLASS = "locker-web/src/booking/shipmentPricing.ts";
const TS_TEST = "locker-web/src/booking/shipmentPricing.spec.ts";

const PY_CLASS = "locker_api/shipment/shipment_pricing.py";
const PY_TEST = "locker_api/tests/test_shipment_pricing.py";

const changedFile = (filePath, addedLines) => ({
  path: filePath,
  hunks: [{ numberedAddedLines: addedLines.map(([line, text]) => ({ line, text })) }],
});

const classAbstractionOf = (name, filePath, rankedTests, lines = { from: 1, to: 40 }) => ({
  name,
  path: filePath,
  lines,
  reachingTests: { known: true, ranked: rankedTests },
});

const exactlyNamedTest = testPath => ({ path: testPath, kind: "NAME", changedInTheChange: false, exactFileName: true });

const frictionOf = ({ files, changed = [], classAbstraction }) => {
  const graph = graphOfFiles(files);
  return new TestFrictionWalk(changed, filePath => files[filePath] || null, referencePlacesOfFiles(files, graph), graph).collectFriction(classAbstraction);
};

const kindsAndTextsOf = friction => friction.map(frictionFact => [frictionFact.kind, frictionFact.text]);

const JAVA_TEST_LINES = [
  "class ShipmentPricingCalculatorTest {",
  "",
  "    private SurchargeRates rates;",
  "    private ShipmentPricingCalculator calculator;",
  "",
  "    @BeforeEach",
  "    void setUp() {",
  "        rates = Mockito.mock(SurchargeRates.class);",
  "        when(rates.surchargeFor(any())).thenReturn(40);",
  "        calculator = spy(new ShipmentPricingCalculator(rates));",
  "    }",
  "",
  "    @Test",
  "    void shouldChargeTheRemoteAreaSurchargeForAnIslandPostcode() throws Exception {",
  "        Method fee = ShipmentPricingCalculator.class.getDeclaredMethod(\"serviceFeeCentsFor\", ServiceLevel.class);",
  "        assertEquals(1490, calculator.priceOf(new Parcel(\"ZE1 0AA\", 2)));",
  "    }",
  "}",
];

const JAVA_CLASS_LINES = [
  "public class ShipmentPricingCalculator {",
  "",
  "    @VisibleForTesting",
  "    int serviceFeeCentsFor(ServiceLevel level) {",
  "        return level.feeCents();",
  "    }",
  "}",
];

test("should find a grown setup, a partial substitute and a reached private method in a Java test the change adds a test to", () => {
  // given
  const files = { [JAVA_TEST]: JAVA_TEST_LINES, [JAVA_CLASS]: JAVA_CLASS_LINES };
  const changed = [
    changedFile(JAVA_TEST, [[9, JAVA_TEST_LINES[8]], [13, JAVA_TEST_LINES[12]], [14, JAVA_TEST_LINES[13]], [15, JAVA_TEST_LINES[14]], [16, JAVA_TEST_LINES[15]], [17, JAVA_TEST_LINES[16]]]),
    changedFile(JAVA_CLASS, [[3, JAVA_CLASS_LINES[2]]]),
  ];
  const classAbstraction = classAbstractionOf("ShipmentPricingCalculator", JAVA_CLASS, [exactlyNamedTest(JAVA_TEST)]);

  // when
  const friction = frictionOf({ files, changed, classAbstraction });

  // then
  assert.deepEqual(friction.map(frictionFact => [frictionFact.kind, frictionFact.path, frictionFact.line, frictionFact.text]), [
    ["SETUP_GREW", JAVA_TEST, 9, "when(rates.surchargeFor(any())).thenReturn(40);"],
    ["PARTIAL_SUBSTITUTE", JAVA_TEST, 10, "calculator = spy(new ShipmentPricingCalculator(rates));"],
    ["PRIVATE_METHOD_REACHED", JAVA_CLASS, 3, "@VisibleForTesting"],
    ["PRIVATE_METHOD_REACHED", JAVA_TEST, 15, "Method fee = ShipmentPricingCalculator.class.getDeclaredMethod(\"serviceFeeCentsFor\", ServiceLevel.class);"],
  ]);
});

const TS_TEST_LINES = [
  "import { ShipmentPricing } from \"./shipmentPricing\";",
  "",
  "describe(\"ShipmentPricing\", () => {",
  "  let pricing: ShipmentPricing;",
  "",
  "  beforeEach(() => {",
  "    pricing = new ShipmentPricing(islandRates);",
  "    jest.spyOn(pricing, \"surchargeFor\").mockReturnValue(40);",
  "  });",
  "",
  "  it(\"charges the island surcharge for a Shetland postcode\", () => {",
  "    expect((pricing as any).serviceFeeCentsFor(\"express\")).toBe(600);",
  "    expect(pricing[\"roundToFiveCents\"](1487)).toBe(1485);",
  "  });",
  "});",
];

test("should find a grown setup, a partial substitute and 2 reached private methods in a TypeScript spec the change adds a test to", () => {
  // given
  const files = { [TS_TEST]: TS_TEST_LINES };
  const changed = [changedFile(TS_TEST, [[8, TS_TEST_LINES[7]], [11, TS_TEST_LINES[10]], [12, TS_TEST_LINES[11]], [13, TS_TEST_LINES[12]], [14, TS_TEST_LINES[13]]])];
  const classAbstraction = classAbstractionOf("ShipmentPricing", TS_CLASS, [exactlyNamedTest(TS_TEST)]);

  // when
  const friction = frictionOf({ files, changed, classAbstraction });

  // then
  assert.deepEqual(kindsAndTextsOf(friction), [
    ["SETUP_GREW", "jest.spyOn(pricing, \"surchargeFor\").mockReturnValue(40);"],
    ["PARTIAL_SUBSTITUTE", "jest.spyOn(pricing, \"surchargeFor\").mockReturnValue(40);"],
    ["PRIVATE_METHOD_REACHED", "expect((pricing as any).serviceFeeCentsFor(\"express\")).toBe(600);"],
    ["PRIVATE_METHOD_REACHED", "expect(pricing[\"roundToFiveCents\"](1487)).toBe(1485);"],
  ]);
});

const PY_TEST_LINES = [
  "import pytest",
  "",
  "@pytest.fixture",
  "def pricing(mocker):",
  "    rates = IslandRates()",
  "    mocker.spy(ShipmentPricing, \"surcharge_for\")",
  "    return ShipmentPricing(rates)",
  "",
  "def test_charges_the_island_surcharge_for_a_shetland_postcode(pricing):",
  "    assert pricing._service_fee_cents_for(\"express\") == 600",
  "    assert pricing.price_of(Parcel(\"ZE1 0AA\", 2)) == 1490",
  "",
];

test("should find a grown fixture, a partial substitute and a reached private method in a pytest file the change adds a test to", () => {
  // given
  const files = { [PY_TEST]: PY_TEST_LINES };
  const changed = [changedFile(PY_TEST, [[5, PY_TEST_LINES[4]], [9, PY_TEST_LINES[8]], [10, PY_TEST_LINES[9]], [11, PY_TEST_LINES[10]]])];
  const classAbstraction = classAbstractionOf("ShipmentPricing", PY_CLASS, [{ path: PY_TEST, kind: "NAME", changedInTheChange: true, exactFileName: false }]);

  // when
  const friction = frictionOf({ files, changed, classAbstraction });

  // then
  assert.deepEqual(kindsAndTextsOf(friction), [
    ["SETUP_GREW", "rates = IslandRates()"],
    ["PARTIAL_SUBSTITUTE", "mocker.spy(ShipmentPricing, \"surcharge_for\")"],
    ["PRIVATE_METHOD_REACHED", "assert pricing._service_fee_cents_for(\"express\") == 600"],
  ]);
});

const BOOKING_TEST = "parcel-locker/src/test/java/com/example/lockerpost/shipment/web/ShipmentBookingControllerTest.java";

test("should take no line from a test that is linked only because it names a class above the calculator", () => {
  // given
  const files = { [BOOKING_TEST]: ["class ShipmentBookingControllerTest {", "    private final ShipmentPricingCalculator calculator = spy(new ShipmentPricingCalculator(rates));", "}"] };
  const classAbstraction = classAbstractionOf("ShipmentPricingCalculator", JAVA_CLASS, [{ path: BOOKING_TEST, kind: "NAME", changedInTheChange: false, exactFileName: true }]);

  // when
  const friction = frictionOf({ files, classAbstraction });

  // then
  assert.deepEqual(friction, []);
});

test("should report no grown setup where the change adds setup lines but no test beside them", () => {
  // given
  const files = { [JAVA_TEST]: JAVA_TEST_LINES };
  const changed = [changedFile(JAVA_TEST, [[9, JAVA_TEST_LINES[8]]])];
  const classAbstraction = classAbstractionOf("ShipmentPricingCalculator", JAVA_CLASS, [exactlyNamedTest(JAVA_TEST)]);

  // when
  const friction = frictionOf({ files, changed, classAbstraction });

  // then
  assert.ok(!friction.some(frictionFact => frictionFact.kind === "SETUP_GREW"));
});

test("should keep at most 6 lines and still show both kinds when a test spies 5 times and reaches 5 private methods", () => {
  // given
  const lines = [
    "import static org.mockito.Mockito.spy;",
    "class ShipmentPricingCalculatorTest {",
    ...["priceOf", "feeOf", "surchargeOf", "roundOf", "taxOf"].map(name => `    ShipmentPricingCalculator ${name} = spy(calculator);`),
    ...["priceOf", "feeOf", "surchargeOf", "roundOf", "taxOf"].map(name => `    Method ${name}Method = type.getDeclaredMethod("${name}");`),
    "}",
  ];
  const classAbstraction = classAbstractionOf("ShipmentPricingCalculator", JAVA_CLASS, [exactlyNamedTest(JAVA_TEST)]);

  // when
  const friction = frictionOf({ files: { [JAVA_TEST]: lines }, classAbstraction });

  // then
  assert.equal(friction.length, MAX_FRICTION_LINES);
  assert.equal(friction.filter(frictionFact => frictionFact.kind === "PARTIAL_SUBSTITUTE").length, 3);
  assert.equal(friction.filter(frictionFact => frictionFact.kind === "PRIVATE_METHOD_REACHED").length, 3);
});

const MAIN = "parcel-locker/src/main/java/com/example/lockerpost/shipment/domain";
const TESTS = "parcel-locker/src/test/java/com/example/lockerpost/shipment/domain";

const CALCULATOR_BASE = [
  "package com.example.lockerpost.shipment.domain;",
  "",
  "public class ShipmentPricingCalculator {",
  "",
  "    public int priceOf(int weightGrams) {",
  "        return 890;",
  "    }",
  "}",
];

const CALCULATOR_CHANGED = [
  "package com.example.lockerpost.shipment.domain;",
  "",
  "public class ShipmentPricingCalculator {",
  "",
  "    public int priceOf(int weightGrams) {",
  "        if (weightGrams > 5000) {",
  "            return 1450;",
  "        }",
  "        return 890;",
  "    }",
  "}",
];

const calculatorTest = extraTest => [
  "package com.example.lockerpost.shipment.domain;",
  "import static org.mockito.Mockito.spy;",
  "class ShipmentPricingCalculatorTest {",
  "",
  "    private ShipmentPricingCalculator calculator;",
  "",
  "    @BeforeEach",
  "    void setUp() {",
  "        calculator = spy(new ShipmentPricingCalculator());",
  ...(extraTest ? ["        doReturn(1450).when(calculator).priceOf(7000);"] : []),
  "    }",
  "",
  "    @Test",
  "    void shouldChargeTheSmallLockerPriceForALightParcel() {",
  "        assertEquals(890, calculator.priceOf(1200));",
  "    }",
  ...(extraTest ? [
    "",
    "    @Test",
    "    void shouldChargeTheLargeLockerPriceForAHeavyParcel() {",
    "        assertEquals(1450, calculator.priceOf(7000));",
    "    }",
  ] : []),
  "}",
];

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryOf = (base, change) => {
  const repository = createTemporaryFolder("laminar-test-friction-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, base);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, change);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  return repository;
};

test("should write the friction of the tests of a changed class into the file of prepare, and only its partial substitutes on its changed method", () => {
  // given
  const repository = repositoryOf(
    { [`${MAIN}/ShipmentPricingCalculator.java`]: CALCULATOR_BASE, [`${TESTS}/ShipmentPricingCalculatorTest.java`]: calculatorTest(false) },
    { [`${MAIN}/ShipmentPricingCalculator.java`]: CALCULATOR_CHANGED, [`${TESTS}/ShipmentPricingCalculatorTest.java`]: calculatorTest(true) });
  const runFolder = createTemporaryFolder("laminar-test-friction-run-");
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));

  // when
  step.writeTo(runFolder, step.run());
  const written = JSON.parse(fs.readFileSync(path.join(runFolder, "review-abstractions.json"), "utf8"));
  const everyAbstraction = [];
  const visit = abstraction => { everyAbstraction.push(abstraction); abstraction.children.forEach(visit); };
  written.abstractions.forEach(visit);
  const calculator = everyAbstraction.find(abstraction => abstraction.name === "ShipmentPricingCalculator" && abstraction.scale === "CLASS");
  const priceOf = everyAbstraction.find(abstraction => abstraction.name === "priceOf" && abstraction.scale === "METHOD");

  // then
  assert.deepEqual(calculator.testFriction.map(frictionFact => [frictionFact.kind, frictionFact.line, frictionFact.text]), [
    ["SETUP_GREW", 10, "doReturn(1450).when(calculator).priceOf(7000);"],
    ["PARTIAL_SUBSTITUTE", 9, "calculator = spy(new ShipmentPricingCalculator());"],
  ]);
  assert.deepEqual(priceOf.testFriction.map(frictionFact => [frictionFact.kind, frictionFact.line]), [["PARTIAL_SUBSTITUTE", 9]]);
  fs.rmSync(repository, { recursive: true, force: true });
  fs.rmSync(runFolder, { recursive: true, force: true });
});
