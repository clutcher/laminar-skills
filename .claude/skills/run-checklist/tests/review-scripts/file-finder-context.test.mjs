import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { RepositoryWalk, walkFiles } = await import(path.join(scripts, "code/extract/walk/RepositoryWalk.mjs"));
const { SourceText } = await import(path.join(scripts, "code/inputs/source/SourceText.mjs"));
const { FinderContext } = await import(path.join(scripts, "code/extract/finders/FinderContext.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));

const BOOKING_CONTROLLER = "booking/src/main/java/com/airline/booking/BookingController.java";

const BOOKING_CONTROLLER_LINES = [
  "package com.airline.booking;",
  "",
  "import org.springframework.web.bind.annotation.RestController;",
  "",
  "@RestController",
  "public class BookingController {",
  "  public String getBookingReference(String passengerName) {",
  "    return passengerName.toUpperCase();",
  "  }",
  "}",
];

const A_CHANGE_OF_NO_FILES = Object.freeze({ mode: "patch", files: [] });

const walkedBookingController = () => {
  const source = SourceText.createForFile(BOOKING_CONTROLLER, BOOKING_CONTROLLER_LINES, findDriver(BOOKING_CONTROLLER));
  const walked = walkFiles([source]);
  return { source, walked };
};

test("should give a walked Spring controller and a later lookup of the same file the same finder context", () => {
  // given
  const { source, walked } = walkedBookingController();
  const walk = new RepositoryWalk(A_CHANGE_OF_NO_FILES, null);
  walk.holdTheWalkedFiles(walked);

  // when
  const context = FinderContext.createForAWalkedFile(BOOKING_CONTROLLER, walk.findFrameworksMarkedInTheWalkedFile(BOOKING_CONTROLLER), walk.applications);

  // then
  assert.equal(context.key, source.finderContext.key);
  assert.ok(context.frameworks.includes("spring"));
});

test("should give a file the walk never read the plain context of its language", () => {
  // given
  const walk = new RepositoryWalk(A_CHANGE_OF_NO_FILES, null);

  // when
  const context = FinderContext.createForAWalkedFile(BOOKING_CONTROLLER, walk.findFrameworksMarkedInTheWalkedFile(BOOKING_CONTROLLER), walk.applications);

  // then
  assert.equal(context.language, "java");
  assert.deepEqual(context.frameworks, []);
});
