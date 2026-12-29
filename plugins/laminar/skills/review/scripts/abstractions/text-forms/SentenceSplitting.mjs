const CODE_SPAN_PATTERN = /`[^`]*`/g;

const SENTENCE_END_PATTERN = /[.!?]+["'”’)\]*_]*(?=\s+[*_"'“‘(\[`]*[\p{Lu}\p{Nd}#])/gu;

const ABBREVIATION_AT_THE_END = /(?:^|[\s(])(?:e\.g|i\.e|etc|vs|cf|approx|incl|excl|mr|mrs|dr|st|max|min)$/i;

const ABBREVIATION_BEFORE_A_NUMBER = /(?:^|[\s(])(?:no|fig)$/i;

const STARTS_WITH_A_NUMBER = /^\s*\p{Nd}/u;

const WHITESPACE_PATTERN = /\s+/g;

const isInsideASpan = (offset, spans) => spans.some(span => offset >= span.index && offset < span.index + span[0].length);

const endsInAnAbbreviation = (textBefore, textAfter) =>
  ABBREVIATION_AT_THE_END.test(textBefore) || (ABBREVIATION_BEFORE_A_NUMBER.test(textBefore) && STARTS_WITH_A_NUMBER.test(textAfter));

function listEndOffsets(text) {
  const codeSpans = [...text.matchAll(CODE_SPAN_PATTERN)];
  const endOffsets = [...text.matchAll(SENTENCE_END_PATTERN)]
    .filter(match => !isInsideASpan(match.index, codeSpans) && !endsInAnAbbreviation(text.slice(0, match.index), text.slice(match.index + match[0].length)))
    .map(match => match.index + match[0].length);
  return [...endOffsets, text.length];
}

function findLineOfTheOffset(lines, offset) {
  let lineStart = 0;
  for (const { text, line } of lines) {
    lineStart += text.length + 1;
    if (offset < lineStart) return line;
  }
  return lines[lines.length - 1].line;
}

export function splitIntoSentences(lines) {
  const joinedText = lines.map(line => line.text).join("\n");
  const sentences = [];
  let startOffset = 0;
  for (const endOffset of listEndOffsets(joinedText)) {
    const slice = joinedText.slice(startOffset, endOffset);
    const text = slice.replace(WHITESPACE_PATTERN, " ").trim();
    if (text !== "") {
      const fromOffset = startOffset + slice.length - slice.trimStart().length;
      const lastOffset = startOffset + slice.trimEnd().length - 1;
      sentences.push({ text, fromLine: findLineOfTheOffset(lines, fromOffset), toLine: findLineOfTheOffset(lines, lastOffset) });
    }
    startOffset = endOffset;
  }
  return sentences;
}
