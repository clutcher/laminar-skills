import fs from "node:fs";
import path from "node:path";
import { readConventionsPaths } from "../../../files/ConventionsPaths.mjs";
import { convertToPathPrefix, convertToRepositoryPath } from "../../../files/paths.mjs";

const CONVENTIONS_FOLDER = ".claude/rules/conventions";

const MARKDOWN_FILE_PATTERN = /\.md$/i;

const SECTION_HEADING_PATTERN = /^##\s+(?:(\d+)\.\s)?/;

const OVERRIDES_BULLET_PATTERN = /^\s*-\s*Overrides:\s*(.+)$/;

const CODE_STYLE_ID_PATTERN = /code-style\s+[\w./-]+\.md\s+§\d+/g;

const GLOB_PIECE_PATTERN = /\*\*\/|\*\*|\*|\?|\{[^}]*\}|[.+^$()|[\]\\]/g;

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
  const overrides = listOverridesBySection(text);
  if (overrides.length === 0) return [];

  const paths = readConventionsPaths(`${CONVENTIONS_FOLDER}/${projectFile}`, text);
  return overrides.map(({ section, codeStyle }) => ({ project: `project ${projectFile} §${section}`, codeStyle, paths }));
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
