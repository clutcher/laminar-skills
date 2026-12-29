import { readNameOfTheTreeLine } from "../../abstractions/text-forms/TreeLineReading.mjs";

const FORM_WORDS_OF_PLAIN_TEXT = Object.freeze(["", "text", "txt", "tree"]);

const FOLDER_LINE = /^[\s│├└─]*[^\s/][^\s]*\/(?:\s|$)/;

const BRANCH_LINE = /^(?:[\s│]*[├└]─+\s*|[\s│|]*[|+`\\]-{2,}\s+)[^\s|+-]/;

const CORNER_OF_A_BOX = /[┌┐]/;

const ADDRESS_MARK = "://";

const FOLDER_OF_THE_TREE_ITSELF = /^\.\/?$/;

const FOLDER_END = /\/$/;

const isAFolderLine = line => FOLDER_LINE.test(line) && !line.includes(ADDRESS_MARK);

export function listPathsOfTheTree(lines) {
  const openFolders = [];
  return lines.map(line => {
    const name = readNameOfTheTreeLine(line);
    if (name === undefined) return undefined;

    const indent = line.indexOf(name);
    while (openFolders.length > 0 && openFolders.at(-1).indent >= indent) openFolders.pop();
    const folder = openFolders.at(-1);
    const standsUnderANamedFolder = folder !== undefined && !FOLDER_OF_THE_TREE_ITSELF.test(folder.path);
    const path = standsUnderANamedFolder ? `${folder.path.replace(FOLDER_END, "")}/${name}` : name;
    openFolders.push({ indent, path });
    return path;
  });
}

export function isAFolderTree(formWord, lines) {
  if (!FORM_WORDS_OF_PLAIN_TEXT.includes(formWord) || lines.some(line => CORNER_OF_A_BOX.test(line))) return false;
  return lines.filter(line => readNameOfTheTreeLine(line) !== undefined).length > 1 && lines.some(line => isAFolderLine(line) || BRANCH_LINE.test(line));
}
