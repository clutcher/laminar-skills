import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { CalledUnchangedBodies } = await import(path.join(scripts, "review/findings/second-look/CalledUnchangedBodies.mjs"));
const { MAX_CALLED_BODY_LINES, MAX_CALLING_METHODS } = await import(path.join(scripts, "review/prepare/abstractions/slices/CodeSlice.mjs"));

const DESK = "src/CheckInDesk.java";
const FARES = "src/FareBook.java";

const DESK_TEXT = ["class CheckInDesk {", "  Boarding board(Passenger passenger) {", "    return new Boarding(fareBook.fareOf(passenger));", "  }", "}"].join("\n");
const longBody = Array.from({ length: 20 }, (_, index) => `    step${index}();`);
const FARES_TEXT = ["class FareBook {", "  Fare fareOf(Passenger passenger) {", "    return rates.get(passenger.category());", "  }", "  void longWork() {", ...longBody, "  }", "  void other() {", "  }", "}"].join("\n");

const methodOf = (file, name, startLine, endLine, extra = {}) => ({ id: `METHOD:${file}:${name}`, scale: "METHOD", name, place: { file, startLine, endLine }, ...extra });

const GRAPH_METHODS = [
  methodOf(DESK, "board", 2, 4, { reviewId: "A4" }),
  methodOf(FARES, "fareOf", 2, 4),
  methodOf(FARES, "longWork", 5, 26),
  methodOf(FARES, "other", 27, 28),
  methodOf("src/Other.java", "other", 3, 4),
];

const finding = text => ({ id: "F1", citedLines: [{ file: DESK, line: 3, text }] });

const createRepository = () => {
  const repository = createTemporaryFolder("laminar-called-unchanged-repository-");
  fs.mkdirSync(path.join(repository, "src"));
  fs.writeFileSync(path.join(repository, DESK), DESK_TEXT);
  fs.writeFileSync(path.join(repository, FARES), FARES_TEXT);
  return repository;
};

const listFilesOfTheCalledBodies = (possibleFinding, calledUnchangedBodies) => calledUnchangedBodies.listCodeUnderReviewFilesAtThePlacesOf([possibleFinding], () => []);

const listFileNames = files => files.map(file => path.basename(file.path));

test("should give the body of a method of unchanged code that a place calls", () => {
  // given
  const repository = createRepository();

  // when
  const files = listFilesOfTheCalledBodies(finding("return new Boarding(fareBook.fareOf(passenger));"), new CalledUnchangedBodies(repository, GRAPH_METHODS));

  // then
  assert.deepEqual(files, [{ path: `${repository}/${FARES}`, text: "2: Fare fareOf(Passenger passenger) {\n3: return rates.get(passenger.category());\n4: }" }]);
});

test("should add no called body where no place calls a method of unchanged code", () => {
  // when
  const files = listFilesOfTheCalledBodies(finding("return value;"), new CalledUnchangedBodies(createRepository(), GRAPH_METHODS));

  // then
  assert.deepEqual(files, []);
});

test("should add no called body for a method under review, a method of the place itself or a name that 2 methods share", () => {
  // when
  const files = listFilesOfTheCalledBodies(finding("board(passenger); other();"), new CalledUnchangedBodies(createRepository(), GRAPH_METHODS));

  // then
  assert.deepEqual(files, []);
});

test("should cut a called body at the lines of a called body of the slice and name the cut", () => {
  // when
  const [file] = listFilesOfTheCalledBodies(finding("longWork();"), new CalledUnchangedBodies(createRepository(), GRAPH_METHODS));

  // then
  const shownLines = file.text.split("\n").filter(line => /^\d+: /.test(line));
  assert.equal(shownLines.length, MAX_CALLED_BODY_LINES);
  assert.ok(file.text.endsWith(`Stopped: limit ${MAX_CALLED_BODY_LINES}`));
});

test("should show at most the number of called methods of the slice", () => {
  // given
  const methods = Array.from({ length: MAX_CALLING_METHODS + 2 }, (_, index) => methodOf(FARES, `step${index}`, 2, 3));
  const text = methods.map(method => `${method.name}();`).join(" ");

  // when
  const files = new CalledUnchangedBodies(createRepository(), methods).listCodeUnderReviewFilesAtThePlacesOf([finding(text)], () => []);

  // then
  assert.equal(files.length, MAX_CALLING_METHODS);
});

test("should add nothing where the run reads no repository", () => {
  // when
  const files = listFilesOfTheCalledBodies(finding("fareBook.fareOf(passenger);"), new CalledUnchangedBodies("", GRAPH_METHODS));

  // then
  assert.deepEqual(files, []);
});

test("should show the method that an earlier line of the abstraction calls when the place of the possible finding calls nothing, the methods of the place first", () => {
  // given
  const possibleFinding = finding("return outcomes[index];");
  const bodyPlaces = [{ file: DESK, line: 2, text: "var outcomes = fareBook.fareOf(passenger);" }, { file: DESK, line: 3, text: "return outcomes[index];" }];

  // when
  const files = new CalledUnchangedBodies(createRepository(), GRAPH_METHODS).listCodeUnderReviewFilesAtThePlacesOf([possibleFinding], () => bodyPlaces);

  // then
  assert.deepEqual(files.map(file => path.basename(file.path)), ["FareBook.java"]);
  assert.ok(files[0].text.startsWith("2: Fare fareOf(Passenger passenger) {"));
});

test("should list the methods called on the place line before the others of the body", () => {
  // given
  const methods = ["first", "second", "third"].map((name, index) => methodOf(FARES, name, 2 + index, 3 + index));
  const possibleFinding = finding("third();");
  const bodyPlaces = [{ file: DESK, line: 2, text: "first(); second();" }];

  // when
  const shownBodies = new CalledUnchangedBodies(createRepository(), methods).listShownBodiesOf([possibleFinding], () => bodyPlaces);

  // then
  assert.deepEqual(shownBodies.map(shownBody => shownBody.method.name), ["third", "first", "second"]);
});

const CATEGORY = "src/PassengerCategory.java";

const CATEGORY_TEXT = ["class PassengerCategory {", "  Category category() {", "    return Category.ADULT;", "  }", "}"].join("\n");

test("should add the body of a method of unchanged code that a shown called body calls, after the called body", () => {
  // given
  const repository = createRepository();
  fs.writeFileSync(path.join(repository, CATEGORY), CATEGORY_TEXT);
  const methods = [...GRAPH_METHODS, methodOf(CATEGORY, "category", 2, 4)];

  // when
  const files = listFilesOfTheCalledBodies(finding("return new Boarding(fareBook.fareOf(passenger));"), new CalledUnchangedBodies(repository, methods));

  // then
  assert.deepEqual(listFileNames(files), ["FareBook.java", "PassengerCategory.java"]);
});

test("should show at most the number of called methods of the slice across the called bodies and the bodies they call", () => {
  // given
  const repository = createRepository();
  const steps = Array.from({ length: 20 }, (_, index) => `  void step${index}() {\n  }`);
  fs.writeFileSync(path.join(repository, "src/Steps.java"), ["class Steps {", ...steps, "}"].join("\n"));
  const methods = [methodOf(FARES, "longWork", 5, 26), ...Array.from({ length: 20 }, (_, index) => methodOf("src/Steps.java", `step${index}`, 2 + 2 * index, 3 + 2 * index))];

  // when
  const shownBodies = new CalledUnchangedBodies(repository, methods).listShownBodiesOf([finding("longWork();")], () => []);

  // then
  assert.equal(shownBodies.length, MAX_CALLING_METHODS);
  assert.equal(shownBodies[0].method.name, "longWork");
});
