import { isStatedInTheLines, normalizeStatedText } from "../../abstractions/StatedTextMatch.mjs";
import { LeftOutReason, readStatedParts } from "./StatedParts.mjs";

const BLOCK_HEADER_PATTERN = /^[|>][-+0-9]*(?:\s+#.*)?$/;

const DOUBLE_QUOTED_PATTERN = /^"((?:\\.|[^"\\])*)"(?:\s+#.*)?$/;

const SINGLE_QUOTED_PATTERN = /^'((?:''|[^'])*)'(?:\s+#.*)?$/;

const START_OF_A_QUOTED_VALUE = /^["']/;

const START_OF_A_COLLECTION = /^[[{]/;

const START_OF_A_NESTED_VALUE = /^(?:-(?:\s|$)|[^\s:]+:(?:\s|$))/;

const COMMENT_PATTERN = /(?:^|\s+)#.*$/;

const NO_VALUE_PATTERN = /^(?:~|null|Null|NULL)?$/;

const ESCAPE_IN_DOUBLE_QUOTES = /\\(["\\])/g;

const ESCAPED_SINGLE_QUOTE = /''/g;

const isBlankOrIndented = line => line.trim() === "" || /^[ \t]/.test(line);

function findLinesOfTheKey(lines, key) {
  const keyPattern = new RegExp(`^(["']?)${key}\\1[ \\t]*:(?=\\s|$)`);
  const keyIndex = lines.findIndex(line => keyPattern.test(line));
  if (keyIndex === -1) return undefined;

  let lastIndex = keyIndex;
  for (let index = keyIndex + 1; index < lines.length && isBlankOrIndented(lines[index]); index += 1) {
    if (lines[index].trim() !== "") lastIndex = index;
  }
  const valueLines = [lines[keyIndex].replace(keyPattern, ""), ...lines.slice(keyIndex + 1, lastIndex + 1)].map(line => line.trim());
  return { valueLines, fromLine: keyIndex + 1, toLine: lastIndex + 1 };
}

function readQuotedValue(text) {
  const doubleQuoted = DOUBLE_QUOTED_PATTERN.exec(text)?.[1];
  if (doubleQuoted !== undefined) return { value: doubleQuoted.replace(ESCAPE_IN_DOUBLE_QUOTES, "$1"), textAsWritten: doubleQuoted };
  const singleQuoted = SINGLE_QUOTED_PATTERN.exec(text)?.[1];
  return singleQuoted === undefined ? undefined : { value: singleQuoted.replace(ESCAPED_SINGLE_QUOTE, "'"), textAsWritten: singleQuoted };
}

const createPlainValue = text => ({ value: text, textAsWritten: text });

function readScalar([firstLine, ...linesBelow]) {
  const textBelow = linesBelow.filter(line => line !== "");
  if (BLOCK_HEADER_PATTERN.test(firstLine)) return createPlainValue(textBelow.join(" "));

  const text = [firstLine, ...textBelow].filter(line => line !== "").join(" ");
  if (START_OF_A_QUOTED_VALUE.test(text)) return readQuotedValue(text);
  if (START_OF_A_COLLECTION.test(text)) return undefined;
  if (firstLine === "" && START_OF_A_NESTED_VALUE.test(text)) return undefined;

  const plainText = [firstLine, ...textBelow].map(line => line.replace(COMMENT_PATTERN, "")).filter(line => line !== "").join(" ");
  return NO_VALUE_PATTERN.test(plainText) ? undefined : createPlainValue(plainText);
}

function findValueOfTheKey(lines, key) {
  const linesOfTheKey = findLinesOfTheKey(lines, key);
  if (linesOfTheKey === undefined) return undefined;

  const scalar = readScalar(linesOfTheKey.valueLines);
  if (scalar === undefined || scalar.value.trim() === "") return undefined;
  return { ...linesOfTheKey, value: scalar.value.trim(), textAsWritten: scalar.textAsWritten.trim() };
}

const createPlaceInTheFrontMatter = (source, { fromLine, toLine }) => ({ source, heading: "", fromLine, toLine });

function createStatedName(source, lines, name) {
  if (name.fromLine !== name.toLine) return undefined;

  const place = createPlaceInTheFrontMatter(source, name);
  const text = isStatedInTheLines(name.value, lines, place) ? name.value : name.textAsWritten;
  return normalizeStatedText(text) === "" ? undefined : { text, place };
}

function createStatedDescription(source, lines, description) {
  const place = createPlaceInTheFrontMatter(source, description);
  const isStatedWordForWord = isStatedInTheLines(description.value, lines, place);
  return { text: isStatedWordForWord ? description.value : lines.slice(place.fromLine - 1, place.toLine).join("\n"), place };
}

export function findNameInTheFrontMatter(source, lines) {
  const frontMatter = readStatedParts(source, lines).linesLeftOutByTheScript.find(({ reason }) => reason === LeftOutReason.FRONT_MATTER);
  if (frontMatter === undefined) return undefined;

  const linesBeforeTheEndMark = lines.slice(0, frontMatter.place.toLine - 1);
  const name = findValueOfTheKey(linesBeforeTheEndMark, "name");
  const description = findValueOfTheKey(linesBeforeTheEndMark, "description");
  if (name === undefined || description === undefined) return undefined;

  const statedName = createStatedName(source, lines, name);
  return statedName === undefined ? undefined : { name: statedName, description: createStatedDescription(source, lines, description) };
}
