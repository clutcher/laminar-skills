import { RelationKind } from "../../../../abstractions/Abstraction.mjs";
import { ChangeKind } from "../../../../abstractions/AbstractionChange.mjs";
import { DeclaredForm } from "../../reading/Reading.mjs";
import { addValuesOfAClosedSet } from "../ClosedSetValues.mjs";
import { BlockLines } from "./BlockLines.mjs";
import { splitIntoSqlStatements } from "./SqlStatements.mjs";

const NAME = "(?:[\\p{L}\\p{N}_$#@]+|\"[^\"]+\"|`[^`]+`|\\[[^\\]]+\\])";

const QUALIFIED_NAME = `(?<qualifiedName>(?<schema>(?:${NAME}\\s*\\.\\s*)*)(?<name>${NAME}))`;

const createPattern = (source, furtherFlags = "") => new RegExp(source, `idu${furtherFlags}`);

const CREATE_TABLE_PATTERN = createPattern(`^CREATE\\s+(?:OR\\s+REPLACE\\s+)?(?:(?:GLOBAL|LOCAL)\\s+)?(?:(?:TEMP|TEMPORARY|UNLOGGED|EXTERNAL)\\s+)?(?<word>TABLE)\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?${QUALIFIED_NAME}`);

const CREATE_VIEW_PATTERN = createPattern(`^CREATE\\s+(?:OR\\s+REPLACE\\s+)?(?:(?:TEMP|TEMPORARY)\\s+)?(?:MATERIALIZED\\s+)?(?<word>VIEW)\\s+(?:IF\\s+NOT\\s+EXISTS\\s+)?${QUALIFIED_NAME}`);

const ALTER_TABLE_PATTERN = createPattern(`^ALTER\\s+(?<word>TABLE)\\s+(?:IF\\s+EXISTS\\s+)?(?:ONLY\\s+)?${QUALIFIED_NAME}\\s+(?=ADD\\b)`);

const CREATE_ENUM_PATTERN = createPattern(`^CREATE\\s+(?<word>TYPE)\\s+${QUALIFIED_NAME}\\s+AS\\s+ENUM\\s*(?=\\()`);

const COLUMN_PATTERN = createPattern(`^(?:ADD\\s+)?(?:COLUMN\\s+)?(?:IF\\s+NOT\\s+EXISTS\\s+)?(?!(?:ADD|COLUMN)\\b)(?<name>${NAME})`);

const ADDED_LIST_PATTERN = /^ADD\s*(?:COLUMN\s*)?\(/i;

const REFERENCES_PATTERN = createPattern(`\\bREFERENCES\\s+${QUALIFIED_NAME}`);

const EVERY_REFERENCE_PATTERN = createPattern(`\\bREFERENCES\\s+${QUALIFIED_NAME}`, "g");

const TABLE_CONSTRAINT_PATTERN = /^(?:ADD\s+)?(?:(?:CONSTRAINT|PRIMARY\s+KEY|FOREIGN\s+KEY|UNIQUE|CHECK|EXCLUDE|FULLTEXT|SPATIAL|LIKE)\b|(?:KEY|INDEX)\b[^(]*\(\s*[A-Za-z_"`[])/i;

const MORE_THAN_THE_TYPE_AND_THE_KEY_PATTERN = /\b(?:CHECK|DEFAULT|GENERATED|COMMENT)\b/i;

const OTHER_CHANGE_PATTERN = /^(?:ADD\s+(?:PARTITION|SUBPARTITION|PERIOD|SUPPLEMENTAL)|DROP|ALTER|MODIFY|RENAME|CHANGE|SET|OWNER|ENABLE|DISABLE|VALIDATE)\b/i;

const LIST_OF_VALUES_PATTERN = /(?:\bENUM|(?<!\bNOT\s+)\bIN)\s*(?=\()/i;

const ARRAY_OF_VALUES_PATTERN = /=\s*ANY\s*\([\s(]*ARRAY\s*(?=\[)/i;

const CHOICE_OF_CONDITIONS_PATTERN = /\b(?:AND|OR)\b/i;

const QUOTED_VALUE_PATTERN = /^[NE]?'((?:[^']|'')*)'(?:\s*::[\w\s]+)?$/i;

const QUOTES_AROUND_A_NAME_PATTERN = /^["`[]|["`\]]$/g;

const QUOTES_AND_SPACES_PATTERN = /["`[\]\s]/g;

const LINE_THAT_HOLDS_NOTHING_PATTERN = /^[\s(),;/]*$/;

const LETTER_OR_DIGIT_PATTERN = /[\p{L}\p{N}]/u;

const STATEMENT_NOT_READ = "the statement is not read";

const NAME_OF_TWO_TABLES = "the name fits tables of 2 schemas";

const escapeForAPattern = text => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const namesTheColumn = (mask, columnName) => new RegExp(`(?<![\\w$])${escapeForAPattern(columnName)}(?![\\w$])`, "i").test(mask);

const removeTheLastComma = code => code.replace(/,$/, "").trim();

class SqlSchema {
  constructor(block) {
    this.blockLines = new BlockLines(block);
    this.lines = block.lines;
    this.builder = this.blockLines.createReadingBuilder();
    this.tableByKeyMap = new Map();
    this.constraints = [];
    this.sql = splitIntoSqlStatements(block.lines);
    this.indicesOfTakenComments = new Set();
    this.unreadIndices = new Set();
    this.schemasByNameMap = this.groupSchemasByName();
  }

  groupSchemasByName() {
    const names = this.sql.statements.flatMap(({ code, mask }) => [
      ...[CREATE_TABLE_PATTERN, CREATE_VIEW_PATTERN, ALTER_TABLE_PATTERN].map(pattern => pattern.exec(code)).filter(match => match !== null),
      ...mask.matchAll(EVERY_REFERENCE_PATTERN),
    ].map(({ groups }) => ({ schema: groups.schema.replace(QUOTES_AND_SPACES_PATTERN, "").toLowerCase(), name: groups.name.replace(QUOTES_AROUND_A_NAME_PATTERN, "").toLowerCase() })));
    const namesWithASchema = names.filter(({ schema }) => schema !== "");
    return new Map([...Map.groupBy(namesWithASchema, ({ name }) => name)].map(([name, entries]) => [name, new Set(entries.map(({ schema }) => schema))]));
  }

  readStatementsIntoAReading() {
    for (const statement of this.sql.statements) this.readStatement(statement);
    for (const constraint of this.constraints) this.placeTheConstraint(constraint);
    this.addTablesAndColumns();
    this.listTheUnclosedCommentAsUnread();
    this.listTheOtherCommentsAsUnread();
    this.skipLinesThatHoldNothing();
    return this.builder.createReading();
  }

  readStatement(statement) {
    if (LINE_THAT_HOLDS_NOTHING_PATTERN.test(statement.code)) return undefined;
    if (!statement.isBalanced) return this.listAsUnread(statement, "the brackets or quotes of the statement do not close");

    const createdTable = CREATE_TABLE_PATTERN.exec(statement.code);
    if (createdTable !== null) return this.readTable(statement, createdTable);
    const createdView = CREATE_VIEW_PATTERN.exec(statement.code);
    if (createdView !== null) return this.readView(statement, createdView);
    const createdEnum = CREATE_ENUM_PATTERN.exec(statement.code);
    if (createdEnum !== null) return this.readEnum(statement, createdEnum);
    const alteredTable = ALTER_TABLE_PATTERN.exec(statement.code);
    if (alteredTable !== null) return this.readAddedParts(statement, alteredTable);
    return this.listAsUnread(statement, STATEMENT_NOT_READ);
  }

  readTable(statement, match) {
    const table = this.declareTable(statement, match, "table of a SQL block");
    const nameEnd = match.indices.groups.name[1];
    const openingOffset = statement.mask.indexOf("(", nameEnd);
    if (openingOffset < 0 || statement.mask.slice(nameEnd, openingOffset).trim() !== "") {
      return this.listAsUnread(statement.createSlice(nameEnd), "the statement after the name of the table is not read");
    }
    const closingOffset = statement.findClosingParenthesisOffset(openingOffset);
    table.closingIndex = statement.findLineIndexAt(closingOffset);
    for (const item of statement.createSlice(openingOffset + 1, closingOffset).splitAtTopLevelCommas()) this.readTableItem(table, item, "column of a SQL table");
    const options = statement.createSlice(closingOffset + 1);
    if (!options.isEmpty) this.listAsUnread(options, "the options of a table are not read");
    this.takeTheCommentsOfTheTable(table, statement.fromIndex, statement.findLineIndexAt(openingOffset));
    return undefined;
  }

  takeTheCommentsOfTheTable(table, fromIndex, openingIndex) {
    const headIndices = Array.from({ length: openingIndex - fromIndex + 1 }, (_, offset) => fromIndex + offset);
    for (const lineIndex of new Set([...headIndices, table.closingIndex])) {
      const comment = this.sql.commentByLineMap.get(lineIndex);
      if (!LETTER_OR_DIGIT_PATTERN.test(comment ?? "") || this.indicesOfTakenComments.has(lineIndex)) continue;
      this.indicesOfTakenComments.add(lineIndex);
      table.furtherStatements.push(this.blockLines.createStatedText(comment, lineIndex));
    }
  }

  readTableItem(table, item, reasonOfAColumn, { isAdded = false } = {}) {
    this.readForeignKey(table, item);
    if (TABLE_CONSTRAINT_PATTERN.test(item.code)) return this.constraints.push({ table, item });
    return this.readColumn(table, item, reasonOfAColumn, isAdded);
  }

  readColumn(table, item, reason, isAdded) {
    const match = COLUMN_PATTERN.exec(item.code);
    if (match === null) return this.listAsUnread(item, STATEMENT_NOT_READ);

    const name = this.createNameText(item, match, "name");
    const statedItem = this.createTextOfTheItem(item);
    const change = isAdded ? { change: ChangeKind.CREATED, changeText: statedItem } : {};
    table.columns.push({ name, limits: [this.createLimitOfTheColumn(item, statedItem)], internals: this.findCommentOfTheItem(table, item), values: this.listValuesOfTheItem(item), ...change, isAFieldOfStoredData: true, reason });
    return undefined;
  }

  createLimitOfTheColumn(item, statedItem) {
    const holdsAComment = statedItem.text !== removeTheLastComma(item.code);
    const saysMoreThanTheType = holdsAComment || MORE_THAN_THE_TYPE_AND_THE_KEY_PATTERN.test(item.mask);
    return saysMoreThanTheType ? statedItem : { ...statedItem, isTheTypeOfAField: true };
  }

  readForeignKey(table, item) {
    const match = REFERENCES_PATTERN.exec(item.mask);
    if (match === null) return;

    const { key, name } = this.createIdentity(item, match);
    if (this.fitsTwoTables(match)) {
      this.listAsUnread(item, NAME_OF_TWO_TABLES);
      return;
    }
    const target = this.findOrAddTable({ key, name }, "table that a foreign key names");
    this.builder.addRelation({ relation: RelationKind.DEPENDS, fromKey: table.key, toKey: target.key, text: this.createTextOfTheItem(item) });
  }

  readView(statement, match) {
    const { key, name } = this.createIdentity(statement, match);
    this.builder.addAbstraction({ key, name, sourceWord: this.createWordText(statement, match), declaredForm: DeclaredForm.TABLE_OF_A_DATABASE, reason: "view of a SQL block" });
    const nameEnd = match.indices.groups.name[1];
    const as = /\bAS\b/i.exec(statement.mask.slice(nameEnd));
    const afterTheName = statement.createSlice(nameEnd + (as === null ? 0 : as.index + as[0].length));
    if (!afterTheName.isEmpty) this.listAsUnread(afterTheName, "the select of a view is not read");
  }

  readEnum(statement, match) {
    const { key: nameKey, name } = this.createIdentity(statement, match);
    const key = `type ${nameKey}`;
    this.builder.addAbstraction({ key, name, sourceWord: this.createWordText(statement, match), limits: [this.createTextOfTheItem(statement)], declaredForm: DeclaredForm.TYPE_OF_A_DATABASE, reason: "enum of a SQL block" });
    addValuesOfAClosedSet(this.builder, key, this.listValuesOfTheItem(statement));
  }

  listValuesOfTheItem(item) {
    if (CHOICE_OF_CONDITIONS_PATTERN.test(item.mask)) return [];
    const items = this.findListOfValues(item)?.splitAtTopLevelCommas() ?? [];
    const values = items.map(value => ({ value, name: QUOTED_VALUE_PATTERN.exec(value.code)?.[1] }));
    return values.every(({ name }) => name) ? values.map(({ value, name }) => ({ name: this.blockLines.createStatedText(name, value.fromIndex) })) : [];
  }

  findListOfValues(item) {
    const list = LIST_OF_VALUES_PATTERN.exec(item.mask);
    if (list !== null) {
      const openingOffset = list.index + list[0].length;
      return item.createSlice(openingOffset + 1, item.findClosingParenthesisOffset(openingOffset));
    }
    const array = ARRAY_OF_VALUES_PATTERN.exec(item.mask);
    if (array === null) return undefined;
    const openingOffset = array.index + array[0].length;
    return item.createSlice(openingOffset + 1, item.mask.indexOf("]", openingOffset));
  }

  readAddedParts(statement, match) {
    if (this.fitsTwoTables(match)) return this.listAsUnread(statement, NAME_OF_TWO_TABLES);

    const table = this.findOrAddTable(this.createIdentity(statement, match), "table that a statement changes", this.createWordText(statement, match));
    for (const change of statement.createSlice(match[0].length).splitAtTopLevelCommas()) {
      if (OTHER_CHANGE_PATTERN.test(change.code)) this.listAsUnread(change, STATEMENT_NOT_READ);
      else for (const item of this.listAddedItems(change)) this.readTableItem(table, item, "column that ALTER TABLE adds", { isAdded: true });
    }
    return undefined;
  }

  listAddedItems(change) {
    if (!ADDED_LIST_PATTERN.test(change.code)) return [change];

    const openingOffset = change.mask.indexOf("(");
    const closingOffset = change.findClosingParenthesisOffset(openingOffset);
    const rest = change.createSlice(closingOffset + 1);
    if (!rest.isEmpty) this.listAsUnread(rest, STATEMENT_NOT_READ);
    return change.createSlice(openingOffset + 1, closingOffset).splitAtTopLevelCommas();
  }

  declareTable(statement, match, reason) {
    const { key, name } = this.createIdentity(statement, match);
    const table = this.findOrAddTable({ key, name }, reason);
    Object.assign(table, { name, sourceWord: this.createWordText(statement, match), reason });
    return table;
  }

  standsInTwoSchemas(match) {
    return this.schemasByNameMap.get(match.groups.name.replace(QUOTES_AROUND_A_NAME_PATTERN, "").toLowerCase())?.size > 1;
  }

  fitsTwoTables(match) {
    return match.groups.schema === "" && this.standsInTwoSchemas(match);
  }

  createIdentity(slice, match) {
    if (match.groups.schema === "" || !this.standsInTwoSchemas(match)) {
      const name = this.createNameText(slice, match, "name");
      return { key: name.text.toLowerCase(), name };
    }
    const [from, to] = match.indices.groups.qualifiedName;
    const qualifiedName = slice.code.slice(from, to);
    return { key: qualifiedName.replace(QUOTES_AND_SPACES_PATTERN, "").toLowerCase(), name: this.blockLines.createStatedText(qualifiedName, slice.findLineIndexAt(from)) };
  }

  findOrAddTable({ key, name }, reason, sourceWord) {
    if (!this.tableByKeyMap.has(key)) this.tableByKeyMap.set(key, { key, name, sourceWord, reason, limits: [], columns: [], furtherStatements: [] });
    return this.tableByKeyMap.get(key);
  }

  placeTheConstraint({ table, item }) {
    if (/\bFOREIGN\s+KEY\b/i.test(item.mask)) return;

    const namedColumns = /\bCHECK\b/i.test(item.mask) ? table.columns.filter(column => namesTheColumn(item.mask, column.name.text)) : [];
    const holder = namedColumns.length === 1 ? namedColumns[0] : table;
    holder.limits.push(this.createTextOfTheItem(item));
    if (holder !== table && holder.values.length === 0) holder.values = this.listValuesOfTheItem(item);
  }

  addTablesAndColumns() {
    for (const { key, name, sourceWord, limits, columns, furtherStatements, reason } of this.tableByKeyMap.values()) {
      this.builder.addAbstraction({ key, name, sourceWord, limits, furtherStatements: furtherStatements.length === 0 ? undefined : furtherStatements, declaredForm: DeclaredForm.TABLE_OF_A_DATABASE, reason });
      for (const { values, ...column } of columns) {
        const columnKey = `${key}.${column.name.text.toLowerCase()}`;
        this.builder.addAbstraction({ ...column, key: columnKey, enclosingKey: key });
        addValuesOfAClosedSet(this.builder, columnKey, values);
      }
    }
  }

  createNameText(slice, match, group) {
    const [from, to] = match.indices.groups[group];
    return this.blockLines.createStatedText(slice.code.slice(from, to).replace(QUOTES_AROUND_A_NAME_PATTERN, ""), slice.findLineIndexAt(from));
  }

  createWordText(slice, match) {
    return this.createNameText(slice, match, "word");
  }

  createTextOfTheItem(item) {
    const code = removeTheLastComma(item.code);
    const rawText = this.blockLines.joinLines(item.fromIndex, item.toIndex);
    return this.blockLines.createStatedText(rawText.includes(code) ? code : rawText, item.fromIndex, item.toIndex);
  }

  findCommentOfTheItem(table, item) {
    const lineIndex = item.toIndex;
    const comment = this.sql.commentByLineMap.get(lineIndex);
    const codeAfterTheItem = this.sql.codeLines[lineIndex].split(item.code.split("\n").at(-1)).at(-1);
    const closesTheTable = lineIndex === table.closingIndex && codeAfterTheItem.includes(")");
    if (comment === undefined || closesTheTable || !LINE_THAT_HOLDS_NOTHING_PATTERN.test(codeAfterTheItem)) return undefined;
    this.indicesOfTakenComments.add(lineIndex);
    return this.blockLines.createStatedText(comment, lineIndex);
  }

  listAsUnread(slice, reason) {
    this.listLinesAsUnread(slice.fromIndex, slice.toIndex, reason);
  }

  listLinesAsUnread(fromIndex, toIndex, reason) {
    this.builder.addUnreadLines({ ...this.blockLines.createSpan(fromIndex, toIndex), reason });
    for (let index = fromIndex; index <= toIndex; index += 1) this.unreadIndices.add(index);
  }

  listTheUnclosedCommentAsUnread() {
    const { unclosedCommentIndex } = this.sql;
    if (unclosedCommentIndex === undefined) return;

    this.listLinesAsUnread(unclosedCommentIndex, this.lines.length - 1, "a comment does not close");
  }

  listTheOtherCommentsAsUnread() {
    this.lines.forEach((line, index) => {
      const holdsOnlyAComment = LINE_THAT_HOLDS_NOTHING_PATTERN.test(this.sql.codeLines[index]) && LETTER_OR_DIGIT_PATTERN.test(line);
      const holdsAnotherComment = LETTER_OR_DIGIT_PATTERN.test(this.sql.commentByLineMap.get(index) ?? "") && !this.indicesOfTakenComments.has(index);
      const isLeftOver = (holdsOnlyAComment && !this.indicesOfTakenComments.has(index)) || holdsAnotherComment;
      if (isLeftOver && !this.unreadIndices.has(index)) this.listLinesAsUnread(index, index, "a comment of no column is not read");
    });
  }

  skipLinesThatHoldNothing() {
    this.sql.codeLines.forEach((code, index) => {
      if (LINE_THAT_HOLDS_NOTHING_PATTERN.test(code)) this.builder.addSkippedLine(this.blockLines.getLineNumber(index));
    });
  }
}

export const SQL_READER = Object.freeze({
  formWords: Object.freeze(["sql", "postgresql", "postgres", "plsql", "mysql"]),
  readBlock: block => new SqlSchema(block).readStatementsIntoAReading(),
});
