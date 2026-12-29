import { collapseWhitespace } from "../../abstractions/StatedLines.mjs";

const LINE_SEPARATOR = "; ";

export const formatQuotedLines = lines => lines.map(({ source, line, text }) => `${source}:${line} · ${collapseWhitespace(text)}`).join(LINE_SEPARATOR);
