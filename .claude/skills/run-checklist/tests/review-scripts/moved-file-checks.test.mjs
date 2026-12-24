import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { removeScratchRepositories, scratchChange, scripts, WalkedExtract } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));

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

const writtenExtractOf = change => {
  const step = new WalkedExtract(change);
  const tree = step.run();
  const folder = createTemporaryFolder("laminar-moved-file-run-");
  const written = step.writeTo(folder, tree);
  fs.rmSync(folder, { recursive: true, force: true });
  return written;
};

const reviewedRepository = change => {
  const { repository } = scratchChange(BASE, change);
  return writtenExtractOf(ChangeReader.createFromRevisions(repository, "main...change", [], []));
};

const reviewedPatch = change => {
  const { diff } = scratchChange(BASE, change, PATCH_WITHOUT_RENAMES);
  const patchFile = path.join(createTemporaryFolder("laminar-moved-file-patch-"), "change.diff");
  fs.writeFileSync(patchFile, diff);
  const extracted = writtenExtractOf(ChangeReader.createFromPatch(patchFile, null, []));
  fs.rmSync(path.dirname(patchFile), { recursive: true, force: true });
  return extracted;
};

const scheduledChecksOf = extracted => new PrepareStep(extracted).run().codeUnderReview
  .filter(codeUnderReview => codeUnderReview.judgeType !== "judge-correctness-test-plan")
  .map(codeUnderReview => `${codeUnderReview.judgeType} ${codeUnderReview.displayName} ${codeUnderReview.checks.map(check => check.id).join(",")}`)
  .sort();

const codeUnderReviewNamed = (extracted, displayName) => new PrepareStep(extracted).run().codeUnderReview
  .find(codeUnderReview => codeUnderReview.displayName === displayName);

const ownLinesOf = codeUnderReview => codeUnderReview.slice.sections.find(section => section.section === "ownLines").lines;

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
  const shown = ownLinesOf(codeUnderReviewNamed(reviewedRepository(change), "RideTariff"));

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
  const shown = ownLinesOf(codeUnderReviewNamed(reviewedPatch(change), "RideTariff"));

  // then
  assert.ok(shown.includes("13:         return minutes * pencePerMinute;"), shown.join("\n"));
});
