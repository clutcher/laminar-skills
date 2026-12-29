const COMMENT_OR_STRING_PATTERN = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g;

const PYTHON_COMMENT_PATTERN = /#[^\n]*/g;

const PYTHON_ENUM_HEAD_PATTERN = /^\s*class\s+\w+\s*\([^)]*\b(?:\w*Enum|\w*Flag)\b[^)]*\)\s*:/;

const PYTHON_VALUE_PATTERN = /^[ \t]+([A-Za-z]\w*)[ \t]*=(?!=)/gm;

const CASE_LINE_PATTERN = /^[ \t]*(?:indirect[ \t]+)?case[ \t]+(.+)$/gm;

const VALUE_PATTERN = /^\s*(?:(?:@[\w.]+(?:\([^)]*\))?|#\[[^\]]*\]|\[[^\]]*\])\s*)*([\p{L}_$][\p{L}\p{N}_$]*)\s*(?:[({=][\s\S]*)?$/u;

const OPENERS = "({[";

const CLOSERS = ")}]";

const EXTENSIONS_WITH_CASE_LINES = Object.freeze([".swift", ".scala", ".php"]);

const PYTHON_EXTENSION = ".py";

const blank = text => text.replace(/[^\n]/g, " ");

function splitAtTopLevel(text, separator, from) {
  const segments = [];
  let depth = 0;
  let start = from;
  let offset = from;
  for (; offset < text.length; offset += 1) {
    const character = text[offset];
    if (OPENERS.includes(character)) depth += 1;
    if (CLOSERS.includes(character)) depth -= 1;
    if (depth < 0 || (depth === 0 && character === ";")) break;
    if (depth !== 0 || character !== separator) continue;
    segments.push({ text: text.slice(start, offset), offset: start });
    start = offset + 1;
  }
  return [...segments, { text: text.slice(start, offset), offset: start }];
}

function readValuesOfTheSegments(segments) {
  return segments.flatMap(({ text, offset }) => {
    const name = VALUE_PATTERN.exec(text)?.[1];
    if (name === undefined) return [];
    const nameOffset = new RegExp(`(?<![\\w$@.])${name.replaceAll("$", "\\$")}(?![\\w$])`).exec(text)?.index ?? 0;
    return [{ name, offset: offset + nameOffset }];
  });
}

function listValuesOfTheBraces(code) {
  const openingOffset = code.indexOf("{");
  return openingOffset < 0 ? [] : readValuesOfTheSegments(splitAtTopLevel(code, ",", openingOffset + 1));
}

const listValuesOfTheCaseLines = code =>
  [...code.matchAll(CASE_LINE_PATTERN)].flatMap(match => readValuesOfTheSegments(splitAtTopLevel(match[1], ",", 0)).map(({ name, offset }) => ({ name, offset: match.index + match[0].length - match[1].length + offset })));

const listValuesOfThePythonClass = code => [...code.matchAll(PYTHON_VALUE_PATTERN)].map(match => ({ name: match[1], offset: match.index + match[0].indexOf(match[1]) }));

export const isAnEnumOfPython = (extension, headLine) => extension === PYTHON_EXTENSION && PYTHON_ENUM_HEAD_PATTERN.test(headLine);

export function listEnumValues(extension, lines) {
  const text = lines.join("\n");
  const findIndex = offset => text.slice(0, offset).split("\n").length - 1;
  const listValues = () => {
    if (extension === PYTHON_EXTENSION) return listValuesOfThePythonClass(text.replace(PYTHON_COMMENT_PATTERN, blank));
    const code = text.replace(COMMENT_OR_STRING_PATTERN, blank);
    return EXTENSIONS_WITH_CASE_LINES.includes(extension) ? listValuesOfTheCaseLines(code) : listValuesOfTheBraces(code);
  };
  return listValues().map(({ name, offset }) => ({ name, index: findIndex(offset) }));
}
