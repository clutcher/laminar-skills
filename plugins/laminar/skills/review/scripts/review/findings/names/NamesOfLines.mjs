import path from "node:path";
import { readApplicationName, CODE_GRAPH_FILE, CodeGraph, findInnermostHolding, findNamedPlaces, Scale as ScaleOfTheGraph } from "../../../code/index.mjs";
import { BodyAvailability, Scale } from "../../../abstractions/Abstraction.mjs";
import { isARunOnCode } from "../../../run-files/RunFactsForm.mjs";
import { readStoredCodeGraphIfPresent } from "../../abstractions/StoredCodeGraph.mjs";
import { ReportedCode } from "../JudgedCode.mjs";
import { CoveringTests } from "./CoveringTests.mjs";
import { METHOD_MARK } from "./EnclosingMark.mjs";
import { readFirstLineOfThePlace, stripLeadingDotSlash } from "./PlaceKeys.mjs";
import { convertToScale, convertToScaleOfTheGraph } from "./ScalesOfTheGraph.mjs";

const THE_COVERING_TEST_FIELD = "test";

const NAMED_PLACE_FIELDS = Object.freeze(["abstractionPlace", "entry", "exit", THE_COVERING_TEST_FIELD]);

const NAMED_PLACE_LIST_FIELDS = Object.freeze(["takenBy", "branches"]);

const readScaleOfTheShownName = shownName => (String(shownName).includes(METHOD_MARK) ? Scale.METHOD : Scale.CLASS);

const createNamedPlace = ({ shownName, scale, lines }) => ({ displayName: shownName, scale: convertToScaleOfTheGraph(scale), ...lines });

function listJudgedCodes({ runFacts, abstractionsFile }) {
  const fieldGroups = (runFacts.fieldGroups ?? []).map(({ ids }) => ids);
  const singleIds = (runFacts.judgedOrder ?? []).map(({ id }) => id).filter(id => abstractionsFile.findAbstractionOrDecision(id) !== undefined && !fieldGroups.flat().includes(id));
  return [...singleIds.map(id => [id]), ...fieldGroups].map(ids => new ReportedCode(ids, { runFacts, abstractionsFile }));
}

// A method that a type only declares has a body that nobody gives, and its line is named by the type.
const isDeclaredWithNoBody = ({ first }) => first.scale === Scale.METHOD && first.body?.availability === BodyAvailability.NOT_GIVEN;

const groupNamedPlacesByFile = given => new Map([...Map.groupBy(listJudgedCodes(given).filter(code => code.lines !== null && !isDeclaredWithNoBody(code)), ({ path: file }) => file)].map(([file, codes]) => [file, codes.map(createNamedPlace)]));

// The name of the innermost abstraction that holds a line. A run on code asks the code graph for every file, and a document and a shape take the judged abstractions that have lines.
export class NamesOfLines {
  constructor(runFolder, { runFacts, abstractionsFile }) {
    this.runFolder = runFolder;
    this.isOnCode = isARunOnCode(runFacts);
    this.applicationRoots = runFacts.applicationRoots ?? [];
    this.namedPlacesByFileMap = this.isOnCode ? new Map() : groupNamedPlacesByFile({ runFacts, abstractionsFile });
  }

  listNamedPlacesIn(file) {
    if (!this.namedPlacesByFileMap.has(file)) {
      this.namedPlacesByFileMap.set(file, this.isOnCode ? findNamedPlaces(this.readCodeGraph(), file, readApplicationName(file, this.applicationRoots)) : []);
    }
    return this.namedPlacesByFileMap.get(file);
  }

  readCodeGraph() {
    this.codeGraph ??= CodeGraph.createFromJSON(readStoredCodeGraphIfPresent(path.join(this.runFolder, CODE_GRAPH_FILE), new CodeGraph().toJSON()));
    return this.codeGraph;
  }

  readCoveringTests() {
    this.coveringTests ??= new CoveringTests(this.readCodeGraph(), (file, line) => this.findNamedPlaceAt(file, line));
    return this.coveringTests;
  }

  findNamedPlaceAt(file, line) {
    return findInnermostHolding(this.listNamedPlacesIn(stripLeadingDotSlash(file)), line, namedPlace => namedPlace);
  }

  readShownNameAt(file, line) {
    const namedPlace = this.findNamedPlaceAt(file, line);
    return namedPlace ? namedPlace.displayName : `${stripLeadingDotSlash(file)}:${line}`;
  }

  readScaleAt(file, line, shownName) {
    const namedPlace = this.findNamedPlaceAt(file, line);
    return convertToScale(namedPlace?.scale) ?? readScaleOfTheShownName(shownName);
  }

  namePlace(place) {
    if (!place || !place.file) return place;
    const { displayName, ...unnamed } = place;
    return { ...unnamed, ...this.namePlaceAt(place.file, Number(place.line) || 0) };
  }

  namePlaceAt(file, line) {
    const normalized = stripLeadingDotSlash(file);
    return { file: normalized, line, shownName: this.readShownNameAt(normalized, line) };
  }

  nameThePlacesOf(finding) {
    const named = {};
    for (const field of NAMED_PLACE_FIELDS) if (finding[field]) named[field] = field === THE_COVERING_TEST_FIELD ? this.nameTheCoveringTest(finding[field]) : this.namePlace(finding[field]);
    for (const field of NAMED_PLACE_LIST_FIELDS) if (finding[field]) named[field] = [].concat(finding[field]).map(place => this.namePlace(place));
    return named;
  }

  // A line inside a helper of the tests names the test method that calls the helper, or the helper and its tests where several call it.
  nameTheCoveringTest(place) {
    if (!place || !place.file) return place;
    const { displayName, callingTestNames, ...withoutCallers } = place;
    const file = stripLeadingDotSlash(place.file);
    const line = Number(place.line) || 0;
    return { ...withoutCallers, file, line, ...this.findNameOfTheCoveringTestAt(file, line) };
  }

  findNameOfTheCoveringTestAt(file, line) {
    const namedPlace = this.findNamedPlaceAt(file, line);
    if (!namedPlace || namedPlace.scale !== ScaleOfTheGraph.METHOD.name) return { shownName: this.readShownNameAt(file, line) };
    const tests = this.readCoveringTests().findTestsReaching(file, namedPlace);
    if (tests.length === 1) return { shownName: tests[0].displayName };
    if (tests.length > 1) return { shownName: namedPlace.displayName, callingTestNames: tests.map(test => test.displayName) };
    return { shownName: namedPlace.displayName };
  }

  nameFirstLineOf(place) {
    return this.namePlaceAt(place.file, readFirstLineOfThePlace(place));
  }
}
