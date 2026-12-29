import fs from "node:fs";
import path from "node:path";
import { SCALES } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/Abstraction.mjs";

const USAGE = "usage: node replace-type-lines.mjs <case file or folder of cases>...";

const CASE_FILE_NAMES = Object.freeze(["expected.md", "held-out.md"]);

const TYPE_LINE_PATTERN = /^- Type:/;

const TYPE_VALUE_PATTERN = /^- Type: `?([a-z-]+)`?[ \t]*$/;

const TYPE_OF_NO_SCALE = "generic-abstraction";

const SCALE_ENDING = "-scale";

const JUDGE_FOLDER_NAME = "judges";

const TYPE_COLUMN_HEADER = "Type";

const CELL_SEPARATOR_PATTERN = /(?<!\\)\|/;

const SEPARATOR_ROW_PATTERN = /^[|\-: \t]+$/;

const isACaseFileName = relativePath => CASE_FILE_NAMES.includes(path.basename(relativePath))
  || (path.basename(path.dirname(relativePath)) === JUDGE_FOLDER_NAME && relativePath.endsWith(".md"));

function listCaseFiles(fileOrFolder) {
  if (!fs.statSync(fileOrFolder).isDirectory()) return [fileOrFolder];
  return fs.readdirSync(fileOrFolder, { recursive: true })
    .filter(isACaseFileName)
    .map(relativePath => path.join(fileOrFolder, relativePath));
}

function replaceTheLine(line) {
  const type = TYPE_VALUE_PATTERN.exec(line)?.[1];
  if (type === TYPE_OF_NO_SCALE) return { lines: [], outcome: "removed" };

  const scale = type?.endsWith(SCALE_ENDING) ? type.slice(0, -SCALE_ENDING.length) : undefined;
  if (SCALES.includes(scale)) return { lines: [`- Scale: \`${scale}\``], outcome: "changed" };

  return { lines: [line], outcome: "left" };
}

const splitIntoCells = row => row.split(CELL_SEPARATOR_PATTERN);

const isATableRow = line => line !== undefined && line.startsWith("|");

function findTheLineAfterTheTable(lines, headerIndex) {
  let index = headerIndex;
  while (isATableRow(lines[index])) index += 1;
  return index;
}

const holdsNoScale = (row, column) => splitIntoCells(row)[column]?.trim() === `\`${TYPE_OF_NO_SCALE}\``;

const removeTheCell = (row, column) => splitIntoCells(row).toSpliced(column, 1).join("|");

function replaceTheTable(rows, counts) {
  const column = splitIntoCells(rows[0]).findIndex(cell => cell.trim() === TYPE_COLUMN_HEADER);
  if (column === -1) return rows;

  const dataRows = rows.slice(1).filter(row => !SEPARATOR_ROW_PATTERN.test(row));
  if (!dataRows.every(row => holdsNoScale(row, column))) {
    counts.columnsLeft += 1;
    return rows;
  }
  counts.columnsRemoved += 1;
  return rows.map(row => removeTheCell(row, column));
}

function replaceTheTypeColumns(lines, counts) {
  const replacedLines = [];
  let index = 0;
  while (index < lines.length) {
    const end = isATableRow(lines[index]) ? findTheLineAfterTheTable(lines, index) : index + 1;
    const block = lines.slice(index, end);
    replacedLines.push(...(isATableRow(lines[index]) ? replaceTheTable(block, counts) : block));
    index = end;
  }
  return replacedLines;
}

function replaceTheTypeLines(lines, counts) {
  return lines.flatMap(line => {
    if (!TYPE_LINE_PATTERN.test(line)) return [line];
    const { lines: replacingLines, outcome } = replaceTheLine(line);
    counts[outcome] += 1;
    return replacingLines;
  });
}

function replaceTheTypes(file, counts) {
  const text = fs.readFileSync(file, "utf8");
  const replacedText = replaceTheTypeColumns(replaceTheTypeLines(text.split("\n"), counts), counts).join("\n");
  if (replacedText !== text) fs.writeFileSync(file, replacedText);
}

const filesAndFolders = process.argv.slice(2);
if (filesAndFolders.length === 0) {
  console.error(USAGE);
  process.exit(2);
}

const caseFiles = filesAndFolders.flatMap(listCaseFiles);
const counts = { removed: 0, changed: 0, left: 0, columnsRemoved: 0, columnsLeft: 0 };
for (const file of caseFiles) replaceTheTypes(file, counts);
console.log(`${caseFiles.length} case file(s): ${counts.removed} line(s) removed, ${counts.changed} line(s) changed to a scale, ${counts.left} line(s) left, ${counts.columnsRemoved} column(s) removed, ${counts.columnsLeft} column(s) left`);
if (counts.left > 0 || counts.columnsLeft > 0) process.exitCode = 1;
