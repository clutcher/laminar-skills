import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WalkedExtract } from "./scratch-change.mjs";
import { planTheReviewOfAPatch, planTheReviewOfTheRepository } from "./review-of-a-change-fixture.mjs";
import { listCodeUnderReview } from "./code-under-review-of-a-review.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { ShownLines } = await import(path.join(scripts, "review/findings/lines/ShownLines.mjs"));
const { JudgedCode } = await import(path.join(scripts, "review/findings/JudgedCode.mjs"));
const { listScreenFields } = await import(path.join(scripts, "review/judges/ScreenGates.mjs"));

const MAIN = "greenhouse/src/main/java/com/example/greenhouse";
const TESTS = "greenhouse/src/test/java/com/example/greenhouse";

const javaClass = (folder, name, body, head = `public class ${name} {`) => [
  `package com.example.greenhouse.${folder};`,
  "",
  head,
  ...body,
  "}",
];

const classCalling = (folder, name, fieldType, fieldName, calledMethod, ownMethod) => javaClass(folder, name, [
  "",
  `    private final ${fieldType} ${fieldName};`,
  "",
  `    public ${name}(${fieldType} ${fieldName}) {`,
  `        this.${fieldName} = ${fieldName};`,
  "    }",
  "",
  `    public String ${ownMethod}(String bedId) {`,
  `        return ${fieldName}.${calledMethod}(bedId);`,
  "    }",
]);

const testCalling = (folder, name, fieldType, calledMethod, testMethod) => javaClass(folder, name, [
  "",
  `    private final ${fieldType} subject = null;`,
  "",
  `    void ${testMethod}() {`,
  `        subject.${calledMethod}("north");`,
  "    }",
], `class ${name} {`);

const IRRIGATION_BASE = [
  "",
  "    public String waterBed(String bedId) {",
  "        return bedId;",
  "    }",
  "",
  "    public String lastRun() {",
  "        return \"never\";",
  "    }",
];

const IRRIGATION_CHANGED = [
  "",
  "    public String waterBed(String bedId) {",
  "        if (bedId.isEmpty()) {",
  "            return \"dry\";",
  "        }",
  "        return bedId;",
  "    }",
  "",
  "    public String lastRun() {",
  "        return \"never\";",
  "    }",
];

const IRRIGATION_HEAD = "public class IrrigationService implements WateringPort {";

const testNamingNoClass = (folder, name, testMethod, request) => javaClass(folder, name, [
  "",
  `    void ${testMethod}() {`,
  `        post("${request}");`,
  "    }",
], `class ${name} {`);

const BASE = {
  [`${MAIN}/app/IrrigationService.java`]: javaClass("app", "IrrigationService", IRRIGATION_BASE, IRRIGATION_HEAD),
  [`${MAIN}/app/WateringPort.java`]: javaClass("app", "WateringPort", ["    String waterBed(String bedId);"], "public interface WateringPort {"),
  [`${MAIN}/app/NightShift.java`]: classCalling("app", "NightShift", "WateringPort", "wateringPort", "waterBed", "runNight"),
  [`${MAIN}/web/ScheduleController.java`]: classCalling("web", "ScheduleController", "IrrigationService", "irrigationService", "waterBed", "schedule"),
  [`${MAIN}/web/ReportController.java`]: classCalling("web", "ReportController", "IrrigationService", "irrigationService", "lastRun", "report"),
  [`${MAIN}/graphql/GardenQueries.java`]: classCalling("graphql", "GardenQueries", "IrrigationService", "irrigationService", "waterBed", "bedWatering"),
  [`${MAIN}/web/DripFacade.java`]: classCalling("web", "DripFacade", "IrrigationService", "irrigationService", "waterBed", "drip"),
  [`${MAIN}/web/DripController.java`]: classCalling("web", "DripController", "DripFacade", "dripFacade", "drip", "start"),
  [`${MAIN}/planning/DripAudit.java`]: classCalling("planning", "DripAudit", "DripFacade", "dripFacade", "drip", "audit"),
  [`${TESTS}/planning/DripAuditTest.java`]: testCalling("planning", "DripAuditTest", "DripAudit", "audit", "shouldAuditTheDrip"),
  [`${TESTS}/web/DripControllerTest.java`]: testCalling("web", "DripControllerTest", "DripController", "start", "shouldStartTheDrip"),
  [`${MAIN}/planning/FrostGuard.java`]: classCalling("planning", "FrostGuard", "IrrigationService", "irrigationService", "waterBed", "guard"),
  [`${MAIN}/planning/ClimatePlan.java`]: classCalling("planning", "ClimatePlan", "FrostGuard", "frostGuard", "guard", "plan"),
  [`${MAIN}/planning/SeasonPlanner.java`]: classCalling("planning", "SeasonPlanner", "ClimatePlan", "climatePlan", "plan", "planSeason"),
  [`${MAIN}/planning/YearBook.java`]: classCalling("planning", "YearBook", "SeasonPlanner", "seasonPlanner", "planSeason", "compile"),
  [`${MAIN}/app/BedLedger.java`]: classCalling("app", "BedLedger", "IrrigationService", "irrigationService", "lastRun", "history"),
  [`${MAIN}/app/BedAudit.java`]: classCalling("app", "BedAudit", "IrrigationService", "irrigationService", "waterBed", "auditBed"),
  [`${MAIN}/app/Tap.java`]: classCalling("app", "Tap", "IrrigationService", "irrigationService", "waterBed", "open"),
  [`${MAIN}/client/IrrigationServiceClient.java`]: javaClass("client", "IrrigationServiceClient", ["", "    public String send(String bedId) {", "        return bedId;", "    }"]),
  [`${TESTS}/app/NightShiftTest.java`]: testCalling("app", "NightShiftTest", "NightShift", "runNight", "shouldWaterEveryBedAtNight"),
  [`${TESTS}/app/IrrigationServiceTest.java`]: testCalling("app", "IrrigationServiceTest", "IrrigationService", "waterBed", "shouldWaterTheNamedBed"),
  [`${TESTS}/app/WateringContractTest.java`]: javaClass("app", "WateringContractTest", [
    "",
    "    void shouldWaterTheNorthBedThroughTheContract() {",
    "        garden.waterBed(\"north\");",
    "    }",
  ], "class WateringContractTest {"),
  [`${TESTS}/app/WateringLogTest.java`]: testCalling("app", "WateringLogTest", "IrrigationService", "lastRun", "shouldReportTheLastRun"),
  [`${TESTS}/app/BedLedgerTest.java`]: testCalling("app", "BedLedgerTest", "BedLedger", "history", "shouldListTheBedHistory"),
  [`${TESTS}/app/IntegrationBedAuditTest.java`]: testNamingNoClass("app", "IntegrationBedAuditTest", "shouldAuditTheNorthBed", "/audit/north"),
  [`${TESTS}/app/BedAuditMessagesTestIT.java`]: testNamingNoClass("app", "BedAuditMessagesTestIT", "shouldSendTheAuditMessage", "/audit/messages"),
  [`${TESTS}/app/BedAuditIT.java`]: testNamingNoClass("app", "BedAuditIT", "shouldAuditTheSouthBed", "/audit/south"),
  [`${TESTS}/app/TapTest.java`]: testNamingNoClass("app", "TapTest", "shouldOpenTheTap", "/tap/open"),
  [`${TESTS}/client/IrrigationServiceClientTest.java`]: testCalling("client", "IrrigationServiceClientTest", "IrrigationServiceClient", "send", "shouldSendTheBedId"),
  [`${TESTS}/web/ScheduleControllerTest.java`]: testCalling("web", "ScheduleControllerTest", "ScheduleController", "schedule", "shouldScheduleTheNorthBed"),
  [`${TESTS}/web/ReportControllerTest.java`]: testCalling("web", "ReportControllerTest", "ReportController", "report", "shouldReportTheNorthBed"),
  [`${TESTS}/graphql/GardenGraphqlTest.java`]: javaClass("graphql", "GardenGraphqlTest", [
    "",
    "    void shouldWaterTheNorthBedThroughTheApi() {",
    "        post(\"{ bedWatering(bedId: \\\"north\\\") { status } }\");",
    "    }",
  ], "class GardenGraphqlTest {"),
  [`${TESTS}/it/GardenQueriesHttpTest.java`]: javaClass("it", "GardenQueriesHttpTest", [
    "",
    "    void shouldAnswerTheGardenQuery() {",
    "        post(\"{ garden { beds } }\");",
    "    }",
  ], "class GardenQueriesHttpTest {"),
  ["greenhouse-ui/src/vendor.min.js"]: ["var IrrigationService=1;"],
  ["greenhouse-ui/src/irrigation.test.ts"]: ["import { render } from \"./render\";", "", "test(\"shows the IrrigationService status\", () => {", "  render(\"IrrigationService\");", "});"],
  [`${MAIN}/app/NutrientService.java`]: javaClass("app", "NutrientService", [
    "",
    "    public String feed(",
    "            String bedId) {",
    "        return mixNutrients(bedId);",
    "    }",
    "",
    "    private String mixNutrients(String bedId) {",
    "        return bedId;",
    "    }",
  ]),
  [`${MAIN}/web/FeedController.java`]: classCalling("web", "FeedController", "NutrientService", "nutrientService", "feed", "feedBed"),
  [`${TESTS}/web/FeedControllerTest.java`]: testCalling("web", "FeedControllerTest", "FeedController", "feedBed", "shouldFeedTheNorthBed"),
  [`${TESTS}/planning/YearBookTest.java`]: testCalling("planning", "YearBookTest", "YearBook", "compile", "shouldCompileTheYear"),
  [`${MAIN}/app/MoistureMath.java`]: javaClass("app", "MoistureMath", ["", "    public static int moisture(int reading) {", "        return reading;", "    }"]),
  [`${MAIN}/app/SoilProbe.java`]: [
    "package com.example.greenhouse.app;",
    "",
    "import static com.example.greenhouse.app.MoistureMath.moisture;",
    "",
    "public class SoilProbe {",
    "",
    "    public int read(int raw) {",
    "        return moisture(raw);",
    "    }",
    "}",
  ],
  [`${TESTS}/app/SoilProbeTest.java`]: testCalling("app", "SoilProbeTest", "SoilProbe", "read", "shouldReadTheSoil"),
  [`${MAIN}/app/VentPolicy.java`]: javaClass("app", "VentPolicy", ["", "    default int openingFor(int heat) {", "        return heat;", "    }"], "public interface VentPolicy {"),
  [`${MAIN}/app/RoofVents.java`]: javaClass("app", "RoofVents", ["", "    public int open() {", "        return 1;", "    }"], "public class RoofVents implements VentPolicy {"),
  [`${TESTS}/app/RoofVentsTest.java`]: testCalling("app", "RoofVentsTest", "RoofVents", "open", "shouldOpenTheRoofVents"),
  ["garden/beds/bed_audit.py"]: ["class BedAudit:", "    def record(self, bed):", "        return bed", ""],
  ["garden/tests/bed_audit_test.py"]: ["def test_records_the_north_bed(client):", "    client.post(\"/audit/north\")", ""],
  ["garden-web/src/bedAudit.ts"]: ["export class BedAudit {", "  record(bed: string): string {", "    return bed;", "  }", "}"],
  ["garden-web/src/bed-audit.spec.ts"]: ["it(\"records the north bed\", () => {", "  post(\"/audit/north\");", "});"],
  [`${MAIN}/app/SeedDao.java`]: javaClass("app", "SeedDao", ["", "    public String seedsOf(String bedId) {", "        return bedId;", "    }"]),
  [`${MAIN}/app/SeedService.java`]: classCalling("app", "SeedService", "SeedDao", "seedDao", "seedsOf", "plantBed"),
  [`${MAIN}/app/SeedLedger.java`]: classCalling("app", "SeedLedger", "SeedDao", "seedDao", "seedsOf", "record"),
  [`${MAIN}/app/SeedStock.java`]: classCalling("app", "SeedStock", "SeedDao", "seedDao", "seedsOf", "count"),
  [`${MAIN}/app/SeedCatalog.java`]: classCalling("app", "SeedCatalog", "SeedService", "seedService", "plantBed", "browse"),
  [`${MAIN}/app/BedPlanner.java`]: classCalling("app", "BedPlanner", "SeedDao", "seedDao", "seedsOf", "planBed"),
  [`${TESTS}/seeds/BedPlannerTest.java`]: testCalling("seeds", "BedPlannerTest", "BedPlanner", "planBed", "shouldPlanTheNorthBed"),
  [`${MAIN}/web/ArchiveCropsController.java`]: classCalling("web", "ArchiveCropsController", "SeedDao", "seedDao", "seedsOf", "archive"),
  [`${MAIN}/in/graphql/batching/SeedBatcher.java`]: classCalling("in.graphql.batching", "SeedBatcher", "SeedService", "seedService", "plantBed", "plantAll"),
  [`${MAIN}/in/graphql/SeedGraphqlController.java`]: classCalling("in.graphql", "SeedGraphqlController", "SeedBatcher", "seedBatcher", "plantAll", "plant"),
  [`${TESTS}/seeds/SeedServiceTest.java`]: testCalling("seeds", "SeedServiceTest", "SeedService", "plantBed", "shouldPlantTheNorthBed"),
  [`${TESTS}/seeds/SeedLedgerTest.java`]: testCalling("seeds", "SeedLedgerTest", "SeedLedger", "record", "shouldRecordTheNorthBedSeeds"),
  [`${TESTS}/seeds/SeedStockTest.java`]: testCalling("seeds", "SeedStockTest", "SeedStock", "count", "shouldCountTheNorthBedSeeds"),
  [`${TESTS}/seeds/SeedCatalogTest.java`]: testCalling("seeds", "SeedCatalogTest", "SeedCatalog", "browse", "shouldBrowseTheNorthBedSeeds"),
  [`${TESTS}/seeds/ArchiveCropsControllerTest.java`]: testCalling("seeds", "ArchiveCropsControllerTest", "ArchiveCropsController", "archive", "shouldArchiveTheNorthBedCrops"),
  [`${TESTS}/seeds/SeedGraphqlControllerMessagesTest.java`]: testNamingNoClass("seeds", "SeedGraphqlControllerMessagesTest", "shouldPlantTheNorthBedThroughTheApi", "/graphql"),
};

const CHANGE = {
  [`${MAIN}/app/MoistureMath.java`]: javaClass("app", "MoistureMath", ["", "    public static int moisture(int reading) {", "        if (reading < 0) {", "            return 0;", "        }", "        return reading;", "    }"]),
  [`${MAIN}/app/VentPolicy.java`]: javaClass("app", "VentPolicy", ["", "    default int openingFor(int heat) {", "        if (heat > 30) {", "            return 100;", "        }", "        return heat;", "    }"], "public interface VentPolicy {"),
  [`${MAIN}/app/NutrientService.java`]: javaClass("app", "NutrientService", [
    "",
    "    public String feed(",
    "            String bedId) {",
    "        return mixNutrients(bedId);",
    "    }",
    "",
    "    private String mixNutrients(String bedId) {",
    "        return bedId + \"-mixed\";",
    "    }",
  ]),
  [`${MAIN}/app/IrrigationService.java`]: javaClass("app", "IrrigationService", IRRIGATION_CHANGED, IRRIGATION_HEAD),
  [`${TESTS}/app/WateringLogTest.java`]: javaClass("app", "WateringLogTest", [
    "",
    "    private final IrrigationService subject = null;",
    "",
    "    void shouldReportTheLastRun() {",
    "        subject.lastRun();",
    "    }",
    "",
    "    void shouldReportNeverBeforeTheFirstRun() {",
    "        subject.lastRun();",
    "    }",
  ], "class WateringLogTest {"),
  ["garden/beds/bed_audit.py"]: ["class BedAudit:", "    def record(self, bed):", "        if not bed:", "            return \"none\"", "        return bed", ""],
  ["garden-web/src/bedAudit.ts"]: ["export class BedAudit {", "  record(bed: string): string {", "    if (!bed) {", "      return \"none\";", "    }", "    return bed;", "  }", "}"],
  [`${MAIN}/app/SeedDao.java`]: javaClass("app", "SeedDao", ["", "    public String seedsOf(String bedId) {", "        if (bedId.isEmpty()) {", "            return \"none\";", "        }", "        return bedId;", "    }"]),
};

const TESTS_OF_A_BUSY_TYPE = 25;
const LINES_NAMING_A_BUSY_TYPE = 1005;

const BUSY_BASE = {
  [`${MAIN}/app/Thermostat.java`]: javaClass("app", "Thermostat", ["", "    public int target() {", "        return 20;", "    }"]),
  ["greenhouse/tools/src/main/java/com/example/greenhouse/app/ClimateNotes.java"]: javaClass("app", "ClimateNotes", Array.from({ length: LINES_NAMING_A_BUSY_TYPE }, (unused, index) => `    private final Thermostat thermostat${index + 1} = null;`)),
  ...Object.fromEntries(Array.from({ length: TESTS_OF_A_BUSY_TYPE }, (unused, index) => [
    `${TESTS}/rooms/Room${index + 1}Test.java`,
    testCalling("rooms", `Room${index + 1}Test`, "Thermostat", "target", `shouldHoldRoom${index + 1}AtTheTarget`),
  ])),
};

const BUSY_CHANGE = {
  [`${MAIN}/app/Thermostat.java`]: javaClass("app", "Thermostat", ["", "    public int target() {", "        return 21;", "    }"]),
};

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryOf = (base, change) => {
  const repository = createTemporaryFolder("laminar-test-reach-");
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

const runOf = repository => {
  const runFolder = createTemporaryFolder("laminar-test-reach-run-");
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const extracted = step.writeTo(runFolder, step.run());
  const review = planTheReviewOfTheRepository(repository);
  return { runFolder, extracted, review, codeUnderReview: listCodeUnderReview(review) };
};

const everyAbstractionOf = run => {
  const found = [];
  const visit = abstraction => { found.push(abstraction); for (const innerAbstraction of abstraction.innerAbstractions) visit(innerAbstraction); };
  for (const root of run.extracted.abstractions) visit(root);
  return found;
};

const boundaryAt = (run, displayName, pathEnding) => everyAbstractionOf(run)
  .find(abstraction => abstraction.displayName === displayName && abstraction.path.endsWith(pathEnding) && abstraction.reachingTests);

const boundaryOf = (run, displayName) => boundaryAt(run, displayName, "");

const testPlanOf = (run, displayName) => run.codeUnderReview
  .find(codeUnderReview => codeUnderReview.track === "TEST_PLAN" && codeUnderReview.boundaries.some(boundary => boundary.displayName === displayName));

// The message of a test plan and each list of it that stands in a file beside it, by the first line of that list.
const HEAD_BY_LIST_MAP = new Map([["-tests", "Reaching tests outside the change:"], ["-tests-in-change", "Tests in the change:"], ["-test-names", "Names from the "]]);

const findListFile = (testPlan, ending) => testPlan.filesBeside.find(text => text.startsWith(HEAD_BY_LIST_MAP.get(ending)));

const testPlanFileOf = (testPlan, ending = "") => (ending === "" ? testPlan.text : findListFile(testPlan, ending));

const inlineListOf = (text, head) => {
  const from = text.indexOf(`\n${head}\n`) + 1;
  return text.slice(from, text.indexOf("\n\n", from));
};

const fileNamesOf = rankedTests => rankedTests.map(reachingTest => path.posix.basename(reachingTest.path));

const greenhouse = repositoryOf(BASE, CHANGE);
const greenhouseRun = runOf(greenhouse);
const irrigation = boundaryOf(greenhouseRun, "IrrigationService");
const greenhousePlan = testPlanOf(greenhouseRun, "IrrigationService");
const irrigationLinks = irrigation.reachingTests.ranked;
const reachingTestNamed = fileName => irrigationLinks.find(reachingTest => path.posix.basename(reachingTest.path) === fileName);
const seedDao = boundaryOf(greenhouseRun, "SeedDao");
const seedTests = fileNamesOf(seedDao.reachingTests.ranked);

const busy = repositoryOf(BUSY_BASE, BUSY_CHANGE);
const busyRun = runOf(busy);
const thermostatPlan = testPlanOf(busyRun, "Thermostat");
const thermostat = boundaryOf(busyRun, "Thermostat");

test.after(() => {
  for (const folder of [greenhouse, greenhouseRun.runFolder, busy, busyRun.runFolder]) fs.rmSync(folder, { recursive: true, force: true });
});




test("should link a test whose holder names only the interface the changed class implements", () => {
  // given
  const nightShift = reachingTestNamed("NightShiftTest.java");

  // when
  const chain = nightShift.chain.join(" → ");

  // then
  assert.deepEqual(irrigation.reachingTests.supertypes, ["WateringPort"]);
  assert.equal(nightShift.kind, "SUPERTYPE");
  assert.equal(chain, "NightShiftTest → NightShift → WateringPort (a supertype of IrrigationService)");
});

test("should link a test by its file name where the class name has other words on both sides and no test by an IT ending alone", () => {
  // given
  const integration = reachingTestNamed("IntegrationBedAuditTest.java");
  const messages = reachingTestNamed("BedAuditMessagesTestIT.java");
  const itOnly = reachingTestNamed("BedAuditIT.java");

  // when
  const chains = [integration.chain.join(" → "), messages.chain.join(" → ")];

  // then
  assert.deepEqual(chains, ["IntegrationBedAuditTest → BedAudit → IrrigationService", "BedAuditMessagesTestIT → BedAudit → IrrigationService"]);
  assert.deepEqual([integration.kind, messages.kind], ["FILE_NAME", "FILE_NAME"]);
  assert.deepEqual([integration.exactFileName, messages.exactFileName], [false, false]);
  assert.equal(itOnly, undefined);
});

test("should link a snake case and a kebab case test file to the class of its own language by file name", () => {
  // given
  const python = boundaryAt(greenhouseRun, "BedAudit", ".py");
  const typescript = boundaryAt(greenhouseRun, "BedAudit", ".ts");

  // when
  const found = [python, typescript].map(boundaryAbstraction => boundaryAbstraction.reachingTests.ranked.map(reachingTest => `${reachingTest.kind} ${reachingTest.path}`));

  // then
  assert.deepEqual(found, [["FILE_NAME garden/tests/bed_audit_test.py"], ["FILE_NAME garden-web/src/bed-audit.spec.ts"]]);
});

test("should give a test file to the longest class name its file name holds", () => {
  // given
  const paths = irrigationLinks.map(reachingTest => reachingTest.path);

  // when
  const clientTest = paths.filter(given => given.endsWith("IrrigationServiceClientTest.java"));

  // then
  assert.deepEqual(clientTest, []);
});

test("should skip the link by file name for a class name shorter than the minimum and say so", () => {
  // given
  const stops = irrigation.reachingTests.stops;

  // when
  const tapTest = reachingTestNamed("TapTest.java");

  // then
  assert.equal(tapTest, undefined);
  assert.ok(stops.includes("names under 4 letters: `Tap`"));
});

test("should link no test by a changed method name alone", () => {
  // given
  const paths = fileNamesOf(irrigationLinks);

  // when
  const contractTest = paths.includes("WateringContractTest.java");

  // then
  assert.equal(contractTest, false);
});

test("should rank a changed test first, then an exact test file name above a name with other words", () => {
  // given
  const tests = fileNamesOf(irrigationLinks);

  // when
  const firstTwo = tests.slice(0, 2);

  // then
  assert.deepEqual(firstTwo, ["WateringLogTest.java", "IrrigationServiceTest.java"]);
  assert.ok(tests.indexOf("BedLedgerTest.java") < tests.indexOf("IntegrationBedAuditTest.java"));
  assert.equal(reachingTestNamed("YearBookTest.java").hops, 5);
  assert.equal(reachingTestNamed("IntegrationBedAuditTest.java").hops, 2);
});

test("should rank a test whose file name or chain shares a word with the changed class above a test that shares none", () => {
  // given
  const reachingTestOf = fileName => seedDao.reachingTests.ranked.find(reachingTest => reachingTest.path.endsWith(fileName));

  // when
  const order = ["SeedStockTest.java", "ArchiveCropsControllerTest.java", "SeedCatalogTest.java", "BedPlannerTest.java"].map(name => seedTests.indexOf(name));

  // then
  assert.deepEqual(seedTests.slice(1, 4), ["SeedLedgerTest.java", "SeedServiceTest.java", "SeedStockTest.java"]);
  assert.ok(order[0] < order[1]);
  assert.ok(order[2] < order[3]);
  assert.deepEqual([reachingTestOf("SeedCatalogTest.java").sharedStems, reachingTestOf("SeedCatalogTest.java").hops], [1, 3]);
  assert.deepEqual([reachingTestOf("BedPlannerTest.java").sharedStems, reachingTestOf("BedPlannerTest.java").hops], [0, 2]);
});

test("should start the list with the tests the change changed, then the best 3 tests, then the best 3 tests named for a controller or an integration, then every other test", () => {
  // given
  const tests = seedTests;

  // when
  const firstPage = tests.slice(0, 7);
  const afterTheFirstPage = tests.slice(7);

  // then
  assert.deepEqual(firstPage, [
    "WateringLogTest.java",
    "SeedLedgerTest.java",
    "SeedServiceTest.java",
    "SeedStockTest.java",
    "ArchiveCropsControllerTest.java",
    "SeedGraphqlControllerMessagesTest.java",
    "SeedCatalogTest.java",
  ]);
  assert.deepEqual(afterTheFirstPage, ["BedPlannerTest.java"]);
});

test("should walk on above a class in an in graphql folder and link the controller test above it", () => {
  // given
  const messages = seedDao.reachingTests.ranked.find(reachingTest => reachingTest.path.endsWith("SeedGraphqlControllerMessagesTest.java"));

  // when
  const chain = messages.chain.join(" → ");

  // then
  assert.equal(messages.kind, "FILE_NAME");
  assert.equal(chain, "SeedGraphqlControllerMessagesTest → SeedGraphqlController → SeedBatcher → SeedService → SeedDao");
});

test("should link no test by its folder alone and link a test by the file name of a class in a graphql folder", () => {
  // given
  const byFolderOnly = reachingTestNamed("GardenGraphqlTest.java");

  // when
  const byFileName = reachingTestNamed("GardenQueriesHttpTest.java");

  // then
  assert.equal(byFolderOnly, undefined);
  assert.equal(byFileName.kind, "FILE_NAME");
  assert.equal(byFileName.chain.join(" → "), "GardenQueriesHttpTest → GardenQueries → IrrigationService");
});

test("should walk on above a facade in a web folder and link the tests of the classes above it in 1 list", () => {
  // given
  const above = [reachingTestNamed("DripControllerTest.java"), reachingTestNamed("DripAuditTest.java")];

  // when
  const chains = above.map(reachingTest => reachingTest.chain.join(" → "));

  // then
  assert.deepEqual(chains, ["DripControllerTest → DripController → DripFacade → IrrigationService", "DripAuditTest → DripAudit → DripFacade → IrrigationService"]);
  assert.ok(irrigationLinks.every(reachingTest => !("group" in reachingTest)));
  assert.ok(!("entryBoundaries" in irrigation.reachingTests));
});

test("should walk up through a class that names the changed class only on a static import line", () => {
  // given
  const moisture = boundaryOf(greenhouseRun, "MoistureMath");

  // when
  const chains = moisture.reachingTests.ranked.filter(reachingTest => reachingTest.kind !== "ONLY_IN_THE_CHANGE").map(reachingTest => reachingTest.chain.join(" → "));

  // then
  assert.deepEqual(chains, ["SoilProbeTest → SoilProbe → MoistureMath"]);
});

test("should start the walk from the implementations of a changed interface as well", () => {
  // given
  const vents = boundaryOf(greenhouseRun, "VentPolicy");

  // when
  const roofVents = vents.reachingTests.ranked.find(reachingTest => reachingTest.path.endsWith("RoofVentsTest.java"));

  // then
  assert.deepEqual(vents.reachingTests.implementations, ["RoofVents"]);
  assert.equal(roofVents.kind, "IMPLEMENTATION");
  assert.equal(roofVents.chain.join(" → "), "RoofVentsTest → RoofVents (an implementation of VentPolicy)");
});

test("should walk a class whose only changed method is private by the class alone", () => {
  // given
  const nutrients = boundaryOf(greenhouseRun, "NutrientService");

  // when
  const feedController = nutrients.reachingTests.ranked.find(reachingTest => reachingTest.path.endsWith("FeedControllerTest.java"));

  // then
  assert.equal(feedController.chain.join(" → "), "FeedControllerTest → FeedController → NutrientService");
});

test("should link no test written in another language even where it names the changed class", () => {
  // given
  const paths = irrigationLinks.map(reachingTest => reachingTest.path);

  // when
  const otherLanguage = paths.filter(given => given.endsWith(".ts"));

  // then
  assert.deepEqual(otherLanguage, []);
});

test("should give the test plan judge the changed tests and their names inline and the walked tests in a file of pages, with what the list cannot see", () => {
  // given
  const text = testPlanFileOf(greenhousePlan);
  // when
  const list = testPlanFileOf(greenhousePlan, "-tests");
  const changed = text.slice(text.indexOf("Tests in the change:\n"));
  const names = text.slice(text.indexOf("Names from the change file:\n"));
  const pagingLine = text.split("\n").find(line => line.startsWith("Tests file: "));
  const changeLine = text.split("\n").find(line => line.startsWith("Change file: "));
  const walked = greenhousePlan.tests.filter(plannedTest => !plannedTest.changedInTheChange);

  // then
  assert.equal(changeLine, undefined);
  assert.equal(testPlanFileOf(greenhousePlan, "-tests-in-change"), undefined);
  assert.equal(pagingLine, `Tests file: a file beside this one · ${list.trimEnd().split("\n").length} lines · 1 page · ${walked.length} tests`);
  assert.ok(!text.includes("Mode: patch"));
  assert.ok(text.includes("Stops:\n- minified skipped: 1\n"));
  assert.ok(text.includes("\n- names under 4 letters: `Tap`"));
  assert.ok(list.startsWith("Reaching tests outside the change:\nW1. "));
  assert.ok(text.includes("Language family: jvm"));
  assert.ok(changed.includes("T1. greenhouse/src/test/java/com/example/greenhouse/app/WateringLogTest.java · by name · WateringLogTest → IrrigationService"));
  assert.ok(!list.includes("WateringLogTest.java"));
  assert.ok(list.includes("· by file name · IntegrationBedAuditTest → BedAudit → IrrigationService · steps: 2"));
  assert.ok(!list.includes("    - shouldReportNeverBeforeTheFirstRun"));
  assert.ok(names.includes("Names from the change file:\nT1. greenhouse/src/test/java/com/example/greenhouse/app/WateringLogTest.java"));
  assert.ok(names.includes("    - shouldReportNeverBeforeTheFirstRun"));
});

test("should read back a line of a listed test file for the test plan judge and no line of a test file the list does not hold", () => {
  // given
  const { given, judgeCalls } = greenhouseRun.review;
  const shownLines = new ShownLines(given);
  const listed = reachingTestNamed("ScheduleControllerTest.java").path;
  const readAt = judgeCall => shownLines.readTextShownToTheJudge(new JudgedCode(judgeCall.judgeCall, given), listed, 8);

  // when
  const read = readAt(greenhousePlan.judgeCall);
  const refused = readAt(judgeCalls.find(judgeCall => judgeCall.judgeType !== "judge-correctness-test-plan"));

  // then
  assert.equal(read, "subject.schedule(\"north\");");
  assert.equal(refused, "");
});

test("should list every test past the old cap of twenty and stop at no line limit for a busy name", () => {
  // given
  const reach = thermostat.reachingTests;

  // when
  const roomTests = reach.ranked.filter(reachingTest => /Room\d+Test\.java$/.test(reachingTest.path));

  // then
  assert.equal(roomTests.length, TESTS_OF_A_BUSY_TYPE);
  assert.ok(!reach.stops.some(stop => stop.startsWith("line limit")));
  assert.ok(!testPlanFileOf(thermostatPlan).includes("- line limit"));
});

const listScreenedIds = ({ review }) => review.listTextsOfTheScreenBatches().flatMap(text => JSON.parse(text).abstractions.map(screenAbstraction => screenAbstraction.abstractionId));

const listScreenFieldsOf = ({ review }, codeUnderReview) => codeUnderReview.checks.map(check => [check.id, listScreenFields(check.id, codeUnderReview.judgeCall.judgeCall, review.given)]);

test("should gate no check of the test plan, so the screen never closes it and never reads its application", () => {
  // given
  const screened = listScreenedIds(greenhouseRun);

  // when
  const gated = greenhouseRun.codeUnderReview.flatMap(codeUnderReview => listScreenFieldsOf(greenhouseRun, codeUnderReview))
    .filter(([checkId, fields]) => checkId.startsWith("CD") && fields.length > 0);

  // then
  assert.deepEqual(gated, []);
  assert.deepEqual(listScreenFieldsOf(greenhouseRun, greenhousePlan), [["CD4", []], ["CD5", []], ["CD6", []], ["CD7", []]]);
  assert.ok(!screened.includes(greenhousePlan.abstractionId));
});

test("should never screen a test class or a test method", () => {
  // given
  const screened = listScreenedIds(greenhouseRun);

  // when
  const onTests = greenhouseRun.codeUnderReview.filter(codeUnderReview => codeUnderReview.isTest);

  // then
  assert.ok(onTests.length > 0);
  assert.ok(onTests.every(testCodeUnderReview => listScreenFieldsOf(greenhouseRun, testCodeUnderReview).every(([, fields]) => fields.length === 0)));
  assert.ok(onTests.every(testCodeUnderReview => !screened.includes(testCodeUnderReview.abstractionId)));
});

const ORCHARD_MAIN = "orchard/src/main/java/com/example/orchard";
const ORCHARD_TESTS = "orchard/src/test/java/com/example/orchard";

const orchardClass = (folder, name, body, head = `public class ${name} {`) => [
  `package com.example.orchard.${folder};`,
  "",
  head,
  ...body,
  "}",
];

const HARVEST_SERVICE_BASE = ["", "    public String pickRow(String rowId) {", "        return rowId;", "    }"];

const HARVEST_SERVICE_CHANGED = [...HARVEST_SERVICE_BASE, "", "    public String skipRow(String rowId) {", "        if (rowId.isEmpty()) {", "            return \"unpicked\";", "        }", "        return \"skipped\";", "    }"];

const HARVEST_TEST_METHODS = Array.from({ length: 14 }, (unused, index) => [
  "",
  `    void shouldPickRow${index + 1}OfTheOrchard() {`,
  `        subject.pickRow("row-${index + 1}");`,
  "    }",
]).flat();

const ORCHARD_BASE = {
  [`${ORCHARD_MAIN}/app/HarvestService.java`]: orchardClass("app", "HarvestService", HARVEST_SERVICE_BASE),
  [`${ORCHARD_TESTS}/app/HarvestServiceTest.java`]: orchardClass("app", "HarvestServiceTest", ["", "    private final HarvestService subject = new HarvestService();", ...HARVEST_TEST_METHODS], "class HarvestServiceTest {"),
};

const ORCHARD_CHANGE = {
  [`${ORCHARD_MAIN}/app/HarvestService.java`]: orchardClass("app", "HarvestService", HARVEST_SERVICE_CHANGED),
  [`${ORCHARD_TESTS}/graphql/PickingGraphqlControllerMessagesTest.java`]: orchardClass("graphql", "PickingGraphqlControllerMessagesTest", [
    "",
    "    void shouldAnswerUnpickedForAnEmptyRow() {",
    "        post(\"{ pickRow(rowId: \\\"\\\") { status } }\");",
    "    }",
  ], "class PickingGraphqlControllerMessagesTest {"),
  ["orchard-ui/src/harvest.spec.ts"]: ["it(\"shows the picked row\", () => {", "  render(\"HarvestService\");", "});"],
};

const orchardRunOf = (extract, review) => {
  const runFolder = createTemporaryFolder("laminar-orchard-run-");
  const step = new WalkedExtract(extract);
  const extracted = step.writeTo(runFolder, step.run());
  return { runFolder, extracted, review, codeUnderReview: listCodeUnderReview(review) };
};

const orchard = repositoryOf(ORCHARD_BASE, ORCHARD_CHANGE);
const orchardRun = orchardRunOf(ChangeReader.createFromRevisions(orchard, "main...change", [], []), planTheReviewOfTheRepository(orchard));
const harvest = boundaryOf(orchardRun, "HarvestService");
const harvestPlan = testPlanOf(orchardRun, "HarvestService");
const harvestList = testPlanFileOf(harvestPlan, "-tests").trimEnd().split("\n");
const harvestText = testPlanFileOf(harvestPlan);
const harvestChangeList = inlineListOf(harvestText, "Tests in the change:").split("\n");
const harvestNameList = inlineListOf(harvestText, "Names from the change file:").split("\n");

const orchardPatch = path.join(os.tmpdir(), `laminar-orchard-${process.pid}.diff`);
fs.writeFileSync(orchardPatch, execFileSync("git", ["diff", "main...change"], { cwd: orchard, encoding: "utf8" }));
const orchardPatchRun = orchardRunOf(ChangeReader.createFromPatch(orchardPatch, null, []), planTheReviewOfAPatch(orchardPatch));
const harvestFromThePatch = boundaryOf(orchardPatchRun, "HarvestService");
const harvestPlanFromThePatch = testPlanOf(orchardPatchRun, "HarvestService");

test.after(() => {
  for (const folder of [orchard, orchardRun.runFolder, orchardPatchRun.runFolder, orchardPatch]) fs.rmSync(folder, { recursive: true, force: true });
});

test("should list first a test the change created even where the walk did not link it", () => {
  // given
  const rankedTests = harvest.reachingTests.ranked;

  // when
  const first = rankedTests[0];

  // then
  assert.deepEqual(fileNamesOf(rankedTests), ["PickingGraphqlControllerMessagesTest.java", "HarvestServiceTest.java"]);
  assert.equal(first.kind, "ONLY_IN_THE_CHANGE");
  assert.ok(harvestChangeList.includes(`T1. ${ORCHARD_TESTS}/graphql/PickingGraphqlControllerMessagesTest.java · no chain`));
});

test("should list no changed test of another language family at the top of the list", () => {
  // given
  const paths = harvest.reachingTests.ranked.map(reachingTest => reachingTest.path);

  // when
  const spec = paths.includes("orchard-ui/src/harvest.spec.ts");

  // then
  assert.equal(spec, false);
});

test("should write the ranked tests of a test plan call in a file paged from line 1 and its test method names of 1 page inline", () => {
  // given
  // when
  const namesLine = harvestText.split("\n").find(line => line.startsWith("Names file: "));

  // then
  assert.ok(harvestList.includes("Reaching tests outside the change:"));
  assert.ok(!harvestList.some(line => line.startsWith("    - ")));
  assert.equal(namesLine, undefined);
  assert.equal(testPlanFileOf(harvestPlan, "-test-names"), undefined);
  assert.ok(!harvestText.includes("part 2"));
  assert.deepEqual(harvestNameList.slice(0, 5), [
    "Names from the change file:",
    `T1. ${ORCHARD_TESTS}/graphql/PickingGraphqlControllerMessagesTest.java`,
    "    - shouldAnswerUnpickedForAnEmptyRow",
    "Names from the tests file:",
    `W1. ${ORCHARD_TESTS}/app/HarvestServiceTest.java`,
  ]);
});

test("should write the test method names for the test plan call and for no call of a test method", () => {
  // given
  const everyCodeUnderReview = orchardRun.codeUnderReview;

  // when
  const withNames = everyCodeUnderReview
    .filter(codeUnderReview => [codeUnderReview.text, ...codeUnderReview.filesBeside].some(text => text.includes("\nNames from the change file:\n")))
    .map(codeUnderReview => codeUnderReview.judgeType);

  // then
  assert.deepEqual(withNames, ["judge-correctness-test-plan"]);
  assert.ok(orchardRun.codeUnderReview.some(codeUnderReview => codeUnderReview.judgeType === "judge-correctness-simplicity-test-method"));
});

test("should list every test method name of a test file in the names file, with no cap", () => {
  // given
  const names = harvestNameList;

  // when
  const harvestNames = names.filter(line => /^    - shouldPickRow\d+OfTheOrchard$/.test(line));

  // then
  assert.equal(harvestNames.length, 14);
  assert.ok(!names.some(line => line.includes("more the file declares")));
});

test("should list first a test the patch created even where the walk did not link it, when only the patch was searched", () => {
  // given
  const rankedTests = harvestFromThePatch.reachingTests.ranked;

  // when
  const text = testPlanFileOf(harvestPlanFromThePatch);

  // then
  assert.equal(harvestFromThePatch.reachingTests.onlyThePatch, true);
  assert.equal(path.posix.basename(rankedTests[0].path), "PickingGraphqlControllerMessagesTest.java");
  assert.equal(rankedTests[0].kind, "ONLY_IN_THE_CHANGE");
  assert.deepEqual(rankedTests[0].methods, ["shouldAnswerUnpickedForAnEmptyRow"]);
  assert.ok(text.includes("Mode: patch") && text.includes("\nNames from the change file:\n"));
});

test("should write the test method names for the test plan call that holds a test when only the patch was searched", () => {
  // given
  const text = testPlanFileOf(harvestPlanFromThePatch);

  // when
  const names = inlineListOf(text, "Names from the change file:").includes("    - shouldAnswerUnpickedForAnEmptyRow");

  // then
  assert.ok(text.includes("Mode: patch"));
  assert.equal(names, true);
});

const MARKET_MAIN = "market/src/main/java/com/example/market";
const MARKET_TESTS = "market/src/test/java/com/example/market";

const marketClass = (folder, name, body, head = `public class ${name} {`) => [`package com.example.market.${folder};`, "", head, ...body, "}"];

const marketTest = (name, testMethod, body) => marketClass("app", name, ["", `    void ${testMethod}() {`, ...body, "    }"], `class ${name} {`);

const STALL_RENT_BASE = ["", "    public int rentFor(String stallId) {", "        return 40;", "    }"];

const STALL_RENT_CHANGED = ["", "    public int rentFor(String stallId) {", "        if (stallId.startsWith(\"corner\")) {", "            return 55;", "        }", "        return 40;", "    }"];

const MARKET_BASE = {
  [`${MARKET_MAIN}/app/StallRent.java`]: marketClass("app", "StallRent", STALL_RENT_BASE),
  [`${MARKET_TESTS}/app/StallRentTest.java`]: marketTest("StallRentTest", "shouldChargeTheStandardRent", ["        new StallRent().rentFor(\"row-3\");"]),
  [`${MARKET_TESTS}/app/InvoiceRunTest.java`]: marketTest("InvoiceRunTest", "shouldInvoiceEveryStall", ["        new StallRent().rentFor(\"row-1\");"]),
  [`${MARKET_TESTS}/app/BarnInventoryTest.java`]: marketTest("BarnInventoryTest", "shouldCountTheCrates", ["        count(\"crates\");"]),
  [`${MARKET_TESTS}/app/StallScheduleTest.java`]: marketTest("StallScheduleTest", "shouldOpenAtSix", ["        open(\"six\");"]),
};

const MARKET_CHANGE = {
  [`${MARKET_MAIN}/app/StallRent.java`]: marketClass("app", "StallRent", STALL_RENT_CHANGED),
  [`${MARKET_TESTS}/app/StallRentTest.java`]: marketTest("StallRentTest", "shouldChargeTheCornerRent", ["        new StallRent().rentFor(\"corner-1\");"]),
  [`${MARKET_TESTS}/app/BarnInventoryTest.java`]: marketTest("BarnInventoryTest", "shouldCountTheEmptyCrates", ["        count(\"empty crates\");"]),
  [`${MARKET_TESTS}/app/StallScheduleTest.java`]: marketTest("StallScheduleTest", "shouldOpenAtSeven", ["        open(\"seven\");"]),
};

const market = repositoryOf(MARKET_BASE, MARKET_CHANGE);
const marketRun = runOf(market);
const stallRentPlan = testPlanOf(marketRun, "StallRent");

test.after(() => {
  for (const folder of [market, marketRun.runFolder]) fs.rmSync(folder, { recursive: true, force: true });
});

test("should order the changed tests by the word stems their file names share with the changed class, strongest first", () => {
  // given
  const changeFile = inlineListOf(testPlanFileOf(stallRentPlan), "Tests in the change:").split("\n");

  // when
  const order = changeFile.slice(1).map(line => line.split(" · ")[0]);

  // then
  assert.deepEqual(order, [
    `T1. ${MARKET_TESTS}/app/StallRentTest.java`,
    `T2. ${MARKET_TESTS}/app/StallScheduleTest.java`,
    `T3. ${MARKET_TESTS}/app/BarnInventoryTest.java`,
  ]);
  assert.ok(changeFile[2].endsWith("no chain · stems: 1"));
});

test("should keep every changed test out of the walked tests file, even a changed test the walk linked", () => {
  // given
  const walkFile = testPlanFileOf(stallRentPlan, "-tests");

  // when
  const walked = walkFile.split("\n").filter(line => /^W\d+\. /.test(line)).map(line => line.split(" · ")[0]);

  // then
  assert.deepEqual(walked, [`W1. ${MARKET_TESTS}/app/InvoiceRunTest.java`]);
});

test("should number the test names by the file each test comes from", () => {
  // given
  const names = inlineListOf(testPlanFileOf(stallRentPlan), "Names from the change file:").split("\n");

  // when
  const heads = names.filter(line => !line.startsWith("    - "));

  // then
  assert.deepEqual(heads, [
    "Names from the change file:",
    `T1. ${MARKET_TESTS}/app/StallRentTest.java`,
    `T2. ${MARKET_TESTS}/app/StallScheduleTest.java`,
    `T3. ${MARKET_TESTS}/app/BarnInventoryTest.java`,
    "Names from the tests file:",
    `W1. ${MARKET_TESTS}/app/InvoiceRunTest.java`,
  ]);
});
