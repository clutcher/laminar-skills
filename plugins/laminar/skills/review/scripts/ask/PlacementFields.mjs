import { isARemoval } from "../abstractions/AbstractionChange.mjs";
import { collapseWhitespace } from "../abstractions/StatedLines.mjs";
import { AbstractionsFile } from "../abstractions/file/AbstractionsFile.mjs";
import { findPiecesOfTheInternals } from "../enrichments/declarations/PiecesOfTheInternals.mjs";
import { readNameOfTheTreeLine } from "../abstractions/text-forms/TreeLineReading.mjs";

const WORDS_OF_THE_TEXT_ALONE = 110;

const WORDS_OF_THE_TEXT_ON_A_LINE = 28;

const WORDS_OF_THE_NAME_ON_A_LINE = 20;

const CUT_MARK = " ...";

const MARKS_OF_A_TEXT = /<!--.*?-->|\]\([^)]*\)|[*`[\]]/gs;

const MARK_BEFORE_THE_NAME = /^(?:#+\s*|[-+]\s+|[\s│|]*[|+\\]?-{2,}\s+|[\s│├└─]+)/;

const MARK_AFTER_THE_NAME = /^[:.]\s*/;

const CELL_SEPARATOR = " | ";

const removeMarks = text => text.replace(MARKS_OF_A_TEXT, "").trim();

const splitIntoWords = text => text.split(/\s+/).filter(word => word !== "");

function cutToTheWords(text, wordCount) {
  const words = splitIntoWords(text);
  return words.length <= wordCount ? words.join(" ") : `${words.slice(0, wordCount).join(" ")}${CUT_MARK}`;
}

// A line of a folder tree states only the last name of its path.
function findNameAsTheTextStatesIt(name, textFromTheName) {
  if (textFromTheName.startsWith(name)) return name;
  const possibleNames = [readNameOfTheTreeLine(textFromTheName), splitIntoWords(textFromTheName)[0]];
  return possibleNames.find(possibleName => possibleName !== undefined && name.endsWith(`/${possibleName}`));
}

function removeTheNameFromTheText(name, text) {
  if (name === undefined) return text;

  const textFromTheName = text.replace(MARK_BEFORE_THE_NAME, "");
  const statedName = findNameAsTheTextStatesIt(name, textFromTheName);
  return statedName === undefined ? text : textFromTheName.slice(statedName.length).replace(MARK_AFTER_THE_NAME, "");
}

const formatCell = ({ columnName }, text) => (columnName === undefined ? text : `${removeMarks(columnName)}: ${text}`);

function formatCells([nameCell, ...otherCells], wordCount) {
  const shownCells = [formatCell(nameCell, cutToTheWords(removeMarks(nameCell.text), WORDS_OF_THE_NAME_ON_A_LINE))];
  let wordsLeft = wordCount;
  for (const cell of otherCells) {
    if (wordsLeft === 0) {
      shownCells.push(CUT_MARK.trim());
      break;
    }
    const text = removeMarks(cell.text);
    const wordCountOfTheCell = splitIntoWords(text).length;
    shownCells.push(formatCell(cell, cutToTheWords(text, wordsLeft)));
    if (wordCountOfTheCell > wordsLeft) break;
    wordsLeft -= wordCountOfTheCell;
  }
  return shownCells.join(CELL_SEPARATOR);
}

function createInnerPartOfARow({ name, cells, abstractionId, place }, index) {
  return {
    number: index + 1,
    line: formatCells(cells, WORDS_OF_THE_TEXT_ON_A_LINE),
    linesOfItsOwn: [formatCells(cells, WORDS_OF_THE_TEXT_ALONE)],
    name: name === undefined ? undefined : removeMarks(name),
    abstractionId,
    place,
  };
}

function createInnerPart({ name, text, abstractionId, place }, index) {
  const shownName = name === undefined ? undefined : removeMarks(name);
  const shownText = removeTheNameFromTheText(shownName, removeMarks(text)).trim();
  const nameOnTheLine = shownName === undefined ? "" : `${cutToTheWords(shownName, WORDS_OF_THE_NAME_ON_A_LINE)}: `;
  return {
    number: index + 1,
    line: `${nameOnTheLine}${cutToTheWords(shownText, WORDS_OF_THE_TEXT_ON_A_LINE)}`,
    linesOfItsOwn: [...(shownName === undefined ? [] : [shownName]), cutToTheWords(shownText, WORDS_OF_THE_TEXT_ALONE)],
    name: shownName,
    abstractionId,
    place,
  };
}

const createShownInnerPart = (innerPart, index) => (innerPart.cells === undefined ? createInnerPart(innerPart, index) : createInnerPartOfARow(innerPart, index));

function listInnerAbstractionsWithTheirText({ innerAbstractions }, fieldsByIdMap) {
  return innerAbstractions
    .map(({ name, abstractionId, place }) => ({ name, abstractionId, place, text: fieldsByIdMap.get(abstractionId).statements.map(statement => statement.text).join(" ") }))
    .filter(({ text }) => text !== "");
}

function listInnerParts(abstraction, fieldsByIdMap, enrichments) {
  const statedParts = findPiecesOfTheInternals(enrichments, abstraction.id)?.map(innerPart => ({ ...innerPart, abstractionId: abstraction.id }));
  const innerParts = statedParts ?? listInnerAbstractionsWithTheirText(fieldsByIdMap.get(abstraction.id), fieldsByIdMap);
  return innerParts.map(createShownInnerPart);
}

const findOutermostAbstraction = (abstraction, indexedFile) => indexedFile.listEnclosingAbstractions(abstraction.id).at(-1) ?? abstraction;

function listNamesBeside({ enclosingAbstractionId }, indexedFile, innerPartsByIdMap) {
  if (enclosingAbstractionId === undefined) return [];
  return indexedFile.listInnerAbstractionsAndDecisions(enclosingAbstractionId)
    .filter(beside => !isARemoval(indexedFile.findChange(beside.id)) && beside.name.trim() !== "" && innerPartsByIdMap.get(beside.id).length > 0)
    .map(({ id, name, namePlace }, index) => ({ number: index + 1, name: removeMarks(collapseWhitespace(name)), abstractionId: id, place: namePlace }));
}

export function createFieldsWithThePlacementByIdMap(abstractionsFile, fieldsByIdMap) {
  const indexedFile = new AbstractionsFile(abstractionsFile);
  const abstractions = indexedFile.listAbstractionsAndDecisions();
  const innerPartsByIdMap = new Map(abstractions.map(abstraction => [abstraction.id, listInnerParts(abstraction, fieldsByIdMap, abstractionsFile.enrichments)]));
  return new Map(abstractions.map(abstraction => [abstraction.id, {
    ...fieldsByIdMap.get(abstraction.id),
    sourceName: removeMarks(collapseWhitespace(findOutermostAbstraction(abstraction, indexedFile).name)) || undefined,
    namesBeside: listNamesBeside(abstraction, indexedFile, innerPartsByIdMap),
    innerParts: innerPartsByIdMap.get(abstraction.id),
  }]));
}

export const createFieldsOfEachInnerPart = fields => fields.innerParts.map(({ number, linesOfItsOwn }) => ({ ...fields, innerPart: linesOfItsOwn, numberOfTheInnerPart: number }));
