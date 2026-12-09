import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { extractedChange, extractedPatch, abstractionsOf, removeScratchRepositories, scripts } from "./scratch-change.mjs";

const { movesAmong } = await import(path.join(scripts, "code/inputs/change/MovedFiles.mjs"));

test.after(removeScratchRepositories);

const PATCH_WITHOUT_RENAMES = ["--no-renames", "-U3"];

const PRICING = "shop/src/main/java/com/example/shop/pricing";
const LOYALTY_DISCOUNT_JAVA = `${PRICING}/LoyaltyDiscount.java`;
const BULK_DISCOUNT_JAVA = `${PRICING}/BulkDiscount.java`;
const DISCOUNT_JAVA = `${PRICING}/Discount.java`;
const DISCOUNT_TYPE_JAVA = `${PRICING}/DiscountType.java`;

const INTERNAL_TARIFF_JAVA = "bikeshare/src/main/java/com/example/bikeshare/pricing/internal/Tariff.java";
const TARIFF_JAVA = "bikeshare/src/main/java/com/example/bikeshare/pricing/Tariff.java";
const DOCK_ALARM_JAVA = "bikeshare/src/main/java/com/example/bikeshare/station/DockAlarm.java";

const discountClass = (name, applyHead) => [
  "package com.example.shop.pricing;",
  "",
  `class ${name} {`,
  `    ${applyHead} {`,
  "        return price * 0.9;",
  "    }",
  "}",
];

const tariffJava = packageName => [
  `package ${packageName};`,
  "",
  "public class Tariff {",
  "    private final int pencePerMinute;",
  "",
  "    public Tariff(int pencePerMinute) {",
  "        this.pencePerMinute = pencePerMinute;",
  "    }",
  "",
  "    public int priceOf(int minutes) {",
  "        return minutes * pencePerMinute;",
  "    }",
  "}",
];

const dockAlarmJava = [
  "package com.example.bikeshare.station;",
  "",
  "public class DockAlarm {",
  "    public boolean ringsFor(int brokenDocks) {",
  "        return brokenDocks > 2;",
  "    }",
  "}",
];

const displayNamesOf = (tree, paths) => paths.flatMap(filePath => abstractionsOf(tree, filePath)).map(abstraction => `${abstraction.scale} ${abstraction.path} ${abstraction.displayName} ${abstraction.changeKind}`).sort();

test("should read two discount classes merged into one as the repository does when the patch names no rename", () => {
  // given
  const base = {
    [BULK_DISCOUNT_JAVA]: discountClass("BulkDiscount", "double apply(double price)"),
    [LOYALTY_DISCOUNT_JAVA]: discountClass("LoyaltyDiscount", "double apply(double price)"),
  };
  const change = {
    [DISCOUNT_JAVA]: discountClass("Discount", "double apply(double price, DiscountType type)"),
    [DISCOUNT_TYPE_JAVA]: ["package com.example.shop.pricing;", "", "enum DiscountType { LOYALTY, BULK }"],
  };
  const removeBoth = { ...change, [BULK_DISCOUNT_JAVA]: null, [LOYALTY_DISCOUNT_JAVA]: null };
  const paths = [BULK_DISCOUNT_JAVA, LOYALTY_DISCOUNT_JAVA, DISCOUNT_JAVA, DISCOUNT_TYPE_JAVA];

  // when
  const repository = displayNamesOf(extractedChange(base, removeBoth), paths);
  const patch = displayNamesOf(extractedPatch(base, removeBoth, PATCH_WITHOUT_RENAMES), paths);

  // then
  assert.ok(repository.includes(`CLASS ${DISCOUNT_JAVA} Discount BOUNDARY_CHANGED`), repository.join("\n"));
  assert.deepEqual(patch, repository);
});

test("should read a class moved to another package as moved when the patch names no rename", () => {
  // given
  const base = { [INTERNAL_TARIFF_JAVA]: tariffJava("com.example.bikeshare.pricing.internal") };
  const change = { [INTERNAL_TARIFF_JAVA]: null, [TARIFF_JAVA]: tariffJava("com.example.bikeshare.pricing") };
  const paths = [INTERNAL_TARIFF_JAVA, TARIFF_JAVA];

  // when
  const repository = displayNamesOf(extractedChange(base, change), paths);
  const patch = displayNamesOf(extractedPatch(base, change, PATCH_WITHOUT_RENAMES), paths);

  // then
  assert.deepEqual(repository, [`CLASS ${TARIFF_JAVA} Tariff MOVED`]);
  assert.deepEqual(patch, repository);
});

test("should keep a removed class and an unrelated created class apart when the patch names no rename", () => {
  // given
  const base = { [INTERNAL_TARIFF_JAVA]: tariffJava("com.example.bikeshare.pricing.internal") };
  const change = { [INTERNAL_TARIFF_JAVA]: null, [DOCK_ALARM_JAVA]: dockAlarmJava };
  const paths = [INTERNAL_TARIFF_JAVA, DOCK_ALARM_JAVA];

  // when
  const patch = displayNamesOf(extractedPatch(base, change, PATCH_WITHOUT_RENAMES), paths);

  // then
  assert.ok(patch.includes(`CLASS ${INTERNAL_TARIFF_JAVA} Tariff REMOVED`), patch.join("\n"));
  assert.ok(patch.includes(`CLASS ${DOCK_ALARM_JAVA} DockAlarm CREATED`), patch.join("\n"));
});

test("should pair a removed file with the created file of the same name before a closer file of another name", () => {
  // given
  const removed = [{ path: "fares/internal/Tariff.java", lines: tariffJava("fares.internal") }];
  const created = [
    { path: "fares/Tariff.java", lines: [...tariffJava("fares"), "", "class TariffBand {", "}"] },
    { path: "fares/Tariffs.java", lines: tariffJava("fares.internal") },
  ];

  // when
  const moves = movesAmong(removed, created);

  // then
  assert.deepEqual(moves, [{ from: "fares/internal/Tariff.java", to: "fares/Tariff.java" }]);
});

test("should pair each removed file with at most one created file when two created files hold its lines", () => {
  // given
  const removed = [{ path: "fares/internal/Tariff.java", lines: tariffJava("fares.internal") }];
  const created = [
    { path: "fares/DayTariff.java", lines: tariffJava("fares") },
    { path: "fares/NightTariff.java", lines: tariffJava("fares") },
  ];

  // when
  const moves = movesAmong(removed, created);

  // then
  assert.deepEqual(moves, [{ from: "fares/internal/Tariff.java", to: "fares/DayTariff.java" }]);
});

test("should pair no files when fewer than half of the bytes of the larger file are shared", () => {
  // given
  const removed = [{ path: "station/DockAlarm.java", lines: dockAlarmJava }];
  const created = [{ path: "station/DockSiren.java", lines: ["package com.example.bikeshare.station;", "", "public class DockSiren {", "    public void sound() {", "    }", "}"] }];

  // when
  const moves = movesAmong(removed, created);

  // then
  assert.deepEqual(moves, []);
});
