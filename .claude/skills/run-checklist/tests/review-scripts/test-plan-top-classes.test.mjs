import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WalkedExtract } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { MAX_TOP_CLASSES } = await import(path.join(scripts, "review/prepare/abstractions/walks/testing/TestReachWalk.mjs"));

const MAIN = "parcel-locker/src/main/java/com/example/lockerpost";
const TESTS = "parcel-locker/src/test/java/com/example/lockerpost";

const javaClass = (folder, name, body, head = `public class ${name} {`) => [
  `package com.example.lockerpost.${folder};`,
  "",
  head,
  ...body,
  "}",
];

const classCalling = (folder, name, fieldType, fieldName, calledMethod, ownMethod) => javaClass(folder, name, [
  "",
  `    private final ${fieldType} ${fieldName};`,
  "",
  `    public ${name}(${fieldType} ${fieldName}) {`,
  `        this.${fieldName} = ${fieldName};`,
  "    }",
  "",
  `    public int ${ownMethod}(String lockerId) {`,
  `        return ${fieldName}.${calledMethod}(lockerId);`,
  "    }",
]);

const oneMethodClass = (folder, name, method, returned, head) => javaClass(folder, name, [
  "",
  `    public int ${method}(String lockerId) {`,
  `        return ${returned};`,
  "    }",
], head);

const branchingClass = (folder, name, method, head) => javaClass(folder, name, [
  "",
  `    public int ${method}(String lockerId) {`,
  "        if (lockerId.startsWith(\"XL\")) {",
  "            return 1450;",
  "        }",
  "        return 890;",
  "    }",
], head);

const STATUS_CONTROLLERS = ["LockerOpeningController", "LockerClosingController", "LockerStatusController",
  "LockerAlarmController", "LockerMapController", "LockerAuditController", "LockerReportController"];

const bookingTest = testMethods => javaClass("shipment.web", "ShipmentBookingControllerTest", [
  "",
  "    private final ShipmentBookingController controller = null;",
  ...testMethods.flatMap(name => [
    "",
    "    @Test",
    `    void ${name}() {`,
    "        controller.book(\"XL-0042\");",
    "    }",
  ]),
], "class ShipmentBookingControllerTest {");

const BASE = {
  [`${MAIN}/shipment/domain/ShipmentPricingCalculator.java`]: oneMethodClass("shipment.domain", "ShipmentPricingCalculator", "priceOf", "890"),
  [`${MAIN}/shipment/app/ShipmentBookingService.java`]: classCalling("shipment.app", "ShipmentBookingService", "ShipmentPricingCalculator", "calculator", "priceOf", "bookParcel"),
  [`${MAIN}/shipment/web/ShipmentBookingController.java`]: classCalling("shipment.web", "ShipmentBookingController", "ShipmentBookingService", "bookingService", "bookParcel", "book"),
  [`${TESTS}/shipment/web/ShipmentBookingControllerTest.java`]: bookingTest(["shouldBookALightParcelIntoASmallLocker"]),
  [`${MAIN}/locker/job/NightlyLockerSweep.java`]: oneMethodClass("locker.job", "NightlyLockerSweep", "sweep", "0"),
  [`${MAIN}/locker/status/LockerStatusReader.java`]: oneMethodClass("locker.status", "LockerStatusReader", "statusOf", "0"),
  ...Object.fromEntries(STATUS_CONTROLLERS.map(name => [
    `${MAIN}/locker/web/${name}.java`,
    classCalling("locker.web", name, "LockerStatusReader", "statusReader", "statusOf", "answer"),
  ])),
  [`${MAIN}/handover/HandoverPolicy.java`]: oneMethodClass("handover", "HandoverPolicy", "handoverFeeOf", "0", "public interface HandoverPolicy {")
    .map(line => line.replace("public int handoverFeeOf", "default int handoverFeeOf")),
  [`${MAIN}/handover/CourierHandoverPolicy.java`]: oneMethodClass("handover", "CourierHandoverPolicy", "courierFeeOf", "250", "public class CourierHandoverPolicy implements HandoverPolicy {"),
  [`${MAIN}/handover/HandoverDesk.java`]: classCalling("handover", "HandoverDesk", "HandoverPolicy", "handoverPolicy", "handoverFeeOf", "feeAt"),
  [`${MAIN}/handover/HandoverController.java`]: classCalling("handover", "HandoverController", "HandoverDesk", "handoverDesk", "feeAt", "quote"),
};

const labelController = javaClass("label.web", "ParcelLabelController", [
  "",
  "    private final ParcelLabelPrinter labelPrinter;",
  "",
  "    public ParcelLabelController(ParcelLabelPrinter labelPrinter) {",
  "        this.labelPrinter = labelPrinter;",
  "    }",
  "",
  "    public int printLabel(String lockerId) {",
  "        return labelPrinter.labelOf(lockerId);",
  "    }",
  "",
  "    public int reprintLabel(String lockerId) {",
  "        return labelPrinter.labelOf(lockerId);",
  "    }",
  "",
  "    public int labelCount() {",
  "        return 2;",
  "    }",
]);

BASE[`${MAIN}/label/ParcelLabelPrinter.java`] = oneMethodClass("label", "ParcelLabelPrinter", "labelOf", "0");
BASE[`${MAIN}/label/web/ParcelLabelController.java`] = labelController;

const CHANGE = {
  [`${MAIN}/label/ParcelLabelPrinter.java`]: branchingClass("label", "ParcelLabelPrinter", "labelOf"),
  [`${MAIN}/shipment/domain/ShipmentPricingCalculator.java`]: branchingClass("shipment.domain", "ShipmentPricingCalculator", "priceOf"),
  [`${TESTS}/shipment/web/ShipmentBookingControllerTest.java`]: bookingTest(["shouldBookALightParcelIntoASmallLocker", "shouldBookAnExtraLargeParcelIntoALargeLocker"]),
  [`${MAIN}/locker/job/NightlyLockerSweep.java`]: branchingClass("locker.job", "NightlyLockerSweep", "sweep"),
  [`${MAIN}/locker/status/LockerStatusReader.java`]: branchingClass("locker.status", "LockerStatusReader", "statusOf"),
  [`${MAIN}/handover/HandoverPolicy.java`]: branchingClass("handover", "HandoverPolicy", "handoverFeeOf", "public interface HandoverPolicy {")
    .map(line => line.replace("public int handoverFeeOf", "default int handoverFeeOf")),
};

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryOf = (base, change) => {
  const repository = createTemporaryFolder("laminar-test-plan-entries-");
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

const abstractionsOf = (repository, options) => new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []), options)
  .run().listEveryAbstraction();

const abstractionNamed = (abstractions, name, scale = "CLASS") => abstractions.find(abstraction => abstraction.name === name && abstraction.scale === scale);

const topClassNamesOf = abstraction => abstraction.reachingTests.topClasses.map(topClass => topClass.name);

const parcelLocker = repositoryOf(BASE, CHANGE);
const walkedAbstractions = abstractionsOf(parcelLocker);
const stoppedAbstractions = abstractionsOf(parcelLocker, { reachBudgetMs: 0 });

test.after(() => fs.rmSync(parcelLocker, { recursive: true, force: true }));

test("should name the booking controller as the entry above the pricing calculator, with its declaration line, its entry method and the chain down to the calculator", () => {
  // given
  const calculator = abstractionNamed(walkedAbstractions, "ShipmentPricingCalculator");

  // when
  const topClasses = calculator.reachingTests.topClasses;

  // then
  assert.deepEqual(topClasses, [{
    name: "ShipmentBookingController",
    path: `${MAIN}/shipment/web/ShipmentBookingController.java`,
    line: 3,
    methods: [{ name: "book", line: 11 }],
    chain: ["ShipmentBookingController", "ShipmentBookingService", "ShipmentPricingCalculator"],
    steps: 2,
  }]);
});

test("should name every method of the entry class that calls down the chain, and neither its constructor nor a method that calls nothing below", () => {
  // given
  const printer = abstractionNamed(walkedAbstractions, "ParcelLabelPrinter");

  // when
  const topClasses = printer.reachingTests.topClasses.map(topClass => [topClass.name, topClass.methods]);

  // then
  assert.deepEqual(topClasses, [["ParcelLabelController", [{ name: "printLabel", line: 11 }, { name: "reprintLabel", line: 15 }]]]);
});

test("should name the entry method that calls through the desk when the changed type is an interface the desk holds", () => {
  // given
  const policy = abstractionNamed(walkedAbstractions, "HandoverPolicy");

  // when
  const controller = policy.reachingTests.topClasses.find(topClass => topClass.name === "HandoverController");

  // then
  assert.deepEqual(controller.methods, [{ name: "quote", line: 11 }]);
});

test("should name a changed job that no production class names as its own entry", () => {
  // given
  const sweep = abstractionNamed(walkedAbstractions, "NightlyLockerSweep");

  // when
  const topClasses = sweep.reachingTests.topClasses;

  // then
  assert.deepEqual(topClasses, [{
    name: "NightlyLockerSweep",
    path: `${MAIN}/locker/job/NightlyLockerSweep.java`,
    line: 3,
    chain: ["NightlyLockerSweep"],
    steps: 0,
  }]);
});

test("should keep at most 5 entries when 7 controllers read the changed locker status", () => {
  // given
  const statusReader = abstractionNamed(walkedAbstractions, "LockerStatusReader");

  // when
  const topClasses = topClassNamesOf(statusReader);

  // then
  assert.equal(topClasses.length, MAX_TOP_CLASSES);
  assert.ok(topClasses.every(name => STATUS_CONTROLLERS.includes(name)));
});

test("should list the entry with the fewest steps first when an implementation and a controller both sit above a changed interface", () => {
  // given
  const policy = abstractionNamed(walkedAbstractions, "HandoverPolicy");

  // when
  const topClasses = policy.reachingTests.topClasses.map(topClass => [topClass.name, topClass.steps]);

  // then
  assert.deepEqual(topClasses, [["CourierHandoverPolicy", 1], ["HandoverController", 2]]);
});

test("should keep the entries found before the time limit stopped the walk", () => {
  // given
  const policy = abstractionNamed(stoppedAbstractions, "HandoverPolicy");

  // when
  const topClasses = topClassNamesOf(policy);

  // then
  assert.deepEqual(topClasses, ["CourierHandoverPolicy"]);
  assert.ok(policy.reachingTests.stops.some(stop => stop.startsWith("time limit:")));
});

test("should walk no search for a test class or a test method the change touched", () => {
  // given
  const bookingTestClass = abstractionNamed(walkedAbstractions, "ShipmentBookingControllerTest");

  // when
  const newTestMethod = abstractionNamed(walkedAbstractions, "shouldBookAnExtraLargeParcelIntoALargeLocker", "METHOD");

  // then
  assert.equal(bookingTestClass.reachingTests, null);
  assert.equal(newTestMethod.reachingTests, null);
});

test("should walk no search for a production method, because the walk of its class covers it", () => {
  // given
  const priceOf = abstractionNamed(walkedAbstractions, "priceOf", "METHOD");

  // when
  const reach = priceOf.reachingTests;

  // then
  assert.equal(reach, null);
});
