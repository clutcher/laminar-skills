import { createTemporaryFolder } from "./temporary-folders.mjs";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { ModuleReading } = await import(path.join(scripts, "code/extract/abstractions/module/generic/reading/ModuleReading.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));
const { selectSectionsReadByTheChecks } = await import(path.join(scripts, "review/prepare/selection/SectionsByCheck.mjs"));

after(removeScratchRepositories);

const DESK = "ferry-desk";
const BOOKING = `${DESK}/booking`;

const javaClass = name => [`public class ${name} {`, "", "    public int seats() {", "        return 12;", "    }", "}"];

const writtenExtract = step => {
  const folder = createTemporaryFolder("laminar-change-listing-run-");
  const written = step.writeTo(folder, step.run());
  fs.rmSync(folder, { recursive: true, force: true });
  return written;
};

const preparedFromPatch = (base, change) => {
  const { diff } = scratchChange(base, change);
  const patchFolder = createTemporaryFolder("laminar-change-listing-patch-");
  const patchFile = path.join(patchFolder, "change.diff");
  fs.writeFileSync(patchFile, diff);
  const prepared = new PrepareStep(writtenExtract(new WalkedExtract(ChangeReader.createFromPatch(patchFile, null, [])))).run();
  fs.rmSync(patchFolder, { recursive: true, force: true });
  return prepared;
};

const preparedFromRepository = (base, change) => {
  const { repository } = scratchChange(base, change);
  return new PrepareStep(writtenExtract(new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], [])))).run();
};

const moduleItemTextOf = (prepared, folder) => {
  const codeUnderReview = prepared.codeUnderReview.find(item => item.judgeType === "judge-simplicity-module" && item.path === folder);
  return codeUnderReview ? formatCodeUnderReviewText(selectSectionsReadByTheChecks(codeUnderReview), { changedLines: prepared.changedLines }) : "";
};

const sectionOf = (text, sectionName) => {
  const lines = text.split("\n");
  const from = lines.indexOf(`--- ${sectionName}`);
  if (from < 0) return [];
  const rest = lines.slice(from + 1);
  const to = rest.findIndex(line => line.startsWith("--- ") || line === "```");
  return to < 0 ? rest : rest.slice(0, to);
};

const changedLinesOf = text => text.split("\n").find(line => line.startsWith("Changed lines: ")) || "";

test("should list every file the patch adds when the patch adds files to a flat root", () => {
  // given
  const change = {
    [`${DESK}/Crossing.java`]: javaClass("Crossing"),
    [`${DESK}/CrossingRepository.java`]: javaClass("CrossingRepository"),
    [`${DESK}/Vessel.java`]: javaClass("Vessel"),
  };

  // when
  const text = moduleItemTextOf(preparedFromPatch({ "README.md": ["ferries"] }, change), DESK);

  // then
  assert.deepEqual(sectionOf(text, "fileList"), [
    "file list: from the change only",
    `${DESK}/Crossing.java`,
    `${DESK}/CrossingRepository.java`,
    `${DESK}/Vessel.java`,
  ]);
  assert.equal(changedLinesOf(text), `Changed lines: ${DESK}/Crossing.java added, ${DESK}/CrossingRepository.java added, ${DESK}/Vessel.java added`);
});

test("should list the direct files and subfolders by their paths from the source root when the patch adds into a nested folder", () => {
  // given
  const change = {
    [`${BOOKING}/internal/Booking.java`]: javaClass("Booking"),
    [`${BOOKING}/internal/BookingRepository.java`]: javaClass("BookingRepository"),
    [`${BOOKING}/internal/fares/Fare.java`]: javaClass("Fare"),
    [`${BOOKING}/exposed/BookingDesk.java`]: javaClass("BookingDesk"),
  };

  // when
  const text = moduleItemTextOf(preparedFromPatch({ "README.md": ["ferries"] }, change), `${BOOKING}/internal`);

  // then
  assert.deepEqual(sectionOf(text, "fileList"), [
    "file list: from the change only",
    "internal/Booking.java",
    "internal/BookingRepository.java",
    "internal/fares/",
    "internal/fares/Fare.java",
  ]);
  assert.deepEqual(sectionOf(text, "siblings"), ["file list: from the change only", "exposed/"]);
});

test("should list the files of each subfolder after the entries of the folder when the patch adds a folder of subfolders", () => {
  // given
  const change = {
    [`${DESK}/sailing/SailingStep.java`]: javaClass("SailingStep"),
    [`${DESK}/sailing/cabins/Cabin.java`]: javaClass("Cabin"),
    [`${DESK}/sailing/cabins/CabinPlan.java`]: javaClass("CabinPlan"),
    [`${DESK}/sailing/tides/TideTable.java`]: javaClass("TideTable"),
    [`${DESK}/sailing/tides/charts/TideChart.java`]: javaClass("TideChart"),
  };

  // when
  const text = moduleItemTextOf(preparedFromPatch({ "README.md": ["ferries"] }, change), `${DESK}/sailing`);

  // then
  assert.deepEqual(sectionOf(text, "fileList"), [
    "file list: from the change only",
    "sailing/SailingStep.java",
    "sailing/cabins/",
    "sailing/tides/",
    "sailing/cabins/Cabin.java",
    "sailing/cabins/CabinPlan.java",
    "sailing/tides/TideTable.java",
    "sailing/tides/charts/",
  ]);
  assert.deepEqual(sectionOf(text, "childCount"), ["children: 3 · files: 1 · folders: 2"]);
});

test("should list the files of each subfolder from the repository when the repository can be read", () => {
  // given
  const base = { "README.md": ["ferries"] };
  const change = {
    [`${DESK}/sailing/SailingStep.java`]: javaClass("SailingStep"),
    [`${DESK}/sailing/cabins/Cabin.java`]: javaClass("Cabin"),
    [`${DESK}/sailing/cabins/CabinPlan.java`]: javaClass("CabinPlan"),
  };

  // when
  const text = moduleItemTextOf(preparedFromRepository(base, change), `${DESK}/sailing`);

  // then
  assert.deepEqual(sectionOf(text, "fileList"), [
    "sailing/SailingStep.java",
    "sailing/cabins",
    "sailing/cabins/Cabin.java",
    "sailing/cabins/CabinPlan.java",
  ]);
});

test("should stop the listing at its limit and say so when the subfolders hold more entries than the limit", () => {
  // given
  const change = Object.fromEntries(Array.from({ length: 130 }, (_, index) => {
    const name = `Berth${String(index).padStart(3, "0")}`;
    return [`${DESK}/harbour/berths/${name}.java`, javaClass(name)];
  }));
  change[`${DESK}/harbour/HarbourStep.java`] = javaClass("HarbourStep");

  // when
  const listed = sectionOf(moduleItemTextOf(preparedFromPatch({ "README.md": ["ferries"] }, change), `${DESK}/harbour`), "fileList");

  // then
  assert.deepEqual(listed.slice(0, 4), ["file list: from the change only", "harbour/HarbourStep.java", "harbour/berths/", "harbour/berths/Berth000.java"]);
  assert.match(listed.at(-1), /^Stopped: limit \d+$/);
});

test("should leave out the file the patch deletes when the folder listing comes from the change", () => {
  // given
  const base = { [`${DESK}/Timetable.java`]: javaClass("Timetable"), [`${DESK}/Harbour.java`]: javaClass("Harbour") };
  const change = { [`${DESK}/Timetable.java`]: null, [`${DESK}/Sailing.java`]: javaClass("Sailing") };

  // when
  const text = moduleItemTextOf(preparedFromPatch(base, change), DESK);

  // then
  assert.deepEqual(sectionOf(text, "fileList"), ["file list: from the change only", `${DESK}/Sailing.java`]);
});

test("should list the whole folder from the repository when the repository can be read", () => {
  // given
  const base = { [`${DESK}/Timetable.java`]: javaClass("Timetable"), [`${DESK}/Harbour.java`]: javaClass("Harbour") };
  const change = { [`${DESK}/Timetable.java`]: null, [`${DESK}/Sailing.java`]: javaClass("Sailing") };

  // when
  const text = moduleItemTextOf(preparedFromRepository(base, change), DESK);

  // then
  assert.deepEqual(sectionOf(text, "fileList"), [`${DESK}/Harbour.java`, `${DESK}/Sailing.java`]);
});

test("should give the patch mode as the reason when no module root can be read", () => {
  // given
  const change = { [`${DESK}/Crossing.java`]: javaClass("Crossing") };

  // when
  const text = moduleItemTextOf(preparedFromPatch({ "README.md": ["ferries"] }, change), DESK);
  const reading = new ModuleReading(null).buildReading(DESK);

  // then
  assert.deepEqual(sectionOf(text, "moduleRoot"), ["root: none · mode: patch"]);
  assert.equal(reading.reason, "mode: patch");
});

test("should schedule no check and name the folder when the module item would show nothing", () => {
  // given
  const base = { [`${DESK}/vouchers/Voucher.java`]: javaClass("Voucher"), [`${DESK}/Crossing.java`]: javaClass("Crossing") };
  const change = { [`${DESK}/vouchers/Voucher.java`]: null };

  // when
  const prepared = preparedFromPatch(base, change);

  // then
  assert.equal(prepared.codeUnderReview.some(item => item.path === `${DESK}/vouchers`), false);
  assert.ok(prepared.listNotAnswered().some(note => note.classes.some(type => type.path === `${DESK}/vouchers`)
    && note.reason.includes("S5 Unnamed Part Failure")
    && note.reason.endsWith("not scheduled, because the code under review of the abstraction below would show no line and no listed entry")));
});
