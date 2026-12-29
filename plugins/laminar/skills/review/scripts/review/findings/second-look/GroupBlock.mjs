import { findJudgeType } from "../../../checks/CheckText.mjs";
import { NO_CHANGED_LINE } from "../../prepare/formats/ChangedLinesText.mjs";
import { LINES_OF_CONTEXT } from "../../prepare/abstractions/walks/entryBoundaries/EntryBoundaryCallers.mjs";
import { LISTED_FILE_LINE_NUMBER } from "../lines/LineCheck.mjs";
import { isAConsideration } from "../marks/Considerations.mjs";
import { convertToScaleOfTheGraph } from "../names/ScalesOfTheGraph.mjs";
import { Scale } from "../../../abstractions/Abstraction.mjs";

const EVERY_FILE_NAMED = "";

const QUOTED_MARK = ">";
const CONTEXT_MARK = " ";
const NO_BELONGING_ANSWERS = "Belonging answers: none";
const NOTHING_TO_CONSIDER = "none";

export const listBelongingAnswers = finding => [].concat(finding.belongingAnswers ?? []).filter(Boolean);

export const formatBelongingAnswerLines = belongingAnswers => (belongingAnswers.length
  ? ["Belonging answers:", ...belongingAnswers.map(answer => `- ${typeof answer === "string" ? answer : JSON.stringify(answer)}`)]
  : [NO_BELONGING_ANSWERS]);

const quoteWithItsContext = ({ file, line, text }, shownLines) => ({ file, line, text, context: shownLines.listLinesAround(file, line, LINES_OF_CONTEXT) });

const listPlacesRead = quotedLines => quotedLines
  .flatMap(quoted => [quoted, ...quoted.context.map(around => ({ file: quoted.file, line: around.line }))])
  .filter(place => place.file);

const listAddedListedFiles = (quotedLines, changedLines) => quotedLines
  .filter(quoted => changedLines.isAdded(quoted.file))
  .map(quoted => ({ file: quoted.file, line: LISTED_FILE_LINE_NUMBER }));

const listCallerPlaces = callers => callers.flatMap(caller => [caller, ...(caller.context ?? []).map(around => ({ file: caller.file, line: around.line }))]);

function formatChangedLinesByFile(places, changedLines) {
  const placesByFileMap = Map.groupBy(places, ({ file }) => file);
  return new Map([...placesByFileMap].map(([file, ofTheFile]) => [file, changedLines.formatListedInTheFile(file, ofTheFile.map(({ line }) => line))]));
}

function collectShownLines(quotedLines) {
  const shownLinesByFileMap = new Map();
  for (const quoted of quotedLines) {
    if (!shownLinesByFileMap.has(quoted.file)) shownLinesByFileMap.set(quoted.file, new Map());
    const shown = shownLinesByFileMap.get(quoted.file);
    for (const around of quoted.context ?? []) {
      if (!shown.has(around.line)) shown.set(around.line, { text: around.text, isQuoted: false, quotedTexts: [] });
    }
    const line = Number(quoted.line) || 0;
    if (!shown.has(line)) shown.set(line, { text: null, isQuoted: false, quotedTexts: [] });
    const shownLine = shown.get(line);
    if (shownLine.text === quoted.text) shownLine.isQuoted = true;
    else if (!shownLine.quotedTexts.includes(quoted.text)) shownLine.quotedTexts.push(quoted.text);
  }
  return shownLinesByFileMap;
}

const formatCodeLine = (mark, line, text) => `${mark} ${line}: ${text}`;

const formatCodeLines = shown => [...shown]
  .sort(([left], [right]) => left - right)
  .flatMap(([line, { text, isQuoted, quotedTexts }]) => [
    ...(text === null ? [] : [formatCodeLine(isQuoted ? QUOTED_MARK : CONTEXT_MARK, line, text)]),
    ...quotedTexts.map(quotedText => formatCodeLine(QUOTED_MARK, line, quotedText)),
  ]);

const formatFileBlocks = (quotedLines, changedLinesByFileMap) => [...collectShownLines(quotedLines)].flatMap(([file, shown]) => [
  changedLinesByFileMap.has(file) ? `File: ${file} · Changed lines: ${changedLinesByFileMap.get(file)}` : `File: ${file}`,
  ...formatCodeLines(shown),
]);

// 1 group of findings as the verifier reads it: its head, the lines that its findings quote with the lines around them, and who calls the entry.
export class GroupBlock {
  constructor(group, { shownLines, changedLines }) {
    this.group = group;
    this.callers = group.callers ?? [];
    this.quotedLines = group.findings.flatMap(finding => finding.citedLines).map(cited => quoteWithItsContext(cited, shownLines));
    const listedFiles = group.scale === Scale.MODULE ? listAddedListedFiles(this.quotedLines, changedLines) : [];
    const places = [...listPlacesRead(this.quotedLines), ...listedFiles, ...listCallerPlaces(this.callers)];
    this.changedQuotedLines = changedLines.formatListedLines(EVERY_FILE_NAMED, this.quotedLines.filter(({ file }) => file));
    this.changedLines = changedLines.formatListedLines(EVERY_FILE_NAMED, places);
    this.changedLinesByFileMap = formatChangedLinesByFile(places, changedLines);
  }

  format() {
    const { id, shownName, scale, judgeType, inChange, findings } = this.group;
    const [lead] = findings;
    const listCheckIds = listed => [...new Set(listed.map(finding => finding.checkId))].join(", ");
    return [
      `Item: ${id} · \`${shownName}\``,
      `Checks: ${listCheckIds(findings)}`,
      `To consider: ${listCheckIds(findings.filter(isAConsideration)) || NOTHING_TO_CONSIDER}`,
      `Judge type: ${findJudgeType(lead.checkId, convertToScaleOfTheGraph(scale), judgeType) ?? ""}`,
      `In change: ${inChange === false ? "no" : "yes"} · changed quoted lines: ${this.changedQuotedLines || NO_CHANGED_LINE}`,
      ...formatBelongingAnswerLines(findings.flatMap(listBelongingAnswers)),
      ...formatFileBlocks(this.quotedLines, this.changedLinesByFileMap),
      ...this.callers.flatMap(caller => [`Caller: application \`${caller.application ?? ""}\``, ...formatFileBlocks([caller], this.changedLinesByFileMap)]),
    ].join("\n");
  }
}
