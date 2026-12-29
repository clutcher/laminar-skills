const FENCE_PATTERN = /^\s*(```|~~~)/;
const FRONTMATTER_FENCE = "---";
const EXAMPLES_START = "<examples>";
const EXAMPLES_END = "</examples>";

export const LineKind = Object.freeze({
  BLANK: "blank",
  FRONTMATTER: "frontmatter",
  FENCED_CODE: "fenced code",
  INDENTED_CODE: "indented code",
  HEADING: "heading",
  LIST_ITEM: "list item",
  TABLE_ROW: "table row",
  BLOCK_QUOTE: "block quote",
  HTML: "html",
  EXAMPLES: "examples",
  THEMATIC_BREAK: "thematic break",
  PROSE: "prose",
});

export function linesOf(text) {
  return text.replace(/\n$/, "").split("\n");
}

export function frontmatterLineCount(lines) {
  if (lines[0] !== FRONTMATTER_FENCE) {
    return 0;
  }

  const closingIndex = lines.indexOf(FRONTMATTER_FENCE, 1);

  return closingIndex === -1 ? 0 : closingIndex + 1;
}

export function textWithoutFrontmatter(text) {
  const lines = text.split("\n");

  return lines.slice(frontmatterLineCount(lines)).join("\n");
}

export function examplesLineIndexesOf(lines) {
  const startIndex = lines.indexOf(EXAMPLES_START);
  const endIndex = lines.indexOf(EXAMPLES_END, startIndex);

  if (startIndex === -1 || endIndex === -1) {
    return new Set();
  }

  return new Set(Array.from({ length: endIndex - startIndex + 1 }, (_, offset) => startIndex + offset));
}

export function lineKindsOf(lines) {
  const examplesLineIndexes = examplesLineIndexesOf(lines);
  const frontmatterEnd = frontmatterLineCount(lines);
  const kinds = [];
  let insideFence = false;

  lines.forEach((line, index) => {
    if (index < frontmatterEnd) {
      kinds.push(LineKind.FRONTMATTER);
    } else if (examplesLineIndexes.has(index)) {
      kinds.push(LineKind.EXAMPLES);
    } else if (FENCE_PATTERN.test(line)) {
      kinds.push(LineKind.FENCED_CODE);
      insideFence = !insideFence;
    } else if (insideFence) {
      kinds.push(LineKind.FENCED_CODE);
    } else {
      kinds.push(kindOutsideFence(line, kinds.at(-1)));
    }
  });

  return kinds;
}

function kindOutsideFence(line, previousKind) {
  if (line.trim() === "") {
    return LineKind.BLANK;
  }

  if (/^ {4,}|^\t/.test(line) && (previousKind === LineKind.BLANK || previousKind === LineKind.INDENTED_CODE)) {
    return LineKind.INDENTED_CODE;
  }

  const trimmedLine = line.trim();

  if (/^#{1,6}(\s|$)/.test(trimmedLine)) {
    return LineKind.HEADING;
  }

  if (/^([-*+]|\d+[.)])\s/.test(trimmedLine)) {
    return LineKind.LIST_ITEM;
  }

  if (/^([-*_])(\s*\1){2,}$/.test(trimmedLine)) {
    return LineKind.THEMATIC_BREAK;
  }

  if (trimmedLine.startsWith("|")) {
    return LineKind.TABLE_ROW;
  }

  if (trimmedLine.startsWith(">")) {
    return LineKind.BLOCK_QUOTE;
  }

  if (trimmedLine.startsWith("<")) {
    return LineKind.HTML;
  }

  return LineKind.PROSE;
}

export function rulesSectionLineIndexes(lines) {
  const indexes = new Set();
  let insideRules = false;

  lines.forEach((line, index) => {
    if (line.startsWith("## ")) {
      insideRules = /\brules\s*$/i.test(line);
    } else if (insideRules) {
      indexes.add(index);
    }
  });

  return indexes;
}
