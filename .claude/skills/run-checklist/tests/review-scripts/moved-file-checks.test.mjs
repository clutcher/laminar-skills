import test from "node:test";
import assert from "node:assert/strict";
import { removeScratchRepositories, scratchChange } from "./scratch-change.mjs";
import { planTheReviewOfAChange, planTheReviewOfAPatch } from "./review-of-a-change-fixture.mjs";
import { readSliceSection } from "./slices-of-the-judges.mjs";

test.after(removeScratchRepositories);

const PRICING = "bikeshare/src/main/java/com/example/bikeshare/pricing";
const INTERNAL = `${PRICING}/internal`;
const INTERNAL_TARIFF_JAVA = `${INTERNAL}/Tariff.java`;
const TARIFF_JAVA = `${PRICING}/Tariff.java`;
const RIDE_TARIFF_JAVA = `${PRICING}/RideTariff.java`;

const PATCH_WITHOUT_RENAMES = ["--no-renames", "-U3"];

const tariffJava = ({ packageName, name = "Tariff", price = "minutes * pencePerMinute", moreMethods = [] }) => [
  `package ${packageName};`,
  "",
  "import java.util.List;",
  "",
  `public class ${name} {`,
  "    private final int pencePerMinute;",
  "",
  `    public ${name}(int pencePerMinute) {`,
  "        this.pencePerMinute = pencePerMinute;",
  "    }",
  "",
  "    public int priceOf(int minutes) {",
  `        return ${price};`,
  "    }",
  ...moreMethods,
  "",
  "    public List<Integer> pricesOf(List<Integer> rides) {",
  "        return rides.stream().map(this::priceOf).toList();",
  "    }",
  "}",
];

const zoneJava = [
  "package com.example.bikeshare.pricing.internal;",
  "",
  "public class Zone {",
  "    public int surchargeOf(int minutes) {",
  "        return minutes > 60 ? 50 : 0;",
  "    }",
  "}",
];

const BASE = {
  [INTERNAL_TARIFF_JAVA]: tariffJava({ packageName: "com.example.bikeshare.pricing.internal" }),
  [`${INTERNAL}/Zone.java`]: zoneJava,
};

const movedTo = (target, tariff) => ({ [INTERNAL_TARIFF_JAVA]: null, [target]: tariffJava({ packageName: "com.example.bikeshare.pricing", ...tariff }) });

const reviewedRepository = change => planTheReviewOfAChange(BASE, change);

const reviewedPatch = change => planTheReviewOfAPatch(scratchChange(BASE, change, PATCH_WITHOUT_RENAMES).diff);

const scheduledChecksOf = review => review.judgeCalls
  .filter(({ judgeType }) => judgeType !== "judge-correctness-test-plan")
  .map(({ judgeType, shownName, checkIds }) => `${judgeType} ${shownName} ${checkIds.join(",")}`)
  .sort();

const readOwnLines = (review, shownName) => readSliceSection(review.judgeCalls.find(call => call.shownName === shownName).text, "ownLines");

const DESTINATION_MODULE_CHECKS = [
  `judge-correctness-prevention ${PRICING} CP1,CP3,CP4,CP7`,
  `judge-simplicity-module ${PRICING} S2,S5`,
  `judge-simplicity-module-inner-abstractions ${PRICING} S5`,
];

const LEFT_FOLDER_MODULE_CHECKS = [
  `judge-correctness-prevention ${INTERNAL} CP1,CP3,CP4,CP7`,
  `judge-simplicity-module ${INTERNAL} S2,S5`,
  `judge-simplicity-module-inner-abstractions ${INTERNAL} S5`,
];

const MODULE_CHECKS = [...DESTINATION_MODULE_CHECKS, ...LEFT_FOLDER_MODULE_CHECKS].sort();

const isNotAboutTheFolderTheFileLeft = scheduled => !LEFT_FOLDER_MODULE_CHECKS.includes(scheduled);

test("should schedule only the destination folder and the folder the file left when a move changes nothing but the package and the imports of the class", () => {
  // given
  const change = movedTo(TARIFF_JAVA, {});

  // when
  const scheduled = scheduledChecksOf(reviewedRepository(change));

  // then
  assert.deepEqual(scheduled, MODULE_CHECKS);
});

test("should schedule only the name check on the class besides the 2 folders when a move also renames the class", () => {
  // given
  const change = movedTo(RIDE_TARIFF_JAVA, { name: "RideTariff" });

  // when
  const scheduled = scheduledChecksOf(reviewedRepository(change));

  // then
  assert.deepEqual(scheduled, [...MODULE_CHECKS, "judge-simplicity-class RideTariff S2"].sort());
});

test("should show the body of the renamed class to the judge of its name when a move also renames the class", () => {
  // given
  const change = movedTo(RIDE_TARIFF_JAVA, { name: "RideTariff" });

  // when
  const shown = readOwnLines(reviewedRepository(change), "RideTariff");

  // then
  assert.ok(shown.includes("8:     public RideTariff(int pencePerMinute) {"), shown.join("\n"));
  assert.ok(shown.includes("13:         return minutes * pencePerMinute;"), shown.join("\n"));
});

test("should judge the changed method as a changed body and not the moved class when a move also changes one method body", () => {
  // given
  const change = movedTo(TARIFF_JAVA, { price: "Math.max(minutes, 1) * pencePerMinute" });

  // when
  const scheduled = scheduledChecksOf(reviewedRepository(change));

  // then
  assert.deepEqual(scheduled, [
    ...MODULE_CHECKS,
    "judge-correctness-prevention Tariff#priceOf CP1,CP3,CP4,CP7",
    "judge-performance-abstraction Tariff#priceOf P2,P3,P4",
    "judge-simplicity-method Tariff#priceOf S2,S5",
  ].sort());
});

test("should judge the class and its new method as a boundary change when a move also adds a public method", () => {
  // given
  const change = movedTo(TARIFF_JAVA, { moreMethods: ["", "    public int capOf(int minutes) {", "        return 500;", "    }"] });

  // when
  const scheduled = scheduledChecksOf(reviewedRepository(change));

  // then
  assert.deepEqual(scheduled, [
    ...MODULE_CHECKS,
    "judge-correctness-prevention Tariff CP1,CP3,CP4,CP7",
    "judge-correctness-prevention Tariff#capOf CP1,CP3,CP4,CP7",
    "judge-performance-abstraction Tariff P2,P3,P4",
    "judge-performance-abstraction Tariff#capOf P2,P3,P4",
    "judge-simplicity-class Tariff S2,S5",
    "judge-simplicity-class-inner-abstractions Tariff S5",
    "judge-simplicity-method Tariff#capOf S2,S5",
  ].sort());
});

test("should schedule the same checks from a patch that names no move as from the repository for every kind of move, apart from the folder the file left that only a tree shows", () => {
  // given
  const changes = [
    movedTo(TARIFF_JAVA, {}),
    movedTo(RIDE_TARIFF_JAVA, { name: "RideTariff" }),
    movedTo(TARIFF_JAVA, { price: "Math.max(minutes, 1) * pencePerMinute" }),
    movedTo(TARIFF_JAVA, { moreMethods: ["", "    public int capOf(int minutes) {", "        return 500;", "    }"] }),
  ];

  // when
  const fromThePatch = changes.map(change => scheduledChecksOf(reviewedPatch(change)));
  const fromTheRepository = changes.map(change => scheduledChecksOf(reviewedRepository(change)).filter(isNotAboutTheFolderTheFileLeft));

  // then
  assert.deepEqual(fromThePatch, fromTheRepository);
});

test("should show the body of the renamed class from a patch that names no move", () => {
  // given
  const change = movedTo(RIDE_TARIFF_JAVA, { name: "RideTariff" });

  // when
  const shown = readOwnLines(reviewedPatch(change), "RideTariff");

  // then
  assert.ok(shown.includes("13:         return minutes * pencePerMinute;"), shown.join("\n"));
});
