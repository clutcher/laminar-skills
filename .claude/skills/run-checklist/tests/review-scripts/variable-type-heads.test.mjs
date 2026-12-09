import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WalkedExtract, extractedChange, abstractionsOf, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));

const runFolders = [];

test.after(() => {
  removeScratchRepositories();
  for (const runFolder of runFolders) fs.rmSync(runFolder, { recursive: true, force: true });
});

const PARCEL_SCHEMA = "parcels/src/main/resources/graphql/schema.graphqls";
const SHIPMENT_JAVA = "parcels/src/main/java/com/example/parcels/Shipment.java";
const LOCKER_SLOT_JAVA = "parcels/src/main/java/com/example/parcels/LockerSlot.java";
const RENTAL_JAVA = "bikes/src/main/java/com/example/bikes/rentals/Rental.java";

const BUILD_FILES = { "parcels/build.gradle": ["plugins { id 'java' }"], "bikes/build.gradle": ["plugins { id 'java' }"] };

const parcelSchema = ({ withDropOffs }) => [
  "type Query {",
  "  shipment(id: ID!): Shipment",
  "}",
  "",
  "type Shipment {",
  "  id: ID!",
  "  weightGrams: Int!",
  ...(withDropOffs ? ["  lockerDropOffs: [DropOff!]"] : []),
  "}",
  ...(withDropOffs ? [
    "",
    "type DropOff {",
    "  lockerId: ID!",
    "  openedAt: String",
    "  signedBy: String",
    "}",
  ] : []),
];

const shipmentJava = components => [
  "package com.example.parcels;",
  "",
  "import java.util.List;",
  "",
  `public record Shipment(${components}) {`,
  "}",
];

const LOCKER_SLOT = [
  "package com.example.parcels;",
  "",
  "public record LockerSlot(String lockerId, int slotNumber, String size) {",
  "}",
];

const rentalJava = fields => [
  "package com.example.bikes.rentals;",
  "",
  "public class Rental {",
  "    private final String riderId;",
  ...fields,
  "",
  "    public Rental(String riderId) {",
  "        this.riderId = riderId;",
  "    }",
  "}",
  "",
  "record Dock(String dockId, int freeStands) {",
  "}",
];

const variableNamed = (tree, filePath, displayName) => abstractionsOf(tree, filePath)
  .find(abstraction => abstraction.scale === "VARIABLE" && abstraction.displayName.endsWith(displayName));

const preparedReviewOf = (base, change) => {
  const { repository } = scratchChange(base, change);
  const runFolder = createTemporaryFolder("laminar-variable-type-heads-run-");
  runFolders.push(runFolder);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const prepared = new PrepareStep(step.writeTo(runFolder, step.run())).run();
  prepared.writeTo(runFolder);
  return { runFolder, prepared };
};

const variableJudgeTextOf = ({ runFolder, prepared }, displayName) => {
  const codeUnderReview = prepared.codeUnderReview.find(given => given.displayName.endsWith(displayName) && given.judgeType === "judge-simplicity-variable");
  assert.ok(codeUnderReview, `no variable judge call on ${displayName}`);
  return fs.readFileSync(path.join(runFolder, "code-under-review", `${codeUnderReview.id}-${codeUnderReview.judgeType}.md`), "utf8");
};

const typeHeadsOf = abstraction => (abstraction.slice.sections.find(section => section.section === "typeHeads") || { lines: [] }).lines;

test("should show the head of the schema type a new list field holds when the change created that type", () => {
  // given
  const base = { ...BUILD_FILES, [PARCEL_SCHEMA]: parcelSchema({ withDropOffs: false }) };
  const change = { [PARCEL_SCHEMA]: parcelSchema({ withDropOffs: true }) };

  // when
  const lockerDropOffs = variableNamed(extractedChange(base, change), PARCEL_SCHEMA, "Shipment#lockerDropOffs");

  // then
  assert.deepEqual(typeHeadsOf(lockerDropOffs), [
    "11: type DropOff {",
    "12: lockerId: ID!",
    "13: openedAt: String",
    "14: signedBy: String",
  ]);
});

test("should show the head of the record a new record component holds in a list when the change created that record", () => {
  // given
  const base = { ...BUILD_FILES, [SHIPMENT_JAVA]: shipmentJava("String trackingCode") };
  const change = { [SHIPMENT_JAVA]: shipmentJava("String trackingCode, List<LockerSlot> reservedSlots"), [LOCKER_SLOT_JAVA]: LOCKER_SLOT };

  // when
  const reservedSlots = variableNamed(extractedChange(base, change), SHIPMENT_JAVA, "Shipment#reservedSlots");

  // then
  assert.deepEqual(typeHeadsOf(reservedSlots), [
    `${LOCKER_SLOT_JAVA}:3: public record LockerSlot(String lockerId, int slotNumber, String size) {`,
  ]);
});

test("should show no type head for a new field when the change did not touch the type it holds", () => {
  // given
  const base = { ...BUILD_FILES, [RENTAL_JAVA]: rentalJava([]) };
  const change = { [RENTAL_JAVA]: rentalJava(["    private Dock returnDock;"]) };

  // when
  const returnDock = variableNamed(extractedChange(base, change), RENTAL_JAVA, "Rental#returnDock");

  // then
  assert.deepEqual(typeHeadsOf(returnDock), []);
});

test("should give the variable judge the head of the type a new list field holds when the change created that type", () => {
  // given
  const base = { ...BUILD_FILES, [PARCEL_SCHEMA]: parcelSchema({ withDropOffs: false }) };
  const change = { [PARCEL_SCHEMA]: parcelSchema({ withDropOffs: true }) };

  // when
  const written = variableJudgeTextOf(preparedReviewOf(base, change), "Shipment#lockerDropOffs");

  // then
  assert.match(written, /^--- typeHeads\n11: type DropOff \{\n12: lockerId: ID!\n13: openedAt: String\n14: signedBy: String$/m);
});
