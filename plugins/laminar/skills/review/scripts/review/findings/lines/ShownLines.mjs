import { chooseRepositoryToRead } from "../../../code/index.mjs";
import { DECLARATIONS_OF_THE_ENRICHMENTS_OF_A_SOURCE } from "../../../enrichments/declarations/SourceEnrichments.mjs";
import { NAMED_DECLARATIONS } from "../../../enrichments/declarations/NamedDeclarations.mjs";
import { OUTSIDE_DECLARATION } from "../../../enrichments/declarations/OutsideDeclaration.mjs";
import { POSSIBLE_PLACES_OF_THE_SAME_DECISION } from "../../../enrichments/declarations/PossiblePlacesOfTheSameDecision.mjs";
import { REACHING_TESTS } from "../../../enrichments/declarations/ReachingTests.mjs";
import { SLICE } from "../../../enrichments/declarations/Slice.mjs";
import { DECISION_JUDGE, IO_PATHS_JUDGE, isAModuleJudge, readsTheNamedDeclarations, TEST_PLAN_JUDGE } from "../../../checks/JudgeType.mjs";
import { TOP_FOLDER } from "../../abstractions/TopFolder.mjs";
import { FILE_LIST_SECTIONS, isAStoppedLine, readListedPath, readListedText } from "../../prepare/formats/SliceFormat.mjs";
import { readEndMethodOfTheLoops } from "../LoopsOfTheEndMethod.mjs";
import { JudgedCode, readPathOfTheAbstraction } from "../JudgedCode.mjs";
import { createFileAndLineKey, stripLeadingDotSlash } from "../names/PlaceKeys.mjs";
import { LISTED_FILE_LINE_NUMBER } from "./LineCheck.mjs";
import { RepositoryLines } from "./RepositoryLines.mjs";

export const flattenText = given => String(given == null ? "" : given).replace(/\s+/g, " ").trim();

const listSections = code => code.listItems(SLICE, "section").map(({ name, items }) => ({ name, lines: items.listByRole("line") }));

const isAListOfFiles = ({ name }) => FILE_LIST_SECTIONS.has(name);

export const readSourceRoot = code => (isAModuleJudge(code.judgeType) ? code.findItem(SLICE, "sourceFolder")?.place.source : undefined);

const listFilesOfTheItems = items => items.flatMap(({ place, items: innerItems = [] }) => [...(place === undefined ? [] : [place.source]), ...listFilesOfTheItems(innerItems)]);

const listFilesOfTheEnrichment = (code, declaration, role) => listFilesOfTheItems(code.listItems(declaration, role).map(({ role: _, items, ...fields }) => ({ ...fields, items: items.convertToJson() })));

const listFilesOfTheFoundPlaces = code => code.listItems(POSSIBLE_PLACES_OF_THE_SAME_DECISION, "sameWords").flatMap(({ items }) => items.listByRole("foundPlace")).map(({ place }) => place.source);

const listFilesOfTheTestPlan = code => [
  ...code.abstractions.map(readPathOfTheAbstraction),
  ...code.listItemsOfEachAbstraction(REACHING_TESTS).flatMap(items => [...items.listByRole("test"), ...items.listByRole("topClass")]).map(({ place }) => place.source),
];

const listFilesOfTheDeclarations = code => [...listFilesOfTheEnrichment(code, NAMED_DECLARATIONS, "declaration"), ...listFilesOfTheEnrichment(code, OUTSIDE_DECLARATION, "line")];

const LIST_FILES_BY_JUDGE_TYPE_MAP = new Map([
  [DECISION_JUDGE, listFilesOfTheFoundPlaces],
  [TEST_PLAN_JUDGE, listFilesOfTheTestPlan],
  [IO_PATHS_JUDGE, code => readEndMethodOfTheLoops(code).files],
]);

// The files that a judge may open at any line, because its file lists places in them.
function collectFilesToOpen(code) {
  const listFiles = LIST_FILES_BY_JUDGE_TYPE_MAP.get(code.judgeType) ?? (readsTheNamedDeclarations(code.judgeType) ? listFilesOfTheDeclarations : () => []);
  return new Set(listFiles(code));
}

function indexListedFiles(code) {
  const sections = listSections(code);
  const filesWithNumberedLines = new Set(sections.filter(section => !isAListOfFiles(section)).flatMap(({ lines }) => lines).filter(({ place }) => place?.fromLine !== undefined).map(({ place }) => place.source));
  return new Map(sections.filter(isAListOfFiles).flatMap(({ lines }) => lines.map(({ text }) => text)).filter(text => !isAStoppedLine(text))
    .map(text => [readListedPath(text), { text: flattenText(text), showsLines: filesWithNumberedLines.has(readListedPath(text)) }])
    .filter(([file, { text }]) => file && text));
}

// The text of each line that the judges were shown, by its place. 1 place has 1 text in the whole run.
export class ShownLines {
  constructor(given) {
    this.given = given;
    this.textByPlaceMap = new Map();
    this.codeByCallIdMap = new Map();
    this.repositoryLines = new RepositoryLines(chooseRepositoryToRead(given.runFacts.mode, given.runFacts.target) || "");
    this.keepTheLinesOfTheSlices();
    this.keepThePlacedTexts();
  }

  keepTheLinesOfTheSlices() {
    for (const { target, items } of this.given.enrichments.listEnrichments(SLICE)) {
      const path = readPathOfTheAbstraction(this.given.abstractionsFile.findAbstractionOrDecision(target.ids[0]));
      for (const section of items.listByRole("section")) for (const line of section.items.listByRole("line")) this.keepTheLineOfASlice(line, section, path);
    }
  }

  keepTheLineOfASlice({ place, text }, section, path) {
    if (isAListOfFiles(section)) return this.keepTheText(readListedText(text), LISTED_FILE_LINE_NUMBER, text);
    if (place?.fromLine !== undefined) return this.keepTheText(place.source, place.fromLine, text);
    // The folder at the top has the empty path, which no judge can cite, so a point names it.
    return this.keepTheText(path || TOP_FOLDER, LISTED_FILE_LINE_NUMBER, text);
  }

  // Of 2 texts at 1 place the one of the earlier declaration stands.
  keepThePlacedTexts() {
    const enrichmentsByNameMap = Map.groupBy(this.given.enrichments.listEveryEnrichment(), ({ name }) => name);
    for (const { items } of DECLARATIONS_OF_THE_ENRICHMENTS_OF_A_SOURCE.flatMap(({ name }) => enrichmentsByNameMap.get(name) ?? [])) {
      for (const { place, text } of items.listPlacedTexts()) this.keepTheText(place.source, place.fromLine ?? LISTED_FILE_LINE_NUMBER, text);
    }
  }

  keepTheText(file, line, text) {
    const flat = flattenText(text);
    const key = createFileAndLineKey(file, line);
    if (flat && !this.textByPlaceMap.has(key)) this.textByPlaceMap.set(key, flat);
  }

  readFactsOfTheCall(code) {
    const { id } = code.judgeCall;
    if (!this.codeByCallIdMap.has(id)) this.codeByCallIdMap.set(id, { filesToOpen: collectFilesToOpen(code), listedFiles: indexListedFiles(code), sourceRoot: readSourceRoot(code) });
    return this.codeByCallIdMap.get(id);
  }

  readTextAt(file, line) {
    return this.textByPlaceMap.get(createFileAndLineKey(file, line)) || "";
  }

  readListedFileText(code, file, line) {
    const listedFile = this.readFactsOfTheCall(code).listedFiles.get(stripLeadingDotSlash(file));
    if (!listedFile) return "";
    const namesALineItDoesNotShow = listedFile.showsLines && line > LISTED_FILE_LINE_NUMBER;
    return namesALineItDoesNotShow ? "" : listedFile.text;
  }

  findFileFromTheSourceRoot(code, file) {
    const { sourceRoot } = this.readFactsOfTheCall(code);
    const named = stripLeadingDotSlash(file);
    return sourceRoot && !named.startsWith(`${sourceRoot}/`) ? `${sourceRoot}/${named}` : null;
  }

  readTextShownToTheJudge(code, file, line) {
    return this.readTextAt(file, line) || this.readTextOfAFileToOpen(this.readFactsOfTheCall(code).filesToOpen, file, line);
  }

  readTextOfAFileToOpen(filesToOpen, file, line) {
    if (!this.repositoryLines.holdsARepository() || !filesToOpen.has(stripLeadingDotSlash(file))) return "";
    return flattenText(this.repositoryLines.readFileLines(file)[Number(line) - 1]);
  }

  collectEveryFileToOpen() {
    this.everyFileToOpen ??= new Set(this.given.runFacts.judgeCalls.flatMap(judgeCall => [...this.readFactsOfTheCall(new JudgedCode(judgeCall, this.given)).filesToOpen]));
    return this.everyFileToOpen;
  }

  listLinesAround(file, line, lineCount) {
    const around = Math.floor(lineCount / 2);
    const found = [];
    for (let at = Number(line) - around; at <= Number(line) + around; at++) {
      const text = this.readTextAt(file, at) || this.readTextOfAFileToOpen(this.collectEveryFileToOpen(), file, at);
      if (text) found.push({ line: at, text });
    }
    return found;
  }
}
