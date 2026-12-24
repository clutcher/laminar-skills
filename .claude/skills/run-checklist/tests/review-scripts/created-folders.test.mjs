import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WalkedExtract } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));
const { selectSectionsReadByTheChecks } = await import(path.join(scripts, "review/prepare/selection/SectionsByCheck.mjs"));

const ROSTERING = "crew-rostering/src/main/java/org/harbour/rostering";

const javaClass = (packageName, name) => [`package ${packageName};`, "", `public class ${name} {`, "", "    public int hours() {", "        return 8;", "    }", "}"];

const ROSTERING_BASE = {
  [`${ROSTERING}/RosterService.java`]: javaClass("org.harbour.rostering", "RosterService"),
  [`${ROSTERING}/shift/Shift.java`]: javaClass("org.harbour.rostering.shift", "Shift"),
  [`${ROSTERING}/crew/CrewMember.java`]: javaClass("org.harbour.rostering.crew", "CrewMember"),
  "ticketing/src/main/java/org/harbour/ticketing/TicketDesk.java": javaClass("org.harbour.ticketing", "TicketDesk"),
  "scripts/export-rosters.py": ["def export_rosters():", "    return []"],
};

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryWith = (base, change, { moved = {}, removed = [], untracked = {} } = {}) => {
  const repository = createTemporaryFolder("laminar-created-folders-test-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, base);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  for (const [from, to] of Object.entries(moved)) {
    fs.mkdirSync(path.join(repository, path.dirname(to)), { recursive: true });
    git("mv", from, to);
  }
  for (const given of removed) git("rm", "--quiet", given);
  writeAll(repository, change);
  git("add", "-A");
  git("commit", "--quiet", "--allow-empty", "-m", "the change under review");
  writeAll(repository, untracked);
  return repository;
};

const extractedFrom = change => {
  const step = new WalkedExtract(change);
  const tree = step.run();
  const folder = createTemporaryFolder("laminar-created-folders-run-");
  const written = step.writeTo(folder, tree);
  fs.rmSync(folder, { recursive: true, force: true });
  return written;
};

const reviewedRevisions = repository => extractedFrom(ChangeReader.createFromRevisions(repository, "main...change", [], []));

const reviewedPatch = repository => {
  const patch = path.join(os.tmpdir(), `laminar-created-folders-${process.pid}-${Date.now()}.diff`);
  fs.writeFileSync(patch, execFileSync("git", ["diff", "main...change"], { cwd: repository, encoding: "utf8" }));
  const extracted = extractedFrom(ChangeReader.createFromPatch(patch, null, []));
  fs.rmSync(patch, { force: true });
  return extracted;
};

const everyAbstractionOf = extracted => {
  const found = [];
  const visit = abstraction => { found.push(abstraction); for (const child of abstraction.children) visit(child); };
  for (const root of extracted.abstractions) visit(root);
  return found;
};

const modulesOf = extracted => everyAbstractionOf(extracted).filter(abstraction => abstraction.scale === "MODULE");

const moduleAt = (extracted, folder) => modulesOf(extracted).find(abstraction => abstraction.path === folder);

const everyModuleCodeUnderReviewOf = extracted => new PrepareStep(extracted).run().codeUnderReview
  .filter(codeUnderReview => codeUnderReview.judgeType === "judge-simplicity-module");

const moduleCodeUnderReviewTextOf = (extracted, folder) => formatCodeUnderReviewText(selectSectionsReadByTheChecks(everyModuleCodeUnderReviewOf(extracted).find(moduleCodeUnderReview => moduleCodeUnderReview.path === folder)));

test("should send a folder to the module judge when the change only adds a file to it", () => {
  // given
  const repository = repositoryWith(ROSTERING_BASE, { [`${ROSTERING}/shift/ShiftSwap.java`]: javaClass("org.harbour.rostering.shift", "ShiftSwap") });

  // when
  const extracted = reviewedRevisions(repository);

  // then
  assert.equal(moduleAt(extracted, `${ROSTERING}/shift`).changeKind, "BOUNDARY_CHANGED");
  assert.deepEqual(moduleAt(extracted, `${ROSTERING}/shift`).module.createdSubfolders, []);
  assert.deepEqual(everyModuleCodeUnderReviewOf(extracted).map(moduleCodeUnderReview => moduleCodeUnderReview.path), [`${ROSTERING}/shift`]);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should send a folder to the module judge when a patch adds a file to it, and give no item to the folder above it", () => {
  // given
  const repository = repositoryWith(ROSTERING_BASE, { [`${ROSTERING}/fares/FareTable.java`]: javaClass("org.harbour.rostering.fares", "FareTable") });

  // when
  const extracted = reviewedPatch(repository);

  // then
  assert.equal(moduleAt(extracted, `${ROSTERING}/fares`).changeKind, "BOUNDARY_CHANGED");
  assert.equal(moduleAt(extracted, ROSTERING), undefined);
  assert.equal(everyModuleCodeUnderReviewOf(extracted).length, 1);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should give the folder a created package joins a module item that names the created package and what it holds", () => {
  // given
  const repository = repositoryWith(ROSTERING_BASE, {
    [`${ROSTERING}/fares/FareTable.java`]: javaClass("org.harbour.rostering.fares", "FareTable"),
    [`${ROSTERING}/fares/FareRule.java`]: javaClass("org.harbour.rostering.fares", "FareRule"),
  });

  // when
  const extracted = reviewedRevisions(repository);
  const rostering = moduleAt(extracted, ROSTERING);

  // then
  assert.equal(rostering.changeKind, "BOUNDARY_CHANGED");
  assert.deepEqual(rostering.module.createdSubfolders, [{
    subfolder: `${ROSTERING}/fares`,
    holds: [`${ROSTERING}/fares/FareRule.java`, `${ROSTERING}/fares/FareTable.java`],
  }]);
  assert.ok(moduleCodeUnderReviewTextOf(extracted, ROSTERING).includes("--- createdSubfolders\nsubfolder: org/harbour/rostering/fares/\norg/harbour/rostering/fares/FareRule.java\norg/harbour/rostering/fares/FareTable.java\n"));
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should read a created package against its own name only, with no entry beside it", () => {
  // given
  const repository = repositoryWith(ROSTERING_BASE, { [`${ROSTERING}/fares/FareTable.java`]: javaClass("org.harbour.rostering.fares", "FareTable") });

  // when
  const extracted = reviewedRevisions(repository);
  const faresText = moduleCodeUnderReviewTextOf(extracted, `${ROSTERING}/fares`);

  // then
  assert.equal(moduleAt(extracted, `${ROSTERING}/fares`).changeKind, "CREATED");
  assert.ok(!faresText.includes("--- createdSubfolders"));
  assert.ok(!faresText.includes("--- siblings"));
  fs.rmSync(repository, { recursive: true, force: true });
});

const codeUnderReviewAt = (extracted, folder) => new PrepareStep(extracted).run().codeUnderReview.filter(codeUnderReview => codeUnderReview.path === folder);

test("should schedule only the 2 module judges on the folder a created package joins when the change adds no file of its own to it", () => {
  // given
  const repository = repositoryWith(ROSTERING_BASE, { [`${ROSTERING}/fares/FareTable.java`]: javaClass("org.harbour.rostering.fares", "FareTable") });

  // when
  const extracted = reviewedRevisions(repository);
  const everyCodeUnderReview = codeUnderReviewAt(extracted, ROSTERING);

  // then
  assert.deepEqual(everyCodeUnderReview.map(codeUnderReview => [codeUnderReview.judgeType, codeUnderReview.checks.map(check => check.id).join(",")]), [["judge-simplicity-module", "S2,S5"], ["judge-simplicity-module-inner-abstractions", "S5"]]);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should still schedule the prevention judge on the folder a created package joins when the change also changes a file of its own", () => {
  // given
  const repository = repositoryWith(ROSTERING_BASE, {
    [`${ROSTERING}/fares/FareTable.java`]: javaClass("org.harbour.rostering.fares", "FareTable"),
    [`${ROSTERING}/RosterService.java`]: [...javaClass("org.harbour.rostering", "RosterService").slice(0, -1), "    public int breaks() {", "        return 2;", "    }", "}"],
  });

  // when
  const extracted = reviewedRevisions(repository);
  const everyCodeUnderReview = codeUnderReviewAt(extracted, ROSTERING);
  const preventionCodeUnderReview = everyCodeUnderReview.find(codeUnderReview => codeUnderReview.judgeType === "judge-correctness-prevention");

  // then
  assert.ok(preventionCodeUnderReview);
  assert.ok(!formatCodeUnderReviewText(selectSectionsReadByTheChecks(preventionCodeUnderReview)).includes("createdSubfolders"));
  assert.ok(moduleCodeUnderReviewTextOf(extracted, ROSTERING).includes("--- createdSubfolders\nsubfolder: org/harbour/rostering/fares/\n"));
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should read a new service at the repository root against no folder and judge no folder of its source path on its own", () => {
  // given
  const repository = repositoryWith(ROSTERING_BASE, {
    "berth-booking/src/main/java/org/harbour/berthing/BerthBooking.java": javaClass("org.harbour.berthing", "BerthBooking"),
    "berth-booking/src/main/java/org/harbour/berthing/BerthCalendar.java": javaClass("org.harbour.berthing", "BerthCalendar"),
  });

  // when
  const extracted = reviewedRevisions(repository);

  // then
  assert.deepEqual(modulesOf(extracted).map(abstraction => abstraction.path), ["berth-booking/src/main/java/org/harbour/berthing"]);
  assert.deepEqual(modulesOf(extracted)[0].module.createdSubfolders, []);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should read a chain of created folders that each hold only the next one as 1 entry named by its first folder", () => {
  // given
  const repository = repositoryWith(ROSTERING_BASE, { [`${ROSTERING}/fares/pricing/FareTable.java`]: javaClass("org.harbour.rostering.fares.pricing", "FareTable") });

  // when
  const extracted = reviewedRevisions(repository);

  // then
  assert.deepEqual(modulesOf(extracted).map(abstraction => abstraction.path).sort(), [ROSTERING, `${ROSTERING}/fares/pricing`]);
  assert.deepEqual(moduleAt(extracted, ROSTERING).module.createdSubfolders, [{ subfolder: `${ROSTERING}/fares`, holds: [`${ROSTERING}/fares/pricing/FareTable.java`] }]);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should add 1 module call for a created folder that holds only subfolders, and name it in the folder it joins", () => {
  // given
  const repository = repositoryWith(ROSTERING_BASE, {
    [`${ROSTERING}/fares/tables/FareTable.java`]: javaClass("org.harbour.rostering.fares.tables", "FareTable"),
    [`${ROSTERING}/fares/rules/FareRule.java`]: javaClass("org.harbour.rostering.fares.rules", "FareRule"),
  });

  // when
  const extracted = reviewedRevisions(repository);
  const fares = moduleAt(extracted, `${ROSTERING}/fares`);

  // then
  assert.equal(fares.changeKind, "CREATED");
  assert.deepEqual(moduleAt(extracted, ROSTERING).module.createdSubfolders, [{ subfolder: `${ROSTERING}/fares`, holds: [`${ROSTERING}/fares/rules/`, `${ROSTERING}/fares/tables/`] }]);
  assert.deepEqual(everyModuleCodeUnderReviewOf(extracted).map(moduleCodeUnderReview => moduleCodeUnderReview.path).sort(), [ROSTERING, `${ROSTERING}/fares`, `${ROSTERING}/fares/rules`, `${ROSTERING}/fares/tables`]);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should name only tracked files in what a created folder holds", () => {
  // given
  const repository = repositoryWith(ROSTERING_BASE,
    { [`${ROSTERING}/fares/FareTable.java`]: javaClass("org.harbour.rostering.fares", "FareTable") },
    { untracked: { [`${ROSTERING}/fares/generated/FareSchema.java`]: javaClass("org.harbour.rostering.fares.generated", "FareSchema") } });

  // when
  const extracted = reviewedRevisions(repository);

  // then
  assert.deepEqual(moduleAt(extracted, ROSTERING).module.createdSubfolders, [{ subfolder: `${ROSTERING}/fares`, holds: [`${ROSTERING}/fares/FareTable.java`] }]);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should name a renamed folder once in its new place in the folder it joins", () => {
  // given
  const repository = repositoryWith(ROSTERING_BASE, {}, { moved: {
    [`${ROSTERING}/crew/CrewMember.java`]: `${ROSTERING}/sailors/CrewMember.java`,
  } });

  // when
  const extracted = reviewedRevisions(repository);

  // then
  assert.deepEqual(modulesOf(extracted).map(abstraction => abstraction.path).sort(), [ROSTERING, `${ROSTERING}/sailors`]);
  assert.deepEqual(moduleAt(extracted, ROSTERING).module.createdSubfolders, [{ subfolder: `${ROSTERING}/sailors`, holds: [`${ROSTERING}/sailors/CrewMember.java`] }]);
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should treat no folder as created when the review names whole files", () => {
  // given
  const repository = repositoryWith(ROSTERING_BASE, {});

  // when
  const extracted = extractedFrom(ChangeReader.createFromNamedFiles(repository, [`${ROSTERING}/shift`], []));

  // then
  assert.equal(moduleAt(extracted, `${ROSTERING}/shift`).changeKind, "BOUNDARY_CHANGED");
  assert.deepEqual(moduleAt(extracted, `${ROSTERING}/shift`).module.createdSubfolders, []);
  fs.rmSync(repository, { recursive: true, force: true });
});

const ROSTERING_BASE_WITH_2_CREW_FILES = { ...ROSTERING_BASE, [`${ROSTERING}/crew/CrewRank.java`]: javaClass("org.harbour.rostering.crew", "CrewRank") };

test("should give the folder above a removed folder a module item whose kind is boundary changed when the change removes the whole folder", () => {
  // given
  const repository = repositoryWith(ROSTERING_BASE_WITH_2_CREW_FILES, {}, { removed: [`${ROSTERING}/crew/CrewMember.java`, `${ROSTERING}/crew/CrewRank.java`] });

  // when
  const extracted = reviewedRevisions(repository);

  // then
  assert.equal(moduleAt(extracted, ROSTERING).changeKind, "BOUNDARY_CHANGED");
  assert.ok(everyModuleCodeUnderReviewOf(extracted).some(moduleCodeUnderReview => moduleCodeUnderReview.path === ROSTERING));
  fs.rmSync(repository, { recursive: true, force: true });
});

test("should give the folder above no module item when the change removes a file but no folder", () => {
  // given
  const repository = repositoryWith(ROSTERING_BASE_WITH_2_CREW_FILES, {}, { removed: [`${ROSTERING}/crew/CrewRank.java`] });

  // when
  const extracted = reviewedRevisions(repository);

  // then
  assert.equal(moduleAt(extracted, ROSTERING), undefined);
  assert.ok(!everyModuleCodeUnderReviewOf(extracted).some(moduleCodeUnderReview => moduleCodeUnderReview.path === ROSTERING));
  fs.rmSync(repository, { recursive: true, force: true });
});
