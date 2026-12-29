const FRONTMATTER_PATTERN = /^\uFEFF?---[ \t]*\r?\n([\s\S]*?)\r?\n---/;

const PATHS_KEY_PATTERN = /^(?:paths|"paths"|'paths')\s*:\s*(.*)$/;

const TOP_LEVEL_KEY_PATTERN = /^[^\s\-#[\]][^:]*:(?:\s|$)/;

const LISTED_PATH_PATTERN = /^-\s*(.*)$/;

const INLINE_LIST_PATTERN = /^\[(.*)\]$/;

const TEXT_BEFORE_THE_COMMENT_PATTERN = /^(?:"[^"]*"|'[^']*'|[^#]|(?<=\S)#)*/;

const EMPTY_VALUE_PATTERN = /^(?:~|null|\{\s*\})$/i;

const QUOTES_PATTERN = /^["']|["']$/g;

const LINES_BEFORE_THE_FRONTMATTER = 1;

export class ConventionsPathsStop extends Error {}

const removeTheComment = line => TEXT_BEFORE_THE_COMMENT_PATTERN.exec(line)[0].trim();

const removeTheQuotes = text => text.trim().replace(QUOTES_PATTERN, "");

// A comma inside the braces of a glob, as in *.{ts,tsx}, separates choices of 1 glob, never 2 paths.
function splitAtTheCommasOutsideBraces(text) {
  const pieces = [""];
  let depth = 0;
  for (const character of text) {
    if (character === "{") depth += 1;
    if (character === "}") depth = Math.max(0, depth - 1);
    if (character === "," && depth === 0) pieces.push("");
    else pieces[pieces.length - 1] += character;
  }
  return pieces;
}

function readValueLines(lines, keyIndex) {
  const linesAfterTheKey = lines.slice(keyIndex + 1);
  const nextKeyIndex = linesAfterTheKey.findIndex(line => TOP_LEVEL_KEY_PATTERN.test(line));
  const furtherLines = nextKeyIndex < 0 ? linesAfterTheKey : linesAfterTheKey.slice(0, nextKeyIndex);
  return [PATHS_KEY_PATTERN.exec(lines[keyIndex])[1], ...furtherLines].map(removeTheComment).filter(Boolean);
}

function listWrittenPaths(valueLines) {
  if (valueLines.every(line => LISTED_PATH_PATTERN.test(line))) return valueLines.map(line => LISTED_PATH_PATTERN.exec(line)[1]);

  const value = valueLines.join(" ");
  const inlineList = INLINE_LIST_PATTERN.exec(value);
  if (inlineList !== null) return splitAtTheCommasOutsideBraces(inlineList[1]);

  const isOnePath = valueLines.length === 1 && !value.startsWith("[") && !EMPTY_VALUE_PATTERN.test(value);
  return isOnePath ? [value] : [];
}

export function readConventionsPaths(conventionsFile, text) {
  const frontmatter = FRONTMATTER_PATTERN.exec(text);
  if (frontmatter === null) return [];
  const lines = frontmatter[1].split(/\r?\n/);
  const keyIndex = lines.findIndex(line => PATHS_KEY_PATTERN.test(line));
  if (keyIndex < 0) return [];

  const paths = listWrittenPaths(readValueLines(lines, keyIndex)).map(removeTheQuotes).filter(Boolean);
  if (paths.length > 0) return paths;
  const keyLineNumber = LINES_BEFORE_THE_FRONTMATTER + keyIndex + 1;
  throw new ConventionsPathsStop(`${conventionsFile}:${keyLineNumber} has the key paths, but no path can be read under it; write the paths as a list, such as paths: ["src/order/**"], or remove the key where the file holds for every file`);
}
