import { listAbstractionFields } from "../ask/AbstractionFields.mjs";
import { comesFromAPresentAbstraction } from "../ask/RelationFields.mjs";
import { RelationKind } from "../abstractions/Abstraction.mjs";
import { collapseWhitespace, hasContent } from "../abstractions/StatedLines.mjs";
import { haveACommonLine, normalizeStatedText, readLinesOfThePlace } from "../abstractions/StatedTextMatch.mjs";
import { createPlaceKey } from "../abstractions/SourcePlace.mjs";
import { cutToTheFirstWords } from "./QuotedWords.mjs";
import { AbstractionsFile } from "../abstractions/file/AbstractionsFile.mjs";

export const EvidenceForm = Object.freeze({
  QUOTE: "quote",
  LINE_NUMBERS: "line numbers",
  LINES_OF_THE_FINDING: "lines of the finding",
});

const FIELDS_OF_A_DECISION = Object.freeze(["decision", "otherDecisions"]);

const CELL_SEPARATOR = /(?<!\\)\|/;

const SENTENCE_BOUNDARY = /(?<=[.!?][)"'*]*)\s+(?=[\p{Lu}`"'*[(])/u;

const GAP = " … ";

const createQuotedText = ({ text, sourceText = text }) => ({ text, sourceText });

const keepEachTextOnce = quotedTexts => [...new Map(quotedTexts.map(quotedText => [quotedText.text, quotedText])).values()];

const listLinesAtThePlace = (lines, citation) => lines.filter(({ place }) => createPlaceKey(place) === createPlaceKey(citation.place));

const listCitedLines = (lines, citation) => listLinesAtThePlace(lines, citation).filter(({ text }) => citation.text === undefined || text === citation.text);

export class Evidence {
  constructor(abstractionsFile, sourceTextByPathMap) {
    this.abstractionsFile = abstractionsFile;
    this.indexedFile = new AbstractionsFile(abstractionsFile);
    this.sourceTextByPathMap = sourceTextByPathMap;
    this.fieldsByIdMap = new Map();
  }

  readFields(abstractionId) {
    if (!this.fieldsByIdMap.has(abstractionId)) this.fieldsByIdMap.set(abstractionId, listAbstractionFields(this.abstractionsFile, abstractionId));
    return this.fieldsByIdMap.get(abstractionId);
  }

  listEvidenceOfTheCitations({ recordId, joinedRecordIds, citations }) {
    const quotedTextsOfTheCitations = citations.map(citation => this.listTextsOfTheCitation(citation, recordId, joinedRecordIds));
    const citedTexts = quotedTextsOfTheCitations.flat().map(({ text }) => text);
    return citations.map((citation, index) => ({
      ...this.createEvidence(citation.place, quotedTextsOfTheCitations[index]),
      standsBesideOtherTexts: this.listTextsOfTheSameKind(citation, recordId, joinedRecordIds).some(text => !citedTexts.includes(text)),
    }));
  }

  listTextsOfTheSameKind(citation, recordId, joinedRecordIds) {
    if (FIELDS_OF_A_DECISION.includes(citation.field)) return this.listOtherDecisionsOnTheLines(citation);
    return this.listTextsOfTheCitation({ ...citation, text: undefined }, recordId, joinedRecordIds).map(({ text }) => text);
  }

  listOtherDecisionsOnTheLines(citation) {
    const statingAbstractions = this.indexedFile.listAbstractionsAndDecisions().filter(({ id, decision }) => id !== citation.recordId && hasContent(decision) && haveACommonLine(decision.place, citation.place));
    return statingAbstractions.map(({ id }) => this.readFields(id).decision);
  }

  createEvidence({ source, fromLine, toLine }, quotedTexts) {
    const lines = readLinesOfThePlace(this.sourceTextByPathMap.get(source) ?? [], { fromLine, toLine }) ?? [];
    return { source, fromLine, toLine, linesText: collapseWhitespace(lines.join(" ")), texts: quotedTexts.map(({ text }) => text), sourceTexts: quotedTexts.map(({ sourceText }) => sourceText) };
  }

  listTextsOfTheCitation(citation, recordId, joinedRecordIds) {
    const { field } = citation;
    if (field === "statements") return listCitedLines(this.readFields(recordId ?? citation.recordId).statements, citation).map(createQuotedText);
    if (field === "innerAbstractions") return this.readFields(recordId ?? citation.recordId).innerAbstractions.filter(inner => inner.abstractionId === citation.recordId).map(({ name }) => createQuotedText({ text: name }));
    if (FIELDS_OF_A_DECISION.includes(field)) return [this.createTextOfTheDecision(citation.recordId)];
    if (field === "checkingTexts") return listCitedLines(this.readFields(citation.recordId).checkingTexts, citation).map(createQuotedText);
    if (field === "writers") return this.listTextsOfTheRelations(RelationKind.WRITES, citation, [recordId, ...joinedRecordIds]);
    if (field === "textsInside") return this.listTextsInsideAtThePlace(citation, [recordId, ...joinedRecordIds]);
    if (field === "calls") return listCitedLines(this.readFields(citation.recordId).calls, citation).map(({ words }) => createQuotedText({ text: words }));
    if (field === "owners") return this.listTextsOfTheRelations(RelationKind.OWNS, citation, [recordId, ...joinedRecordIds]);
    return [];
  }

  listTextsInsideAtThePlace(citation, abstractionIds) {
    const texts = abstractionIds.flatMap(abstractionId => listCitedLines(this.readFields(abstractionId).textsInside, citation)).map(createQuotedText);
    return keepEachTextOnce(texts);
  }

  createTextOfTheDecision(abstractionId) {
    const { decision, sourceTextOfTheDecision } = this.readFields(abstractionId);
    return { text: decision, sourceText: sourceTextOfTheDecision };
  }

  listTextsOfTheRelations(relationKind, citation, abstractionIds) {
    const relations = this.abstractionsFile.relations.filter(({ kind, toId }) => kind === relationKind && abstractionIds.includes(toId));
    const statedRelations = relations.filter(relation => comesFromAPresentAbstraction(relation, this.indexedFile));
    return keepEachTextOnce(listLinesAtThePlace(statedRelations.map(({ statement }) => statement), citation).map(createQuotedText));
  }
}

function listSentencesOfTheText(sentences, text) {
  const statedText = normalizeStatedText(text);
  const firstHolder = sentences.find(sentence => normalizeStatedText(sentence).includes(statedText));
  if (firstHolder !== undefined) return [firstHolder];

  const heldSentences = sentences.filter(sentence => statedText.includes(normalizeStatedText(sentence)));
  return normalizeStatedText(heldSentences.join(" ")).includes(statedText) ? heldSentences : [];
}

function listCells(linesText) {
  if (!linesText.startsWith("|")) return [linesText];
  return linesText.split(CELL_SEPARATOR).map(cell => cell.trim()).filter(cell => cell !== "");
}

export function cutToTheStatedSentences({ linesText, sourceTexts, fromLine, toLine }) {
  if (sourceTexts.length === 0) return fromLine === toLine ? linesText : cutToTheFirstWords(linesText);

  const sentencesByCell = listCells(linesText).map(cell => cell.split(SENTENCE_BOUNDARY));
  const sentences = sentencesByCell.flat();
  const firstSentencesOfACell = new Set(sentencesByCell.map(([firstSentence]) => firstSentence));
  const sentencesByText = sourceTexts.map(text => listSentencesOfTheText(sentences, text));
  const isATextNotFound = sentencesByText.some(found => found.length === 0);
  if (isATextNotFound) return linesText;

  const keptIndexes = [...new Set(sentencesByText.flat().map(sentence => sentences.indexOf(sentence)))].sort((left, right) => left - right);
  return keptIndexes.map((index, position) => {
    const separator = position === 0 ? "" : index === keptIndexes[position - 1] + 1 && !firstSentencesOfACell.has(sentences[index]) ? " " : GAP;
    return `${separator}${sentences[index]}`;
  }).join("");
}
