import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories, scripts } from "./scratch-change.mjs";

const { createFixGroups } = await import(path.join(scripts, "review/findings/groups/FixGroups.mjs"));
const { findDeployableFolder } = await import(path.join(scripts, "code/extract/abstractions/application/generic/ApplicationFolders.mjs"));

test.after(removeScratchRepositories);

const APPLICATION_ROOTS = ["courier/pom.xml", "depot/pom.xml"];

const applicationOf = file => findDeployableFolder(file, APPLICATION_ROOTS) || "";

const DEPOT_UNITS = "depot/src/main/java/com/example/depot/units";
const COURIER_UNITS = "courier/src/main/java/com/example/courier/units";
const DEPOT_CONVERTER = `${DEPOT_UNITS}/WeightUnitConverter.java`;
const DEPOT_TABLE = `${DEPOT_UNITS}/WeightUnitTable.java`;
const COURIER_CONVERTER = `${COURIER_UNITS}/WeightUnitConverter.java`;
const COURIER_TABLE = `${COURIER_UNITS}/WeightUnitTable.java`;

const POUNDS_TO_KILOGRAMS = "return pounds * 0.45359237;";

const createClass = (folder, name, methods) => [
  `package ${folder.split("java/")[1].replaceAll("/", ".")};`,
  "",
  `public class ${name} {`,
  ...methods.flatMap(([head, line]) => ["", `    public double ${head} {`, `        ${line}`, "    }"]),
  "}",
];

const createConverter = folder => createClass(folder, "WeightUnitConverter", [
  ["toKilograms(double pounds)", POUNDS_TO_KILOGRAMS],
  ["toTareKilograms(double pounds)", POUNDS_TO_KILOGRAMS],
  ["toPounds(double kilograms)", "return kilograms / 0.45359237;"],
]);

const RATES = `${DEPOT_UNITS}/FreightRates.java`;

const WEIGHT_UNITS_OF_2_APPLICATIONS = {
  [DEPOT_CONVERTER]: createConverter(DEPOT_UNITS),
  [COURIER_CONVERTER]: createConverter(COURIER_UNITS),
  [RATES]: createClass(DEPOT_UNITS, "FreightRates", [["chargeableWeight(double pounds)", "return Math.ceil(pounds * 0.45359237);"]]),
};

const BUILD_FILES = Object.fromEntries(APPLICATION_ROOTS.map(buildFile => [buildFile, ["<project></project>"]]));

const A_SCALE_THAT_CONVERTS_POUNDS = { [`${DEPOT_UNITS}/ParcelScale.java`]: createClass(DEPOT_UNITS, "ParcelScale", [["readKilograms(double pounds)", POUNDS_TO_KILOGRAMS]]) };

function readPlaceListOfTheDecisionJudge(base) {
  const planned = planTheReviewOfAChange(base, A_SCALE_THAT_CONVERTS_POUNDS, { judges: ["judge-simplicity-decision"] });
  return planned.findJudgeCall("judge-simplicity-decision", "ParcelScale#readKilograms").readSection("Place list:").filter(line => !line.startsWith("Repository root: "));
}

test("should show the decision judge each file once with its lines, and each copy in another application below the line it copies", () => {
  // given
  const base = { ...BUILD_FILES, ...WEIGHT_UNITS_OF_2_APPLICATIONS };

  // when
  const placeList = readPlaceListOfTheDecisionJudge(base);

  // then
  assert.deepEqual(placeList, [
    "Place list:",
    "Language family: jvm",
    "Literal `0.45359237`:",
    `- application \`courier\` · ${COURIER_CONVERTER}:6, 10: ${POUNDS_TO_KILOGRAMS}`,
    `    also no module found · ${DEPOT_CONVERTER}:6`,
    `    also no module found · ${DEPOT_CONVERTER}:10`,
    "  14: return kilograms / 0.45359237;",
    `    also no module found · ${DEPOT_CONVERTER}:14`,
    `- no module found · ${RATES}:6: return Math.ceil(pounds * 0.45359237);`,
  ]);
});

test("should name no application in the place list when the repository holds no build file to find one by", () => {
  // when
  const placeList = readPlaceListOfTheDecisionJudge(WEIGHT_UNITS_OF_2_APPLICATIONS);

  // then
  assert.ok(placeList.includes(`- no module found · ${COURIER_CONVERTER}:6, 10: ${POUNDS_TO_KILOGRAMS}`), placeList.join("\n"));
  assert.doesNotMatch(placeList.join("\n"), /application `/);
});

const copyFindingOf = ({ id, file, shownName, line, ownLines, places, confidence = "moderate" }) => ({
  id, file, shownName, line, ownLines, confidence,
  checkId: "S1", track: "DECISION", judgeType: "judge-simplicity-decision", scale: "method",
  summary: "the depot converts weight units by its own table with a fallback to kilograms",
  whatWouldConfirm: confidence === "low" ? "whether both applications must convert a weight unit the same way" : "",
  citedLines: [{ file, line, text: "return TABLE.getOrDefault(unit, KILOGRAM);" }],
  places: places.map(placeFile => ({ file: placeFile, lines: [14, 16], sameDecision: true })),
  alsoAt: [],
});

const ON_TO_KILOGRAMS = copyFindingOf({
  id: "U3|S1", file: DEPOT_CONVERTER, shownName: "WeightUnitConverter#toKilograms", line: 14, ownLines: { from: 12, to: 16 },
  places: [COURIER_CONVERTER],
});

const ON_TO_POUNDS = copyFindingOf({
  id: "U5|S1", file: DEPOT_CONVERTER, shownName: "WeightUnitConverter#toPounds", line: 22, ownLines: { from: 20, to: 24 },
  places: [COURIER_CONVERTER], confidence: "low",
});

test("should print 1 item with the lowest confidence when 2 abstractions name the same copy in another application", () => {
  // given
  const findings = [ON_TO_POUNDS, ON_TO_KILOGRAMS];

  // when
  const groups = createFixGroups(findings, { applicationOf });

  // then
  assert.equal(groups.length, 1);
  assert.equal(groups[0].shownName, "WeightUnitConverter#toKilograms");
  assert.equal(groups[0].findings[0].confidence, "low");
  assert.ok(groups[0].findings[0].alsoAt.some(place => place.shownName === "WeightUnitConverter#toPounds"));
});

test("should keep 2 items when 1 of the findings also names a place in its own application", () => {
  // given
  const alsoInTheDepot = { ...ON_TO_POUNDS, places: [...ON_TO_POUNDS.places, { file: DEPOT_TABLE, lines: [9], sameDecision: true }] };

  // when
  const groups = createFixGroups([ON_TO_KILOGRAMS, alsoInTheDepot], { applicationOf });

  // then
  assert.equal(groups.length, 2);
});

test("should keep 2 items when the findings name different copies in the other application", () => {
  // given
  const onTheCourierTable = { ...ON_TO_POUNDS, places: [{ file: COURIER_TABLE, lines: [9], sameDecision: true }] };

  // when
  const groups = createFixGroups([ON_TO_KILOGRAMS, onTheCourierTable], { applicationOf });

  // then
  assert.equal(groups.length, 2);
});

test("should print 1 item when the copy in each application names the copy in the other", () => {
  // given
  const onTheCourierCopy = copyFindingOf({
    id: "U8|S1", file: COURIER_CONVERTER, shownName: "WeightUnitConverter#toKilograms", line: 14, ownLines: { from: 12, to: 16 },
    places: [DEPOT_CONVERTER],
  });

  // when
  const groups = createFixGroups([onTheCourierCopy, ON_TO_KILOGRAMS], { applicationOf });

  // then
  assert.equal(groups.length, 1);
  assert.equal(groups[0].file, COURIER_CONVERTER);
});
