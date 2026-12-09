import { createTemporaryFolder } from "./temporary-folders.mjs";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));
const { cutTheSlice } = await import(path.join(scripts, "review/prepare/abstractions/slices/CodeSlice.mjs"));
const { selectSectionsReadByTheChecks } = await import(path.join(scripts, "review/prepare/selection/SectionsByCheck.mjs"));

after(removeScratchRepositories);

const DISPATCH = "courier-desk/src/dispatch";

const typeScriptClass = name => [`export class ${name} {`, "  count(): number {", "    return 3;", "  }", "}"];

const filesOf = (folder, names) => Object.fromEntries(names.map(name => [`${folder}/${name}.ts`, typeScriptClass(name)]));

const writtenExtract = step => {
  const folder = createTemporaryFolder("laminar-module-folder-parts-run-");
  const written = step.writeTo(folder, step.run());
  fs.rmSync(folder, { recursive: true, force: true });
  return written;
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

test("should end a cut listing of siblings with the count of the entries it kept", () => {
  // given
  const abstraction = { scale: "MODULE", path: `${DISPATCH}/labels`, module: { root: "" } };
  const siblings = Array.from({ length: 45 }, (_, index) => `${DISPATCH}/Route${String(index).padStart(2, "0")}.ts`);

  // when
  const slice = cutTheSlice(abstraction, { siblings });
  const shown = slice.sections.find(section => section.section === "siblings").lines;

  // then
  assert.equal(shown.length, 41);
  assert.equal(shown.at(-1), "Stopped: limit 40");
});

const DEPOT = "courier-desk/src/depot";

const DEPOT_FILE_NAMES = ["BreakSchedule", "ColdRoomSlots", "CustomsHold", "DamageReport", "DepartureGate", "ForkliftLicence", "InboundScan", "LoadingPlan", "NightSecurity", "OpeningHours", "OversizeRack", "ShelfAllocation", "ShiftRota"];

test("should count the entries of a folder the change creates", () => {
  // given
  const change = filesOf(DEPOT, DEPOT_FILE_NAMES.slice(0, 5));

  // when
  const prepared = preparedFromRepository({ "README.md": ["courier desk"] }, change);

  // then
  assert.deepEqual(sectionOf(moduleItemTextOf(prepared, DEPOT), "childCount"), ["children: 5 · files: 5 · folders: 0"]);
});

test("should list each file of a folder of more than a dozen entries by its path from the source root alone, so the judge reads the entry names and not what they declare", () => {
  // given
  const change = filesOf(DEPOT, DEPOT_FILE_NAMES);

  // when
  const prepared = preparedFromRepository({ "README.md": ["courier desk"] }, change);
  const listedFiles = sectionOf(moduleItemTextOf(prepared, DEPOT), "fileList");

  // then
  assert.deepEqual(listedFiles, DEPOT_FILE_NAMES.map(sectionName => `depot/${sectionName}.ts`));
});

test("should not count the entries of an existing folder when the change adds no file to it", () => {
  // given
  const base = filesOf(DEPOT, DEPOT_FILE_NAMES);
  const change = { [`${DEPOT}/ShiftRota.ts`]: ["export class ShiftRota {", "  count(): number {", "    return 4;", "  }", "}"] };

  // when
  const prepared = preparedFromRepository(base, change);

  // then
  assert.deepEqual(sectionOf(moduleItemTextOf(prepared, DEPOT), "childCount"), []);
});
