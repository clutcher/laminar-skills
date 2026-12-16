import { formatPlacedSliceLine, listHeadLineNumbers } from "../../../../code/index.mjs";

export const MAX_DECLARING_LINES = 8;

const keepOnceEach = numbers => [...new Set(numbers)].sort((left, right) => left - right);

export const listDeclaringLines = (type, fileLines) => keepOnceEach([...listHeadLineNumbers(fileLines, type.place.startLine), ...(type.members || []).map(member => member.line)])
  .slice(0, MAX_DECLARING_LINES)
  .map(line => formatPlacedSliceLine(type.place.file, line, String(fileLines[line - 1] ?? "").trim()));
