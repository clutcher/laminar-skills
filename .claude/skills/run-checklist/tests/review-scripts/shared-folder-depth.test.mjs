import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { countFolderSteps, measureSharedFolderDepth } = await import(path.join(scripts, "files/paths.mjs"));

const BOOKING_SERVICE = "lodge/src/main/java/com/example/lodge/booking/BookingService.java";
const BOOKING_RULES = "lodge/src/main/java/com/example/lodge/booking/BookingRules.java";
const ROOM_RATES = "lodge/src/main/java/com/example/lodge/rates/RoomRates.java";
const BOOKING_TEST = "lodge/src/test/java/com/example/lodge/booking/BookingServiceTest.java";

test("should share no folder between 2 files at the repository root", () => {
  // when
  const depth = measureSharedFolderDepth("build.gradle", "settings.gradle");

  // then
  assert.equal(depth, 0);
});

test("should share every folder between 2 files of the same folder", () => {
  // when
  const depth = measureSharedFolderDepth(BOOKING_SERVICE, BOOKING_RULES);

  // then
  assert.equal(depth, 8);
});

test("should share the folders down to the first one that differs", () => {
  // when
  const sameModule = measureSharedFolderDepth(BOOKING_SERVICE, ROOM_RATES);
  const testAndProduction = measureSharedFolderDepth(BOOKING_TEST, BOOKING_SERVICE);
  const rootAndFolder = measureSharedFolderDepth("build.gradle", BOOKING_SERVICE);

  // then
  assert.deepEqual([sameModule, testAndProduction, rootAndFolder], [7, 2, 0]);
});

test("should count no folder step between 2 files at the repository root or in the same folder", () => {
  // when
  const atTheRoot = countFolderSteps("build.gradle", "settings.gradle");
  const inOneFolder = countFolderSteps(BOOKING_SERVICE, BOOKING_RULES);

  // then
  assert.deepEqual([atTheRoot, inOneFolder], [0, 0]);
});

test("should count the steps up to the shared folder and down again", () => {
  // when
  const siblingFolders = countFolderSteps(BOOKING_SERVICE, ROOM_RATES);
  const rootToFolder = countFolderSteps("build.gradle", BOOKING_SERVICE);

  // then
  assert.deepEqual([siblingFolders, rootToFolder], [2, 8]);
});
