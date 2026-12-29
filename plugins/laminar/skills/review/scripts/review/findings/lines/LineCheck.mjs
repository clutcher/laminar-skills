import { listLinesOfThePlace } from "../names/PlaceKeys.mjs";
import { NO_LINES_OF_A_JUDGE_FILE } from "./LinesOfTheJudgeFile.mjs";

export const LISTED_FILE_LINE_NUMBER = 0;

const FIELDS_THAT_NAME_LINES = Object.freeze(["evidence", "alsoAt", "places", "abstractionPlace", "entry", "exit", "test", "takenBy", "branches"]);

const PLACE_FIELDS = Object.freeze(["abstractionPlace", "entry", "exit", "test"]);

const PLACE_LIST_FIELDS = Object.freeze(["takenBy", "branches"]);

const readLineNumbers = place => {
  const numbered = listLinesOfThePlace(place);
  return numbered.length ? numbered : [LISTED_FILE_LINE_NUMBER];
};

const stripTheClosingSlash = file => String(file).replace(/\/+$/, "");

const listLinesNamedInTheField = (finding, field) => [].concat(finding[field] || []).filter(place => place && place.file)
  .flatMap(place => readLineNumbers(place).map(line => ({ field, file: stripTheClosingSlash(place.file), line })));

function collectNamedLines(finding) {
  const lineByPlaceMap = new Map();
  for (const named of FIELDS_THAT_NAME_LINES.flatMap(field => listLinesNamedInTheField(finding, field))) {
    const key = `${named.file}:${named.line}`;
    if (!lineByPlaceMap.has(key)) lineByPlaceMap.set(key, named);
  }
  return [...lineByPlaceMap.values()];
}

const createRepairedLine = (named, place, text) => ({ field: named.field, file: place.file, line: place.line, text, namedAs: { file: named.file, line: named.line } });

const findTheListedFile = (named, code, shownLines) => {
  const text = shownLines.readListedFileText(code, named.file, named.line);
  return text ? createRepairedLine(named, { file: named.file, line: LISTED_FILE_LINE_NUMBER }, text) : null;
};

const findTheLineOfTheJudgeFile = (named, shownLines, linesOfTheJudgeFile) => {
  const place = linesOfTheJudgeFile.findPlace(named.line);
  const text = place ? shownLines.readTextAt(place.file, place.line) : "";
  return text ? createRepairedLine(named, place, text) : null;
};

const findTheNamedLine = (named, code, shownLines, linesOfTheJudgeFile) => {
  const text = shownLines.readTextShownToTheJudge(code, named.file, named.line);
  if (text) return { ...named, text };
  return findTheListedFile(named, code, shownLines) || findTheLineOfTheJudgeFile(named, shownLines, linesOfTheJudgeFile);
};

const findTheLineNamedFromTheSourceRoot = (named, code, shownLines) => {
  const file = shownLines.findFileFromTheSourceRoot(code, named.file);
  const found = file ? findTheNamedLine({ ...named, file }, code, shownLines, NO_LINES_OF_A_JUDGE_FILE) : null;
  return found ? { ...found, namedAs: { file: named.file, line: named.line } } : null;
};

const isTheNamedPlace = (place, named) => named !== undefined && named.file === place.file && String(named.line) === String(place.line);

const findRepairedPlace = (place, confirmedLines) => {
  const repaired = confirmedLines.find(({ namedAs }) => isTheNamedPlace(place, namedAs));
  return repaired ? { ...place, file: repaired.file, line: repaired.line } : place;
};

const repairNamedPlaces = (finding, confirmedLines) => {
  const repaired = {};
  for (const field of PLACE_FIELDS) if (finding[field]) repaired[field] = findRepairedPlace(finding[field], confirmedLines);
  for (const field of PLACE_LIST_FIELDS) if (finding[field]) repaired[field] = [].concat(finding[field]).map(place => findRepairedPlace(place, confirmedLines));
  return repaired;
};

const isConfirmed = ({ text }) => text !== undefined;

// Each line that a finding names is read back from what the judge was shown. A finding with no confirmed line is dropped.
export function checkTheLines(finding, code, shownLines, linesOfTheJudgeFile = NO_LINES_OF_A_JUDGE_FILE) {
  const lines = collectNamedLines(finding).map(named => findTheNamedLine(named, code, shownLines, linesOfTheJudgeFile) || findTheLineNamedFromTheSourceRoot(named, code, shownLines) || named);
  const citedLines = lines.filter(isConfirmed);
  if (!citedLines.length) return { isDropped: true, lines };
  return { isDropped: false, repairedLines: citedLines.filter(({ namedAs }) => namedAs), finding: { ...finding, ...repairNamedPlaces(finding, citedLines), citedLines, linesNotInTheCode: lines.filter(line => !isConfirmed(line)) } };
}
