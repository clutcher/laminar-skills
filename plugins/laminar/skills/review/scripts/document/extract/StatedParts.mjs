import { holdsACellMark, LIST_MARKER_PATTERN, startsATableWithoutOuterPipes, TABLE_SEPARATOR_PATTERN } from "../../abstractions/text-forms/MarkdownRecognition.mjs";
import fs from "node:fs";

export const PartForm = Object.freeze({
  HEADING: "heading",
  LIST_ITEM: "list item",
  TABLE_ROW: "table row",
  FENCED_BLOCK: "fenced block",
  PARAGRAPH: "paragraph",
  PICTURE: "picture",
});

export const FormWord = Object.freeze({
  PICTURE: "picture",
  PLANTUML: "plantuml",
});

export const LeftOutReason = Object.freeze({
  FRONT_MATTER: "front matter",
  COMMENT: "comment",
  TABLE_SEPARATOR: "table separator",
  NAVIGATION_LIST: "table of contents",
  TITLE_OF_A_SKILL: "title of a skill",
  VALUE_OF_A_SKILL: "name or description in the front matter",
  FRONT_MATTER_OF_A_SKILL: "other front matter of a skill",
});

const FRONT_MATTER_MARK = "---";

const FRONT_MATTER_END_MARKS = Object.freeze(["---", "..."]);

const FRONT_MATTER_KEY_PATTERN = /^["']?[\p{L}\p{N}_.:-]+["']?\s*:(?:\s|$)/u;

const FRONT_MATTER_COMMENT_PATTERN = /^\s*#/;

const COMMENT_START = "<!--";

const COMMENT_END = "-->";

const HEADING_PATTERN = /^ {0,3}(#{1,6})[ \t]+(.*?)(?:[ \t]+#+)?[ \t]*$/;

const FENCE_OPENING_PATTERN = /^[ \t]*(`{3,}(?!.*`)|~{3,})[ \t]*(\S*)/;

const PICTURE_PATTERN = /^[ \t]*!\[[^\]]*\]\([^)]*\)[ \t]*$/;

const PLANTUML_START_MARK = "@startuml";

const PLANTUML_END_MARK = "@enduml";

const THEMATIC_BREAK_PATTERN = /^ {0,3}([-*_])(?:[ \t]*\1){2,}[ \t]*$/;

const TABLE_ROW_PATTERN = /^[ \t]*\|/;

const HEADING_UNDERLINE_PATTERN = /^ {0,3}(=+|-+)[ \t]*$/;

const LEVEL_BY_UNDERLINE_MARK_MAP = new Map([
  ["=", 1],
  ["-", 2],
]);

const BYTE_ORDER_MARK_PATTERN = /^\uFEFF/;

const LINE_BREAK_PATTERN = /\r?\n/;

const isBlank = line => line.trim() === "";

const COLUMNS_OF_A_MARKDOWN_TAB_STOP = 4;

function expandTabs(line) {
  let expandedLine = "";
  for (const character of line) {
    expandedLine += character === "\t" ? " ".repeat(COLUMNS_OF_A_MARKDOWN_TAB_STOP - (expandedLine.length % COLUMNS_OF_A_MARKDOWN_TAB_STOP)) : character;
  }
  return expandedLine;
}

export function countIndent(line) {
  const expandedLine = expandTabs(line);
  return expandedLine.length - expandedLine.trimStart().length;
}

export const countIndentOfTheItemText = firstLineOfTheItem => LIST_MARKER_PATTERN.exec(expandTabs(firstLineOfTheItem))[0].length;

const isACommentStart = line => line.trimStart().startsWith(COMMENT_START);

export const isAPlantUmlStart = line => line.trimStart().startsWith(PLANTUML_START_MARK);

const isAPlantUmlEnd = line => line.trimStart().startsWith(PLANTUML_END_MARK);

const isAHeading = line => {
  const match = HEADING_PATTERN.exec(line);
  return match !== null && match[2] !== "";
};

const isABlockStart = line =>
  isACommentStart(line)
  || FENCE_OPENING_PATTERN.test(line)
  || isAPlantUmlStart(line)
  || PICTURE_PATTERN.test(line)
  || isAHeading(line)
  || THEMATIC_BREAK_PATTERN.test(line)
  || TABLE_ROW_PATTERN.test(line)
  || LIST_MARKER_PATTERN.test(line);

const createFenceClosingPattern = fence => new RegExp(`^[ \\t]*${fence[0] === "`" ? "`" : "~"}{${fence.length},}[ \\t]*$`);

export const createPartId = (source, fromLine, form) => `${source}:${fromLine}:${form.replaceAll(" ", "-")}`;

export const removeByteOrderMark = text => text.replace(BYTE_ORDER_MARK_PATTERN, "");

export function readSourceLines(filePath) {
  const lines = removeByteOrderMark(fs.readFileSync(filePath, "utf8")).split(LINE_BREAK_PATTERN);
  return lines.length > 1 && lines[lines.length - 1] === "" ? lines.slice(0, -1) : lines;
}

const createUnclosedMark = isClosed => (isClosed ? {} : { isUnclosed: true });

export function createBlockOfThePart(sourceLines, { formWord, place }) {
  const lines = sourceLines.slice(place.fromLine - 1, place.toLine);
  const lastLine = lines[lines.length - 1];
  const fence = FENCE_OPENING_PATTERN.exec(lines[0]);
  if (fence === null) return { formWord, lines, firstLine: place.fromLine, ...createUnclosedMark(formWord !== FormWord.PLANTUML || isAPlantUmlEnd(lastLine)) };
  const isClosed = lines.length > 1 && createFenceClosingPattern(fence[1]).test(lastLine);
  return { formWord, lines: lines.slice(1, isClosed ? -1 : undefined), firstLine: place.fromLine + 1, ...createUnclosedMark(isClosed) };
}

function startsWithAFrontMatterKey(linesBetweenTheMarks) {
  const firstLineWithContent = linesBetweenTheMarks.find(line => !isBlank(line) && !FRONT_MATTER_COMMENT_PATTERN.test(line));
  return firstLineWithContent !== undefined && FRONT_MATTER_KEY_PATTERN.test(firstLineWithContent);
}

class StatedPartReader {
  constructor(source, lines) {
    this.source = source;
    this.lines = [...lines];
    this.statedParts = [];
    this.linesLeftOutByTheScript = [];
    this.headings = [];
    this.currentHeading = "";
  }

  readAllParts() {
    let lineIndex = this.readTheFrontMatter();
    while (lineIndex < this.lines.length) lineIndex = this.readTheBlockAt(lineIndex);
    return { statedParts: this.statedParts, linesLeftOutByTheScript: this.linesLeftOutByTheScript, headings: this.headings, visibleLines: this.lines };
  }

  readTheFrontMatter() {
    if (this.lines.length === 0 || this.lines[0].trimEnd() !== FRONT_MATTER_MARK) return 0;
    const endIndex = this.lines.findIndex((line, index) => index > 0 && FRONT_MATTER_END_MARKS.includes(line.trimEnd()));
    if (endIndex === -1 || !startsWithAFrontMatterKey(this.lines.slice(1, endIndex))) return 0;
    this.addLinesLeftOut(LeftOutReason.FRONT_MATTER, 0, endIndex);
    return endIndex + 1;
  }

  readTheBlockAt(lineIndex) {
    const line = this.lines[lineIndex];
    if (isBlank(line)) return lineIndex + 1;
    if (isACommentStart(line)) return this.readTheComment(lineIndex);
    const fence = FENCE_OPENING_PATTERN.exec(line);
    if (fence !== null) return this.readTheFencedBlock(lineIndex, fence[1], fence[2].toLowerCase());
    if (isAPlantUmlStart(line)) return this.readThePlantUmlBlock(lineIndex);
    if (PICTURE_PATTERN.test(line)) return this.readThePicture(lineIndex);
    if (isAHeading(line)) return this.readTheHeading(lineIndex);
    if (THEMATIC_BREAK_PATTERN.test(line)) return lineIndex + 1;
    if (TABLE_ROW_PATTERN.test(line)) return this.readTheTableRow(lineIndex);
    if (LIST_MARKER_PATTERN.test(line)) return this.readTheListItem(lineIndex, countIndentOfTheItemText(line));
    if (startsATableWithoutOuterPipes(this.lines, lineIndex)) return this.readTheTableWithoutOuterPipes(lineIndex);
    if (!line.trimStart().startsWith(">") && HEADING_UNDERLINE_PATTERN.test(this.lines[lineIndex + 1] ?? "")) return this.readTheUnderlinedHeading(lineIndex);
    return this.readTheParagraph(lineIndex);
  }

  readTheComment(lineIndex) {
    const firstLine = this.lines[lineIndex];
    const isClosedOnItsFirstLine = firstLine.indexOf(COMMENT_END, firstLine.indexOf(COMMENT_START) + COMMENT_START.length) !== -1;
    const endIndex = isClosedOnItsFirstLine ? lineIndex : this.findLineIndexFrom(lineIndex + 1, line => line.includes(COMMENT_END));
    const textAfterTheComment = this.readTextAfterTheComment(lineIndex, endIndex);
    if (textAfterTheComment === "") {
      this.addLinesLeftOut(LeftOutReason.COMMENT, lineIndex, endIndex);
      return endIndex + 1;
    }

    if (endIndex > lineIndex) this.addLinesLeftOut(LeftOutReason.COMMENT, lineIndex, endIndex - 1);
    this.lines[endIndex] = textAfterTheComment;
    return isACommentStart(textAfterTheComment) ? this.readTheComment(endIndex) : this.readTheParagraph(endIndex);
  }

  readTextAfterTheComment(startIndex, endIndex) {
    const lastLine = this.lines[endIndex];
    const searchStart = startIndex === endIndex ? lastLine.indexOf(COMMENT_START) + COMMENT_START.length : 0;
    const endOfTheComment = lastLine.indexOf(COMMENT_END, searchStart);
    return endOfTheComment === -1 ? "" : lastLine.slice(endOfTheComment + COMMENT_END.length).trim();
  }

  readTheFencedBlock(lineIndex, fence, formWord) {
    const closingPattern = createFenceClosingPattern(fence);
    const endIndex = this.findLineIndexFrom(lineIndex + 1, line => closingPattern.test(line));
    this.addBlockPart(PartForm.FENCED_BLOCK, formWord, lineIndex, endIndex);
    return endIndex + 1;
  }

  readThePlantUmlBlock(lineIndex) {
    const endIndex = this.findLineIndexFrom(lineIndex + 1, isAPlantUmlEnd);
    this.addBlockPart(PartForm.FENCED_BLOCK, FormWord.PLANTUML, lineIndex, endIndex);
    return endIndex + 1;
  }

  readThePicture(lineIndex) {
    this.addBlockPart(PartForm.PICTURE, FormWord.PICTURE, lineIndex, lineIndex);
    return lineIndex + 1;
  }

  readTheHeading(lineIndex) {
    const [, marks, text] = HEADING_PATTERN.exec(this.lines[lineIndex]);
    this.addHeading(marks.length, text, lineIndex);
    return lineIndex + 1;
  }

  readTheUnderlinedHeading(lineIndex) {
    const [, underline] = HEADING_UNDERLINE_PATTERN.exec(this.lines[lineIndex + 1]);
    this.addHeading(LEVEL_BY_UNDERLINE_MARK_MAP.get(underline[0]), this.lines[lineIndex].trim(), lineIndex);
    return lineIndex + 2;
  }

  addHeading(level, text, lineIndex) {
    this.currentHeading = text;
    this.headings.push({ level, text, line: lineIndex + 1 });
    this.addStatedPart(PartForm.HEADING, lineIndex, lineIndex);
  }

  readTheTableWithoutOuterPipes(lineIndex) {
    this.addStatedPart(PartForm.TABLE_ROW, lineIndex, lineIndex);
    this.addLinesLeftOut(LeftOutReason.TABLE_SEPARATOR, lineIndex + 1, lineIndex + 1);
    let rowIndex = lineIndex + 2;
    while (holdsACellMark(this.lines[rowIndex]) && !isABlockStart(this.lines[rowIndex])) {
      this.addStatedPart(PartForm.TABLE_ROW, rowIndex, rowIndex);
      rowIndex += 1;
    }
    return rowIndex;
  }

  readTheTableRow(lineIndex) {
    if (TABLE_SEPARATOR_PATTERN.test(this.lines[lineIndex])) this.addLinesLeftOut(LeftOutReason.TABLE_SEPARATOR, lineIndex, lineIndex);
    else this.addStatedPart(PartForm.TABLE_ROW, lineIndex, lineIndex);
    return lineIndex + 1;
  }

  readTheListItem(lineIndex, contentIndent) {
    let lastIndex = lineIndex;
    let nextIndex = lineIndex + 1;
    while (nextIndex < this.lines.length) {
      const nextLine = this.lines[nextIndex];
      if (isBlank(nextLine)) {
        const followingIndex = this.findLineIndexFrom(nextIndex, line => !isBlank(line));
        const followingLine = this.lines[followingIndex];
        if (isBlank(followingLine) || countIndent(followingLine) < contentIndent || isABlockStart(followingLine)) break;
        nextIndex = followingIndex;
        continue;
      }
      if (isABlockStart(nextLine)) break;
      lastIndex = nextIndex;
      nextIndex += 1;
    }
    this.addStatedPart(PartForm.LIST_ITEM, lineIndex, lastIndex);
    return lastIndex + 1;
  }

  readTheParagraph(lineIndex) {
    let lastIndex = lineIndex;
    while (this.continuesTheParagraph(lastIndex + 1)) lastIndex += 1;
    this.addStatedPart(PartForm.PARAGRAPH, lineIndex, lastIndex);
    return lastIndex + 1;
  }

  continuesTheParagraph(lineIndex) {
    const line = this.lines[lineIndex];
    return line !== undefined && !isBlank(line) && !isABlockStart(line) && !startsATableWithoutOuterPipes(this.lines, lineIndex);
  }

  findLineIndexFrom(startIndex, isTheLineSought) {
    for (let index = startIndex; index < this.lines.length; index += 1) {
      if (isTheLineSought(this.lines[index])) return index;
    }
    return this.lines.length - 1;
  }

  createPlace(fromIndex, toIndex) {
    return { source: this.source, heading: this.currentHeading, fromLine: fromIndex + 1, toLine: toIndex + 1 };
  }

  createStatedPart(form, fromIndex, toIndex) {
    return { partId: createPartId(this.source, fromIndex + 1, form), form, place: this.createPlace(fromIndex, toIndex) };
  }

  addStatedPart(form, fromIndex, toIndex) {
    this.statedParts.push(this.createStatedPart(form, fromIndex, toIndex));
  }

  addBlockPart(form, formWord, fromIndex, toIndex) {
    this.statedParts.push({ ...this.createStatedPart(form, fromIndex, toIndex), formWord });
  }

  addLinesLeftOut(reason, fromIndex, toIndex) {
    this.linesLeftOutByTheScript.push({ reason, place: this.createPlace(fromIndex, toIndex) });
  }
}

export const readStatedParts = (source, lines) => new StatedPartReader(source, lines).readAllParts();
