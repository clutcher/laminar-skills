import { SourceText, findDriver, readDeclarations } from "../../../../code/index.mjs";
import { RelationKind, Scale } from "../../../../abstractions/Abstraction.mjs";
import { DeclaredForm, UnreadReason } from "../../reading/Reading.mjs";
import { addValuesOfAClosedSet } from "../ClosedSetValues.mjs";
import { BlockLines } from "./BlockLines.mjs";
import { splitIntoLogicalLines } from "./GraphQlLogicalLines.mjs";
import { scanGraphQl } from "./GraphQlTokens.mjs";

const PATH_THAT_CHOOSES_THE_DRIVER = "block.graphql";

const DESCRIPTION_FENCE = '"""';

const TYPE_WORD_PATTERN = /\b(type|input|enum|interface|union|scalar)\b/;

const CLOSING_ONLY_PATTERN = /^(?:[{}()[\]]+|\.{3})$/;

const LETTER_OR_DIGIT_PATTERN = /[\p{L}\p{N}]/u;

const COMMENT_MARKS_PATTERN = /^#+\s*/;

const DESCRIPTION_ON_A_DECLARATION_LINE = "a description on the line of its declaration is not read";

const MORE_THAN_THE_TYPE_PATTERN = /[@=]/;

const ARGUMENTS_PATTERN = /\([^()]*\)/g;

const TYPE_OF_A_FIELD_PATTERN = /:[\s[]*([_A-Za-z]\w*)/;

const ARGUMENTS_BEFORE_THE_TYPE_PATTERN = /^[^:]*\(/;

const BODY_INDENT = "  ";

const CLOSER_BY_OPENER_MAP = new Map([["{", "}"], ["(", ")"], ["[", "]"]]);

const CLOSERS = new Set(CLOSER_BY_OPENER_MAP.values());

function areTheBracketsBalanced(tokens) {
  const expectedClosers = [];
  for (const { text: character } of tokens) {
    if (CLOSER_BY_OPENER_MAP.has(character)) expectedClosers.push(CLOSER_BY_OPENER_MAP.get(character));
    else if (CLOSERS.has(character) && expectedClosers.pop() !== character) return false;
  }
  return expectedClosers.length === 0;
}

const TYPE_WORD_AND_NAME_PATTERN = /^\s*(?:extend\s+)?\w+\s+\w+/;

function readTypeNameOfTheField(codeOfTheField) {
  let codeWithoutArguments = codeOfTheField;
  while (codeWithoutArguments.match(ARGUMENTS_PATTERN) !== null) codeWithoutArguments = codeWithoutArguments.replace(ARGUMENTS_PATTERN, "");
  return TYPE_OF_A_FIELD_PATTERN.exec(codeWithoutArguments)?.[1];
}

const readWordsAfterTheName = codeOfTheHead => codeOfTheHead.replace(TYPE_WORD_AND_NAME_PATTERN, "").split("{")[0].trim();

class GraphQlBlock {
  constructor(block) {
    this.blockLines = new BlockLines(block);
    this.lines = block.lines;
    const { tokens, comments, codeLines } = scanGraphQl(block.lines);
    this.tokens = tokens;
    this.comments = comments;
    this.codeLines = codeLines;
    this.logicalLines = splitIntoLogicalLines(tokens);
    this.codesOfTheLogicalLines = this.logicalLines.map(logicalLine => this.joinTheCode(logicalLine));
    this.readLogicalLines = new Set();
    this.unreadIndices = new Set();
    this.builder = this.blockLines.createReadingBuilder();
  }

  readDeclarationsIntoAReading() {
    if (!areTheBracketsBalanced(this.tokens)) return this.blockLines.createReadingOfAnUnreadBlock("the brackets of the block do not balance");

    const source = SourceText.createForFile(PATH_THAT_CHOOSES_THE_DRIVER, this.codesOfTheLogicalLines, findDriver(PATH_THAT_CHOOSES_THE_DRIVER));
    const declarations = readDeclarations(source);
    this.valuesByEnumNameMap = Map.groupBy(declarations.filter(declaration => this.isAnEnumValue(declaration, declarations)), value => declarations[value.enclosingHeadOrder].name);
    this.ownedComments = this.listTheOwnedComments();
    this.logicalLinesWithAComment = new Set(this.ownedComments.map(({ owner }) => owner));
    this.commentsByTypeHeadMap = this.groupCommentsByTypeHead();
    this.addTypes(declarations.filter(declaration => declaration.scale === "CLASS"));
    this.addMembers(declarations.filter(declaration => declaration.scale !== "CLASS"), declarations);
    this.listTheDescriptionsOnDeclarationLinesAsUnread();
    this.listTheCommentsOfNothingReadAsUnread();
    this.listTheLeftLinesAsUnread();
    this.skipLinesThatHoldNothing();
    return this.builder.createReading();
  }

  findLogicalLine({ line }) {
    return this.logicalLines[line - 1];
  }

  findPlaceOfTheLogicalLine({ tokens, fromIndex, toIndex }) {
    const isFirstOnItsLine = !this.tokens.some(token => token.endLine === fromIndex && token.endColumn <= tokens[0].column && token !== tokens[0]);
    const isLastOnItsLine = !this.tokens.some(token => token.line === toIndex && token.column >= tokens.at(-1).endColumn && token !== tokens.at(-1));
    return {
      startColumn: isFirstOnItsLine ? 0 : tokens[0].column,
      endColumn: isLastOnItsLine ? undefined : tokens.at(-1).endColumn,
      isFirstOnItsLine,
    };
  }

  cutTheLogicalLine(lines, logicalLine) {
    const { startColumn, endColumn } = this.findPlaceOfTheLogicalLine(logicalLine);
    const cutLines = lines.slice(logicalLine.fromIndex, logicalLine.toIndex + 1);
    cutLines[cutLines.length - 1] = cutLines.at(-1).slice(0, endColumn);
    cutLines[0] = cutLines[0].slice(startColumn);
    return cutLines;
  }

  joinTheCode(logicalLine) {
    const code = this.cutTheLogicalLine(this.codeLines, logicalLine).join(" ");
    const isInABody = logicalLine.bodyHead !== undefined && !logicalLine.isAClosingBrace;
    return isInABody ? `${BODY_INDENT}${code.trimStart()}` : code;
  }

  createStatedTextOfTheLogicalLine(logicalLine) {
    const text = this.cutTheLogicalLine(this.lines, logicalLine).join("\n").trim();
    return this.blockLines.createStatedText(text, logicalLine.fromIndex, logicalLine.toIndex);
  }

  findOwnerOfTheComment({ line, column }) {
    const tokenBefore = this.tokens.findLast(token => token.endLine === line && token.endColumn <= column);
    return this.logicalLines.find(logicalLine => logicalLine.tokens.includes(tokenBefore));
  }

  listTheOwnedComments() {
    return this.comments
      .map(comment => ({ text: comment.text.replace(COMMENT_MARKS_PATTERN, "").trim(), index: comment.line, owner: this.findOwnerOfTheComment(comment) }))
      .filter(({ text, owner }) => owner !== undefined && LETTER_OR_DIGIT_PATTERN.test(text));
  }

  groupCommentsByTypeHead() {
    return Map.groupBy(this.ownedComments, ({ owner }) => (owner.isAClosingBrace ? owner.bodyHead : owner));
  }

  listTheCommentsOfNothingReadAsUnread() {
    for (const { index, owner } of this.ownedComments) {
      const readLine = owner.isAClosingBrace ? owner.bodyHead : owner;
      if (!this.readLogicalLines.has(readLine)) this.unreadIndices.add(index);
    }
  }

  listTheDescriptionsOnDeclarationLinesAsUnread() {
    for (const description of this.logicalLines.filter(logicalLine => logicalLine.isADescription)) {
      const sharesItsLastLine = this.tokens.some(token => !token.isAString && token.line === description.toIndex);
      if (sharesItsLastLine) this.builder.addUnreadLines({ ...this.blockLines.createSpan(description.fromIndex, description.toIndex), reason: DESCRIPTION_ON_A_DECLARATION_LINE });
    }
  }

  listTheLeftLinesAsUnread() {
    const otherLines = this.logicalLines.filter(logicalLine => !this.readLogicalLines.has(logicalLine) && !logicalLine.isADescription && !logicalLine.isAClosingBrace);
    for (const { fromIndex, toIndex } of otherLines) {
      for (let index = fromIndex; index <= toIndex; index += 1) this.unreadIndices.add(index);
    }
    for (const index of this.unreadIndices) {
      const isSkipped = this.lines[index].trim() === "" || CLOSING_ONLY_PATTERN.test(this.lines[index].trim());
      if (!isSkipped) this.builder.addUnreadLines({ ...this.blockLines.createSpan(index), reason: UnreadReason.UNKNOWN_LINE });
    }
  }

  readTypeWord(typeDeclaration) {
    return TYPE_WORD_PATTERN.exec(this.codesOfTheLogicalLines[typeDeclaration.line - 1])?.[1];
  }

  isAnEnumValue({ scale, enclosingHeadOrder }, declarations) {
    const type = scale === "CLASS" ? undefined : declarations[enclosingHeadOrder];
    return type !== undefined && this.readTypeWord(type) === "enum";
  }

  addTypes(typeDeclarations) {
    const declarationsByNameMap = Map.groupBy(typeDeclarations, declaration => declaration.name);
    this.namesOfTheTypes = new Set(declarationsByNameMap.keys());
    for (const [name, declarationsOfTheName] of declarationsByNameMap) this.addType(name, declarationsOfTheName);
  }

  addType(name, declarationsOfTheName) {
    const heads = declarationsOfTheName.map(declaration => this.findLogicalLine(declaration));
    const [head, ...extensionHeads] = heads;
    const sourceWord = this.readTypeWord(declarationsOfTheName[0]);
    const isAUnion = sourceWord === "union";
    this.builder.addAbstraction({
      key: name,
      name: this.blockLines.createStatedText(name, head.fromIndex),
      sourceWord: this.blockLines.createStatedText(sourceWord, head.fromIndex),
      visiblePart: this.findDescriptionAbove(heads),
      limits: isAUnion ? [this.createStatedTextOfTheLogicalLine(head)] : this.createLimitsOfTheValues(name),
      furtherStatements: isAUnion ? undefined : this.createStatementsOfTheComments(heads),
      declaredForm: DeclaredForm.TYPE_OF_A_SCHEMA,
      scale: Scale.CLASS,
      reason: `${sourceWord} of a GraphQL schema`,
    });
    addValuesOfAClosedSet(this.builder, name, this.listValuesOfTheEnum(name));
    for (const extensionHead of extensionHeads) this.skipTheLogicalLine(extensionHead);
    for (const headOfTheType of heads) {
      this.readLogicalLines.add(headOfTheType);
      if (!isAUnion) this.listTheWordsAfterTheNameAsUnread(headOfTheType);
    }
  }

  createStatementsOfTheComments(heads) {
    const comments = heads.flatMap(head => this.commentsByTypeHeadMap.get(head) ?? []);
    if (comments.length === 0) return undefined;
    return comments.map(({ text, index }) => this.blockLines.createStatedText(text, index));
  }

  skipTheLogicalLine({ fromIndex, toIndex }) {
    for (let index = fromIndex; index <= toIndex; index += 1) this.builder.addSkippedLine(this.blockLines.getLineNumber(index));
  }

  createLimitsOfTheValues(enumName) {
    const values = (this.valuesByEnumNameMap.get(enumName) ?? []).map(value => this.findLogicalLine(value));
    for (const value of values) this.readLogicalLines.add(value);
    return values.map(value => this.createStatedTextOfTheLogicalLine(value));
  }

  listValuesOfTheEnum(enumName) {
    return (this.valuesByEnumNameMap.get(enumName) ?? []).map(value => {
      const logicalLine = this.findLogicalLine(value);
      return { name: this.blockLines.createStatedText(value.name, logicalLine.fromIndex), visiblePart: this.findDescriptionAbove([logicalLine]) };
    });
  }

  listTheWordsAfterTheNameAsUnread(head) {
    if (readWordsAfterTheName(this.joinTheCode(head)) === "") return;

    this.builder.addUnreadLines({ ...this.blockLines.createSpan(head.fromIndex, head.toIndex), reason: "what follows the name of a type is not read" });
  }

  addMembers(memberDeclarations, declarations) {
    for (const member of memberDeclarations) {
      const type = declarations[member.enclosingHeadOrder];
      if (type === undefined) this.listTheFieldAsUnread(this.findLogicalLine(member));
      else if (!this.isAnEnumValue(member, declarations)) this.addField(type.name, member.name, this.findLogicalLine(member));
    }
  }

  listTheFieldAsUnread(field) {
    this.readLogicalLines.add(field);
    this.builder.addUnreadLines({ ...this.blockLines.createSpan(field.fromIndex, field.toIndex), reason: "a field with no type above it is not read" });
  }

  addField(typeName, name, field) {
    this.readLogicalLines.add(field);
    this.builder.addAbstraction({
      key: `${typeName}.${name}`,
      enclosingKey: typeName,
      name: this.blockLines.createStatedText(name, field.fromIndex),
      visiblePart: this.findDescriptionAbove([field]),
      limits: [this.createLimitOfTheField(field)],
      scale: this.findScaleOfTheField(field),
      reason: "field of a GraphQL type",
    });
    this.addDependencyOnTheTypeOfTheField(typeName, field);
  }

  addDependencyOnTheTypeOfTheField(typeName, field) {
    const typeNameOfTheField = readTypeNameOfTheField(this.joinTheCode(field));
    if (typeNameOfTheField === typeName || !this.namesOfTheTypes.has(typeNameOfTheField)) return;

    this.builder.addRelation({ relation: RelationKind.DEPENDS, fromKey: typeName, toKey: typeNameOfTheField, text: this.createStatedTextOfTheLogicalLine(field) });
  }

  findScaleOfTheField(field) {
    return ARGUMENTS_BEFORE_THE_TYPE_PATTERN.test(this.joinTheCode(field)) ? Scale.METHOD : Scale.VARIABLE;
  }

  createLimitOfTheField(field) {
    const statedField = this.createStatedTextOfTheLogicalLine(field);
    const saysMoreThanTheType = this.logicalLinesWithAComment.has(field) || MORE_THAN_THE_TYPE_PATTERN.test(this.joinTheCode(field));
    return saysMoreThanTheType ? statedField : { ...statedField, isTheTypeOfAField: true };
  }

  findDescriptionAbove(logicalLines) {
    return logicalLines
      .filter(logicalLine => this.findPlaceOfTheLogicalLine(logicalLine).isFirstOnItsLine)
      .map(({ fromIndex }) => this.findDescriptionAboveTheLine(fromIndex))
      .find(description => description !== undefined);
  }

  findDescriptionAboveTheLine(headIndex) {
    const textAbove = this.lines[headIndex - 1]?.trim() ?? "";
    if (textAbove.startsWith("#")) return this.readCommentEndingAt(headIndex - 1);
    if (textAbove.endsWith('"') && this.holdsOnlyADescription(headIndex - 1)) return this.readQuotedDescriptionEndingAt(headIndex - 1);
    return undefined;
  }

  holdsOnlyADescription(index) {
    return this.codeLines[index].replaceAll('""', "").trim() === "";
  }

  readCommentEndingAt(lastIndex) {
    let firstIndex = lastIndex;
    while (this.lines[firstIndex - 1]?.trim().startsWith("#")) firstIndex -= 1;
    const text = this.lines.slice(firstIndex, lastIndex + 1).map(line => line.trim().replace(/^#+\s*/, "")).join("\n").trim();
    return LETTER_OR_DIGIT_PATTERN.test(text) ? this.blockLines.createStatedText(text, firstIndex, lastIndex) : undefined;
  }

  readQuotedDescriptionEndingAt(lastIndex) {
    const firstIndex = this.findFirstLineOfTheQuotedDescription(lastIndex);
    const text = this.blockLines.joinLines(firstIndex, lastIndex).replace(/^"{1,3}|"{1,3}$/g, "").trim();
    return text === "" ? undefined : this.blockLines.createStatedText(text, firstIndex, lastIndex);
  }

  findFirstLineOfTheQuotedDescription(lastIndex) {
    const lastText = this.lines[lastIndex].trim();
    const closesABlockOpenedAbove = lastText.endsWith(DESCRIPTION_FENCE) && lastText.indexOf(DESCRIPTION_FENCE) === lastText.lastIndexOf(DESCRIPTION_FENCE);
    if (!closesABlockOpenedAbove) return lastIndex;

    let firstIndex = lastIndex - 1;
    while (firstIndex > 0 && !this.lines[firstIndex].includes(DESCRIPTION_FENCE)) firstIndex -= 1;
    return firstIndex;
  }

  skipLinesThatHoldNothing() {
    this.lines.forEach((line, index) => {
      const text = line.trim();
      if (text.startsWith("#") || CLOSING_ONLY_PATTERN.test(text)) this.builder.addSkippedLine(this.blockLines.getLineNumber(index));
    });
  }
}

export const GRAPHQL_READER = Object.freeze({
  formWords: Object.freeze(["graphql", "gql", "graphqls"]),
  readBlock: block => new GraphQlBlock(block).readDeclarationsIntoAReading(),
});
