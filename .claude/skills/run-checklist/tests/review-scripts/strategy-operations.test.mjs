import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";

const { readHeadsOf } = await import(path.join(scripts, "code/extract/walk/SourceWalk.mjs"));
const { FinderContext } = await import(path.join(scripts, "code/extract/finders/FinderContext.mjs"));
const { APPLICATION_FINDER_REGISTRY } = await import(path.join(scripts, "code/extract/abstractions/application/index.mjs"));
const { MODULE_FINDER_REGISTRY } = await import(path.join(scripts, "code/extract/abstractions/module/index.mjs"));
const { CLASS_FINDER_REGISTRY } = await import(path.join(scripts, "code/extract/abstractions/class/index.mjs"));
const { METHOD_FINDER_REGISTRY } = await import(path.join(scripts, "code/extract/abstractions/method/index.mjs"));
const { findTypeRouteAbove } = await import(path.join(scripts, "code/extract/abstractions/class/generic/routes/TypeRoutes.mjs"));
const { VARIABLE_FINDER_REGISTRY } = await import(path.join(scripts, "code/extract/abstractions/variable/index.mjs"));
const { SourceText } = await import(path.join(scripts, "code/inputs/source/SourceText.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));

const BOOKING_DESK_JAVA = [
  "package com.example.ferry.booking;",
  "",
  "@RestController",
  "@RequestMapping(\"/bookings\")",
  "public class BookingDesk {",
  "    private final SeatPlan seatPlan;",
  "",
  "    @GetMapping(\"/{bookingId}/seats\")",
  "    public SeatList seatsOf(String bookingId) {",
  "        return seatPlan.freeSeatsFor(bookingId);",
  "    }",
  "}",
];

const BOOKING_DESK_TYPESCRIPT = [
  "export const SEAT_LIMIT = 40;",
  "",
  "export class BookingDesk {",
  "  private readonly seatPlan: SeatPlan;",
  "",
  "  seatsOf(bookingId: string): SeatList {",
  "    return this.seatPlan.freeSeatsFor(bookingId);",
  "  }",
  "}",
];

const JAVA_FILE = "ferry/src/main/java/com/example/ferry/booking/BookingDesk.java";
const TYPESCRIPT_FILE = "ferry-web/src/booking/BookingDesk.ts";

const sourceOf = (filePath, lines) => readHeadsOf([SourceText.createForFile(filePath, lines, findDriver(filePath))])[0];

const namesOf = found => found.map(abstraction => abstraction.name);

const contextOf = (language, frameworks = []) => new FinderContext({ language, frameworks });

for (const { language, filePath, lines, valueDeclaredInTheClass, value } of [
  { language: "java", filePath: JAVA_FILE, lines: BOOKING_DESK_JAVA, valueDeclaredInTheClass: true, value: "seatPlan" },
  { language: "javascript", filePath: TYPESCRIPT_FILE, lines: BOOKING_DESK_TYPESCRIPT, valueDeclaredInTheClass: false, value: "SEAT_LIMIT" },
]) {
  test(`should find the booking desk class, its seat method and its ${value} value through the strategies each registry gives for ${language}`, () => {
    // given
    const source = sourceOf(filePath, lines);
    const context = contextOf(language);

    // when
    const [bookingDesk] = CLASS_FINDER_REGISTRY.findWalkingFinder(context).findIn(null, source);
    const methods = METHOD_FINDER_REGISTRY.findWalkingFinder(context).findIn(bookingDesk, source);
    const values = VARIABLE_FINDER_REGISTRY.findWalkingFinder(context).findIn(valueDeclaredInTheClass ? bookingDesk : null, source);

    // then
    assert.equal(bookingDesk.name, "BookingDesk");
    assert.deepEqual(namesOf(methods), ["seatsOf"]);
    assert.deepEqual(namesOf(values), [value]);
  });

  test(`should find the call to the free seats of the seat plan through the method relation finder for ${language}`, () => {
    // given
    const source = sourceOf(filePath, lines);

    // when
    const references = METHOD_FINDER_REGISTRY.findRelationFinder(contextOf(language)).findReferencesIn(null, source);

    // then
    assert.ok(references.some(reference => reference.name === "freeSeatsFor" && reference.receiver === "seatPlan" && reference.kind === "CALLS"));
  });
}

test("should mark the Spring booking desk as an entry boundary and its seat method with its route through the role finders of a Spring context", () => {
  // given
  const source = sourceOf(JAVA_FILE, BOOKING_DESK_JAVA);
  const context = contextOf("java", ["spring"]);
  const declarations = [...CLASS_FINDER_REGISTRY.findWalkingFinder(context).findIn(null, source)];
  declarations.push(...METHOD_FINDER_REGISTRY.findWalkingFinder(context).findIn(declarations[0], source));
  const typeRoute = CLASS_FINDER_REGISTRY.findRoleFinders(context).map(finder => findTypeRouteAbove(finder, BOOKING_DESK_JAVA, declarations[0].line)).find(Boolean);
  const file = { path: JAVA_FILE, lines: BOOKING_DESK_JAVA, declarations, readTypeRoute: () => typeRoute.route };

  // when
  const classRoles = CLASS_FINDER_REGISTRY.findRoleFinders(context).flatMap(finder => finder.findRoles(file, source));
  const methodRoles = METHOD_FINDER_REGISTRY.findRoleFinders(context).flatMap(finder => finder.findRoles(file, source));

  // then
  assert.ok(classRoles.some(role => role.kind === "ENTRY_BOUNDARY" && role.of === declarations[0]));
  assert.ok(methodRoles.some(role => role.kind === "ENTRY_BOUNDARY" && role.of.name === "seatsOf" && role.detail === "GET /bookings/{bookingId}/seats"));
});

test("should find the exposed Java type and the barrel folder of the TypeScript booking module through the module finders", () => {
  // given
  const java = MODULE_FINDER_REGISTRY.findFinder(contextOf("java"));
  const typeScript = MODULE_FINDER_REGISTRY.findFinder(contextOf("javascript"));
  const bookingFolder = { folderFiles: { listFiles: () => [{ name: "index.ts", path: "ferry-web/src/booking/index.ts" }] } };

  // when
  const exposesTheDesk = java.isExposed("public class BookingDesk {", "BookingDesk", JAVA_FILE);
  const marksTheModuleRoot = typeScript.marksARoot(bookingFolder, "ferry-web/src/booking");

  // then
  assert.equal(exposesTheDesk, true);
  assert.equal(marksTheModuleRoot, true);
});

test("should find the ferry application from its pom and the ferry web application from its package file through the application finders", () => {
  // given
  const repositoryFiles = ["ferry/pom.xml", JAVA_FILE, "ferry-web/package.json", TYPESCRIPT_FILE, "README.md"];

  // when
  const buildFiles = APPLICATION_FINDER_REGISTRY.finders.flatMap(finder => finder.findIn(null, repositoryFiles));

  // then
  assert.deepEqual(buildFiles.sort(), ["ferry-web/package.json", "ferry/pom.xml"]);
});
