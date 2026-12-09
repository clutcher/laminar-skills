import { LineKind, lineKindsOf, linesOf } from "./MarkdownLines.mjs";

const CODE_SPAN = /`[^`]*`/g;
const QUOTED_SPAN = /"[^"]+"|“[^”]+”/g;
const QUOTE_MARK = /["“”]/;
const HIDDEN_CHARACTER = "\u0001";
const LINE_KINDS_WITHOUT_PROSE = new Set([LineKind.FRONTMATTER, LineKind.FENCED_CODE, LineKind.INDENTED_CODE]);

export function proseLinesOf(text, isBookQuote) {
  const lines = linesOf(text);
  const kinds = lineKindsOf(lines);

  return lines
    .map((line, index) => ({ lineNumber: index + 1, line, kind: kinds[index] }))
    .filter((proseLine) => !LINE_KINDS_WITHOUT_PROSE.has(proseLine.kind))
    .map((proseLine) => ({ lineNumber: proseLine.lineNumber, line: proseLine.line, prose: withoutQuotesAndCode(proseLine.line, isBookQuote) }));
}

export function codeSpanTextsOf(text) {
  return [...text.matchAll(CODE_SPAN)].map((match) => match[0].slice(1, -1));
}

function withoutQuotesAndCode(line, isBookQuote) {
  const lineWithQuotelessCode = line.replace(CODE_SPAN, (codeSpan) => (QUOTE_MARK.test(codeSpan) ? HIDDEN_CHARACTER.repeat(codeSpan.length) : codeSpan));
  const bookQuoteSpans = [...lineWithQuotelessCode.matchAll(QUOTED_SPAN)]
    .map((match) => ({ from: match.index, to: match.index + match[0].length }))
    .filter((span) => isBookQuote(line.slice(span.from + 1, span.to - 1)));
  const withoutCode = line.replace(CODE_SPAN, blanked);

  return bookQuoteSpans.reduce((prose, span) => prose.slice(0, span.from) + blanked(prose.slice(span.from, span.to)) + prose.slice(span.to), withoutCode);
}

function blanked(text) {
  return " ".repeat(text.length);
}
