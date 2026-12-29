import test, { after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { removeScratchRepositories, scripts } from "./scratch-change.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { readSliceSection } from "./slices-of-the-judges.mjs";

const { cutTheSlice } = await import(path.join(scripts, "review/prepare/abstractions/slices/CodeSlice.mjs"));

after(removeScratchRepositories);

const DISPATCH = "courier-desk/src/dispatch";

const typeScriptClass = name => [`export class ${name} {`, "  count(): number {", "    return 3;", "  }", "}"];

const filesOf = (folder, names) => Object.fromEntries(names.map(name => [`${folder}/${name}.ts`, typeScriptClass(name)]));

const readTheModuleJudge = (review, folder) => review.findJudgeCall("judge-simplicity-module", folder)?.text ?? "";

test("should end a cut listing of the other inner abstractions of the enclosing folder with the count of the entries it kept", () => {
  // given
  const abstraction = { scale: "MODULE", path: `${DISPATCH}/labels`, module: { root: "" } };
  const otherInnerAbstractions = Array.from({ length: 45 }, (_, index) => `${DISPATCH}/Route${String(index).padStart(2, "0")}.ts`);

  // when
  const slice = cutTheSlice(abstraction, { otherInnerAbstractions });
  const shown = slice.sections.find(section => section.section === "otherInnerAbstractions").lines;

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
  const review = planTheReviewOfAChange({ "README.md": ["courier desk"] }, change);

  // then
  assert.deepEqual(readSliceSection(readTheModuleJudge(review, DEPOT), "innerAbstractionCount"), ["inner abstractions: 5 · files: 5 · folders: 0"]);
});

test("should list each file of a folder of more than a dozen entries by its path from the source root alone, so the judge reads the entry names and not what they declare", () => {
  // given
  const change = filesOf(DEPOT, DEPOT_FILE_NAMES);

  // when
  const review = planTheReviewOfAChange({ "README.md": ["courier desk"] }, change);
  const listedFiles = readSliceSection(readTheModuleJudge(review, DEPOT), "fileList");

  // then
  assert.deepEqual(listedFiles, DEPOT_FILE_NAMES.map(sectionName => `depot/${sectionName}.ts`));
});

test("should not count the entries of an existing folder when the change adds no file to it", () => {
  // given
  const base = filesOf(DEPOT, DEPOT_FILE_NAMES);
  const change = { [`${DEPOT}/ShiftRota.ts`]: ["export class ShiftRota {", "  count(): number {", "    return 4;", "  }", "}"] };

  // when
  const review = planTheReviewOfAChange(base, change);

  // then
  assert.deepEqual(readSliceSection(readTheModuleJudge(review, DEPOT), "innerAbstractionCount"), []);
});
