import { createTemporaryFolder } from "./temporary-folders.mjs";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { SourceRoots } = await import(path.join(scripts, "review/prepare/abstractions/slices/SourceRoots.mjs"));
const { SliceLines } = await import(path.join(scripts, "review/merge/lines/SliceLines.mjs"));
const { CodeUnderReviewPlaces } = await import(path.join(scripts, "review/merge/abstractions/CodeUnderReviewPlaces.mjs"));
const { checkLines } = await import(path.join(scripts, "review/merge/lines/LineCheck.mjs"));

const runFolders = [];

after(() => {
  removeScratchRepositories();
  for (const folder of runFolders) fs.rmSync(folder, { recursive: true, force: true });
});

const MODULE_JUDGE = "judge-simplicity-module";

const PATH_FROM_THE_SOURCE_ROOT_PATTERN = /^Path from the source root: (.*)$/m;

const runTheReview = changeReader => {
  const runFolder = createTemporaryFolder("laminar-module-source-root-run-");
  runFolders.push(runFolder);
  const step = new WalkedExtract(changeReader);
  const extracted = step.writeTo(runFolder, step.run());
  const prepared = new PrepareStep(extracted).run();
  prepared.writeTo(runFolder);
  return { runFolder, prepared, written: JSON.parse(fs.readFileSync(path.join(runFolder, "prepare.json"), "utf8")) };
};

const runOf = (base, change) => runTheReview(ChangeReader.createFromRevisions(scratchChange(base, change).repository, "main...change", [], []));

const runOfThePatch = (base, change) => {
  const patchFolder = createTemporaryFolder("laminar-module-source-root-patch-");
  runFolders.push(patchFolder);
  const patchFile = path.join(patchFolder, "change.diff");
  fs.writeFileSync(patchFile, scratchChange(base, change).diff);
  return runTheReview(ChangeReader.createFromPatch(patchFile, null, []));
};

const moduleCodeUnderReviewOf = (run, folder) => run.written.codeUnderReview.find(codeUnderReview => codeUnderReview.judgeType === MODULE_JUDGE && codeUnderReview.path === folder);

const moduleTextOf = (run, folder) => {
  const moduleCodeUnderReview = moduleCodeUnderReviewOf(run, folder);
  return moduleCodeUnderReview ? fs.readFileSync(path.join(run.runFolder, "code-under-review", `${moduleCodeUnderReview.id}-${moduleCodeUnderReview.judgeType}.md`), "utf8") : "";
};

const pathFromTheSourceRootOf = text => (PATH_FROM_THE_SOURCE_ROOT_PATTERN.exec(text) || [])[1];

const sectionOf = (text, sectionName) => {
  const lines = text.split("\n");
  const from = lines.indexOf(`--- ${sectionName}`);
  if (from < 0) return [];
  const rest = lines.slice(from + 1);
  const to = rest.findIndex(line => line.startsWith("--- ") || line === "```");
  return to < 0 ? rest : rest.slice(0, to);
};

const javaClass = (packageName, name) => [`package ${packageName};`, "", `public class ${name} {`, "  public int count() {", "    return 3;", "  }", "}"];

const kotlinClass = (packageName, name) => [`package ${packageName}`, "", `class ${name} {`, "  fun count(): Int = 3", "}"];

const typeScriptClass = name => [`export class ${name} {`, "  count(): number {", "    return 3;", "  }", "}"];

const pythonFunction = name => [`def ${name}():`, "    return 3"];

const goFunction = (packageName, name) => [`package ${packageName}`, "", `func ${name}() int {`, "\treturn 3", "}"];

const JAVA_ROOT = "parcel-desk/src/main/java";

const JAVA_BASE = {
  "parcel-desk/pom.xml": ["<project><artifactId>parcel-desk</artifactId></project>"],
  [`${JAVA_ROOT}/com/example/parcel/booking/CarrierBooking.java`]: javaClass("com.example.parcel.booking", "CarrierBooking"),
};

test("should read the path of a Java folder from the source root that its package declaration fixes", () => {
  // given
  const change = { [`${JAVA_ROOT}/com/example/parcel/booking/labels/LabelPrinter.java`]: javaClass("com.example.parcel.booking.labels", "LabelPrinter") };

  // when
  const run = runOf(JAVA_BASE, change);
  const text = moduleTextOf(run, `${JAVA_ROOT}/com/example/parcel/booking/labels`);

  // then
  assert.equal(pathFromTheSourceRootOf(text), "com/example/parcel/booking/labels");
});

test("should read the path of a Kotlin folder from the source root that its package declaration fixes", () => {
  // given
  const base = {
    "parcel-desk/build.gradle.kts": ['plugins { kotlin("jvm") }'],
    "parcel-desk/src/main/kotlin/com/example/parcel/booking/CarrierBooking.kt": kotlinClass("com.example.parcel.booking", "CarrierBooking"),
  };
  const change = { "parcel-desk/src/main/kotlin/com/example/parcel/booking/fees/FeeTable.kt": kotlinClass("com.example.parcel.booking.fees", "FeeTable") };

  // when
  const run = runOf(base, change);
  const text = moduleTextOf(run, "parcel-desk/src/main/kotlin/com/example/parcel/booking/fees");

  // then
  assert.equal(pathFromTheSourceRootOf(text), "com/example/parcel/booking/fees");
});

test("should strip only the folders above the part of the package path that the folders repeat", () => {
  // given
  const base = { "harbour-desk/booking/app/domain/Berth.java": javaClass("com.example.harbour.booking.app.domain", "Berth") };
  const change = { "harbour-desk/booking/app/spi/BerthRepository.java": javaClass("com.example.harbour.booking.app.spi", "BerthRepository") };

  // when
  const run = runOf(base, change);
  const text = moduleTextOf(run, "harbour-desk/booking/app/spi");

  // then
  assert.equal(pathFromTheSourceRootOf(text), "booking/app/spi");
});

const COURIER_BASE = {
  "courier-desk/package.json": ['{ "name": "courier-desk" }'],
  "courier-desk/tsconfig.json": ['{', '  "compilerOptions": { "rootDir": "./src", "outDir": "dist" },', '}'],
  "courier-desk/src/dispatch/DispatchStep.ts": typeScriptClass("DispatchStep"),
};

const LABELS = "courier-desk/src/dispatch/labels";

const LABELS_CHANGE = {
  [`${LABELS}/LabelPrinter.ts`]: typeScriptClass("LabelPrinter"),
  [`${LABELS}/LabelLayout.ts`]: typeScriptClass("LabelLayout"),
};

test("should read the path of a TypeScript folder from the root folder its compiler configuration names", () => {
  // given
  const change = LABELS_CHANGE;

  // when
  const run = runOf(COURIER_BASE, change);
  const text = moduleTextOf(run, LABELS);

  // then
  assert.equal(pathFromTheSourceRootOf(text), "dispatch/labels");
});

test("should list the entries of a folder by their paths from the source root while the head keeps the repository path", () => {
  // given
  const change = LABELS_CHANGE;

  // when
  const run = runOf(COURIER_BASE, change);
  const text = moduleTextOf(run, LABELS);
  const listed = [...sectionOf(text, "fileList"), ...sectionOf(text, "moduleTree")];

  // then
  assert.ok(text.includes(`path: ${LABELS}`));
  assert.ok(listed.some(line => line.startsWith("dispatch/labels/LabelPrinter.ts")));
  assert.ok(!listed.some(line => line.includes("courier-desk/src/")));
});

test("should read the folder an include pattern names as the source root of a TypeScript application", () => {
  // given
  const base = {
    "kennel-desk/package.json": ['{ "name": "kennel-desk" }'],
    "kennel-desk/tsconfig.json": ['{ "include": ["app/**/*"] }'],
    "kennel-desk/app/boarding/BoardingDesk.ts": typeScriptClass("BoardingDesk"),
  };
  const change = { "kennel-desk/app/boarding/vaccinations/VaccinationCheck.ts": typeScriptClass("VaccinationCheck") };

  // when
  const run = runOf(base, change);
  const text = moduleTextOf(run, "kennel-desk/app/boarding/vaccinations");

  // then
  assert.equal(pathFromTheSourceRootOf(text), "boarding/vaccinations");
});

test("should read the path of a Python package from the source folder of a project in the src layout", () => {
  // given
  const base = {
    "greenhouse/pyproject.toml": ["[project]", 'name = "greenhouse"'],
    "greenhouse/src/greenhouse/__init__.py": [""],
    "greenhouse/src/greenhouse/watering.py": pythonFunction("water_the_beds"),
  };
  const change = {
    "greenhouse/src/greenhouse/sensors/__init__.py": [""],
    "greenhouse/src/greenhouse/sensors/soil_probe.py": pythonFunction("read_the_moisture"),
  };

  // when
  const run = runOf(base, change);
  const text = moduleTextOf(run, "greenhouse/src/greenhouse/sensors");

  // then
  assert.equal(pathFromTheSourceRootOf(text), "greenhouse/sensors");
});

test("should read the path of a Go package from the folder of its module file", () => {
  // given
  const base = {
    "fleet/go.mod": ["module example.com/fleet", "", "go 1.22"],
    "fleet/cmd/fleet/main.go": goFunction("main", "run"),
  };
  const change = { "fleet/internal/routing/planner.go": goFunction("routing", "PlanTheRoute") };

  // when
  const run = runOf(base, change);
  const text = moduleTextOf(run, "fleet/internal/routing");

  // then
  assert.equal(pathFromTheSourceRootOf(text), "internal/routing");
});

test("should read the path from the deepest folder that holds every source file when no package and no configuration fixes the root", () => {
  // given
  const base = { "README.md": ["courier desk"], "courier-desk/src/dispatch/DispatchStep.ts": typeScriptClass("DispatchStep") };
  const change = { "courier-desk/src/handover/HandoverStep.ts": typeScriptClass("HandoverStep") };

  // when
  const run = runOf(base, change);
  const text = moduleTextOf(run, "courier-desk/src/handover");

  // then
  assert.equal(pathFromTheSourceRootOf(text), "handover");
});

test("should keep the folder's own name in its path when every source file of the application sits in that folder", () => {
  // given
  const base = { "README.md": ["courier desk"] };
  const change = { "courier-desk/src/handover/HandoverStep.ts": typeScriptClass("HandoverStep"), "courier-desk/src/handover/SafePlaceChoice.ts": typeScriptClass("SafePlaceChoice") };

  // when
  const run = runOf(base, change);
  const text = moduleTextOf(run, "courier-desk/src/handover");

  // then
  assert.equal(pathFromTheSourceRootOf(text), "handover");
});

const ROUTE_PLANNING = "courier-desk/src/route-planning";

const ROUTE_PLANNING_BASE = {
  [`${ROUTE_PLANNING}/index.ts`]: ['export { PlanRoutesStep } from "./planning/PlanRoutesStep";'],
  [`${ROUTE_PLANNING}/planning/PlanRoutesStep.ts`]: typeScriptClass("PlanRoutesStep"),
  [`${ROUTE_PLANNING}/route/Route.ts`]: typeScriptClass("Route"),
};

const CLUSTERING_CHANGE = {
  [`${ROUTE_PLANNING}/planning/clustering/StopCluster.ts`]: typeScriptClass("StopCluster"),
  [`${ROUTE_PLANNING}/planning/clustering/StopClusterer.ts`]: typeScriptClass("StopClusterer"),
};

test("should read the path of a nested folder in a patch from the source folder its path names when the patch shows no configuration", () => {
  // given
  const change = CLUSTERING_CHANGE;

  // when
  const run = runOfThePatch(ROUTE_PLANNING_BASE, change);
  const text = moduleTextOf(run, `${ROUTE_PLANNING}/planning/clustering`);

  // then
  assert.equal(pathFromTheSourceRootOf(text), "route-planning/planning/clustering");
});

test("should read the path of a nested folder in a repository from above the folder that holds every source file when that folder holds a source file itself", () => {
  // given
  const change = CLUSTERING_CHANGE;

  // when
  const run = runOf(ROUTE_PLANNING_BASE, change);
  const text = moduleTextOf(run, `${ROUTE_PLANNING}/planning/clustering`);

  // then
  assert.equal(pathFromTheSourceRootOf(text), "route-planning/planning/clustering");
});

const DISPATCH_ROUTE_PLANNING = "dispatch-desk/route-planning";

test("should read a folder and its subfolders from the same source root when no configuration and no source folder fixes it", () => {
  // given
  const base = {
    "README.md": ["dispatch desk"],
    [`${DISPATCH_ROUTE_PLANNING}/index.ts`]: ['export { PlanRoutesStep } from "./planning/PlanRoutesStep";'],
    [`${DISPATCH_ROUTE_PLANNING}/planning/PlanRoutesStep.ts`]: typeScriptClass("PlanRoutesStep"),
    [`${DISPATCH_ROUTE_PLANNING}/route/Route.ts`]: typeScriptClass("Route"),
  };
  const change = {
    [`${DISPATCH_ROUTE_PLANNING}/RoutePlanningSettings.ts`]: typeScriptClass("RoutePlanningSettings"),
    [`${DISPATCH_ROUTE_PLANNING}/planning/clustering/StopCluster.ts`]: typeScriptClass("StopCluster"),
    [`${DISPATCH_ROUTE_PLANNING}/planning/clustering/StopClusterer.ts`]: typeScriptClass("StopClusterer"),
  };

  // when
  const run = runOf(base, change);
  const shownPaths = [DISPATCH_ROUTE_PLANNING, `${DISPATCH_ROUTE_PLANNING}/planning/clustering`].map(folder => pathFromTheSourceRootOf(moduleTextOf(run, folder)));

  // then
  assert.deepEqual(shownPaths, ["route-planning", "route-planning/planning/clustering"]);
});

const phpClass = (namespace, name) => ["<?php", "", `namespace ${namespace};`, "", `final class ${name}`, "{", "    public function count(): int", "    {", "        return 3;", "    }", "}"];

test("should read the path of a PHP folder from the namespace root its Composer autoload configuration names", () => {
  // given
  const base = {
    "kennel/composer.json": ["{", '  "name": "example/kennel",', '  "autoload": { "psr-4": { "Kennel\\\\": "lib/" } }', "}"],
    "kennel/lib/Boarding/App/Domain/StayBooking.php": phpClass("Kennel\\Boarding\\App\\Domain", "StayBooking"),
  };
  const change = { "kennel/lib/Boarding/App/Spi/StayRepository.php": phpClass("Kennel\\Boarding\\App\\Spi", "StayRepository") };

  // when
  const run = runOf(base, change);
  const text = moduleTextOf(run, "kennel/lib/Boarding/App/Spi");

  // then
  assert.equal(pathFromTheSourceRootOf(text), "Boarding/App/Spi");
});

const BIKESHARE_ROOT = "bikeshare/src/main/java";

test("should read the root of a folder in a patch from the package of another changed file when its own package line is not in the patch", () => {
  // given
  const rideDuration = `${BIKESHARE_ROOT}/com/example/bikeshare/pricing/RideDuration.java`;
  const sourceRoots = new SourceRoots({
    sourcePaths: [rideDuration, `${BIKESHARE_ROOT}/com/example/bikeshare/pricing/internal/SeasonalRateTable.java`],
    readFileLines: filePath => (filePath === rideDuration ? javaClass("com.example.bikeshare.pricing", "RideDuration") : ["    return 4;"]),
    readsOnlyTheChange: true,
  });

  // when
  const root = sourceRoots.findSourceRootOf(`${BIKESHARE_ROOT}/com/example/bikeshare/pricing/internal`);

  // then
  assert.equal(root, BIKESHARE_ROOT);
});

const LEDGER_JAVA_ROOT = "ledger/src/main/java";

const SETTLEMENT = `${LEDGER_JAVA_ROOT}/com/example/ledger/settlement`;

const nettingSchedule = daysToArchive => [
  "package com.example.ledger.settlement;",
  "",
  "public class NettingSchedule {",
  "  public int daysToNet() {",
  "    return 1;",
  "  }",
  "  public int daysToConfirm() {",
  "    return 2;",
  "  }",
  "  public int daysToPay() {",
  "    return 3;",
  "  }",
  "  public int daysToReconcile() {",
  "    return 5;",
  "  }",
  "  public int daysToArchive() {",
  `    return ${daysToArchive};`,
  "  }",
  "}",
];

test("should read the path of a Java folder in a patch from below the source folders of the build when the patch shows no package line", () => {
  // given
  const base = {
    "ledger/pom.xml": ["<project><artifactId>ledger</artifactId></project>"],
    [`${SETTLEMENT}/NettingSchedule.java`]: nettingSchedule(30),
    [`${SETTLEMENT}/SettlementFile.java`]: javaClass("com.example.ledger.settlement", "SettlementFile"),
  };
  const change = { [`${SETTLEMENT}/NettingSchedule.java`]: nettingSchedule(90), [`${SETTLEMENT}/NettingRun.java`]: ["public class NettingRun {}"] };

  // when
  const run = runOfThePatch(base, change);
  const text = moduleTextOf(run, SETTLEMENT);

  // then
  assert.equal(pathFromTheSourceRootOf(text), "com/example/ledger/settlement");
});

test("should take the language folder of any source set of a build as the source root of a folder in a patch", () => {
  // given
  const sourceRoots = new SourceRoots({
    sourcePaths: ["ledger/src/integrationTest/kotlin/settlement/NettingRunTest.kt", "ledger/src/integrationTest/kotlin/settlement/payout/PayoutRunTest.kt"],
    readFileLines: () => ["    assertEquals(3, run.days())"],
    readsOnlyTheChange: true,
  });

  // when
  const root = sourceRoots.findSourceRootOf("ledger/src/integrationTest/kotlin/settlement/payout");

  // then
  assert.equal(root, "ledger/src/integrationTest/kotlin");
});

test("should keep the bare source folder as the root of a folder in a patch when no language folder of a build follows it", () => {
  // given
  const sourceRoots = new SourceRoots({
    sourcePaths: ["courier-desk/src/main/handover/HandoverStep.ts", "courier-desk/src/main/handover/safe-place/SafePlaceChoice.ts"],
    readsOnlyTheChange: true,
  });

  // when
  const root = sourceRoots.findSourceRootOf("courier-desk/src/main/handover/safe-place");

  // then
  assert.equal(root, "courier-desk/src");
});

test("should read the path of a Kotlin folder from the source folders its Gradle build fixes when the package lines do not repeat the folders", () => {
  // given
  const base = {
    "ledger/build.gradle.kts": ['plugins { kotlin("jvm") }'],
    "ledger/src/main/kotlin/settlement/payout/PayoutRun.kt": kotlinClass("com.example.ledger", "PayoutRun"),
  };
  const change = { "ledger/src/main/kotlin/settlement/netting/NettingRun.kt": kotlinClass("com.example.ledger", "NettingRun") };

  // when
  const run = runOf(base, change);
  const text = moduleTextOf(run, "ledger/src/main/kotlin/settlement/netting");

  // then
  assert.equal(pathFromTheSourceRootOf(text), "settlement/netting");
});

test("should guess the source root of a Kotlin subproject from its sources when only the Gradle scripts of the root project stand above it", () => {
  // given
  const sourceRoots = new SourceRoots({
    sourcePaths: [
      "build.gradle.kts",
      "settings.gradle.kts",
      "ledger/src/main/kotlin/settlement/netting/NettingRun.kt",
      "ledger/src/main/kotlin/invoicing/InvoiceRun.kt",
    ],
    listFileNamesIn: folder => (folder === "" ? ["build.gradle.kts", "settings.gradle.kts"] : []),
  });

  // when
  const root = sourceRoots.findSourceRootOf("ledger/src/main/kotlin/settlement/netting");

  // then
  assert.equal(root, "ledger/src/main/kotlin");
});

test("should take the library folder beside a Mix project file as the source root", () => {
  // given
  const sourceRoots = new SourceRoots({
    sourcePaths: ["dog_walks/lib/dog_walks/booking/walk_booking.ex", "dog_walks/lib/dog_walks/billing/walk_invoice.ex"],
    listFileNamesIn: folder => (folder === "dog_walks" ? ["mix.exs"] : []),
  });

  // when
  const root = sourceRoots.findSourceRootOf("dog_walks/lib/dog_walks/booking");

  // then
  assert.equal(root, "dog_walks/lib");
});

test("should take the folder of a C# project file as the source root", () => {
  // given
  const sourceRoots = new SourceRoots({
    sourcePaths: ["Kennel.Desk/Boarding/BoardingDesk.cs", "Kennel.Desk/Boarding/Vaccinations/VaccinationCheck.cs"],
    listFileNamesIn: folder => (folder === "Kennel.Desk" ? ["Kennel.Desk.csproj"] : []),
  });

  // when
  const root = sourceRoots.findSourceRootOf("Kennel.Desk/Boarding/Vaccinations");

  // then
  assert.equal(root, "Kennel.Desk");
});

test("should take the source folder beside a Cargo manifest as the source root", () => {
  // given
  const sourceRoots = new SourceRoots({
    sourcePaths: ["fleet/src/main.rs", "fleet/src/routing/planner.rs"],
    listFileNamesIn: folder => (folder === "fleet" ? ["Cargo.toml"] : []),
  });

  // when
  const root = sourceRoots.findSourceRootOf("fleet/src/routing");

  // then
  assert.equal(root, "fleet/src");
});

test("should resolve a listing entry a judge names by its path from the source root to the repository path", () => {
  // given
  const run = runOf(COURIER_BASE, LABELS_CHANGE);
  const labelsCodeUnderReview = moduleCodeUnderReviewOf(run, LABELS);
  const sliceLines = new SliceLines(run.runFolder, run.written);
  const finding = { codeUnderReviewId: labelsCodeUnderReview.id, evidence: [{ file: "dispatch/labels/LabelPrinter.ts" }] };

  // when
  const checked = checkLines(finding, sliceLines, new CodeUnderReviewPlaces(run.runFolder, run.written.codeUnderReview));

  // then
  assert.equal(checked.dropped, false);
  assert.equal(checked.confirmedLines[0].file, `${LABELS}/LabelPrinter.ts`);
});

test("should resolve a reading line number of a listing entry to the repository path", () => {
  // given
  const run = runOf(COURIER_BASE, LABELS_CHANGE);
  const labelsCodeUnderReview = moduleCodeUnderReviewOf(run, LABELS);
  const codeUnderReviewLines = moduleTextOf(run, LABELS).split("\n");
  const codeUnderReviewLine = codeUnderReviewLines.findIndex(line => line.startsWith("dispatch/labels/LabelLayout.ts")) + 1;

  // when
  const place = new CodeUnderReviewPlaces(run.runFolder, run.written.codeUnderReview).findPlace(labelsCodeUnderReview.id, codeUnderReviewLine);

  // then
  assert.ok(place.file.startsWith(`${LABELS}/LabelLayout.ts`));
});

test("should keep the listed file a judge names when its line number lands on another listed file of the code under review", () => {
  // given
  const run = runOf(COURIER_BASE, LABELS_CHANGE);
  const labelsCodeUnderReview = moduleCodeUnderReviewOf(run, LABELS);
  const codeUnderReviewLines = moduleTextOf(run, LABELS).split("\n");
  const lineOfTheLayoutEntry = codeUnderReviewLines.findIndex(line => line.startsWith("dispatch/labels/LabelLayout.ts")) + 1;
  const sliceLines = new SliceLines(run.runFolder, run.written);
  const finding = { codeUnderReviewId: labelsCodeUnderReview.id, evidence: [{ file: `${LABELS}/LabelPrinter.ts`, lines: [lineOfTheLayoutEntry] }] };

  // when
  const checked = checkLines(finding, sliceLines, new CodeUnderReviewPlaces(run.runFolder, run.written.codeUnderReview));

  // then
  assert.equal(checked.dropped, false);
  assert.equal(checked.confirmedLines[0].file, `${LABELS}/LabelPrinter.ts`);
});
