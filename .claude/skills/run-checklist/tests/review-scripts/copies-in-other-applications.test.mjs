import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { formatPlaceListText } = await import(path.join(scripts, "review/prepare/formats/ListFileText.mjs"));
const { buildFixGroups } = await import(path.join(scripts, "review/merge/draft/FixGroup.mjs"));
const { findDeployableFolder } = await import(path.join(scripts, "code/extract/abstractions/application/generic/ApplicationFolders.mjs"));

const APPLICATION_ROOTS = ["courier/pom.xml", "depot/pom.xml"];

const applicationOf = file => findDeployableFolder(file, APPLICATION_ROOTS) || "";

const DEPOT_UNITS = "depot/src/main/java/com/example/depot/units";
const COURIER_UNITS = "courier/src/main/java/com/example/courier/units";
const DEPOT_CONVERTER = `${DEPOT_UNITS}/WeightUnitConverter.java`;
const DEPOT_TABLE = `${DEPOT_UNITS}/WeightUnitTable.java`;
const COURIER_CONVERTER = `${COURIER_UNITS}/WeightUnitConverter.java`;
const COURIER_TABLE = `${COURIER_UNITS}/WeightUnitTable.java`;

const decisionCodeUnderReviewOn = (changedPath, places) => ({
  track: "DECISION",
  path: changedPath,
  homeModule: { root: DEPOT_UNITS },
  searchScope: { family: "jvm" },
  sameDecisionAt: [{ kind: "NAME_STEMS", key: "toKilograms", places }],
});

const COURIER_PLACE = { path: COURIER_CONVERTER, line: 14, text: "return TABLE.getOrDefault(unit, KILOGRAM);", moduleRoot: COURIER_UNITS };
const DEPOT_PLACE = { path: DEPOT_TABLE, line: 9, text: "Map.of(\"lb\", POUND, \"kg\", KILOGRAM)", moduleRoot: DEPOT_UNITS };

test("should name the other application in place of the module on a place line when the place sits in another deployable application", () => {
  // given
  const decisionCodeUnderReview = decisionCodeUnderReviewOn(DEPOT_CONVERTER, [COURIER_PLACE]);

  // when
  const text = formatPlaceListText(decisionCodeUnderReview, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.match(text, /^- application `courier` · courier\/src\/main\/java\/com\/example\/courier\/units\/WeightUnitConverter\.java:14: /m);
  assert.doesNotMatch(text, /module `/);
});

const DEPOT_FALLBACK = { path: DEPOT_CONVERTER, line: 22, text: "return TABLE.getOrDefault(unit, KILOGRAM);", moduleRoot: DEPOT_UNITS };
const DEPOT_TABLE_KILOGRAM = { path: DEPOT_TABLE, line: 12, text: "Map.of(\"lb\", POUND, \"kg\", KILOGRAM)", moduleRoot: DEPOT_UNITS };
const DEPOT_TABLE_LOOKUP = { path: DEPOT_TABLE, line: 17, text: "static Unit unitOf(String code) {", moduleRoot: DEPOT_UNITS };
const COURIER_TABLE_PLACE = { path: COURIER_TABLE, line: 9, text: "Map.of(\"lb\", POUND, \"kg\", KILOGRAM)", moduleRoot: COURIER_UNITS };

test("should fold a line copied into another application into 1 entry that names the copy by its application, path and line", () => {
  // given
  const decisionCodeUnderReview = decisionCodeUnderReviewOn("depot/src/main/java/com/example/depot/units/WeightCalculator.java", [DEPOT_FALLBACK, COURIER_PLACE]);

  // when
  const text = formatPlaceListText(decisionCodeUnderReview, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(text, [
    "Language family: jvm",
    "Name stems of `toKilograms`:",
    `- same module · ${DEPOT_CONVERTER}:22: return TABLE.getOrDefault(unit, KILOGRAM);`,
    `    also application \`courier\` · ${COURIER_CONVERTER}:14`,
    "",
  ].join("\n"));
});

test("should name a file once and list its other places below it, with the lines of the same text on 1 line", () => {
  // given
  const decisionCodeUnderReview = decisionCodeUnderReviewOn("depot/src/main/java/com/example/depot/units/WeightCalculator.java", [DEPOT_PLACE, DEPOT_TABLE_LOOKUP, DEPOT_TABLE_KILOGRAM, COURIER_TABLE_PLACE]);

  // when
  const text = formatPlaceListText(decisionCodeUnderReview, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.equal(text, [
    "Language family: jvm",
    "Name stems of `toKilograms`:",
    `- same module · ${DEPOT_TABLE}:9, 12: Map.of("lb", POUND, "kg", KILOGRAM)`,
    `    also application \`courier\` · ${COURIER_TABLE}:9`,
    "  17: static Unit unitOf(String code) {",
    "",
  ].join("\n"));
});

test("should keep every place of the searches in the folded list, each copy by its path and line", () => {
  // given
  const places = [DEPOT_FALLBACK, COURIER_PLACE, DEPOT_PLACE, DEPOT_TABLE_LOOKUP, DEPOT_TABLE_KILOGRAM, COURIER_TABLE_PLACE];
  const decisionCodeUnderReview = decisionCodeUnderReviewOn("depot/src/main/java/com/example/depot/units/WeightCalculator.java", places);

  // when
  const text = formatPlaceListText(decisionCodeUnderReview, { applicationRoots: APPLICATION_ROOTS });

  // then
  const numbersShownFor = file => text.split("\n").reduce((shown, line, index, lines) => {
    const head = lines.slice(0, index + 1).reverse().find(above => above.startsWith("- "));
    const headFile = head && head.split(" · ")[1].split(":")[0];
    const copy = line.match(/^ {4}also .* · ([^ ]+):(\d+)$/);
    if (copy) return copy[1] === file ? [...shown, Number(copy[2])] : shown;
    const own = line.match(/^(?:- .* · [^ ]+:|  )([\d, ]+): /);
    return own && headFile === file ? [...shown, ...own[1].split(", ").map(Number)] : shown;
  }, []);
  for (const place of places) assert.ok(numbersShownFor(place.path).includes(place.line), `${place.path}:${place.line}`);
});

test("should keep the place line as it was when the place sits in the application of the changed code", () => {
  // given
  const decisionCodeUnderReview = decisionCodeUnderReviewOn(DEPOT_CONVERTER, [DEPOT_PLACE]);

  // when
  const text = formatPlaceListText(decisionCodeUnderReview, { applicationRoots: APPLICATION_ROOTS });

  // then
  assert.match(text, /^- same module · depot\/src\/main\/java\/com\/example\/depot\/units\/WeightUnitTable\.java:9: /m);
  assert.doesNotMatch(text, /application `/);
});

test("should keep the place line as it was when the repository holds no build file to find an application by", () => {
  // given
  const decisionCodeUnderReview = decisionCodeUnderReviewOn(DEPOT_CONVERTER, [COURIER_PLACE]);

  // when
  const text = formatPlaceListText(decisionCodeUnderReview);

  // then
  assert.doesNotMatch(text, /application `/);
});

const copyFindingOf = ({ possibleFindingId, file, displayName, line, ownLines, places, confidence = "moderate" }) => ({
  possibleFindingId, file, displayName, line, ownLines, confidence,
  check: "S1", track: "DECISION", judgeType: "judge-simplicity-decision", scale: "METHOD",
  summary: "the depot converts weight units by its own table with a fallback to kilograms",
  whatWouldConfirm: confidence === "low" ? "whether both applications must convert a weight unit the same way" : "",
  quotes: [{ file, line, text: "return TABLE.getOrDefault(unit, KILOGRAM);" }],
  places: places.map(placeFile => ({ file: placeFile, lines: [14, 16], sameDecision: true })),
  alsoAt: [],
});

const ON_TO_KILOGRAMS = copyFindingOf({
  possibleFindingId: "U3|S1", file: DEPOT_CONVERTER, displayName: "WeightUnitConverter#toKilograms", line: 14, ownLines: { from: 12, to: 16 },
  places: [COURIER_CONVERTER],
});

const ON_TO_POUNDS = copyFindingOf({
  possibleFindingId: "U5|S1", file: DEPOT_CONVERTER, displayName: "WeightUnitConverter#toPounds", line: 22, ownLines: { from: 20, to: 24 },
  places: [COURIER_CONVERTER], confidence: "low",
});

test("should print 1 item with the lowest confidence when 2 abstractions name the same copy in another application", () => {
  // given
  const findings = [ON_TO_POUNDS, ON_TO_KILOGRAMS];

  // when
  const groups = buildFixGroups(findings, { applicationOf });

  // then
  assert.equal(groups.length, 1);
  assert.equal(groups[0].displayName, "WeightUnitConverter#toKilograms");
  assert.equal(groups[0].possibleFindings[0].confidence, "low");
  assert.ok(groups[0].possibleFindings[0].alsoAt.some(place => place.displayName === "WeightUnitConverter#toPounds"));
});

test("should keep 2 items when 1 of the findings also names a place in its own application", () => {
  // given
  const alsoInTheDepot = { ...ON_TO_POUNDS, places: [...ON_TO_POUNDS.places, { file: DEPOT_TABLE, lines: [9], sameDecision: true }] };

  // when
  const groups = buildFixGroups([ON_TO_KILOGRAMS, alsoInTheDepot], { applicationOf });

  // then
  assert.equal(groups.length, 2);
});

test("should keep 2 items when the findings name different copies in the other application", () => {
  // given
  const onTheCourierTable = { ...ON_TO_POUNDS, places: [{ file: COURIER_TABLE, lines: [9], sameDecision: true }] };

  // when
  const groups = buildFixGroups([ON_TO_KILOGRAMS, onTheCourierTable], { applicationOf });

  // then
  assert.equal(groups.length, 2);
});

test("should print 1 item when the copy in each application names the copy in the other", () => {
  // given
  const onTheCourierCopy = copyFindingOf({
    possibleFindingId: "U8|S1", file: COURIER_CONVERTER, displayName: "WeightUnitConverter#toKilograms", line: 14, ownLines: { from: 12, to: 16 },
    places: [DEPOT_CONVERTER],
  });

  // when
  const groups = buildFixGroups([onTheCourierCopy, ON_TO_KILOGRAMS], { applicationOf });

  // then
  assert.equal(groups.length, 1);
  assert.equal(groups[0].file, COURIER_CONVERTER);
});
