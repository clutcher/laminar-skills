import path from "node:path";
import { findEndOfTheString, readQuoteAt } from "../check/CodeText.mjs";
import { isAText, readList } from "../model/DesignModel.mjs";
import { isAReadExtension, isATestFile } from "../model/SourceLanguages.mjs";
import { readTreeFileOfTheClass } from "../check/LiteralTables.mjs";

// The head of a method that an access word opens, as Java and the classes of TypeScript and Kotlin declare it; a method with no access word is not read.
const ACCESS_HEAD = /^[ \t]*(?:public|protected|private)\b[^=;(]*\s([A-Za-z_$][\w$]*)\s*\(/gm;

// A call on a receiver named log or logger: the name that SLF4J, Log4j, java.util.logging, Winston, pino and the logging module of Python give the logger by convention.
const LOG_CALL = /\b(?:log|logger|LOG|LOGGER)\s*\.\s*\w+\s*\(/;

// A thrown failure, or a failure built by its constructor, whose type ends in Exception or Error in Java, Kotlin, JavaScript, TypeScript and Python.
const FAILURE_MARK = /throw\s+new\b|Exception\s*\(|Error\s*\(/;

const QUOTED_TEXT = /"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'/g;

const TEXT_OR_TEXT_BLOCK = /"""([\s\S]*?)"""|"((?:[^"\\\n]|\\.)*)"/g;

// A call that keeps only some items of a stream or a list: filter in Java, JavaScript, TypeScript and Kotlin, removeIf in Java, and takeWhile in Java and Kotlin.
const NARROWING_CALL = /\.(?:filter|removeIf|takeWhile)\s*\(/g;

// A query text of SQL, which starts with 1 of these words whatever the stack that sends it.
const QUERY_START = /^\s*(?:select|delete|update|with)\b/i;

const QUERY_CONDITION = /\b(?:where|and|having)\b/gi;

const WORD_OF_A_TEXT = /[A-Za-z]{2,}/;

export const LOST_KINDS = Object.freeze({ LOG_TEXT: "log text", FAILURE_TEXT: "failure text", NARROWING_STEPS: "narrowing steps" });

const STATEMENT_KINDS = Object.freeze({ LOG: "log", FAILURE: "failure", OTHER: "other" });

const findEndOfTheComment = (text, at) => {
  if (text.startsWith("//", at)) {
    const lineEnd = text.indexOf("\n", at);
    return lineEnd < 0 ? text.length : lineEnd;
  }
  const commentEnd = text.indexOf("*/", at + 2);
  return commentEnd < 0 ? text.length : commentEnd + 2;
};

const findCloseOfTheBlock = (text, openAt) => {
  let depth = 0;
  for (let at = openAt; at < text.length; at += 1) {
    const quote = readQuoteAt(text, at);
    if (quote) {
      at = findEndOfTheString(text, at, quote) - 1;
    } else if (text.startsWith("//", at) || text.startsWith("/*", at)) {
      at = findEndOfTheComment(text, at) - 1;
    } else if (text[at] === "{") {
      depth += 1;
    } else if (text[at] === "}") {
      depth -= 1;
      if (depth === 0) return at;
    }
  }
  return -1;
};

// The text of the first declaration of each method name with a block, from its head to its closing brace; a declaration that ends at a semicolon before any brace, such as an abstract method, has no body.
export const readMethodBodyOfNameMap = text => {
  const methodBodyOfNameMap = new Map();
  for (const head of text.matchAll(ACCESS_HEAD)) {
    const name = head[1];
    if (methodBodyOfNameMap.has(name)) continue;

    const afterTheHead = head.index + head[0].length;
    const openAt = text.indexOf("{", afterTheHead);
    const semicolonAt = text.indexOf(";", afterTheHead);
    if (openAt < 0 || (semicolonAt >= 0 && semicolonAt < openAt)) continue;
    const closeAt = findCloseOfTheBlock(text, openAt);
    if (closeAt >= 0) methodBodyOfNameMap.set(name, text.slice(head.index, closeAt + 1));
  }
  return methodBodyOfNameMap;
};

const listQuotedTexts = statement => [...statement.matchAll(QUOTED_TEXT)].map(match => match[1] ?? match[2]);

// The words of the texts of a statement, so a text split around a value or a constant still compares by its words.
const readWordsOfTheTexts = statement => listQuotedTexts(statement)
  .filter(text => WORD_OF_A_TEXT.test(text))
  .join(" ")
  .toLowerCase()
  .replace(/[^a-z]+/g, " ")
  .trim();

// A log line keeps its form only where its format text stays the same, its placeholders included.
const readFormatOfTheLog = statement => listQuotedTexts(statement).join("").replace(/\s+/g, " ").trim();

const readStatementText = statement => {
  const logAt = statement.search(LOG_CALL);
  if (logAt >= 0) return { kind: STATEMENT_KINDS.LOG, words: readFormatOfTheLog(statement.slice(logAt)) };

  const failureAt = statement.search(FAILURE_MARK);
  return { kind: failureAt >= 0 ? STATEMENT_KINDS.FAILURE : STATEMENT_KINDS.OTHER, words: readWordsOfTheTexts(statement.slice(Math.max(0, failureAt))) };
};

// Each statement of a code text that holds a text, with its kind and the words that compare it.
export const listStatementTexts = code => code.split(";").map(readStatementText).filter(statementText => statementText.words.length > 0);

// A log text is kept by a log statement with the same format; a failure text by any statement whose words hold its words, so a text that moved into a constant or another class still passes.
const isKeptBy = (statementText, writtenStatementTexts) => writtenStatementTexts.some(other => (statementText.kind === STATEMENT_KINDS.LOG
  ? other.kind === STATEMENT_KINDS.LOG && other.words === statementText.words
  : other.words.includes(statementText.words)));

const listQueryTexts = body => [...body.matchAll(TEXT_OR_TEXT_BLOCK)].map(match => match[1] ?? match[2]).filter(text => QUERY_START.test(text));

// The steps that keep only some items of a result: each filter call of a stream or a list, and each condition of a query text.
export const countNarrowingSteps = body => (body.match(NARROWING_CALL) || []).length
  + listQueryTexts(body).reduce((count, queryText) => count + (queryText.match(QUERY_CONDITION) || []).length, 0);

const COMMENT_OR_TEXT = /"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\/\/[^\n]*|\/\*[\s\S]*?\*\//g;

// The code of a body with no comment and no space, a text block read as a text, so a body that the model gives compares with a written body whatever its layout and its comments.
const readCodeWithoutComments = code => code.replace(/"""/g, "\"").replace(COMMENT_OR_TEXT, found => (found.startsWith("/") ? "" : found)).replace(/\s+/g, "");

const readInnerOfTheMethod = methodText => methodText.slice(methodText.indexOf("{") + 1, methodText.lastIndexOf("}"));

// The bodies that the model gives for the methods of its classes, by the file and the name of the method; a method name that the class declares twice holds both bodies.
export const listModelBodiesOfMethodMap = model => {
  const modelBodiesOfMethodMap = new Map();
  for (const theClass of model.classes.filter(modelClass => isAText(modelClass.file))) {
    for (const method of readList(theClass.methods).filter(modelMethod => isAText(modelMethod.body))) {
      const key = `${theClass.file}#${method.name}`;
      modelBodiesOfMethodMap.set(key, [...(modelBodiesOfMethodMap.get(key) ?? []), method.body]);
    }
  }
  return modelBodiesOfMethodMap;
};

// A written body that is the body the model gives, word for word, has the conditions the design decided, also where they moved into another method that the design creates.
// The model gives a body with its head, often a short head such as name(a, b) {…}, or without it, so a written method equals it by its whole text or by the text inside its braces, and the text inside the braces of the model body counts too.
const isTheBodyTheModelGives = (writtenBody, modelBodies) => {
  const writtenCodes = [writtenBody, readInnerOfTheMethod(writtenBody)].map(readCodeWithoutComments);
  const readModelCodes = modelBody => [modelBody, ...(modelBody.includes("{") ? [readInnerOfTheMethod(modelBody)] : [])].map(readCodeWithoutComments);
  return modelBodies.some(modelBody => readModelCodes(modelBody).some(modelCode => writtenCodes.includes(modelCode)));
};

const readDisplayName = (file, methodName) => `${path.posix.basename(file).replace(/\.[^.]*$/, "")}#${methodName}`;

const describeLostText = statementText => `${statementText.kind === STATEMENT_KINDS.LOG ? LOST_KINDS.LOG_TEXT : LOST_KINDS.FAILURE_TEXT} "${statementText.words}"`;

export const listLostTextsOfTheMethod = (file, methodName, oldStatementTexts, writtenStatementTexts) => oldStatementTexts
  .filter(statementText => statementText.kind !== STATEMENT_KINDS.OTHER && !isKeptBy(statementText, writtenStatementTexts))
  .map(statementText => ({
    at: readDisplayName(file, methodName),
    file,
    kind: statementText.kind === STATEMENT_KINDS.LOG ? LOST_KINDS.LOG_TEXT : LOST_KINDS.FAILURE_TEXT,
    says: `${readDisplayName(file, methodName)} lost the ${describeLostText(statementText)}`,
  }));

const describeLostTextOfARemoval = lostText => ({ ...lostText, says: `${lostText.says}; the model removes the method and names no method or check that replaces it` });

// A method that throws a failure keeps the text of the failure in a statement of its own as often as in the throw, so each text of its body is a failure text, in a removed method and in a kept method alike.
export const listStatementTextsOfAThrowingBody = body => listStatementTexts(body)
  .map(statementText => (statementText.kind === STATEMENT_KINDS.OTHER && FAILURE_MARK.test(body) ? { ...statementText, kind: STATEMENT_KINDS.FAILURE } : statementText));

// The failure texts and log texts of a method the model removes, which the written file no longer declares, and which no statement of the written production code keeps, unless the model names what replaces the method.
const listLostTextsOfTheRemovals = ({ removedMethods, changedFiles, readOldText, readWrittenText, writtenStatementTexts }) => {
  const lost = [];
  for (const { file, oldFile, name } of removedMethods.filter(removed => !removed.replacedBy && isAProductionSourceFile(removed.file) && changedFiles.includes(removed.file))) {
    const oldText = readOldText(oldFile);
    const writtenText = readWrittenText(file);
    if (oldText === null || writtenText === null || readMethodBodyOfNameMap(writtenText).has(name)) continue;

    const oldBody = readMethodBodyOfNameMap(oldText).get(name);
    if (oldBody !== undefined) lost.push(...listLostTextsOfTheMethod(file, name, listStatementTextsOfAThrowingBody(oldBody), writtenStatementTexts).map(describeLostTextOfARemoval));
  }
  return lost;
};

const findLostNarrowingOfTheMethod = (file, methodName, oldBody, writtenBody, modelBodies) => {
  const oldCount = countNarrowingSteps(oldBody);
  const writtenCount = countNarrowingSteps(writtenBody);
  if (writtenCount >= oldCount || isTheBodyTheModelGives(writtenBody, modelBodies)) return [];

  return [{ at: readDisplayName(file, methodName), file, kind: LOST_KINDS.NARROWING_STEPS, says: `${readDisplayName(file, methodName)} keeps fewer items: its filter calls and query conditions fall from ${oldCount} to ${writtenCount}` }];
};

// Each name that a class of the model removes, with the file of the class now, the file it came from in the tree, and what the model names as its replacement.
export const listRemovedMethods = model => model.classes
  .filter(theClass => isAText(theClass.file))
  .flatMap(theClass => readList(theClass.removed).map(name => ({
    file: theClass.file,
    oldFile: readTreeFileOfTheClass(model, theClass),
    name,
    replacedBy: readList(theClass.replacedBy).find(replacement => replacement.removed === name)?.by,
  })));

export const isAProductionSourceFile = file => isAReadExtension(file) && !isATestFile(file);

// The behavior that the written files lost against the old tree, method by method for each production file that both trees hold: a log text or a failure text of an old body that no statement of the written production code keeps, and a method that both trees declare whose filter calls and query conditions fall, unless its written body is the body the model gives for it. A method that the written file no longer declares is not read, because its code may stand in another method.
export const findLostBehavior = ({ changedFiles, readOldText, readWrittenText, writtenProductionTexts, removedMethods = [], modelBodiesOfMethodMap = new Map() }) => {
  const writtenStatementTexts = writtenProductionTexts.flatMap(listStatementTexts);
  const lost = [];
  for (const file of changedFiles.filter(isAProductionSourceFile)) {
    const oldText = readOldText(file);
    const writtenText = readWrittenText(file);
    if (oldText === null || writtenText === null) continue;

    const writtenBodyOfNameMap = readMethodBodyOfNameMap(writtenText);
    for (const [methodName, oldBody] of readMethodBodyOfNameMap(oldText)) {
      const writtenBody = writtenBodyOfNameMap.get(methodName);
      if (writtenBody === undefined) continue;
      lost.push(...listLostTextsOfTheMethod(file, methodName, listStatementTextsOfAThrowingBody(oldBody), writtenStatementTexts), ...findLostNarrowingOfTheMethod(file, methodName, oldBody, writtenBody, modelBodiesOfMethodMap.get(`${file}#${methodName}`) ?? []));
    }
  }
  return [...lost, ...listLostTextsOfTheRemovals({ removedMethods, changedFiles, readOldText, readWrittenText, writtenStatementTexts })];
};
