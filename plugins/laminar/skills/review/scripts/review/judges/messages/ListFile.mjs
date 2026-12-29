import { formatCountedWord } from "./ShownLines.mjs";

export const LINES_OF_A_LIST_PAGE = 50;

export const fitsOnOnePage = lines => lines.length <= LINES_OF_A_LIST_PAGE;

export const formatListFileLine = (label, filePath, lineCount, ...more) =>
  [`${label}: ${filePath}`, formatCountedWord(lineCount, "line", "lines"), formatCountedWord(Math.ceil(lineCount / LINES_OF_A_LIST_PAGE), "page", "pages"), ...more].join(" · ");
