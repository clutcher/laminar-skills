import path from "node:path";

const VALUE_AFTER_THE_SIGN_PATTERN = /^\s*(?::[^=]*)?=(?![=>])/;

const KOTLIN_DELEGATE_PATTERN = /^\s*(?::[^=]*?)?\bby\b\s+/;

const CSHARP_PROPERTY_PATTERN = /^\s*(?:\{[^{}]*\}\s*=(?![=>])|=>)/;

const OBJECT_MEMBER_PATTERN = /^["']?\s*:\s*(?=["'`[{(\d-]|new\b|true\b|false\b|null\b|[a-z_$][\w$.]*(?:\(.*\))?\s*,\s*$)(?!(?:string|number|boolean|bigint|symbol|object|unknown|any|never|void|undefined)\s*,)(?!.*;\s*$)/;

const JAVASCRIPT_PATTERNS = [OBJECT_MEMBER_PATTERN, VALUE_AFTER_THE_SIGN_PATTERN];

const KOTLIN_PATTERNS = [VALUE_AFTER_THE_SIGN_PATTERN, KOTLIN_DELEGATE_PATTERN];

const CSHARP_PATTERNS = [CSHARP_PROPERTY_PATTERN, VALUE_AFTER_THE_SIGN_PATTERN];

const PATTERNS_OF_OTHER_LANGUAGES = [VALUE_AFTER_THE_SIGN_PATTERN];

const PATTERNS_BY_EXTENSION_MAP = new Map([
  ...["ts", "tsx", "mts", "cts", "js", "jsx", "mjs", "cjs"].map(extension => [extension, JAVASCRIPT_PATTERNS]),
  ...["kt", "kts"].map(extension => [extension, KOTLIN_PATTERNS]),
  ["cs", CSHARP_PATTERNS],
]);

const GO_CONSTANT_PATTERN = /^\s*(\w+)(?:\s+[\w.]+)?\s*=\s*(.+?)\s*(?:\/\/.*)?$/;

const GO_BARE_NAME_PATTERN = /^\s*(\w+)\s*(?:\/\/.*)?$/;

const GO_LINE_WITHOUT_A_NAME_PATTERN = /^\s*(?:\/\/.*)?$/;

const readExtensionWithoutDot = filePath => path.posix.extname(filePath).slice(1).toLowerCase();

export const findValueAfterTheName = (filePath, textAfterTheName) => {
  const patterns = PATTERNS_BY_EXTENSION_MAP.get(readExtensionWithoutDot(filePath)) ?? PATTERNS_OF_OTHER_LANGUAGES;
  for (const pattern of patterns) {
    const found = pattern.exec(textAfterTheName);
    if (found) return { start: found[0].length, isAnObjectMember: pattern === OBJECT_MEMBER_PATTERN };
  }
  return null;
};

const QUOTE_SIGNS = new Set(["'", "\"", "`"]);

const OPENING_SIGNS = new Set(["(", "[", "{"]);

const CLOSING_SIGNS = new Set([")", "]", "}"]);

const findEndOfTheQuotedText = (text, start) => {
  let at = start + 1;
  while (at < text.length && text[at] !== text[start]) at += text[at] === "\\" ? 2 : 1;
  return at;
};

export const readValueOfTheMember = (lines, line, valueAt) => {
  const text = [lines[line - 1].slice(valueAt), ...lines.slice(line)].join("\n");
  let depth = 0;
  for (let at = 0; at < text.length; at++) {
    const sign = text[at];
    if (QUOTE_SIGNS.has(sign)) at = findEndOfTheQuotedText(text, at);
    else if (OPENING_SIGNS.has(sign)) depth++;
    else if (depth === 0 && (sign === "," || CLOSING_SIGNS.has(sign))) return text.slice(0, at);
    else if (CLOSING_SIGNS.has(sign)) depth--;
  }
  return text;
};

// Go repeats the expression of the constant above for a name of a const block that has none.
export const findRepeatedValue = (filePath, lines, line, name) => {
  if (readExtensionWithoutDot(filePath) !== "go" || GO_BARE_NAME_PATTERN.exec(lines[line - 1])?.[1] !== name) return null;

  for (let above = line - 1; above >= 1; above--) {
    const text = String(lines[above - 1]);
    const constant = GO_CONSTANT_PATTERN.exec(text);
    if (constant) return `${constant[2]} (repeated from ${constant[1]})`;
    if (!GO_BARE_NAME_PATTERN.test(text) && !GO_LINE_WITHOUT_A_NAME_PATTERN.test(text)) return null;
  }
  return null;
};
