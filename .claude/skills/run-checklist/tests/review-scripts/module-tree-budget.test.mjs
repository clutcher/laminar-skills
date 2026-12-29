import test, { after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { removeScratchRepositories } from "./scratch-change.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { readSliceSection } from "./slices-of-the-judges.mjs";

after(removeScratchRepositories);

const TIMETABLES = "harbour-operations/src/ferry-scheduling/crossing-timetables-for-every-port";

const PORTS = ["Dover", "Calais", "Dunkirk", "Portsmouth", "Cherbourg", "Plymouth", "Roscoff", "Rosslare", "Holyhead", "Dublin", "Fishguard", "Pembroke"];

const BOARDS = ["DepartureBoard", "ArrivalBoard", "BerthPlan", "TideWindow", "CrewRoster", "FuelPlan", "VehicleDeck", "PassengerManifest", "DelayNotice", "WeatherHold"];

const typeScriptClass = name => [`export class ${name} {`, "  seats(): number {", "    return 12;", "  }", "}"];

const everyTimetableFile = () => Object.fromEntries(PORTS.flatMap(port => BOARDS.map(board => [`${TIMETABLES}/${port}${board}.ts`, typeScriptClass(`${port}${board}`)])));

const theBarrel = () => ({ [`${TIMETABLES}/index.ts`]: [`export { DoverDepartureBoard } from "./DoverDepartureBoard";`] });

const readTheModuleJudge = (review, folder) => review.findJudgeCall("judge-simplicity-module", folder)?.text ?? "";

test("should judge the module and list the first entries of its tree when the whole tree is longer than the slice can hold", () => {
  // given
  const change = { ...theBarrel(), ...everyTimetableFile() };

  // when
  const review = planTheReviewOfAChange({ "README.md": ["ferries"] }, change);
  const tree = readSliceSection(readTheModuleJudge(review, TIMETABLES), "moduleTree");
  const listedLines = tree.slice(0, -1);

  // then
  assert.equal((review.runFacts.notAnswered ?? []).some(note => note.classes.some(type => type.path === TIMETABLES)), false);
  assert.ok(listedLines.length > 0);
  assert.ok(listedLines.length < PORTS.length * BOARDS.length);
  assert.ok(listedLines.every(line => line.startsWith("crossing-timetables-for-every-port/")));
  assert.equal(listedLines[0].startsWith("crossing-timetables-for-every-port/CalaisArrivalBoard.ts"), true);
  assert.equal(tree.at(-1), `Stopped: limit ${listedLines.length}`);
});
