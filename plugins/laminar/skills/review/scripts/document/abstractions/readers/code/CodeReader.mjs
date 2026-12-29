import { Scale } from "../../../../abstractions/Abstraction.mjs";
import { ANNOTATION_LINE_PATTERN, ELLIPSIS_LINE_PATTERN } from "../../../../abstractions/text-forms/MethodBodyReading.mjs";
import { SourceText, findDriver, readDeclarations } from "../../../../code/index.mjs";
import { addValuesOfAClosedSet } from "../ClosedSetValues.mjs";
import { BlockLines } from "../schemas/BlockLines.mjs";
import { isAnEnumOfPython, listEnumValues } from "./EnumValues.mjs";

const EXTENSION_BY_FORM_WORD_MAP = new Map(Object.entries({
  java: ".java",
  kotlin: ".kt",
  kt: ".kt",
  typescript: ".ts",
  ts: ".ts",
  tsx: ".tsx",
  javascript: ".js",
  js: ".js",
  jsx: ".jsx",
  python: ".py",
  python3: ".py",
  py: ".py",
  go: ".go",
  golang: ".go",
  csharp: ".cs",
  cs: ".cs",
  "c#": ".cs",
  php: ".php",
  ruby: ".rb",
  rb: ".rb",
  swift: ".swift",
  scala: ".scala",
  rust: ".rs",
  rs: ".rs",
  cpp: ".cpp",
  "c++": ".cpp",
  dart: ".dart",
  elixir: ".ex",
}));

const TYPE_WORD_PATTERN = /\b(class|interface|enum|record|struct|union|trait|impl|object|protocol|type|typedef|typealias|namespace|module|mod|mixin|extension|actor|implementation|defmodule|defprotocol)\b/;

const WORD_OF_AN_ENUM = "enum";

const METHOD_WITH_NO_BODY = "a method with no body is not read";

const TYPE_WORDS_OF_BODILESS_METHODS = new Set(["interface", "trait", "protocol", "type"]);

const COMMENT_LINE_PATTERN = /^\s*(?:\/\/|\/\*|\*|#(?!\[|include)|--)/;

const CLOSING_ONLY_PATTERN = /^\s*(?:[{}()[\];,]+|end)\s*$/;

const SIGNATURE_PATTERN = /^\s*(?:(?:public|protected|private|static|readonly|abstract|async|get|set|virtual|override)\s+)*(?:[\w$<>[\]?.,*&]+\s+)*[A-Za-z_$][\w$]*\??\s*(?:<.*>)?\s*\(/;

const BODY_START_PATTERN = /\{|=>/;

const FUNCTION_PASSED_TO_A_CALL_PATTERN = /(?:=>|->|\bfunction\b[^(]*\([^)]*\))\s*\{\s*$/;

const PARAMETERS_ON_THE_HEAD_PATTERN = /^[^({]*\((?!\s*(?:\)|$))/;

const isBlank = line => line.trim() === "";

const holdsNothing = line => isBlank(line) || ELLIPSIS_LINE_PATTERN.test(line) || CLOSING_ONLY_PATTERN.test(line);

const listIndices = (fromIndex, toIndex) => Array.from({ length: Math.max(0, toIndex - fromIndex + 1) }, (_, offset) => fromIndex + offset);

const isACallThatTakesAFunction = line => countParentheses(line) > 0 && FUNCTION_PASSED_TO_A_CALL_PATTERN.test(line);

const countParentheses = line => line.split("(").length - line.split(")").length;

class CodeBlock {
  constructor(block, extension) {
    this.blockLines = new BlockLines(block);
    this.lines = block.lines;
    this.extension = extension;
    this.path = `block${extension}`;
    this.builder = this.blockLines.createReadingBuilder();
    this.indicesOfMembers = new Set();
  }

  readDeclarationsIntoAReading() {
    if (this.lines.every(isBlank)) return this.builder.createReading();

    const declarations = readDeclarations(SourceText.createForFile(this.path, this.lines, findDriver(this.path)));
    const found = declarations.map((declaration, order) => this.locateDeclaration(declaration, order));
    const methods = found.filter(declaration => declaration.scale === "METHOD" && declaration.nameIndex !== undefined && !isACallThatTakesAFunction(this.lines[declaration.headIndex]));
    const types = found.filter(declaration => declaration.scale === "CLASS" && declaration.nameIndex !== undefined);
    if (methods.length + types.length === 0) return this.blockLines.createReadingOfAnUnreadBlock("no class and no method was read in the block");

    for (const method of methods) this.readMethod(method, this.findEnclosingType(method, found));
    for (const type of types) this.addType(type, this.findEnclosingType(type, found), types);
    this.skipLinesThatHoldNothing();
    if (methods.length > 0) this.builder.addUnreadLines({ reason: "calls inside the code are not read as relations" });
    return this.builder.createReading();
  }

  locateDeclaration(declaration, order) {
    const headIndex = declaration.line - 1;
    const annotationStart = this.findStartOfTheRunAbove(headIndex, line => ANNOTATION_LINE_PATTERN.test(line));
    const commentStart = this.findStartOfTheRunAbove(annotationStart, line => COMMENT_LINE_PATTERN.test(line) && !ELLIPSIS_LINE_PATTERN.test(line));
    let endIndex = declaration.span.to - 1;
    while (endIndex > headIndex && isBlank(this.lines[endIndex])) endIndex -= 1;
    const nameIndex = listIndices(headIndex, endIndex).find(index => this.lines[index].includes(declaration.name));
    return { ...declaration, order, headIndex, annotationStart, commentStart, endIndex, nameIndex, key: `${declaration.name}:${declaration.line}` };
  }

  findStartOfTheRunAbove(index, belongsToTheRun) {
    let start = index;
    while (start > 0 && belongsToTheRun(this.lines[start - 1])) start -= 1;
    return start;
  }

  findEnclosingType(declaration, found) {
    let enclosing = found[declaration.enclosingHeadOrder];
    while (enclosing !== undefined && enclosing.scale !== "CLASS") enclosing = found[enclosing.enclosingHeadOrder];
    return enclosing;
  }

  findVisiblePart({ commentStart, annotationStart }) {
    return commentStart === annotationStart ? undefined : this.blockLines.createStatedTextOfTheLines(commentStart, annotationStart - 1);
  }

  readMethod(method, enclosingType) {
    const headEndIndex = this.findLineWhereTheParenthesesClose(method.headIndex);
    if (this.hasNoBody(method, headEndIndex, enclosingType)) this.listTheMethodAsUnread(method, headEndIndex);
    else this.addMethod(method, enclosingType);
  }

  hasNoBody({ headIndex }, headEndIndex, enclosingType) {
    const head = this.lines.slice(headIndex, headEndIndex + 1).join("\n");
    if (BODY_START_PATTERN.test(head)) return false;
    if (/;\s*$/.test(head)) return true;
    const isInATypeOfBodilessMethods = enclosingType !== undefined && TYPE_WORDS_OF_BODILESS_METHODS.has(this.findTypeWord(enclosingType));
    return isInATypeOfBodilessMethods && !head.includes("=") && !/^\s*\{/.test(this.lines[headEndIndex + 1] ?? "");
  }

  listTheMethodAsUnread({ commentStart }, headEndIndex) {
    this.builder.addUnreadLines({ ...this.blockLines.createSpan(commentStart, headEndIndex), reason: METHOD_WITH_NO_BODY });
    for (const index of listIndices(commentStart, headEndIndex)) this.indicesOfMembers.add(index);
  }

  findTypeWord(type) {
    return TYPE_WORD_PATTERN.exec(this.lines[type.headIndex])?.[1];
  }

  addMethod(method, enclosingType) {
    this.builder.addAbstraction({
      key: method.key,
      enclosingKey: enclosingType?.key,
      name: this.blockLines.createStatedText(method.name, method.nameIndex),
      visiblePart: this.findVisiblePart(method),
      internals: { ...this.blockLines.createStatedTextOfTheLines(method.annotationStart, method.endIndex), isABodyOfCode: true },
      scale: Scale.METHOD,
      reason: "method of a code block",
    });
    for (const index of listIndices(method.commentStart, method.endIndex)) this.indicesOfMembers.add(index);
  }

  addType(type, enclosingType, types) {
    const sourceWord = this.findTypeWord(type);
    if (PARAMETERS_ON_THE_HEAD_PATTERN.test(this.lines[type.headIndex])) {
      this.builder.addUnreadLines({ ...this.blockLines.createSpan(type.headIndex), reason: "the brackets on the line of a type head are not read" });
    }
    const ownIndices = this.listOwnIndices(type, types);
    const bodilessIndices = this.listTheBodilessMethodsAsUnread(ownIndices, sourceWord);
    this.builder.addAbstraction({
      key: type.key,
      enclosingKey: enclosingType?.key,
      name: this.blockLines.createStatedText(type.name, type.nameIndex),
      sourceWord: sourceWord === undefined ? undefined : this.blockLines.createStatedText(sourceWord, type.headIndex),
      visiblePart: this.findVisiblePart(type),
      internals: this.createInternalsOfTheType(ownIndices.filter(index => !bodilessIndices.has(index))),
      isATypeOfCode: true,
      scale: Scale.CLASS,
      reason: "type of a code block",
    });
    if (sourceWord === WORD_OF_AN_ENUM || isAnEnumOfPython(this.extension, this.lines[type.headIndex])) addValuesOfAClosedSet(this.builder, type.key, this.listValuesOfTheEnum(type));
  }

  listValuesOfTheEnum({ headIndex, endIndex }) {
    const values = listEnumValues(this.extension, this.lines.slice(headIndex, endIndex + 1));
    return values.map(({ name, index }) => ({ name: this.blockLines.createStatedText(name, headIndex + index), visiblePart: this.findCommentAboveTheValue(headIndex, headIndex + index) }));
  }

  findCommentAboveTheValue(headIndex, valueIndex) {
    const annotationStart = this.findStartOfTheRunAbove(valueIndex, line => ANNOTATION_LINE_PATTERN.test(line));
    const commentStart = this.findStartOfTheRunAbove(annotationStart, line => COMMENT_LINE_PATTERN.test(line) && !ELLIPSIS_LINE_PATTERN.test(line));
    return valueIndex === headIndex ? undefined : this.findVisiblePart({ commentStart, annotationStart });
  }

  listOwnIndices(type, types) {
    const nestedTypes = types.filter(other => other !== type && other.headIndex > type.headIndex && other.headIndex <= type.endIndex);
    const isInANestedType = index => nestedTypes.some(nested => index >= nested.commentStart && index <= nested.endIndex);
    return listIndices(type.headIndex + 1, type.endIndex).filter(index => !this.indicesOfMembers.has(index) && !isInANestedType(index) && !holdsNothing(this.lines[index]));
  }

  listTheBodilessMethodsAsUnread(ownIndices, sourceWord) {
    const bodilessIndices = new Set();
    for (const index of ownIndices) {
      if (bodilessIndices.has(index) || !this.isABodilessMethod(this.lines[index], sourceWord)) continue;
      const lastIndex = this.findLineWhereTheParenthesesClose(index);
      this.builder.addUnreadLines({ ...this.blockLines.createSpan(index, lastIndex), reason: METHOD_WITH_NO_BODY });
      for (const covered of listIndices(index, lastIndex)) bodilessIndices.add(covered);
    }
    return bodilessIndices;
  }

  isABodilessMethod(line, sourceWord) {
    if (COMMENT_LINE_PATTERN.test(line) || !SIGNATURE_PATTERN.test(line)) return false;
    return TYPE_WORDS_OF_BODILESS_METHODS.has(sourceWord) || /\babstract\b/.test(line);
  }

  findLineWhereTheParenthesesClose(firstIndex) {
    let open = 0;
    for (let index = firstIndex; index < this.lines.length; index += 1) {
      open += countParentheses(this.lines[index]);
      if (open <= 0) return index;
    }
    return firstIndex;
  }

  createInternalsOfTheType(indices) {
    const fieldIndices = indices.filter(index => !COMMENT_LINE_PATTERN.test(this.lines[index]) && !ANNOTATION_LINE_PATTERN.test(this.lines[index]));
    if (fieldIndices.length === 0) return undefined;
    return this.blockLines.createStatedTextOfTheLines(indices[0], fieldIndices.at(-1));
  }

  skipLinesThatHoldNothing() {
    this.lines.forEach((line, index) => {
      if (holdsNothing(line)) this.builder.addSkippedLine(this.blockLines.getLineNumber(index));
    });
  }
}

export const CODE_READER = Object.freeze({
  formWords: Object.freeze([...EXTENSION_BY_FORM_WORD_MAP.keys()]),
  readBlock: block => new CodeBlock(block, EXTENSION_BY_FORM_WORD_MAP.get(block.formWord)).readDeclarationsIntoAReading(),
});
