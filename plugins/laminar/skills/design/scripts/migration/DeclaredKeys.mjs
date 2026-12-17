import path from "node:path";

const PATH_MARK = ".";

const YAML_KEY = /^(\s*)(?:-\s+)?["']?([\w$.[\]-]+)["']?\s*:(?:\s|$)/;

const SECTION_HEAD = /^\s*\[{1,2}\s*([^\]]+?)\s*\]{1,2}/;

const SECTION_KEY = /^\s*([\w$."'-]+)\s*=/;

const JSON_PIECE = /"((?:[^"\\]|\\.)*)"(\s*:)?|\/\/[^\n]*|\/\*[\s\S]*?\*\/|[{}[\]]/g;

const OPENING_MARKS = new Set(["{", "["]);

const CLOSING_MARKS = new Set(["}", "]"]);

const listYamlKeys = text => {
  const openKeys = [];
  return text.split("\n").flatMap((line, at) => {
    if (/^---/.test(line)) openKeys.length = 0;
    const declared = YAML_KEY.exec(line);
    if (!declared) return [];

    const indent = declared[1].length;
    while (openKeys.length && openKeys.at(-1).indent >= indent) openKeys.pop();
    openKeys.push({ indent, piece: declared[2] });
    return [{ key: openKeys.map(({ piece }) => piece).join(PATH_MARK), lineNumber: at + 1 }];
  });
};

const listKeysOfSections = text => {
  let section = "";
  return text.split("\n").flatMap((line, at) => {
    const head = SECTION_HEAD.exec(line);
    if (head) section = head[1];
    const name = head ? "" : SECTION_KEY.exec(line)?.[1];
    if (name === undefined) return [];
    return [{ key: [section, name].filter(Boolean).join(PATH_MARK).replace(/["']|\s+/g, ""), lineNumber: at + 1 }];
  });
};

const listJsonKeys = text => {
  const openPieces = [];
  let lastPiece = "";
  return [...text.matchAll(JSON_PIECE)].flatMap(match => {
    if (OPENING_MARKS.has(match[0])) {
      openPieces.push(lastPiece);
      lastPiece = "";
    } else if (CLOSING_MARKS.has(match[0])) {
      openPieces.pop();
      lastPiece = "";
    } else if (match[2] !== undefined) {
      lastPiece = match[1];
      return [{ key: [...openPieces, lastPiece].filter(Boolean).join(PATH_MARK), lineNumber: text.slice(0, match.index).split("\n").length }];
    }
    return [];
  });
};

const READER_OF_EXTENSION_MAP = new Map([
  [".yml", listYamlKeys], [".yaml", listYamlKeys],
  [".toml", listKeysOfSections], [".ini", listKeysOfSections], [".cfg", listKeysOfSections], [".conf", listKeysOfSections],
  [".json", listJsonKeys], [".jsonc", listJsonKeys], [".json5", listJsonKeys],
]);

export const listDeclaredKeys = (file, text) => READER_OF_EXTENSION_MAP.get(path.posix.extname(file).toLowerCase())?.(text) ?? [];
