import fs from "node:fs";
import path from "node:path";
import { convertToPathPrefix, convertToRepositoryPath } from "../../../files/paths.mjs";

const CONVENTIONS_FOLDER = ".claude/rules/conventions";

const MARKDOWN_FILE_PATTERN = /\.md$/i;

const FRONTMATTER_PATTERN = /^---\r?\n([\s\S]*?)\r?\n---/;

const PATHS_KEY_PATTERN = /^paths:\s*(.*)$/;

const LISTED_PATH_PATTERN = /^\s+-\s*(.+)$/;

const SECTION_HEADING_PATTERN = /^##\s+(?:(\d+)\.\s)?/;

const OVERRIDES_BULLET_PATTERN = /^\s*-\s*Overrides:\s*(.+)$/;

const CODE_STYLE_ID_PATTERN = /code-style\s+[\w./-]+\.md\s+§\d+/g;

const QUOTES_PATTERN = /^["']|["']$/g;

const GLOB_PIECE_PATTERN = /\*\*\/|\*\*|\*|\?|\{[^}]*\}|[.+^$()|[\]\\]/g;

const removeTheQuotes = text => text.trim().replace(QUOTES_PATTERN, "");

const listMarkdownFiles = folder => {
  let entries;
  try { entries = fs.readdirSync(folder, { withFileTypes: true }); } catch { return []; }
  return entries
    .sort((left, right) => left.name.localeCompare(right.name))
    .flatMap(entry => {
      const entryPath = path.join(folder, entry.name);
      if (entry.isDirectory()) return listMarkdownFiles(entryPath);
      return entry.isFile() && MARKDOWN_FILE_PATTERN.test(entry.name) ? [entryPath] : [];
    });
};

// A comma inside the braces of a glob, as in *.{ts,tsx}, separates choices of 1 glob, never 2 paths.
const splitAtTheCommasOutsideBraces = text => {
  const pieces = [""];
  let depth = 0;
  for (const character of text) {
    if (character === "{") depth += 1;
    if (character === "}") depth = Math.max(0, depth - 1);
    if (character === "," && !depth) pieces.push("");
    else pieces[pieces.length - 1] += character;
  }
  return pieces;
};

const readInlinePaths = text => {
  const listed = /^\[(.*)\]$/.exec(text);
  const pieces = listed ? splitAtTheCommasOutsideBraces(listed[1]) : [text];
  return pieces.map(removeTheQuotes).filter(Boolean);
};

const readThePaths = text => {
  const frontmatter = FRONTMATTER_PATTERN.exec(text);
  if (!frontmatter) return [];
  const lines = frontmatter[1].split(/\r?\n/);
  const at = lines.findIndex(line => PATHS_KEY_PATTERN.test(line));
  if (at < 0) return [];
  const inline = PATHS_KEY_PATTERN.exec(lines[at])[1].trim();
  if (inline) return readInlinePaths(inline);
  const paths = [];
  for (const line of lines.slice(at + 1)) {
    const listed = LISTED_PATH_PATTERN.exec(line);
    if (!listed) break;
    paths.push(removeTheQuotes(listed[1]));
  }
  return paths;
};

const listOverridesBySection = text => {
  const overrides = [];
  let section = null;
  for (const line of text.split(/\r?\n/)) {
    const heading = SECTION_HEADING_PATTERN.exec(line);
    if (heading) { section = heading[1] || null; continue; }
    const bullet = section && OVERRIDES_BULLET_PATTERN.exec(line);
    if (bullet) overrides.push(...(bullet[1].match(CODE_STYLE_ID_PATTERN) || []).map(codeStyle => ({ section, codeStyle: codeStyle.replace(/\s+/g, " ") })));
  }
  return overrides;
};

const readTheOverridesOfAFile = (conventionsFolder, file) => {
  const text = fs.readFileSync(file, "utf8");
  const projectFile = convertToRepositoryPath(path.relative(conventionsFolder, file));
  const paths = readThePaths(text);
  return listOverridesBySection(text).map(({ section, codeStyle }) => ({ project: `project ${projectFile} §${section}`, codeStyle, paths }));
};

// A project conventions file names each rule of the skill code-style it overrides in 1 bullet `- Overrides: code-style <file> §<n>` of its own section, so the script reads the override at $0 and never decides by the meaning of a rule.
export function readProjectOverrides(repository) {
  if (!repository) return [];
  const conventionsFolder = path.join(repository, ...CONVENTIONS_FOLDER.split("/"));
  return listMarkdownFiles(conventionsFolder).flatMap(file => readTheOverridesOfAFile(conventionsFolder, file));
}

const convertTheGlobPiece = piece => {
  if (piece === "**/") return "(?:.*/)?";
  if (piece === "**") return ".*";
  if (piece === "*") return "[^/]*";
  if (piece === "?") return "[^/]";
  if (piece.startsWith("{")) return `(?:${piece.slice(1, -1).split(",").map(choice => choice.replace(GLOB_PIECE_PATTERN, convertTheGlobPiece)).join("|")})`;
  return `\\${piece}`;
};

const createTheGlobPattern = glob => new RegExp(`^${convertToPathPrefix(glob).replace(GLOB_PIECE_PATTERN, convertTheGlobPiece)}$`);

const matchesAGlob = (filePath, globs) => globs.some(glob => createTheGlobPattern(glob).test(convertToPathPrefix(filePath)));

const coversTheFile = (override, filePath) => !override.paths.length || matchesAGlob(filePath, override.paths);

export const findTheProjectOverride = (projectOverrides, codeStyle, filePath) => (codeStyle
  ? projectOverrides.find(override => override.codeStyle === codeStyle && coversTheFile(override, filePath)) || null
  : null);
