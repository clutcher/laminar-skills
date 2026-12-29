import { namesTheSubject } from "./Abstraction.mjs";
import { readHeading } from "./SourcePlace.mjs";

const WHITESPACE_PATTERN = /\s+/g;

const ONLY_BRACKETS_PATTERN = /^[()[\]{};,]*$/;

export const collapseWhitespace = text => text.replace(WHITESPACE_PATTERN, " ").trim();

export const hasContent = statedText => statedText !== undefined && statedText.text.trim() !== "";

export const readText = statedText => (hasContent(statedText) ? collapseWhitespace(statedText.text) : undefined);

export const readName = abstraction => (abstraction === undefined || abstraction.name.trim() === "" ? undefined : collapseWhitespace(abstraction.name));

export const isNamedByItsDecision = abstraction => hasContent(abstraction.decision) && readName(abstraction) === readText(abstraction.decision);

export const numberTheLines = lines => lines.map((line, index) => ({ number: index + 1, ...line }));

export const readColumnName = statedText => statedText.cell?.columnName;

export const readTextWithTheHeaders = statedText => statedText.cell?.textWithTheHeaders;

export const createColumnLabel = statedText => (readColumnName(statedText) === undefined ? "" : `${collapseWhitespace(readColumnName(statedText))}: `);

export function readTextWithItsHeaders(statedText) {
  const textWithTheHeaders = readTextWithTheHeaders(statedText);
  return textWithTheHeaders === undefined ? `${createColumnLabel(statedText)}${readText(statedText)}` : collapseWhitespace(textWithTheHeaders);
}

export const createKeyOfTheStatedText = statedText => `${statedText.place.source}:${statedText.place.fromLine}|${readColumnName(statedText) ?? ""}|${collapseWhitespace(statedText.text)}`;

function listPlacedLines({ text, place }, abstractionId) {
  const textLines = text.split("\n");
  const { fromLine, toLine } = place;
  const standsLineForLine = textLines.length === toLine - fromLine + 1;
  return textLines
    .map((textLine, index) => ({
      text: collapseWhitespace(textLine),
      abstractionId,
      place: standsLineForLine ? { ...place, fromLine: fromLine + index, toLine: fromLine + index } : place,
    }))
    .filter(line => line.text !== "");
}

export function listLinesOfTheStatedText(statedText, abstractionId) {
  if (!hasContent(statedText)) return [];

  const columnLabel = createColumnLabel(statedText);
  const columnName = readColumnName(statedText);
  return listPlacedLines(statedText, abstractionId)
    .filter(line => columnLabel !== "" || !ONLY_BRACKETS_PATTERN.test(line.text))
    .map(line => ({ ...line, text: `${columnLabel}${line.text}`, sourceText: line.text, ...(columnName === undefined ? {} : { columnName }) }));
}

export function listLinesOfTheBody(statedText, abstractionId) {
  if (!hasContent(statedText)) return [];

  const lines = [];
  for (const line of listPlacedLines(statedText, abstractionId)) {
    const lineBefore = lines.at(-1);
    if (lineBefore !== undefined && ONLY_BRACKETS_PATTERN.test(line.text)) lineBefore.text = `${lineBefore.text} ${line.text}`;
    else lines.push({ ...line, sourceText: line.text });
  }
  return lines;
}

export function findSubjectOfThePlace(place, abstractions) {
  const { source, fromLine } = place;
  const heading = readHeading(place);
  const subjectsOfTheName = abstractions.filter(abstraction => namesTheSubject(abstraction) && abstraction.name === heading);
  return subjectsOfTheName.findLast(({ namePlace }) => namePlace.source === source && namePlace.fromLine <= fromLine);
}

export function standsInTheOwnText(place, abstraction, abstractions) {
  const subject = findSubjectOfThePlace(place, abstractions);
  if (subject !== undefined) return subject.id === abstraction.id;
  return !namesTheSubject(abstraction) && place.source === abstraction.namePlace.source;
}
