import { buildWholeWordPattern, findClosingParenthesis } from "../../../../code/index.mjs";
import { holdsWords } from "./CodeText.mjs";

const TEXT_OR_BLOCK_COMMENT = String.raw`"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|\`(?:[^\`\\]|\\.)*\`|\/\*[\s\S]*?\*\/`;

const C_LIKE_TEXT_OR_COMMENT_PATTERN = new RegExp(`${TEXT_OR_BLOCK_COMMENT}|\\/\\/[^\\n]*`, "g");

const PYTHON_TEXT_OR_COMMENT_PATTERN = new RegExp(`${TEXT_OR_BLOCK_COMMENT}|#[^\\n]*`, "g");

const QUOTE_PATTERN = /^["'`]/;

const PYTHON_FILE_PATTERN = /\.py$/;

const ANNOTATION_WITH_ARGUMENTS_PATTERN = /@[\w.:]+\s*\(/g;

const ANGLE_PATTERN = /(?<=[\w.])<(?![\s=<])|(?<![-=])>/g;

const ROUND_CURLY_AND_SQUARE_OPENERS = "([{";

const CLOSERS = ")]}";

const NEXT_DECLARATION_PATTERN = /^\s*[\p{L}@_]/u;

const CONSTANT_WORD_PATTERN = /\bconst\b/;

const STATIC_WORD_PATTERN = /\bstatic\b/;

const UNCHANGING_WORD_PATTERN = /\b(?:final|readonly)\b/;

const UPPER_SNAKE_PATTERN = /^[A-Z][A-Z0-9_]*$/;

const blankOut = text => text.replace(/[^\n]/g, " ");

const hideAsAWord = text => text.replace(/[^\n]/g, "_");

function maskTextsAndComments(text, filePath) {
  const pattern = PYTHON_FILE_PATTERN.test(filePath) ? PYTHON_TEXT_OR_COMMENT_PATTERN : C_LIKE_TEXT_OR_COMMENT_PATTERN;
  return text.replace(pattern, found => (QUOTE_PATTERN.test(found) ? hideAsAWord(found) : blankOut(found)));
}

function hideAnnotationArguments(text, code) {
  return [...code.matchAll(ANNOTATION_WITH_ARGUMENTS_PATTERN)].reduce((hidden, annotation) => {
    const opening = annotation.index + annotation[0].length - 1;
    const closing = findClosingParenthesis(code, opening);
    if (closing < 0) return hidden;
    return hidden.slice(0, opening + 1) + hideAsAWord(hidden.slice(opening + 1, closing)) + hidden.slice(closing);
  }, text);
}

const findDeclaringPosition = (code, name) => hideAnnotationArguments(code, code).search(buildWholeWordPattern(name));

function findPairedAngles(code) {
  const openAngles = [];
  const paired = new Set();
  for (const { 0: angle, index } of code.matchAll(ANGLE_PATTERN)) {
    if (angle === "<") openAngles.push(index);
    else if (openAngles.length > 0) paired.add(openAngles.pop()).add(index);
  }
  return paired;
}

const readBracket = (code, at, pairedAngles) => ({
  opens: ROUND_CURLY_AND_SQUARE_OPENERS.includes(code[at]) || (code[at] === "<" && pairedAngles.has(at)),
  closes: CLOSERS.includes(code[at]) || (code[at] === ">" && pairedAngles.has(at)),
});

function findStart(code, from, separators) {
  const pairedAngles = findPairedAngles(code);
  let depth = 0;
  for (let at = from - 1; at >= 0; at--) {
    const { opens, closes } = readBracket(code, at, pairedAngles);
    const endsABlockBefore = depth === 0 && code[at] === "}";
    const isAroundTheName = depth === 0 && opens;
    const separates = depth === 0 && separators.includes(code[at]);
    if (endsABlockBefore || isAroundTheName || separates) return at + 1;
    if (closes) depth++;
    if (opens) depth--;
  }
  return 0;
}

function findEnd(code, from, separators, { isAMethod }) {
  const pairedAngles = findPairedAngles(code);
  let depth = 0;
  for (let at = from; at < code.length; at++) {
    const { opens, closes } = readBracket(code, at, pairedAngles);
    if (depth === 0 && (closes || separators.includes(code[at]))) return at;
    if (opens) depth++;
    if (closes) depth--;
    const endsTheBody = isAMethod && depth === 0 && code[at] === "}";
    if (endsTheBody && NEXT_DECLARATION_PATTERN.test(code.slice(at + 1))) return at + 1;
  }
  return code.length;
}

export function findOwnDeclaration(text, name, { filePath, isAMethod }) {
  const code = maskTextsAndComments(text, filePath);
  const position = findDeclaringPosition(code, name);
  if (position < 0) return undefined;

  const separators = isAMethod ? ";" : ",;";
  const start = findStart(code, position, separators);
  const end = findEnd(code, position, separators, { isAMethod });
  const holdsAnotherDeclaration = holdsWords(code.slice(0, start) + code.slice(end));
  return holdsAnotherDeclaration ? text.slice(start, end).trim() : undefined;
}

export function isNamedOnlyInAnAnnotation(text, name, filePath) {
  const textOutsideTheArguments = hideAnnotationArguments(text, maskTextsAndComments(text, filePath));
  const pattern = buildWholeWordPattern(name);
  return pattern.test(text) && !pattern.test(textOutsideTheArguments);
}

export function isAStaticConstant(declaration, name, filePath) {
  if (PYTHON_FILE_PATTERN.test(filePath)) return UPPER_SNAKE_PATTERN.test(name);

  const code = maskTextsAndComments(declaration, filePath);
  return CONSTANT_WORD_PATTERN.test(code) || (STATIC_WORD_PATTERN.test(code) && UNCHANGING_WORD_PATTERN.test(code));
}
