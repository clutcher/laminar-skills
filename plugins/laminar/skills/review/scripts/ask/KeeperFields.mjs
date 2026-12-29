import { isMentionedInPassing, namesTheSubject, RELATIONS_BESIDE_SENT_ANSWERS, RELATIONS_OF_WORK, RelationKind } from "../abstractions/Abstraction.mjs";
import { isARemoval } from "../abstractions/AbstractionChange.mjs";
import { collapseWhitespace, findSubjectOfThePlace, isNamedByItsDecision, numberTheLines, readName, readText, readTextWithItsHeaders } from "../abstractions/StatedLines.mjs";
import { createNameKeyOfAThing } from "../abstractions/NameKeyCreation.mjs";
import { createHeadingPath, listAbstractionFields } from "./AbstractionFields.mjs";
import { getPlaceOrder, hasRelationText } from "./RelationFields.mjs";
import { holdsTheName, listStatedTextsOf } from "./TextsThatNameIt.mjs";
import { AbstractionsFile } from "../abstractions/file/AbstractionsFile.mjs";

const showTheHeadingsOfTheWrites = fields => ({ ...fields, writers: fields.writers.map((writer, index) => ({ ...writer, statedAs: fields.writersUnderTheirHeadings[index].statedAs })) });

const NO_KEEPER = Object.freeze({ textsOnTheData: [], possibleKeepers: [] });

const NAME_IN_CODE_MARKS = /`([^`\n]+)`/g;

const haveTheSameName = (abstraction, other) => createNameKeyOfAThing(abstraction.name) === createNameKeyOfAThing(other.name);

const isSetApart = (abstraction, indexedFile) => !isMentionedInPassing(abstraction) && !isARemoval(indexedFile.findChange(abstraction.id)) && !isNamedByItsDecision(abstraction) && readName(abstraction) !== undefined;

function listStatedTexts({ relations, enrichments }, indexedFile) {
  const textsOfTheAbstractions = indexedFile.listAbstractionsAndDecisions().filter(abstraction => !isARemoval(indexedFile.findChange(abstraction.id)))
    .flatMap(abstraction => listStatedTextsOf(abstraction, indexedFile.findChange(abstraction.id), enrichments).map(statedText => ({ statedText, abstractionId: abstraction.id })));
  const relationsWithATextOnTheData = relations.filter(relation => RELATIONS_BESIDE_SENT_ANSWERS.includes(relation.kind) && hasRelationText(relation));
  return [...textsOfTheAbstractions, ...relationsWithATextOnTheData.map(relation => ({ statedText: relation.statement, abstractionId: relation.fromId }))];
}

function listTextsWithoutTheirPieces(texts) {
  const isAPieceOf = (text, other) => other.place.fromLine <= text.place.fromLine && other.place.toLine >= text.place.toLine && other.sourceText.includes(text.sourceText);
  const longestFirst = [...texts].sort((left, right) => right.sourceText.length - left.sourceText.length || right.text.length - left.text.length);
  return longestFirst.filter((text, index) => !longestFirst.slice(0, index).some(longer => isAPieceOf(text, longer)));
}

const listNamesInCodeMarks = text => [...text.matchAll(NAME_IN_CODE_MARKS)].map(([, name]) => name);

const HOLDS_A_LETTER = /\p{L}/u;

class DataOfASentence {
  constructor(data, fieldsOfTheData, abstractionsFile) {
    this.data = data;
    this.fieldsOfTheData = fieldsOfTheData;
    this.abstractionsFile = abstractionsFile;
    this.indexedFile = new AbstractionsFile(abstractionsFile);
    const writerIds = new Set(abstractionsFile.relations.filter(({ kind, toId }) => kind === RelationKind.WRITES && toId === data.id).map(({ fromId }) => fromId));
    const otherAbstractions = this.indexedFile.listAbstractionsAndDecisions().filter(abstraction => isSetApart(abstraction, this.indexedFile) && !haveTheSameName(abstraction, data) && !writerIds.has(abstraction.id));
    this.candidates = [...Map.groupBy(otherAbstractions, ({ name }) => createNameKeyOfAThing(name)).values()].filter(namesakes => namesakes.length === 1).flat();
  }

  listCandidatesNamedIn(text) {
    const nameKeysInCodeMarks = new Set(listNamesInCodeMarks(text).map(createNameKeyOfAThing));
    return this.candidates.filter(candidate => (namesTheSubject(candidate) ? nameKeysInCodeMarks.has(createNameKeyOfAThing(candidate.name)) : holdsTheName(text, candidate.name)));
  }

  listNamesWithNoAbstractionIn(text) {
    const nameKeys = new Set(this.indexedFile.listAbstractionsAndDecisions().map(({ name }) => createNameKeyOfAThing(name)));
    return listNamesInCodeMarks(text).filter(name => HOLDS_A_LETTER.test(name) && !nameKeys.has(createNameKeyOfAThing(name)));
  }

  createText(statedText, abstractionId, text = readTextWithItsHeaders(statedText)) {
    const abstractions = this.indexedFile.listAbstractionsAndDecisions();
    return {
      text,
      sourceText: readText(statedText),
      headingPath: createHeadingPath(statedText, this.indexedFile),
      headingId: findSubjectOfThePlace(statedText.place, abstractions)?.id,
      namedKeepers: [...this.listCandidatesNamedIn(text).map(({ id }) => id), ...this.listNamesWithNoAbstractionIn(text).map(createNameKeyOfAThing)],
      abstractionId,
      place: statedText.place,
    };
  }

  readTextWithTheNameOfItsAbstraction(statedText, abstraction) {
    const text = readTextWithItsHeaders(statedText);
    const needsTheName = isSetApart(abstraction, this.indexedFile) && !namesTheSubject(abstraction) && !holdsTheName(text, abstraction.name);
    return needsTheName ? `${readName(abstraction)} | ${text}` : text;
  }

  listTextsThatNameTheData() {
    const texts = listStatedTexts(this.abstractionsFile, this.indexedFile)
      .filter(({ statedText }) => holdsTheName(statedText.text, this.data.name))
      .map(({ statedText, abstractionId }) => this.createText(statedText, abstractionId, this.readTextWithTheNameOfItsAbstraction(statedText, this.indexedFile.findAbstractionOrDecision(abstractionId))));
    return listTextsWithoutTheirPieces(texts);
  }

  listTextsOfTheEntriesWithItsName() {
    const entries = this.indexedFile.listAbstractionsAndDecisions().filter(entry => entry.id !== this.data.id && isSetApart(entry, this.indexedFile) && haveTheSameName(entry, this.data));
    return entries.flatMap(entry => {
      const holder = this.candidates.find(({ id }) => id === entry.enclosingAbstractionId);
      return holder === undefined ? [] : [this.createText({ text: `${readName(holder)} | ${readName(entry)}`, place: entry.namePlace }, entry.id)];
    });
  }

  doesWork(id) {
    return this.abstractionsFile.relations.some(({ kind, fromId }) => fromId === id && RELATIONS_OF_WORK.includes(kind));
  }

  listFieldsWhereItIsKeptIn(keeperId) {
    const { relations } = this.abstractionsFile;
    const listWritesOf = id => relations.filter(({ kind, toId }) => kind === RelationKind.WRITES && toId === id);
    const writesOfTheKeeper = listWritesOf(keeperId);
    const isToldAsAWriteOfTheKeeper = ({ statement: { text, place } }) => writesOfTheKeeper.some(write => write.statement.text === text && write.statement.place.fromLine === place.fromLine);
    const writesOfTheData = listWritesOf(this.data.id).filter(write => !isToldAsAWriteOfTheKeeper(write)).map(write => ({ ...write, toId: keeperId }));
    return showTheHeadingsOfTheWrites(listAbstractionFields({ ...this.abstractionsFile, relations: [...relations, ...writesOfTheData] }, keeperId));
  }

  listKeepersThatAreAbstractions(texts) {
    const namedKeepers = new Set(texts.flatMap(text => text.namedKeepers));
    return this.candidates.filter(({ id }) => namedKeepers.has(id)).map(({ id, name, namePlace }) => ({
      name: collapseWhitespace(name),
      keeper: id,
      place: namePlace,
      fieldsOfTheKeptData: this.doesWork(id) ? undefined : this.listFieldsWhereItIsKeptIn(id),
    }));
  }

  listKeepersThatAreOnlyNames(texts) {
    const names = texts.flatMap(({ text, place }) => this.listNamesWithNoAbstractionIn(text).map(name => ({ name, keeper: createNameKeyOfAThing(name), place })));
    const { sourceWord, ...fieldsOfTheData } = this.fieldsOfTheData;
    return [...new Map(names.map(name => [name.keeper, name])).values()].map(name => ({ ...name, fieldsOfTheKeptData: showTheHeadingsOfTheWrites({ ...fieldsOfTheData, name: name.name, statements: [] }) }));
  }

  createFields() {
    const texts = [...this.listTextsThatNameTheData(), ...this.listTextsOfTheEntriesWithItsName()].sort(getPlaceOrder(this.abstractionsFile));
    const keepers = [...this.listKeepersThatAreAbstractions(texts), ...this.listKeepersThatAreOnlyNames(texts)];
    if (keepers.every(({ fieldsOfTheKeptData }) => fieldsOfTheKeptData === undefined)) return NO_KEEPER;

    return { textsOnTheData: numberTheLines(texts), possibleKeepers: numberTheLines(keepers) };
  }
}

const hasSeveralWritersAndNoOwner = ({ writers, owners }) => writers.length > 1 && owners.length === 0;

export function addWhereItMayBeKept(fieldsByIdMap, abstractionsFile) {
  const indexedFile = new AbstractionsFile(abstractionsFile);
  const createFieldsOf = abstraction => {
    const fields = fieldsByIdMap.get(abstraction.id);
    const mayBeKept = isMentionedInPassing(abstraction) && !isARemoval(indexedFile.findChange(abstraction.id)) && hasSeveralWritersAndNoOwner(fields);
    return { ...fields, ...(mayBeKept ? new DataOfASentence(abstraction, fields, abstractionsFile).createFields() : NO_KEEPER) };
  };
  return new Map(indexedFile.listAbstractionsAndDecisions().map(abstraction => [abstraction.id, createFieldsOf(abstraction)]));
}
