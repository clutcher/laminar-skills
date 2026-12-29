import { RelationKind } from "../../../abstractions/Abstraction.mjs";
import { ChangeKind } from "../../../abstractions/AbstractionChange.mjs";
import { normalizeStatedText } from "../../../abstractions/StatedTextMatch.mjs";
import { createNameKeyOfAThing } from "../../../abstractions/NameKeyCreation.mjs";
import { ReadingOrigin } from "../join/ThingJoin.mjs";
import { ReadingBuilder } from "../reading/Reading.mjs";
import { listNamedPieces } from "./CellNames.mjs";
import { listBoldNames, readCellText, readNameCell, removeNameMarks } from "../../extract/text/TextBlocks.mjs";
import { listLinesOfTheReturningLabels } from "./ReturningLabels.mjs";
import { ItemStart, formatShownSentence, listSentencesOfTheRuleQuestion } from "./TextGroups.mjs";
import { RuleAnswer, TextAsk } from "./TextQuestions.mjs";

export const DropReason = Object.freeze({
  NOT_IN_ITS_SENTENCE: "the name does not stand in its sentence",
  ONE_THING_TWICE: "both ends of the relation are 1 thing",
  ROW_WITH_NO_NAME: "the row names no thing",
  SECOND_HOLDER: "the thing already stands in another one, so this holder is left out",
  RELATION_OF_A_LIMIT_CELL: "a cell of a limit column states no relation",
});

const HOLDS = "holds";

const RULE_KEY_PREFIX = "rule";

const ONLY_MENTIONED = "around";

const NAMED_IN_A_SENTENCE = "text: a sentence names it";

const CHANGE_MARK_BY_SAYING_MAP = Object.freeze({
  "is new": ChangeKind.CREATED,
  changes: ChangeKind.MODIFIED,
  "is removed": ChangeKind.REMOVED,
  stays: ChangeKind.UNCHANGED,
});

const saysThatItChanges = says => CHANGE_MARK_BY_SAYING_MAP[says] !== undefined;

const NOT_A_LETTER_OR_DIGIT = /[^\p{L}\p{N}]+/gu;

const padTheWords = text => ` ${text.replace(NOT_A_LETTER_OR_DIGIT, " ").trim()} `;

export const standsAsWords = (text, words) => padTheWords(words).trim() !== "" && padTheWords(text).includes(padTheWords(words));

const createStatedText = (text, { fromLine, toLine, columnName, textWithTheHeaders }) => ({ text, fromLine, toLine, ...(columnName === undefined ? {} : { columnName }), ...(textWithTheHeaders === undefined ? {} : { textWithTheHeaders }) });

const createStatedWordsOfTheRule = sentence => {
  const { text, columnName } = sentence.onlyCellInWords ?? sentence;
  return createStatedText(text, { ...sentence, columnName });
};

const isTheNameItself = (text, name) => createNameKeyOfAThing(text) === createNameKeyOfAThing(name.text);

const createStatedTextOfALine = ({ text, line }) => ({ text: removeNameMarks(text), fromLine: line, toLine: line });

const HOLDS_A_LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;

const listLimitsOfTheCell = (fragments = [], header) =>
  fragments.filter(({ text }) => HOLDS_A_LETTER_OR_DIGIT.test(text)).map(fragment => ({ ...createStatedTextOfALine(fragment), ...(header ? { columnName: header } : {}) }));

const isTheSameStatedText = (statedText, otherStatedText) =>
  statedText.text === otherStatedText.text && statedText.fromLine === otherStatedText.fromLine && statedText.columnName === otherStatedText.columnName;

const standsAfterTheNameOfARowOrItem = ({ namesOfItsRowOrItem = [], isALimitCell }) => namesOfItsRowOrItem.length > 0 && !isALimitCell;

const findGroupOfTheNumber = (groups, groupNumber) => groups.find(group => group.number === groupNumber);

function findSpanOfTheAsk({ ask, tableIndex, listIndex, sentenceNumber }, group) {
  if (ask === TextAsk.COLUMNS) return group.tables[tableIndex];
  if (ask === TextAsk.ITEMS) return group.lists[listIndex];
  if (ask === TextAsk.RULE_ALONE) return listSentencesOfTheRuleQuestion(group)[sentenceNumber - 1];
  return group;
}

const holdsTheName = (sentence, name) => standsAsWords(normalizeStatedText(sentence), normalizeStatedText(name));

function findNameAsTheSentenceWritesIt(sentence, name) {
  if (normalizeStatedText(sentence).includes(normalizeStatedText(name))) return name;
  const words = name.split(NOT_A_LETTER_OR_DIGIT).filter(word => word !== "");
  return new RegExp(words.join(NOT_A_LETTER_OR_DIGIT.source), "iu").exec(sentence)?.[0] ?? name;
}

function addUnansweredSpan(builder, ask, { fromLine, toLine }) {
  builder.addUnreadLines({ fromLine, toLine, reason: `no answer came back for ${ask}` });
}

const listColumnsThatHold = (columns, holds) => columns.filter(column => column.holds === holds).map(column => column.number - 1);

const ORIGIN_BY_ASK_MAP = new Map([
  [TextAsk.COLUMNS, ReadingOrigin.TABLE],
  [TextAsk.ITEMS, ReadingOrigin.LIST],
  [TextAsk.NAMES, ReadingOrigin.SENTENCE],
]);

class Stage1Reading {
  constructor(namesOfTheBlocks, linesOfTheReturningLabels) {
    this.linesOfTheReturningLabels = linesOfTheReturningLabels;
    this.knownNameKeys = new Set(namesOfTheBlocks.map(name => createNameKeyOfAThing(name.text)));
    this.builderByOriginKeyMap = new Map();
    this.mentionByKeyMap = new Map();
    this.sentencesByMentionKeyMap = new Map();
    this.dropped = [];
    this.itemStartByLineMap = new Map();
    this.columnsByTableLineMap = new Map();
  }

  getBuilder(origin, fromLine = 0) {
    const originKey = `${origin} ${fromLine}`;
    if (!this.builderByOriginKeyMap.has(originKey)) this.builderByOriginKeyMap.set(originKey, { origin, builder: new ReadingBuilder() });
    return this.builderByOriginKeyMap.get(originKey).builder;
  }

  readColumns(table, answer) {
    const [nameColumn, ...furtherNameColumns] = listColumnsThatHold(answer.columns, "name");
    this.columnsByTableLineMap.set(table.fromLine, {
      nameColumn,
      textColumns: listColumnsThatHold(answer.columns, "text"),
      limitColumns: listColumnsThatHold(answer.columns, "limit"),
      labelColumns: [...furtherNameColumns, ...listColumnsThatHold(answer.columns, "label")],
    });
    if (nameColumn === undefined) return;

    const builder = this.getBuilder(ReadingOrigin.TABLE, table.structureLine);
    for (const row of table.rows) this.readRow(builder, table, row, nameColumn, answer.columns);
  }

  readRow(builder, table, row, nameColumn, columns) {
    const { names, fromLine, toLine } = readNameCell(row.cells[nameColumn]);
    if (names.length === 0) {
      this.dropped.push({ ask: TextAsk.COLUMNS, fromLine: row.fromLine, toLine: row.toLine, text: readCellText(row.cells.flat()), reason: DropReason.ROW_WITH_NO_NAME });
      return;
    }

    const header = table.columns[nameColumn];
    const limits = listColumnsThatHold(columns, "limit").flatMap(column => listLimitsOfTheCell(row.cells[column], table.columns[column]));
    names.forEach((name, index) => {
      const key = index === 0 ? `row-${row.fromLine}` : `row-${row.fromLine}-name-${index + 1}`;
      builder.addAbstraction({
        key,
        name: { text: name, fromLine, toLine },
        sourceWord: header === "" ? undefined : { ...createStatedTextOfALine({ text: header, line: table.headerLine }), columnName: header },
        limits,
        isARowOrItem: true,
        reason: `table: the column ${header} holds names`,
      });
      for (const column of columns) this.readNamesOfTheCell(builder, table, row, key, column);
    });
  }

  readNamesOfTheCell(builder, table, row, rowKey, { number, holds }) {
    if (holds !== "owner" && holds !== "owned" && holds !== "parts") return;

    const pieces = (row.cells[number - 1] ?? []).flatMap(fragment => listNamedPieces(fragment, this.knownNameKeys));
    pieces.forEach(({ name, statedPiece, visiblePart }, index) => {
      const key = `${rowKey}-${number}-${index + 1}`;
      builder.addAbstraction({
        key,
        name,
        visiblePart,
        enclosingKey: holds === "parts" ? rowKey : undefined,
        reason: `table: the column ${table.columns[number - 1]} holds ${holds}`,
      });
      if (holds === "owner") builder.addRelation({ relation: RelationKind.OWNS, fromKey: key, toKey: rowKey, text: statedPiece });
      if (holds === "owned") builder.addRelation({ relation: RelationKind.OWNS, fromKey: rowKey, toKey: key, text: statedPiece });
    });
  }

  readItems(list, answer) {
    const startByNumberMap = new Map(answer.items.map(item => [item.number, item.starts]));
    const builder = this.getBuilder(ReadingOrigin.LIST, list.structureLine);
    const openNames = [];
    const openItems = [];
    list.items.forEach((item, index) => {
      const start = this.linesOfTheReturningLabels.has(item.fromLine) ? ItemStart.LABEL : startByNumberMap.get(index + 1);
      while (openItems.length > 0 && openItems.at(-1).level >= item.level) openItems.pop();
      const itemAbove = openItems.at(-1);
      openItems.push({ level: item.level, fromLine: item.fromLine, isNamed: start === ItemStart.NAME });
      this.itemStartByLineMap.set(item.fromLine, start);
      while (openNames.length > 0 && openNames[openNames.length - 1].level >= item.level) openNames.pop();
      if (start !== ItemStart.NAME) return;

      const key = `item-${item.fromLine}`;
      builder.addAbstraction({
        key,
        name: createStatedText(item.name, { fromLine: item.fromLine, toLine: item.hasASeparatedName ? item.fromLine : item.toLine }),
        enclosingKey: openNames[openNames.length - 1]?.key,
        isARowOrItem: true,
        lineOfTheItemWithNoName: itemAbove === undefined || itemAbove.isNamed ? undefined : itemAbove.fromLine,
        reason: "list: the item starts with a name",
      });
      this.knownNameKeys.add(createNameKeyOfAThing(item.name));
      openNames.push({ key, level: item.level });
    });
  }

  readNames(group, answer) {
    for (const { sentence: number, name } of answer.names) {
      const sentence = group.sentences[number - 1];
      if (!holdsTheName(formatShownSentence(sentence), name)) {
        this.dropped.push({ ask: TextAsk.NAMES, fromLine: sentence.fromLine, toLine: sentence.toLine, text: name, reason: DropReason.NOT_IN_ITS_SENTENCE });
        continue;
      }
      const key = createNameKeyOfAThing(name);
      this.knownNameKeys.add(key);
      this.sentencesByMentionKeyMap.set(key, [...(this.sentencesByMentionKeyMap.get(key) ?? []), sentence.text]);
      if (!this.mentionByKeyMap.has(key)) this.mentionByKeyMap.set(key, createStatedText(findNameAsTheSentenceWritesIt(formatShownSentence(sentence), name), sentence));
    }
  }

  readAnswer({ askedPart, answer }, group) {
    const { ask } = askedPart;
    const span = findSpanOfTheAsk(askedPart, group);
    if (answer === undefined) addUnansweredSpan(this.getBuilder(ORIGIN_BY_ASK_MAP.get(ask), span.structureLine ?? span.fromLine), ask, span);
    else if (ask === TextAsk.COLUMNS) this.readColumns(span, answer);
    else if (ask === TextAsk.ITEMS) this.readItems(span, answer);
    else this.readNames(group, answer);
  }

  createReading(groups) {
    const standsOnlyInNameCells = createCheckOfTheNameCells(groups, this.columnsByTableLineMap);
    const builderOfTheNames = this.getBuilder(ReadingOrigin.SENTENCE);
    for (const [key, name] of this.mentionByKeyMap) {
      if (!standsOnlyInNameCells(key)) builderOfTheNames.addAbstraction({ key, name, mentioningSentences: this.sentencesByMentionKeyMap.get(key), reason: NAMED_IN_A_SENTENCE });
    }
    return {
      readings: [...this.builderByOriginKeyMap.values()].map(({ origin, builder }) => ({ origin, ...builder.createReading() })),
      dropped: this.dropped,
      itemStartByLineMap: this.itemStartByLineMap,
      columnsByTableLineMap: this.columnsByTableLineMap,
    };
  }
}

const listColumnAnswersLast = answers => [...answers].sort((left, right) => Number(left.askedPart.ask === TextAsk.COLUMNS) - Number(right.askedPart.ask === TextAsk.COLUMNS));

export function createReadingOfStage1(answers, groups, namesOfTheBlocks = []) {
  const reading = new Stage1Reading(namesOfTheBlocks, listLinesOfTheReturningLabels(answers, groups, namesOfTheBlocks));
  for (const answered of listColumnAnswersLast(answers)) reading.readAnswer(answered, findGroupOfTheNumber(groups, answered.askedPart.groupNumber));
  return reading.createReading(groups);
}

function createCheckOfTheNameCells(groups, columnsByTableLineMap) {
  const nameCellTexts = [];
  const otherTexts = groups.flatMap(({ sentences = [] }) => sentences.filter(sentence => !sentence.isATableCell).map(formatShownSentence));
  for (const table of groups.flatMap(group => group.tables)) {
    const nameColumn = columnsByTableLineMap.get(table.fromLine)?.nameColumn;
    for (const row of table.rows) {
      row.cells.forEach((fragments, column) => {
        if (column !== nameColumn) {
          otherTexts.push(readCellText(fragments));
          return;
        }
        const { names, restFragments } = readNameCell(fragments);
        nameCellTexts.push(...names);
        otherTexts.push(readCellText(restFragments));
      });
    }
  }
  const createKeys = texts => texts.map(text => createNameKeyOfAThing(removeNameMarks(text)));
  const nameCellKeys = createKeys(nameCellTexts);
  const otherKeys = createKeys(otherTexts);
  return nameKey =>
    nameCellKeys.some(cellKey => cellKey !== nameKey && standsAsWords(cellKey, nameKey)) && !otherKeys.some(otherKey => standsAsWords(otherKey, nameKey));
}

const leaveOutAnEmptyList = list => (list.length === 0 ? undefined : list);

class NamedThing {
  constructor(key, name) {
    this.key = key;
    this.name = name;
    this.enclosingKey = undefined;
    this.visiblePart = undefined;
    this.internals = undefined;
    this.limits = [];
    this.furtherStatements = [];
    this.change = undefined;
    this.changeText = undefined;
    this.furtherChangeTexts = [];
  }

  takeStatement(says, statedText) {
    if (says === "limit") this.limits.push(statedText);
    else if (says === "is for" && this.visiblePart === undefined) this.visiblePart = statedText;
    else if (says === "does" && this.internals === undefined) this.internals = statedText;
    else if (says === "is for" || says === "does") this.furtherStatements.push(statedText);
    else if (this.change === undefined) {
      this.change = CHANGE_MARK_BY_SAYING_MAP[says];
      this.changeText = statedText;
    } else this.furtherChangeTexts.push(statedText);
  }

  says(statedText) {
    const statedTexts = [this.visiblePart, this.internals, ...this.limits, ...this.furtherStatements, this.changeText];
    return statedTexts.some(said => said !== undefined && isTheSameStatedText(said, statedText));
  }

  createAbstraction() {
    const { furtherStatements, furtherChangeTexts } = this;
    return { ...this, furtherStatements: leaveOutAnEmptyList(furtherStatements), furtherChangeTexts: leaveOutAnEmptyList(furtherChangeTexts), reason: NAMED_IN_A_SENTENCE };
  }
}

function listKeysOfTheOnlyMentionedThings(answers, groups) {
  const partsByKeyMap = new Map();
  for (const { askedPart, answer } of answers.filter(({ askedPart, answer }) => askedPart.ask === TextAsk.DESCRIBED && answer !== undefined)) {
    const { namesOnlyInSentences } = findGroupOfTheNumber(groups, askedPart.groupNumber);
    for (const { number, part } of answer.things) {
      const key = createNameKeyOfAThing(namesOnlyInSentences[number - 1].text);
      partsByKeyMap.set(key, [...(partsByKeyMap.get(key) ?? []), part]);
    }
  }
  return new Set([...partsByKeyMap].filter(([, parts]) => parts.every(part => part === ONLY_MENTIONED)).map(([key]) => key));
}

class Stage2Reading {
  constructor(onlyMentionedKeys) {
    this.onlyMentionedKeys = onlyMentionedKeys;
    this.thingByKeyMap = new Map();
    this.rules = [];
    this.relations = [];
    this.wordsOfTheArrows = [];
    this.checkingTexts = [];
    this.dropped = [];
    this.unreadBuilder = new ReadingBuilder();
  }

  getThing(name, sentence) {
    const key = createNameKeyOfAThing(name.text);
    const nameOfItsRowOrItem = sentence.namesOfItsRowOrItem?.find(({ text }) => createNameKeyOfAThing(text) === key);
    if (nameOfItsRowOrItem !== undefined) return this.getThingOfTheRowOrItem(nameOfItsRowOrItem);
    if (!this.thingByKeyMap.has(key)) {
      const nameInTheSentence = holdsTheName(sentence.text, name.text) ? createStatedText(findNameAsTheSentenceWritesIt(sentence.text, name.text), sentence) : name;
      this.thingByKeyMap.set(key, new NamedThing(key, nameInTheSentence));
    }
    return this.thingByKeyMap.get(key);
  }

  getThingOfTheRowOrItem(name) {
    const key = `${createNameKeyOfAThing(name.text)} in line ${name.fromLine}`;
    if (!this.thingByKeyMap.has(key)) this.thingByKeyMap.set(key, new NamedThing(key, name));
    return this.thingByKeyMap.get(key);
  }

  findKeyOfTheRowOrItem({ namesOfItsRowOrItem = [] }) {
    if (namesOfItsRowOrItem.length !== 1) return undefined;

    const [name] = namesOfItsRowOrItem;
    return this.getThingOfTheRowOrItem(name).key;
  }

  isOnlyMentioned(name) {
    return this.onlyMentionedKeys.has(createNameKeyOfAThing(name.text));
  }

  readRule(group, sentence) {
    const statedSentence = createStatedWordsOfTheRule(sentence);
    const sentencesOfTheGroup = [...group.sentences, ...(group.longLabelCells ?? [])];
    this.rules.push({
      key: `${RULE_KEY_PREFIX}-${group.number}-${sentencesOfTheGroup.indexOf(sentence) + 1}`,
      name: statedSentence,
      decision: statedSentence,
      decisionLabel: sentence.isALimitCell ? sentence.shownName : undefined,
      enclosingKey: this.findKeyOfTheRowOrItem(sentence),
    });
  }

  readTheLimitCells(group) {
    for (const sentence of group.sentences.filter(({ isALimitCell }) => isALimitCell)) this.readRule(group, sentence);
  }

  readACheckOfARule(sentence) {
    this.checkingTexts.push(createStatedWordsOfTheRule(sentence));
  }

  readTheChecksOfTheRules(group, answer) {
    const sentences = listSentencesOfTheRuleQuestion(group);
    for (const { number, rule } of answer.sentences) {
      if (rule === RuleAnswer.TRIES_OUT) this.readACheckOfARule(sentences[number - 1]);
    }
  }

  readTheRuleAlone(group, sentenceNumber, { rule }) {
    const sentence = listSentencesOfTheRuleQuestion(group)[sentenceNumber - 1];
    if (rule === RuleAnswer.STATES) this.readRule(group, sentence);
    if (rule === RuleAnswer.TRIES_OUT) this.readACheckOfARule(sentence);
  }

  readRelations(group, names, answer) {
    for (const entry of answer.relations) {
      const sentence = group.relationSentences[entry.sentence - 1];
      if (sentence.arrow !== undefined) {
        this.readTheWordOfTheArrow(sentence.arrow, entry.relation);
        continue;
      }
      if (sentence.isALimitCell) {
        this.dropped.push({ ask: TextAsk.RELATIONS, fromLine: sentence.fromLine, toLine: sentence.toLine, text: formatShownSentence(sentence), reason: DropReason.RELATION_OF_A_LIMIT_CELL });
        continue;
      }
      const from = this.getThing(names[entry.from - 1], sentence);
      const to = this.getThing(names[entry.to - 1], sentence);
      if (from === to) {
        this.dropped.push({ ask: TextAsk.RELATIONS, fromLine: sentence.fromLine, toLine: sentence.toLine, text: from.name.text, reason: DropReason.ONE_THING_TWICE });
      } else if (entry.relation === HOLDS) {
        this.readTheHolder(from, to, sentence);
      } else {
        this.relations.push({ relation: entry.relation, fromKey: from.key, toKey: to.key, text: createStatedText(sentence.text, sentence) });
      }
    }
  }

  readTheHolder(holder, held, { fromLine, toLine }) {
    held.enclosingKey ??= holder.key;
    if (held.enclosingKey === holder.key) return;
    this.dropped.push({ ask: TextAsk.RELATIONS, fromLine, toLine, text: `${holder.name.text} holds ${held.name.text}`, reason: DropReason.SECOND_HOLDER });
  }

  readTheWordOfTheArrow({ readingIndex, relationIndex }, word) {
    this.wordsOfTheArrows.push({ readingIndex, relationIndex, relation: word === HOLDS ? RelationKind.DEPENDS : word });
  }

  readStatements(group, names, answer) {
    const inTheOrderOfTheSentences = [...answer.statements].sort((left, right) => left.sentence - right.sentence);
    for (const { sentence: number, name, says } of inTheOrderOfTheSentences) {
      const sentence = group.sentences[number - 1];
      if (sentence.isALimitCell) continue;
      if (this.isOnlyMentioned(names[name - 1]) && !saysThatItChanges(says)) continue;
      if (isTheNameItself(sentence.text, names[name - 1])) continue;

      const thing = this.getThing(names[name - 1], sentence);
      const statedText = createStatedText(sentence.text, sentence);
      if (!this.holdsARuleOfTheWords(thing, statedText)) thing.takeStatement(says, statedText);
    }
  }

  keepTheWordsAfterTheNames(sentences) {
    for (const sentence of sentences.filter(standsAfterTheNameOfARowOrItem)) {
      const statedText = createStatedText(sentence.text, sentence);
      for (const thing of sentence.namesOfItsRowOrItem.map(name => this.getThingOfTheRowOrItem(name))) {
        if (!thing.says(statedText) && !this.holdsARuleOfTheWords(thing, statedText)) thing.takeStatement("does", statedText);
      }
    }
  }

  keepTheSentencesOfTheBoldNames(sentences, names) {
    const nameByKeyMap = new Map(names.map(name => [createNameKeyOfAThing(name.text), name]));
    for (const sentence of sentences) {
      const statedText = createStatedText(sentence.text, sentence);
      const boldNames = listBoldNames(sentence.text).flatMap(boldName => nameByKeyMap.get(createNameKeyOfAThing(boldName)) ?? []);
      for (const thing of boldNames.filter(name => !isTheNameItself(sentence.text, name)).map(name => this.getThing(name, sentence))) {
        if (!thing.says(statedText) && !this.holdsARuleOfTheWords(thing, statedText)) thing.takeStatement("does", statedText);
      }
    }
  }

  holdsARuleOfTheWords({ key }, statedText) {
    return this.rules.some(rule => rule.enclosingKey === key && isTheSameStatedText(rule.decision, statedText));
  }

  readAnswer({ askedPart, answer }, group, names) {
    if (answer === undefined) addUnansweredSpan(this.unreadBuilder, askedPart.ask, findSpanOfTheAsk(askedPart, group));
    else if (askedPart.ask === TextAsk.RULES) this.readTheChecksOfTheRules(group, answer);
    else if (askedPart.ask === TextAsk.RULE_ALONE) this.readTheRuleAlone(group, askedPart.sentenceNumber, answer);
    else if (askedPart.ask === TextAsk.RELATIONS) this.readRelations(group, names, answer);
    else if (askedPart.ask === TextAsk.STATEMENTS) this.readStatements(group, names, answer);
  }

  createReading() {
    const builder = this.unreadBuilder;
    for (const thing of this.thingByKeyMap.values()) builder.addAbstraction(thing.createAbstraction());
    for (const rule of this.rules) builder.addAbstraction({ ...rule, reason: "text: the sentence states a rule" });
    for (const relation of this.relations) builder.addRelation(relation);
    return {
      origin: ReadingOrigin.SENTENCE,
      ...builder.createReading(),
      dropped: this.dropped,
      checkingTexts: this.checkingTexts,
      wordsOfTheArrows: this.wordsOfTheArrows,
    };
  }
}

const listRulesFirst = answers => [...answers].sort((left, right) => Number(right.askedPart.ask === TextAsk.RULE_ALONE) - Number(left.askedPart.ask === TextAsk.RULE_ALONE));

export function createReadingOfStage2(answers, groups, namesByGroupNumberMap) {
  const reading = new Stage2Reading(listKeysOfTheOnlyMentionedThings(answers, groups));
  for (const group of groups) reading.readTheLimitCells(group);
  for (const answered of listRulesFirst(answers)) {
    const { groupNumber } = answered.askedPart;
    reading.readAnswer(answered, findGroupOfTheNumber(groups, groupNumber), namesByGroupNumberMap.get(groupNumber));
  }
  for (const group of groups) {
    reading.keepTheWordsAfterTheNames(group.sentences);
    reading.keepTheSentencesOfTheBoldNames(group.sentences, namesByGroupNumberMap.get(group.number) ?? []);
  }
  return reading.createReading();
}
