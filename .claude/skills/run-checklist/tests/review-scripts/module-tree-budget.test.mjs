import { createTemporaryFolder } from "./temporary-folders.mjs";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));
const { selectSectionsReadByTheChecks } = await import(path.join(scripts, "review/prepare/selection/SectionsByCheck.mjs"));

after(removeScratchRepositories);

const TIMETABLES = "harbour-operations/src/ferry-scheduling/crossing-timetables-for-every-port";

const PORTS = ["Dover", "Calais", "Dunkirk", "Portsmouth", "Cherbourg", "Plymouth", "Roscoff", "Rosslare", "Holyhead", "Dublin", "Fishguard", "Pembroke"];

const BOARDS = ["DepartureBoard", "ArrivalBoard", "BerthPlan", "TideWindow", "CrewRoster", "FuelPlan", "VehicleDeck", "PassengerManifest", "DelayNotice", "WeatherHold"];

const typeScriptClass = name => [`export class ${name} {`, "  seats(): number {", "    return 12;", "  }", "}"];

const everyTimetableFile = () => Object.fromEntries(PORTS.flatMap(port => BOARDS.map(board => [`${TIMETABLES}/${port}${board}.ts`, typeScriptClass(`${port}${board}`)])));

const theBarrel = () => ({ [`${TIMETABLES}/index.ts`]: [`export { DoverDepartureBoard } from "./DoverDepartureBoard";`] });

const writtenExtract = step => {
  const folder = createTemporaryFolder("laminar-module-tree-budget-run-");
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

test("should judge the module and list the first entries of its tree when the whole tree is longer than the slice can hold", () => {
  // given
  const change = { ...theBarrel(), ...everyTimetableFile() };

  // when
  const prepared = preparedFromRepository({ "README.md": ["ferries"] }, change);
  const tree = sectionOf(moduleItemTextOf(prepared, TIMETABLES), "moduleTree");
  const listedLines = tree.slice(0, -1);

  // then
  assert.equal(prepared.listNotAnswered().some(note => note.classes.some(type => type.path === TIMETABLES)), false);
  assert.ok(listedLines.length > 0);
  assert.ok(listedLines.length < PORTS.length * BOARDS.length);
  assert.ok(listedLines.every(line => line.startsWith("crossing-timetables-for-every-port/")));
  assert.equal(listedLines[0].startsWith("crossing-timetables-for-every-port/CalaisArrivalBoard.ts"), true);
  assert.equal(tree.at(-1), `Stopped: limit ${listedLines.length}`);
});
