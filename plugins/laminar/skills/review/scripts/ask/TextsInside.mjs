import { Scale, isAStatementAboutTheName, namesTheSubject } from "../abstractions/Abstraction.mjs";
import { isARemoval } from "../abstractions/AbstractionChange.mjs";
import { collapseWhitespace, hasContent, isNamedByItsDecision, listLinesOfTheBody, listLinesOfTheStatedText, numberTheLines, readName, standsInTheOwnText } from "../abstractions/StatedLines.mjs";
import { listStatedTextsOfTheName } from "../enrichments/StatedTextReading.mjs";
import { findTextOnTheHeading } from "../enrichments/declarations/TextOnTheHeading.mjs";
import { holdsOnlyAnEllipsis } from "../abstractions/text-forms/MethodBodyReading.mjs";
import { getPlaceOrder, formatAround, hasRelationText } from "./RelationFields.mjs";

const COLUMN_SEPARATOR = " | ";

const listStatedTexts = (abstraction, enrichments) => [...listStatedTextsOfTheName(abstraction, enrichments), abstraction.decision, ...(abstraction.limits ?? [])].filter(hasContent).filter(isAStatementAboutTheName);

function addTheNameOfTheAbstraction(line, abstraction, heading) {
  const name = readName(abstraction);
  const needsNoName = abstraction.id === heading.id || name === undefined || isNamedByItsDecision(abstraction) || line.text.toLowerCase().includes(name.toLowerCase());
  return needsNoName ? line : { ...line, text: `${name}${COLUMN_SEPARATOR}${line.text}` };
}

function createLineOfTheMessage({ fromId, toId, statement: { text, place }, surroundingBlocks }, indexedFile) {
  const ends = `${readName(indexedFile.findAbstractionOrDecision(fromId))} to ${readName(indexedFile.findAbstractionOrDecision(toId))}`;
  const inside = formatAround(surroundingBlocks);
  const sourceText = collapseWhitespace(text);
  return { text: `${ends}: ${sourceText}${inside === undefined ? "" : `${COLUMN_SEPARATOR}inside: ${inside}`}`, sourceText, abstractionId: fromId, place };
}

const createKeyOfTheLine = ({ sourceText, place }) => `${place.source}:${place.fromLine}\n${sourceText.toLowerCase()}`;

function keepOneLineOfEachColumn(linesWithTheSameText) {
  const linesOfAColumn = linesWithTheSameText.filter(({ columnName }) => columnName !== undefined);
  if (linesOfAColumn.length === 0) return [linesWithTheSameText[0]];
  return [...Map.groupBy(linesOfAColumn, ({ columnName }) => columnName).values()].map(([firstLine]) => firstLine);
}

const listDistinctLines = lines => [...Map.groupBy(lines, createKeyOfTheLine).values()].flatMap(keepOneLineOfEachColumn);

function listTextsUnderTheHeading(heading, abstractionsFile, indexedFile) {
  const { relations, enrichments } = abstractionsFile;
  const abstractions = indexedFile.listAbstractionsAndDecisions();
  const standsUnderTheHeading = ({ place }) => standsInTheOwnText(place, heading, abstractions);
  const statingAbstractions = [heading, ...abstractions.filter(({ id }) => id !== heading.id)].filter(abstraction => !isARemoval(indexedFile.findChange(abstraction.id)));
  const statedLines = statingAbstractions.flatMap(abstraction => listStatedTexts(abstraction, enrichments)
    .filter(standsUnderTheHeading)
    .flatMap(statedText => listLinesOfTheStatedText(statedText, abstraction.id))
    .map(line => addTheNameOfTheAbstraction(line, abstraction, heading)));
  const messageLines = relations.filter(message => hasRelationText(message) && standsUnderTheHeading(message.statement)).map(message => createLineOfTheMessage(message, indexedFile));
  return listDistinctLines([...statedLines, ...messageLines]).sort(getPlaceOrder(abstractionsFile));
}

function listLinesOfTheMethod({ id, internals, furtherStatements = [] }) {
  const bodyOfCode = [internals, ...furtherStatements].find(statedText => statedText?.isABodyOfCode);
  if (bodyOfCode !== undefined && holdsOnlyAnEllipsis(bodyOfCode.text)) return [];
  return listLinesOfTheBody(bodyOfCode ?? internals, id);
}

export function listTextsInside(abstraction, abstractionsFile, indexedFile) {
  if (namesTheSubject(abstraction) || findTextOnTheHeading(abstractionsFile.enrichments, abstraction.id) !== undefined) return numberTheLines(listTextsUnderTheHeading(abstraction, abstractionsFile, indexedFile));
  return abstraction.scale === Scale.METHOD ? numberTheLines(listLinesOfTheMethod(abstraction)) : [];
}
