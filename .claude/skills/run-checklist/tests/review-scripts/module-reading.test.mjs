import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ModuleReading } = await import(path.join(scripts, "code/extract/abstractions/module/generic/reading/ModuleReading.mjs"));
const { getOrJoinModuleFinder } = await import(path.join(scripts, "code/extract/finders/LanguageStrategies.mjs"));
const { FinderContext } = await import(path.join(scripts, "code/extract/finders/FinderContext.mjs"));
const { MODULE_FINDER_REGISTRY } = await import(path.join(scripts, "code/extract/abstractions/module/index.mjs"));
const springRelationFinder = MODULE_FINDER_REGISTRY.findRelationFinders(new FinderContext({ language: "java", frameworks: ["spring"] })).find(finder => finder.framework === "spring");
const { SliceBuilder } = await import(path.join(scripts, "review/prepare/abstractions/slices/CodeSlice.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));
const { graphOfFiles } = await import("./scratch-change.mjs");

const MAIN = "bikeshare/src/main/java/com/example/bikeshare";
const TEST = "bikeshare/src/test/java/com/example/bikeshare";

const THE_APPLICATION_CLASS = [
  "package com.example.bikeshare;",
  "",
  "import org.springframework.boot.autoconfigure.SpringBootApplication;",
  "",
  "@SpringBootApplication",
  "public class BikeShareApplication {",
  "}",
];

const A_MODULAR_MONOLITH = {
  [`${MAIN}/BikeShareApplication.java`]: THE_APPLICATION_CLASS,
  [`${MAIN}/pricing/package-info.java`]: [
    "@org.springframework.modulith.ApplicationModule(allowedDependencies = \"station\")",
    "package com.example.bikeshare.pricing;",
  ],
  [`${MAIN}/pricing/RidePriceCalculator.java`]: [
    "package com.example.bikeshare.pricing;",
    "",
    "public final class RidePriceCalculator {",
    "}",
  ],
  [`${MAIN}/pricing/internal/SeasonalRateTable.java`]: [
    "package com.example.bikeshare.pricing.internal;",
    "",
    "class SeasonalRateTable {",
    "}",
  ],
  [`${MAIN}/station/StationDirectory.java`]: [
    "package com.example.bikeshare.station;",
    "",
    "public interface StationDirectory {",
    "}",
  ],
  [`${MAIN}/station/events/package-info.java`]: [
    "@org.springframework.modulith.NamedInterface(\"station.events\")",
    "package com.example.bikeshare.station.events;",
  ],
  [`${MAIN}/station/events/StationClosed.java`]: [
    "package com.example.bikeshare.station.events;",
    "",
    "public record StationClosed(String stationId) {",
    "}",
  ],
  [`${MAIN}/station/internal/StationDirectoryUsingMemory.java`]: [
    "package com.example.bikeshare.station.internal;",
    "",
    "import com.example.bikeshare.pricing.RidePriceCalculator;",
    "",
    "class StationDirectoryUsingMemory implements StationDirectory {",
    "}",
  ],
  [`${TEST}/BikeShareModulesTest.java`]: [
    "package com.example.bikeshare;",
    "",
    "class BikeShareModulesTest {",
    "    void shouldKeepEveryModuleBoundaryWhenTheApplicationIsVerified() {",
    "        ApplicationModules.of(BikeShareApplication.class).verify();",
    "    }",
    "}",
  ],
};

const A_BARREL_AND_A_PACKAGE_INIT = {
  "web/src/booking/index.ts": [
    "export { BookRide } from \"./BookRide\";",
    "export * from \"./RideSummary\";",
  ],
  "web/src/booking/BookRide.ts": [
    "export class BookRide {",
    "}",
  ],
  "web/src/booking/internal/RideClock.ts": [
    "class RideClock {",
    "}",
  ],
  "tools/reporting/__init__.py": [
    "__all__ = [\"ride_report\", \"station_report\"]",
  ],
  "tools/reporting/ride_report.py": [
    "def ride_report():",
    "    return []",
  ],
};

const A_MODULE_OPENED_DEEP_INSIDE = {
  [`${MAIN}/BikeShareApplication.java`]: THE_APPLICATION_CLASS,
  [`${MAIN}/fleet/FleetService.java`]: [
    "package com.example.bikeshare.fleet;",
    "",
    "public class FleetService {",
    "}",
  ],
  [`${MAIN}/fleet/app/domain/model/package-info.java`]: [
    "@org.springframework.modulith.NamedInterface(\"fleet.model\")",
    "package com.example.bikeshare.fleet.app.domain.model;",
  ],
  [`${MAIN}/fleet/app/domain/model/Bike.java`]: [
    "package com.example.bikeshare.fleet.app.domain.model;",
    "",
    "public class Bike {",
    "}",
  ],
  [`${MAIN}/fleet/app/domain/service/BikeRepair.java`]: [
    "package com.example.bikeshare.fleet.app.domain.service;",
    "",
    "public class BikeRepair {",
    "}",
  ],
  [`${MAIN}/fleet/in/rest/package-info.java`]: [
    "@org.springframework.modulith.NamedInterface(\"fleet.rest\")",
    "package com.example.bikeshare.fleet.in.rest;",
  ],
  [`${MAIN}/fleet/in/rest/BikeController.java`]: [
    "package com.example.bikeshare.fleet.in.rest;",
    "",
    "public class BikeController {",
    "}",
  ],
  [`${TEST}/BikeShareModulesTest.java`]: A_MODULAR_MONOLITH[`${TEST}/BikeShareModulesTest.java`],
};

const writeAll = files => {
  const repository = createTemporaryFolder("laminar-module-test-");
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
  return repository;
};

const readingIn = (files, folder) => {
  const repository = writeAll(files);
  const read = ModuleReading.createFromGraph(repository, graphOfFiles(files)).buildReading(folder);
  fs.rmSync(repository, { recursive: true, force: true });
  return read;
};

const moduleSliceIn = (files, folder) => {
  const repository = writeAll(files);
  const read = ModuleReading.createFromGraph(repository, graphOfFiles(files)).buildReading(folder);
  const builder = new SliceBuilder({ mode: "REPOSITORY", repository, files: [] });
  const slice = builder.buildSlice({ scale: "MODULE", path: folder, module: read });
  fs.rmSync(repository, { recursive: true, force: true });
  return { read, findSection: name => (slice.sections.find(section => section.section === name) || { lines: [] }).lines };
};

const numberedLinesOf = lines => lines.map((text, offset) => ({ text, line: offset + 1 }));

const withoutTheApplicationModuleAnnotation = () => {
  const files = { ...A_MODULAR_MONOLITH };
  delete files[`${MAIN}/pricing/package-info.java`];
  return files;
};

test("should find the application root at the folder of the class that carries the application annotation, in the module form of Spring Modulith", () => {
  // given
  const repository = writeAll(A_MODULAR_MONOLITH);
  const reading = ModuleReading.createFromGraph(repository, graphOfFiles(A_MODULAR_MONOLITH));
  const finder = getOrJoinModuleFinder("java", ["spring", "spring-modulith"]);
  const spring = finder.frameworks.find(framework => framework.framework === "spring");

  // when
  const applicationRoot = spring.findApplicationRoot(reading, `${MAIN}/pricing/internal`, findDriver("a.java"));
  const applicationPackage = spring.findApplicationPackage(reading, finder.packageLine, `${MAIN}/pricing/internal`, findDriver("a.java"));

  // then
  assert.equal(applicationRoot, MAIN);
  assert.equal(applicationPackage, "com.example.bikeshare");
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should name the module root one segment below the application root and expose the public type and the named interface", () => {
  // given
  const station = `${MAIN}/station`;

  // when
  const read = readingIn(A_MODULAR_MONOLITH, station);

  // then
  assert.equal(read.root, station);
  assert.equal(read.isRoot, true);
  assert.equal(read.modulePackage, "com.example.bikeshare.station");
  assert.deepEqual(read.exposed, [
    `${station}/StationDirectory.java · public interface StationDirectory`,
    `${station}/events/StationClosed.java · public record StationClosed(String stationId)`,
  ]);
});

test("should leave a type in an internal sub-package out of the exposed set when no named interface opens it", () => {
  // given
  const pricing = `${MAIN}/pricing`;

  // when
  const read = readingIn(A_MODULAR_MONOLITH, pricing);

  // then
  assert.deepEqual(read.exposed, [`${pricing}/RidePriceCalculator.java · public final class RidePriceCalculator`]);
  assert.ok(!read.exposed.join(" ").includes("SeasonalRateTable"));
});

test("should read the folder inside a module root as sitting inside it and quote no boundary of its own", () => {
  // given
  const inside = `${MAIN}/station/internal`;

  // when
  const read = readingIn(A_MODULAR_MONOLITH, inside);

  // then
  assert.equal(read.root, `${MAIN}/station`);
  assert.equal(read.isRoot, false);
  assert.deepEqual(read.boundaries, []);
});

test("should quote the declared boundary from the package documentation file when the module carries one", () => {
  // given
  const pricing = `${MAIN}/pricing`;

  // when
  const read = readingIn(A_MODULAR_MONOLITH, pricing);

  // then
  assert.equal(read.boundaries.length, 1);
  assert.equal(read.boundaries[0].kind, "declared");
  assert.equal(read.boundaries[0].path, `${pricing}/package-info.java`);
  assert.equal(read.boundaries[0].line, 1);
  assert.equal(read.boundaries[0].text, "@org.springframework.modulith.ApplicationModule(allowedDependencies = \"station\")");
});

test("should quote the test that verifies the module boundaries when no package documentation file declares one", () => {
  // given
  const pricing = `${MAIN}/pricing`;

  // when
  const read = readingIn(withoutTheApplicationModuleAnnotation(), pricing);

  // then
  assert.equal(read.boundaries.length, 1);
  assert.equal(read.boundaries[0].kind, "verified");
  assert.equal(read.boundaries[0].path, `${TEST}/BikeShareModulesTest.java`);
  assert.equal(read.boundaries[0].text, "ApplicationModules.of(BikeShareApplication.class).verify();");
});

test("should read a barrel file as a module root and expose the names it re-exports", () => {
  // given
  const booking = "web/src/booking";

  // when
  const read = readingIn(A_BARREL_AND_A_PACKAGE_INIT, `${booking}/internal`);
  const atTheRoot = readingIn(A_BARREL_AND_A_PACKAGE_INIT, booking);

  // then
  assert.equal(read.root, booking);
  assert.equal(read.isRoot, false);
  assert.equal(atTheRoot.isRoot, true);
  assert.deepEqual(atTheRoot.exposed, [
    `${booking}/index.ts · BookRide`,
    `${booking}/index.ts · every name of ./RideSummary`,
  ]);
});

test("should read a package init file as a module root and expose the names it declares public", () => {
  // given
  const reporting = "tools/reporting";

  // when
  const read = readingIn(A_BARREL_AND_A_PACKAGE_INIT, reporting);

  // then
  assert.equal(read.root, reporting);
  assert.deepEqual(read.exposed, [
    `${reporting}/__init__.py · ride_report`,
    `${reporting}/__init__.py · station_report`,
  ]);
});

test("should keep an import that reaches into another module as a reference line and never as an abstraction", () => {
  // given
  const lines = numberedLinesOf([
    "package com.example.bikeshare.station.internal;",
    "import java.util.Optional;",
    "import com.example.bikeshare.station.StationDirectory;",
    "import com.example.bikeshare.pricing.RidePriceCalculator;",
  ]);
  const packages = { applicationPackage: "com.example.bikeshare", modulePackage: "com.example.bikeshare.station" };

  // when
  const kept = springRelationFinder.findCrossModuleImports(lines, getOrJoinModuleFinder("java").importLine, packages);

  // then
  assert.deepEqual(kept, [{ line: 4, text: "import com.example.bikeshare.pricing.RidePriceCalculator;" }]);
});

test("should build the module slice as the tree with the root the boundary and the exposed entries marked", () => {
  // given
  const repository = writeAll(A_MODULAR_MONOLITH);
  const station = `${MAIN}/station`;
  const read = ModuleReading.createFromGraph(repository, graphOfFiles(A_MODULAR_MONOLITH)).buildReading(station);
  const builder = new SliceBuilder({ mode: "REPOSITORY", repository, files: [] });

  // when
  const reaching = `${MAIN}/station/internal/StationDirectoryUsingMemory.java:3: import com.example.bikeshare.pricing.RidePriceCalculator;`;
  const slice = builder.buildSlice({ scale: "MODULE", path: station, module: { ...read, references: [reaching] } });
  const sectionOf = name => (slice.sections.find(section => section.section === name) || { lines: [] }).lines;

  // then
  assert.deepEqual(slice.sections.map(section => section.section), ["moduleRoot", "declaredBoundary", "moduleTree", "crossModuleReferences"]);
  assert.deepEqual(sectionOf("crossModuleReferences"), [reaching]);
  assert.ok(sectionOf("moduleRoot")[0].startsWith(`root: ${station} · found as: `));
  assert.ok(sectionOf("declaredBoundary")[0].includes("@org.springframework.modulith.NamedInterface(\"station.events\")"));
  assert.ok(sectionOf("moduleTree").includes(`${station}/events/ · opened as a named interface station.events`));
  assert.ok(sectionOf("moduleTree").includes(`${station}/StationDirectory.java · exposes public interface StationDirectory`));
  assert.ok(sectionOf("moduleTree").includes(`${station}/internal/StationDirectoryUsingMemory.java`));
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should fall back to the folder listing and say so when the language has no module form the script reads", () => {
  // given
  const repository = writeAll({ "docs/runbook/deploy.md": ["# deploy"], "docs/runbook/rollback.md": ["# rollback"], "docs/decisions/keep.md": ["# keep"] });
  const read = new ModuleReading(repository).buildReading("docs/runbook");
  const builder = new SliceBuilder({ mode: "REPOSITORY", repository, files: [] });

  // when
  const slice = builder.buildSlice({ scale: "MODULE", path: "docs/runbook", module: read });

  // then
  assert.equal(read.root, "");
  assert.deepEqual(slice.sections.map(section => section.section), ["moduleRoot", "fileList", "otherInnerAbstractions"]);
  assert.equal(slice.sections[0].lines[0], "root: none · no module form for this language");
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should show every named interface at any depth of the module on the root reading", () => {
  // given
  const fleet = `${MAIN}/fleet`;

  // when
  const { read, findSection: sectionOf } = moduleSliceIn(A_MODULE_OPENED_DEEP_INSIDE, fleet);

  // then
  assert.deepEqual(sectionOf("declaredBoundary"), [
    `${fleet}/in/rest/package-info.java:1: @org.springframework.modulith.NamedInterface("fleet.rest")`,
    `${fleet}/app/domain/model/package-info.java:1: @org.springframework.modulith.NamedInterface("fleet.model")`,
  ]);
  assert.deepEqual(sectionOf("verifiedBoundary"), []);
  assert.deepEqual(read.exposed, [
    `${fleet}/FleetService.java · public class FleetService`,
    `${fleet}/in/rest/BikeController.java · public class BikeController`,
    `${fleet}/app/domain/model/Bike.java · public class Bike`,
  ]);
  assert.ok(sectionOf("moduleTree").includes(`${fleet}/in/rest/ · opened as a named interface fleet.rest`));
  assert.ok(!read.exposed.join(" ").includes("BikeRepair"));
});

test("should show the declaration that opens a folder deep inside the module on the reading of that folder", () => {
  // given
  const model = `${MAIN}/fleet/app/domain/model`;

  // when
  const { read, findSection: sectionOf } = moduleSliceIn(A_MODULE_OPENED_DEEP_INSIDE, model);

  // then
  assert.equal(read.isRoot, false);
  assert.deepEqual(sectionOf("declaredBoundary"), [
    `${model}/package-info.java:1: @org.springframework.modulith.NamedInterface("fleet.model")`,
  ]);
});

test("should show the declaration of the opened folder above on the reading of a folder below it", () => {
  // given
  const model = `${MAIN}/fleet/app/domain/model`;
  const files = { ...A_MODULE_OPENED_DEEP_INSIDE, [`${model}/parts/Wheel.java`]: ["package com.example.bikeshare.fleet.app.domain.model.parts;", "", "public class Wheel {", "}"] };

  // when
  const { findSection: sectionOf } = moduleSliceIn(files, `${model}/parts`);

  // then
  assert.deepEqual(sectionOf("declaredBoundary"), [
    `${model}/package-info.java:1: @org.springframework.modulith.NamedInterface("fleet.model")`,
  ]);
});

test("should show no boundary on the reading of a folder with no named interface above it", () => {
  // given
  const service = `${MAIN}/fleet/app/domain/service`;

  // when
  const { read, findSection: sectionOf } = moduleSliceIn(A_MODULE_OPENED_DEEP_INSIDE, service);

  // then
  assert.equal(read.root, `${MAIN}/fleet`);
  assert.deepEqual(read.boundaries, []);
  assert.deepEqual(sectionOf("declaredBoundary"), []);
  assert.deepEqual(sectionOf("verifiedBoundary"), []);
  assert.deepEqual(read.exposed, [`${service}/BikeRepair.java · public class BikeRepair`]);
});

test("should read a folder inside a barrel module of a language with no named interface as before", () => {
  // given
  const files = { ...A_BARREL_AND_A_PACKAGE_INIT, "web/src/booking/internal/clock/ClockTick.ts": ["export class ClockTick {", "}"] };

  // when
  const inside = moduleSliceIn(files, "web/src/booking/internal/clock");
  const atTheRoot = moduleSliceIn(files, "web/src/booking");

  // then
  assert.deepEqual(inside.read.boundaries, []);
  assert.deepEqual(inside.findSection("declaredBoundary"), []);
  assert.deepEqual(atTheRoot.findSection("declaredBoundary"), ["web/src/booking/index.ts:1: export { BookRide } from \"./BookRide\";"]);
});

test("should read no module form for a Java folder of an application that declares or marks no Spring", () => {
  // given
  const plainJava = getOrJoinModuleFinder("java");

  // when
  const readsTheApplicationRoot = Boolean(plainJava.moduleRootForm);

  // then
  assert.equal(readsTheApplicationRoot, false);
});

const A_SPRING_BOOT_APPLICATION = {
  [`${MAIN}/BikeShareApplication.java`]: THE_APPLICATION_CLASS,
  [`${MAIN}/station/StationDirectory.java`]: A_MODULAR_MONOLITH[`${MAIN}/station/StationDirectory.java`],
  [`${MAIN}/station/internal/StationDirectoryUsingMemory.java`]: A_MODULAR_MONOLITH[`${MAIN}/station/internal/StationDirectoryUsingMemory.java`],
};

test("should name the module root one segment below the application class of a Spring Boot application without Spring Modulith, and quote no boundary", () => {
  // given
  const inside = `${MAIN}/station/internal`;

  // when
  const read = readingIn(A_SPRING_BOOT_APPLICATION, inside);

  // then
  assert.equal(read.root, `${MAIN}/station`);
  assert.equal(read.applicationPackage, "com.example.bikeshare");
  assert.deepEqual(read.boundaries, []);
});

test("should name the module root one segment below the application class when the annotation of Spring stands on the line of the class", () => {
  // given
  const annotationOnTheLineOfTheClass = THE_APPLICATION_CLASS.join("\n").replace("@SpringBootApplication\n", "@SpringBootApplication ").split("\n");

  // when
  const read = readingIn({ ...A_SPRING_BOOT_APPLICATION, [`${MAIN}/BikeShareApplication.java`]: annotationOnTheLineOfTheClass }, `${MAIN}/station/internal`);

  // then
  assert.equal(read.root, `${MAIN}/station`);
});

test("should give the module root of Spring to Kotlin as to Java, and the named interfaces and the verify test only with Spring Modulith", () => {
  // given
  const springInKotlin = getOrJoinModuleFinder("kotlin", ["spring"]);
  const springInJava = getOrJoinModuleFinder("java", ["spring"]);
  const modulithInJava = getOrJoinModuleFinder("java", ["spring", "spring-modulith"]);

  // when
  const readsTheRoot = [springInKotlin, springInJava, modulithInJava].map(finder => Boolean(finder.moduleRootForm));
  const readsTheNamedInterfaces = [springInKotlin, springInJava, modulithInJava].map(finder => finder.frameworks.some(framework => framework.openedSubPackage) && finder.roleFinders.length > 0);

  // then
  assert.deepEqual(readsTheRoot, [true, true, true]);
  assert.deepEqual(readsTheNamedInterfaces, [false, false, true]);
});
