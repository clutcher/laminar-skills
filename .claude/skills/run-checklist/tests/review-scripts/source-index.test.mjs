import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WalkedExtract } from "./scratch-change.mjs";
import { planTheReviewOfTheRepository } from "./review-of-a-change-fixture.mjs";
import { listCodeUnderReview } from "./code-under-review-of-a-review.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { createEnrichmentsOfTheRun } = await import(path.join(scripts, "review/prepare/abstractions/EnrichmentsOfTheRun.mjs"));
const { ContextAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/ContextAbstractions.mjs"));
const { DeclaredAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/DeclaredAbstractions.mjs"));
const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { FamilyFiles } = await import(path.join(scripts, "code/inputs/repository/index/FamilyFiles.mjs"));
const { readDeclarations } = await import(path.join(scripts, "code/extract/walk/SourceWalk.mjs"));
const { SourceText } = await import(path.join(scripts, "code/inputs/source/SourceText.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));
const { CachedSourceIndex } = await import(path.join(scripts, "code/inputs/repository/index/CachedSourceIndex.mjs"));
const { IndexCache, findTreeKeyWithLocalChanges } = await import(path.join(scripts, "code/inputs/repository/index/IndexCache.mjs"));

const MAIN = "bikes/src/main/java/com/example/bikes";
const TESTS = "bikes/src/test/java/com/example/bikes";

const DOCK_TEXT = {
  "bikes/Dock.java": ["class Dock {", "  DockStation station;", "  Dock next;", "}"].join("\n"),
  "bikes/Rack.java": ["class Rack {", "  Dock first; Dock second;", "  String $Dock = \"late-fee\";", "  String code = \"xlate-fees\";", "  String arrow = \"-->\";", "}"].join("\n"),
  "bikes/vendor.min.js": "var Dock=1;",
  "bikes/Generated.java": `class Generated { String codes = "${"Dock ".repeat(250)}"; }`,
};

const dockIndex = () => FamilyFiles.buildFamilyFiles("jvm", Object.keys(DOCK_TEXT), given => DOCK_TEXT[given]);

test("should skip a minified file by its name or by a line past the limit and count it", () => {
  // given
  const index = dockIndex();

  // when
  const read = index.files.map(file => file.path);

  // then
  assert.deepEqual(read, ["bikes/Dock.java", "bikes/Rack.java"]);
  assert.equal(index.minified, 2);
});

const RETURN_DESK = "bikes/src/main/java/com/example/bikes/returns/ReturnDesk.java";

const RETURN_DESK_TEXT = [
  "package com.example.bikes.returns;",
  "",
  "import java.util.function.BiFunction;",
  "",
  "/**",
  " * Standalone class that settles the late fee of a returned bike.",
  " */",
  "public class ReturnDesk {",
  "",
  "    // the fee function reads the minutes past the rental window",
  "    public int lateFeeInCents(int minutesLate) {",
  "        return minutesLate * 5;",
  "    }",
  "}",
].join("\n");

test("should walk only the declared class and method of a file whose comments and imports name the words class and function", () => {
  // given
  const source = SourceText.createForFile(RETURN_DESK, RETURN_DESK_TEXT.split("\n"), findDriver(RETURN_DESK));

  // when
  const declared = readDeclarations(source).map(declaration => `${declaration.line} ${declaration.scale} ${declaration.name}`);

  // then
  assert.deepEqual(declared, ["8 CLASS ReturnDesk", "11 METHOD lateFeeInCents"]);
});

const javaClass = (folder, name, body, head = `public class ${name} {`) => [`package com.example.bikes.${folder};`, "", head, ...body, "}"];

const STATION_BASE = javaClass("app", "DockStation", ["", "    public int freeSlots(int bikes) {", "        return 10 - bikes;", "    }"]);
const STATION_CHANGED = javaClass("app", "DockStation", ["", "    public int freeSlots(int bikes) {", "        if (bikes > 10) {", "            return 0;", "        }", "        return 10 - bikes;", "    }"]);

const classWithAFieldOf = (name, typeName) => javaClass("app", name, ["", `    private final ${typeName} ${typeName.toLowerCase()} = null;`, "", "    public int count() {", `        return ${typeName.toLowerCase()}.hashCode();`, "    }"]);

const testOf = (name, typeName) => javaClass("app", name, ["", `    private final ${typeName} subject = null;`, "", "    void shouldCountTheFreeSlots() {", "        subject.hashCode();", "    }"], `class ${name} {`);

const BASE = {
  [`${MAIN}/app/DockStation.java`]: STATION_BASE,
  [`${MAIN}/app/RentalDesk.java`]: classWithAFieldOf("RentalDesk", "DockStation"),
  [`${TESTS}/app/DockStationTest.java`]: testOf("DockStationTest", "DockStation"),
  [`${TESTS}/app/RentalDeskTest.java`]: testOf("RentalDeskTest", "RentalDesk"),
};

const CHANGE = { [`${MAIN}/app/DockStation.java`]: STATION_CHANGED };

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryOf = (base, change) => {
  const repository = createTemporaryFolder("laminar-source-index-");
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

const temporaryFolder = prefix => createTemporaryFolder(prefix);

// The walk takes its time limit and its cache folder from its caller, and the planned review takes neither, so the review reads what such a walk prepared.
const runOf = (repository, options) => {
  const runFolder = temporaryFolder("laminar-source-index-run-");
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []), options);
  step.run();
  const review = planTheReviewOfTheRepository(repository);
  const { abstractions } = review.built.abstractionsFile;
  const contextAbstractions = new ContextAbstractions({ abstractionsOfTheRun: new DeclaredAbstractions(abstractions) });
  review.given.enrichments = createEnrichmentsOfTheRun({ walked: step.writeTo(runFolder), abstractions, contextAbstractions, runFacts: review.runFacts });
  return { runFolder, review };
};

const stationTestPlanOf = run => listCodeUnderReview(run.review)
  .find(codeUnderReview => codeUnderReview.track === "TEST_PLAN" && codeUnderReview.boundaries.some(boundary => boundary.displayName === "DockStation"));

const testFilesOf = testPlan => testPlan.tests.map(plannedTest => path.posix.basename(plannedTest.path));

const stations = repositoryOf(BASE, CHANGE);
const cacheFolder = temporaryFolder("laminar-source-index-cache-");
const leftovers = [stations, cacheFolder];

test.after(() => {
  for (const folder of leftovers) fs.rmSync(folder, { recursive: true, force: true });
});

test("should keep the same cache key for the same commit and change it when a tracked file changes in the working tree", () => {
  // given
  const committed = findTreeKeyWithLocalChanges(stations);
  const station = path.join(stations, MAIN, "app/DockStation.java");
  const original = fs.readFileSync(station, "utf8");

  // when
  fs.writeFileSync(station, original.replace("return 0;", "return -1;"));
  const edited = findTreeKeyWithLocalChanges(stations);
  fs.writeFileSync(station, original);
  const restored = findTreeKeyWithLocalChanges(stations);

  // then
  assert.match(committed, /^[0-9a-f]{64}$/);
  assert.notEqual(edited, committed);
  assert.equal(restored, committed);
});

test("should keep the same cache key when a tracked file is written again with the same text at a later time", () => {
  // given
  const committed = findTreeKeyWithLocalChanges(stations);
  const station = path.join(stations, MAIN, "app/DockStation.java");
  const later = new Date(Date.now() + 60000);

  // when
  fs.writeFileSync(station, fs.readFileSync(station, "utf8"));
  fs.utimesSync(station, later, later);
  const touched = findTreeKeyWithLocalChanges(stations);

  // then
  assert.equal(touched, committed);
});

test("should key the saved index by the language family as well as by the commit", () => {
  // given
  const cache = new IndexCache(stations, cacheFolder);

  // when
  const keys = [cache.computeKey("jvm", ["a.java"]), cache.computeKey("javascript", ["a.java"])];

  // then
  assert.notEqual(keys[0], keys[1]);
});

test("should build the index once, save it outside the repository, and read it back on the next extract of the same commit", () => {
  // given
  const folder = temporaryFolder("laminar-source-index-cache-");
  leftovers.push(folder);

  // when
  const first = new CachedSourceIndex(stations, { cacheFolder: folder });
  const firstIndex = first.readSourceIndex();
  const second = new CachedSourceIndex(stations, { cacheFolder: folder });
  const secondIndex = second.readSourceIndex();

  // then
  assert.deepEqual([first.readIndexUse().built, first.readIndexUse().read], [["jvm"], []]);
  assert.deepEqual([second.readIndexUse().built, second.readIndexUse().read], [[], ["jvm"]]);
  assert.deepEqual(secondIndex.readListedFiles(), firstIndex.readListedFiles());
  assert.deepEqual(secondIndex.readListedFiles().map(given => secondIndex.readFileLines(given)), firstIndex.readListedFiles().map(given => firstIndex.readFileLines(given)));
  assert.equal(fs.readdirSync(folder).filter(name => name.endsWith(".index")).length, 1);
});

test("should build the index again without an error where the saved index cannot be read or the cache cannot be written", () => {
  // given
  const folder = temporaryFolder("laminar-source-index-cache-");
  const blocked = path.join(folder, "a file where the folder should be");
  leftovers.push(folder);
  new CachedSourceIndex(stations, { cacheFolder: folder }).readSourceIndex();
  for (const name of fs.readdirSync(folder)) fs.writeFileSync(path.join(folder, name), "not an index");
  fs.writeFileSync(blocked, "");

  // when
  const afterDamage = new CachedSourceIndex(stations, { cacheFolder: folder });
  const afterDamageIndex = afterDamage.readSourceIndex();
  const unwritable = new CachedSourceIndex(stations, { cacheFolder: blocked });
  const unwritableIndex = unwritable.readSourceIndex();

  // then
  assert.deepEqual([afterDamage.readIndexUse().built, afterDamage.readIndexUse().read], [["jvm"], []]);
  assert.deepEqual(unwritable.readIndexUse().built, ["jvm"]);
  assert.deepEqual(unwritableIndex.readListedFiles(), afterDamageIndex.readListedFiles());
});

test("should walk until no new holder is left and say nothing about the time limit when the walks stay inside it", () => {
  // given
  const run = runOf(stations, { indexCacheFolder: cacheFolder });

  // when
  const testPlan = stationTestPlanOf(run);

  // then
  assert.deepEqual(testFilesOf(testPlan), ["DockStationTest.java", "RentalDeskTest.java"]);
  assert.ok(!testPlan.stops.some(stop => stop.includes("time limit")));
  leftovers.push(run.runFolder);
});

test("should keep every test the walk linked before the time limit stopped it and say where it stopped", () => {
  // given
  const run = runOf(stations, { indexCacheFolder: cacheFolder, reachBudgetMs: 0 });
  leftovers.push(run.runFolder);

  // when
  const testPlan = stationTestPlanOf(run);
  const { text } = testPlan;

  // then
  assert.deepEqual(testFilesOf(testPlan), ["DockStationTest.java"]);
  assert.ok(text.includes("Tests file: "));
  assert.ok(text.includes("Stops:\n- time limit: 0 s · step: 1 · not searched: 1 class, `RentalDesk`"));
});
