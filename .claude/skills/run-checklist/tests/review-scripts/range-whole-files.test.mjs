import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { WalkedExtract, scripts } from "./scratch-change.mjs";
import { planTheReviewOfTheRepository } from "./review-of-a-change-fixture.mjs";
import { listCodeUnderReview, readCostPlanOfTheReview } from "./code-under-review-of-a-review.mjs";

const { formatCostPlanLine } = await import(path.join(scripts, "review/judges/cost/CostPlan.mjs"));

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { RelationSeeds } = await import(path.join(scripts, "review/prepare/abstractions/walks/RelationSeeds.mjs"));
const { createScope, formatScopeLine } = await import(path.join(scripts, "review/render/sections/ScopeLine.mjs"));

const TICKETING = "ticketing/src/main/java/org/harbour/ticketing";
const FARE_CALCULATOR_JAVA = `${TICKETING}/fares/FareCalculator.java`;
const FARE_PRICING_JAVA = `${TICKETING}/fares/FarePricing.java`;
const FARE_TABLE_JAVA = `${TICKETING}/fares/FareTable.java`;
const MOVED_FARE_TABLE_JAVA = `${TICKETING}/rates/FareTable.java`;
const SEASON_PASS_JAVA = `${TICKETING}/booking/SeasonPass.java`;
const BOOKING_DESK_JAVA = `${TICKETING}/booking/BookingDesk.java`;
const CREW_ROTA_JAVA = `${TICKETING}/crew/CrewRota.java`;

const fareTable = packageName => [
  `package ${packageName};`,
  "",
  "public class FareTable {",
  "",
  "    public int findCentsPerCrossing(int zone) {",
  "        return zone > 2 ? 900 : 450;",
  "    }",
  "",
  "    public int findChildDiscountInCents() {",
  "        return 200;",
  "    }",
  "}",
];

const fareCalculator = (name, fareTableImport) => [
  `package org.harbour.ticketing.fares;`,
  "",
  ...(fareTableImport ? [fareTableImport, ""] : []),
  `public class ${name} {`,
  "",
  "    private final FareTable fares = new FareTable();",
  "",
  "    public int calculateFareInCents(int zone, boolean child) {",
  "        int fare = fares.findCentsPerCrossing(zone);",
  "        return child ? fare - fares.findChildDiscountInCents() : fare;",
  "    }",
  "}",
];

const seasonPass = fareTableImport => [
  "package org.harbour.ticketing.booking;",
  "",
  fareTableImport,
  "",
  "public class SeasonPass {",
  "",
  "    private final FareTable fares = new FareTable();",
  "",
  "    public int priceSeasonPassInCents(int zone, int crossings) {",
  "        return fares.findCentsPerCrossing(zone) * crossings / 2;",
  "    }",
  "}",
];

const bookingDesk = (calculatorName, extraLine) => [
  "package org.harbour.ticketing.booking;",
  "",
  `import org.harbour.ticketing.fares.${calculatorName};`,
  "",
  "public class BookingDesk {",
  "",
  `    private final ${calculatorName} fareCalculator = new ${calculatorName}();`,
  "",
  "    public int quoteCrossingInCents(int zone, boolean child) {",
  ...(extraLine ? [extraLine] : []),
  "        return fareCalculator.calculateFareInCents(zone, child);",
  "    }",
  "}",
];

const crewRota = [
  "package org.harbour.ticketing.crew;",
  "",
  "public class CrewRota {",
  "",
  "    public int countCrewOnBoard(int crossings) {",
  "        return crossings * 3;",
  "    }",
  "}",
];

const BASE = {
  [FARE_CALCULATOR_JAVA]: fareCalculator("FareCalculator", null),
  [FARE_TABLE_JAVA]: fareTable("org.harbour.ticketing.fares"),
  [SEASON_PASS_JAVA]: seasonPass("import org.harbour.ticketing.fares.FareTable;"),
  [BOOKING_DESK_JAVA]: bookingDesk("FareCalculator", null),
  [CREW_ROTA_JAVA]: crewRota,
};

const EARLIER = { [BOOKING_DESK_JAVA]: bookingDesk("FareCalculator", "        zone = Math.max(zone, 1);") };

const HEAD_AFTER_THE_MOVES = {
  [FARE_PRICING_JAVA]: fareCalculator("FarePricing", "import org.harbour.ticketing.rates.FareTable;"),
  [MOVED_FARE_TABLE_JAVA]: fareTable("org.harbour.ticketing.rates"),
  [SEASON_PASS_JAVA]: seasonPass("import org.harbour.ticketing.rates.FareTable;"),
  [BOOKING_DESK_JAVA]: bookingDesk("FarePricing", "        zone = Math.max(zone, 1);"),
};

const MOVES = { [FARE_CALCULATOR_JAVA]: FARE_PRICING_JAVA, [FARE_TABLE_JAVA]: MOVED_FARE_TABLE_JAVA };

const REACH = [FARE_CALCULATOR_JAVA, FARE_PRICING_JAVA, FARE_TABLE_JAVA, MOVED_FARE_TABLE_JAVA, SEASON_PASS_JAVA, BOOKING_DESK_JAVA, `${TICKETING}/crew`];

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

// 3 commits on 3 branches: base, earlier (base and 1 edit) and head (earlier and 1 move round).
const createTheRepositoryOfAMoveRound = () => {
  const repository = createTemporaryFolder("laminar-range-whole-files-test-");
  const git = (...args) => execFileSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args], { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=base");
  writeAll(repository, BASE);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "earlier");
  writeAll(repository, EARLIER);
  git("commit", "--quiet", "-am", "the earlier round");
  git("checkout", "--quiet", "-b", "head");
  for (const [from, to] of Object.entries(MOVES)) {
    fs.mkdirSync(path.join(repository, path.dirname(to)), { recursive: true });
    git("mv", from, to);
  }
  writeAll(repository, HEAD_AFTER_THE_MOVES);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the move round");
  return repository;
};

const REPOSITORY = createTheRepositoryOfAMoveRound();

const extractTheRound = (wholeFilePaths = []) => {
  const change = ChangeReader.createFromRevisions(REPOSITORY, "earlier..head", REACH, []);
  const kindChange = ChangeReader.createFromRevisions(REPOSITORY, "base..head", REACH, []);
  const step = new WalkedExtract(change, { kindBase: "base", kindChange, wholeFilePaths });
  const tree = step.run();
  const folder = createTemporaryFolder("laminar-range-whole-files-run-");
  const written = step.writeTo(folder, tree);
  return { step, written, wholeFilePaths, codeGraph: JSON.parse(fs.readFileSync(path.join(folder, "code-graph.json"), "utf8")) };
};

const listEveryAbstraction = abstractions => abstractions.flatMap(abstraction => [abstraction, ...listEveryAbstraction(abstraction.innerAbstractions || [])]);

const findTheClassOf = ({ written }, filePath) => listEveryAbstraction(written.abstractions).find(abstraction => abstraction.scale === "CLASS" && abstraction.path === filePath);

const findTheModuleOf = ({ written }, folder) => listEveryAbstraction(written.abstractions).find(abstraction => abstraction.scale === "MODULE" && abstraction.path === folder);

const listTheMembersOf = ({ written }, filePath) => listEveryAbstraction(written.abstractions)
  .filter(abstraction => abstraction.path === filePath && (abstraction.scale === "METHOD" || abstraction.scale === "VARIABLE"));

// The review of the same range, planned with the files that the round was extracted with.
const planTheRound = ({ wholeFilePaths }) => planTheReviewOfTheRepository(REPOSITORY, { source: { revisions: "earlier..head", files: REACH, kindBase: "base", ...(wholeFilePaths.length ? { wholeFiles: wholeFilePaths } : {}) } });

const prepareTheRound = round => ({ codeUnderReview: listCodeUnderReview(planTheRound(round)) });

const listTheTracksOf = (prepared, filePath, scale) => prepared.codeUnderReview
  .filter(codeUnderReview => codeUnderReview.path === filePath && codeUnderReview.scale === scale)
  .map(codeUnderReview => codeUnderReview.track);

const WHOLE_FILES = [FARE_CALCULATOR_JAVA, FARE_PRICING_JAVA, MOVED_FARE_TABLE_JAVA, SEASON_PASS_JAVA, BOOKING_DESK_JAVA, `${TICKETING}/crew`];

const PLAIN_RANGE = extractTheRound();

const WHOLE_RANGE = extractTheRound(WHOLE_FILES);

test("should judge a file renamed to another stem at every scale when --whole-files names it", () => {
  // when
  const renamedClass = findTheClassOf(WHOLE_RANGE, FARE_PRICING_JAVA);
  const prepared = prepareTheRound(WHOLE_RANGE);

  // then
  assert.equal(renamedClass.changeKind, "CREATED");
  assert.equal(renamedClass.judgedWhole, true);
  assert.ok(listTheMembersOf(WHOLE_RANGE, FARE_PRICING_JAVA).some(member => member.displayName === "FarePricing#calculateFareInCents"));
  assert.ok(prepared.codeUnderReview.some(codeUnderReview => codeUnderReview.displayName === "FarePricing#calculateFareInCents"));
  assert.deepEqual(WHOLE_RANGE.codeGraph.extractedReview.wholeFiles.renamed, [FARE_PRICING_JAVA]);
});

test("should judge a renamed file only by its name when --whole-files does not name it", () => {
  // when
  const renamedClass = findTheClassOf(PLAIN_RANGE, FARE_PRICING_JAVA);

  // then
  assert.equal(renamedClass.changeKind, "RENAMED");
  assert.deepEqual(listTheMembersOf(PLAIN_RANGE, FARE_PRICING_JAVA), []);
});

test("should judge a file moved with the same stem at module and class scale on every track and give its unchanged methods no item", () => {
  // when
  const movedClass = findTheClassOf(WHOLE_RANGE, MOVED_FARE_TABLE_JAVA);
  const prepared = prepareTheRound(WHOLE_RANGE);

  // then
  assert.equal(movedClass.changeKind, "MOVED");
  assert.equal(movedClass.judgedWhole, true);
  assert.deepEqual(listTheMembersOf(WHOLE_RANGE, MOVED_FARE_TABLE_JAVA), []);
  assert.deepEqual(listTheTracksOf(prepared, MOVED_FARE_TABLE_JAVA, "CLASS").sort(), ["PERFORMANCE", "PREVENTION", "SIMPLICITY", "SIMPLICITY"]);
  assert.ok(listTheTracksOf(prepared, `${TICKETING}/rates`, "MODULE").length > 0);
});

test("should give an importer changed only by an import line its class and module items and relation seeds but no method or variable item", () => {
  // when
  const importerClass = findTheClassOf(WHOLE_RANGE, SEASON_PASS_JAVA);
  const seeds = new RelationSeeds(WHOLE_RANGE.step.walks.codeGraph, WHOLE_RANGE.step.walks.tree.listEveryAbstraction()).listSeeds();
  const prepared = prepareTheRound(WHOLE_RANGE);

  // then
  assert.equal(findTheClassOf(PLAIN_RANGE, SEASON_PASS_JAVA), undefined);
  assert.equal(importerClass.judgedWhole, true);
  assert.equal(findTheModuleOf(WHOLE_RANGE, `${TICKETING}/booking`).judgedWhole, true);
  assert.deepEqual(listTheMembersOf(WHOLE_RANGE, SEASON_PASS_JAVA), []);
  assert.deepEqual(seeds.filter(seed => seed.path === SEASON_PASS_JAVA).map(seed => [seed.id, seed.displayName]), [[importerClass.id, "SeasonPass#priceSeasonPassInCents"]]);
  assert.ok(!prepared.codeUnderReview.some(codeUnderReview => codeUnderReview.path === SEASON_PASS_JAVA && ["METHOD", "VARIABLE"].includes(codeUnderReview.scale) && codeUnderReview.track !== "DESIGN"));
});

test("should plan a design relation started from the unchanged methods of named files under the ids of their classes", () => {
  // given
  const movedClass = findTheClassOf(WHOLE_RANGE, MOVED_FARE_TABLE_JAVA);
  const importerClass = findTheClassOf(WHOLE_RANGE, BOOKING_DESK_JAVA);

  // when
  const review = planTheRound(WHOLE_RANGE);
  const designItems = listCodeUnderReview(review).filter(codeUnderReview => codeUnderReview.track === "DESIGN");
  // A method that is shown as context only stands under the id of its class.
  const listClassIds = designItem => review.abstractionsFile.listAbstractionsAndDecisionsOfTheIds(designItem.abstractionIds).map(abstraction => abstraction.enclosingAbstractionId);

  // then
  assert.ok(designItems.some(designItem => listClassIds(designItem).includes(movedClass.id) && listClassIds(designItem).includes(importerClass.id)));
  assert.ok(!prepareTheRound(PLAIN_RANGE).codeUnderReview.some(codeUnderReview => codeUnderReview.track === "DESIGN"));
  assert.deepEqual(listTheMembersOf(WHOLE_RANGE, MOVED_FARE_TABLE_JAVA), []);
});

test("should keep the method item of a method the range changed in a named file", () => {
  // when
  const members = listTheMembersOf(WHOLE_RANGE, BOOKING_DESK_JAVA).map(member => member.displayName);

  // then
  assert.deepEqual(members, listTheMembersOf(PLAIN_RANGE, BOOKING_DESK_JAVA).map(member => member.displayName));
});

test("should give a named folder its module item on every track when the range changed no file of it", () => {
  // when
  const module = findTheModuleOf(WHOLE_RANGE, `${TICKETING}/crew`);

  // then
  assert.equal(findTheModuleOf(PLAIN_RANGE, `${TICKETING}/crew`), undefined);
  assert.equal(module.judgedWhole, true);
  assert.ok(listTheTracksOf(prepareTheRound(WHOLE_RANGE), `${TICKETING}/crew`, "MODULE").includes("PREVENTION"));
});

test("should judge a named file the range did not change at class scale", () => {
  // when
  const unchanged = extractTheRound([`${TICKETING}/crew/CrewRota.java`]);

  // then
  assert.equal(findTheClassOf(unchanged, CREW_ROTA_JAVA).judgedWhole, true);
  assert.deepEqual(listTheMembersOf(unchanged, CREW_ROTA_JAVA), []);
});

test("should write no mark and no key of the files judged whole when --whole-files is not given", () => {
  // then
  assert.ok(!listEveryAbstraction(PLAIN_RANGE.written.abstractions).some(abstraction => "judgedWhole" in abstraction));
  assert.ok(!("wholeFiles" in PLAIN_RANGE.codeGraph.extractedReview));
  assert.ok(!("wholeFiles" in PLAIN_RANGE.written));
});

test("should write the files judged whole into prepare.json, the cost plan, the scope line and the scope of the report", () => {
  // given
  const review = planTheRound(WHOLE_RANGE);
  const fields = review.runFacts;

  // when
  const costPlan = readCostPlanOfTheReview(review);
  const scope = createScope({ filter: { judges: [], paths: [], scales: [] }, wholeFiles: fields.wholeFiles }, { costPlan, fullCostPlan: null, leftOutCountByScaleMap: null });

  // then
  assert.deepEqual(fields.wholeFiles, WHOLE_RANGE.written.wholeFiles);
  assert.match(formatCostPlanLine(costPlan), / · judged whole: 5 file\(s\), 1 renamed, \d+ judge calls about \$/);
  assert.equal(formatScopeLine(scope), "**Scope** · judged whole: 4 file(s) at module and class scale, with the design relations of their methods, 1 renamed file(s) at every scale");
  assert.deepEqual(scope.scales, []);
});

const runTheExtract = args => spawnSync(process.execPath, [path.join(scripts, "runReview.mjs"), "extract", "--run", createTemporaryFolder("laminar-range-whole-files-stop-"), "--repo", REPOSITORY, ...args], { encoding: "utf8" });

test("should stop with exit 2 when --whole-files is given without --range", () => {
  // when
  const finished = runTheExtract(["--files", SEASON_PASS_JAVA, "--whole-files", SEASON_PASS_JAVA]);

  // then
  assert.equal(finished.status, 2);
  assert.match(finished.stderr, /--whole-files needs --range/);
});

test("should stop with exit 2 when --whole-files names a path outside every path of --files", () => {
  // when
  const finished = runTheExtract(["--range", "earlier..head", "--files", SEASON_PASS_JAVA, "--whole-files", `${SEASON_PASS_JAVA},${CREW_ROTA_JAVA}`]);

  // then
  assert.equal(finished.status, 2);
  assert.match(finished.stderr, new RegExp(`--whole-files names ${CREW_ROTA_JAVA}, which lies inside no path of --files`));
});
