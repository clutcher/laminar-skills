import { parseDocument } from "yaml";
import { frontmatterLineCount, linesOf } from "./MarkdownLines.mjs";

const OPENING_FENCE_LINES = 1;
const STRICT_YAML = { strict: true, uniqueKeys: true };

export function readFrontmatter(text) {
  const lines = linesOf(text);
  const closingFenceLine = frontmatterLineCount(lines);

  if (closingFenceLine === 0) {
    return { found: false, fields: {}, errors: [] };
  }

  const document = parseDocument(lines.slice(OPENING_FENCE_LINES, closingFenceLine - 1).join("\n"), STRICT_YAML);
  const errors = document.errors.map((error) => ({
    lineNumber: OPENING_FENCE_LINES + (error.linePos?.[0]?.line ?? 1),
    message: error.message.split("\n")[0].replace(/:$/, ""),
  }));

  return { found: true, fields: errors.length === 0 ? document.toJS() ?? {} : {}, errors };
}

export function characterCountOf(text) {
  return [...text].length;
}
