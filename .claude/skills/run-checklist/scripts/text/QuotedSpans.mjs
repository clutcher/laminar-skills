const CODE_SPAN = /`[^`]*`/g;
const QUOTE_MARK = /["“”]/;
const CODE_SPAN_PLACEHOLDER = "\u0001";
const OMISSION_MARK = /\s*(?:\.\.\.|…)\s*/;

export function quotedSpansOf(line, minimumWords) {
  const lineWithPairableQuotes = line
    .replace(CODE_SPAN, (codeSpan) => (QUOTE_MARK.test(codeSpan) ? CODE_SPAN_PLACEHOLDER : codeSpan))
    .replace(/[“”]/g, '"');

  return [...lineWithPairableQuotes.matchAll(/"([^"]+)"/g)]
    .map((match) => match[1])
    .filter((span) => !span.includes(CODE_SPAN_PLACEHOLDER) && wordCountOf(span) >= minimumWords);
}

export function checkedQuotedSpansOf(line, minimumWords, quoteMarks) {
  return quotedSpansOf(line, minimumWords).filter((span) => !isSkillMark(span, quoteMarks));
}

export function quotedPiecesOf(span) {
  return span.split(OMISSION_MARK).map((piece) => piece.trim()).filter(Boolean);
}

export function withPlainQuoteMarks(text) {
  return text.replace(/[“”]/g, '"').replace(/[‘’]/g, "'").replace(/ /g, " ");
}

function isSkillMark(span, quoteMarks) {
  return quoteMarks.some((markText) => span.trim().endsWith(markText));
}

function wordCountOf(text) {
  return text.trim().split(/\s+/).length;
}
