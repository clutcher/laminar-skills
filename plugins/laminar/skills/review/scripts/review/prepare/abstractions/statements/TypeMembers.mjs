import { findDriver, findMembersOfADeclaredType, numberFileLines, readDeclarations, SourceText, splitAtTopLevelCommas } from "../../../../code/index.mjs";
import { CodeForm, holdsLine, isAType } from "./CodeNode.mjs";
import { holdsTheName } from "./CodeText.mjs";

const ENUM_HEAD_PATTERN = /\benum\b/;

const END_OF_THE_ENUM_VALUES_PATTERN = /;|\bcase\b/;

const ENUM_VALUE_PATTERN = /^\s*(?:@\w+(?:\([^)]*\))?\s*)*([A-Za-z_$][\w$]*)/;

const COMMENT_PATTERN = /\/\*.*?\*\/|\/\/[^\n]*/gs;

const escapePattern = text => text.replace(/[\\^$.*+?()[\]{}|]/g, "\\$&");

const blankOut = text => text.replace(/[^\n]/g, " ");

const countLineBreaks = text => text.split("\n").length - 1;

function listEnumValues({ lines }, fileLines) {
  const text = fileLines.slice(lines.from - 1, lines.to).join("\n").replace(COMMENT_PATTERN, blankOut);
  const opening = text.indexOf("{");
  if (opening < 0 || !ENUM_HEAD_PATTERN.test(text.slice(0, opening))) return [];

  const body = text.slice(opening + 1, text.lastIndexOf("}"));
  const [valuesText] = body.split(END_OF_THE_ENUM_VALUES_PATTERN);
  let line = lines.from + countLineBreaks(text.slice(0, opening + 1));
  return splitAtTopLevelCommas(valuesText, { depthNeverBelowZero: true }).flatMap(piece => {
    const lineOfThePiece = line;
    line += countLineBreaks(piece);
    const match = ENUM_VALUE_PATTERN.exec(piece);
    return match === null ? [] : [{ name: match[1], line: lineOfThePiece + countLineBreaks(match[0]) }];
  });
}

function listFields(type, fileLines) {
  const source = SourceText.createForFile(type.path, fileLines, findDriver(type.path));
  if (source.driver === null) return [];

  const declarations = readDeclarations(source);
  const position = declarations.findIndex(({ name, line, scale }) => scale === "CLASS" && line === type.lines.from && name.split(".").at(-1) === type.name);
  return position < 0 ? [] : findMembersOfADeclaredType(source, declarations, position);
}

export function readDeclaredText(line, name) {
  const declaration = line.match(new RegExp(`(?:<[^()]*>|[^,(;{<])*${escapePattern(name)}(?![\\w$])`));
  return declaration === null ? line : declaration[0];
}

function createMember(form, { name, line }, type, fileLines) {
  const linesOfTheType = numberFileLines(fileLines).slice(type.lines.from - 1, type.lines.to);
  const lineOfTheName = holdsTheName(fileLines[line - 1] ?? "", name) ? line : linesOfTheType.find(({ text }) => holdsTheName(text, name))?.line;
  if (lineOfTheName === undefined) return undefined;

  const signature = { text: readDeclaredText(fileLines[lineOfTheName - 1], name) };
  return { form, name, signature, lines: { from: lineOfTheName, to: lineOfTheName } };
}

function isAMemberOfTheTypeItself({ line }, type, nestedTypes) {
  if (line === type.lines.from) return true;
  return holdsLine(type, line) && !nestedTypes.some(nestedType => holdsLine(nestedType, line));
}

export function listMembersThatTheGraphLacks(type, members, fileLines) {
  const knownNames = new Set(members.map(({ name }) => name));
  const operations = type.declaredMembers.map(member => createMember(CodeForm.METHOD, member, type, fileLines));
  const nestedTypes = members.filter(isAType);
  const fields = listFields(type, fileLines).filter(field => isAMemberOfTheTypeItself(field, type, nestedTypes));
  const values = [...fields, ...listEnumValues(type, fileLines)].map(member => createMember(CodeForm.FIELD, member, type, fileLines));
  const foundMembers = [...operations, ...values].filter(member => member !== undefined && !knownNames.has(member.name));
  return foundMembers.filter(({ name }, index) => foundMembers.findIndex(member => member.name === name) === index);
}
