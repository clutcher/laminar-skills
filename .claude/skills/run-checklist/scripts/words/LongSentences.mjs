import { proseLinesOf } from "../text/ProseLines.mjs";

const CODE_SPAN = /`[^`]*`/g;
const SENTENCE_BOUNDARY = /(?<=[.!?])\s+(?=[A-Z0-9`*"“(_])/g;
const LIST_MARKER = /^\s*(?:-|\d+\.)\s+/;
const LINE_WITHOUT_SENTENCES = /^\s*(?:#|\||Contents:)/;
const WORD_CHARACTER = /[A-Za-z0-9]/;
const CODE_SPAN_WORD = "C";

export class LongSentences {
  #wordLimit;
  #isBookQuote;

  constructor({ wordLimit, isBookQuote }) {
    this.#wordLimit = wordLimit;
    this.#isBookQuote = isBookQuote;
  }

  hitsInNewSentences(text, committedText) {
    const committedSentenceTexts = new Set(committedText === null ? [] : this.#sentencesOf(committedText).map((sentence) => sentence.text));

    return this.#sentencesOf(text)
      .filter((sentence) => sentence.wordCount > this.#wordLimit && !committedSentenceTexts.has(sentence.text))
      .map((sentence) => ({
        className: "long-sentence",
        lineNumber: sentence.lineNumber,
        message: `this sentence holds ${sentence.wordCount} words; split it at a connecting word, at most ${this.#wordLimit} (prose.md, section 1)`,
      }));
  }

  #sentencesOf(text) {
    return proseLinesOf(text, this.#isBookQuote)
      .filter(({ line }) => !LINE_WITHOUT_SENTENCES.test(line))
      .flatMap(({ lineNumber, line, prose }) => sentencesOfLine(line, countedProseOf(line, prose)).map((sentence) => ({ ...sentence, lineNumber })));
  }
}

function countedProseOf(line, prose) {
  const proseWithCodeSpanWords = [...line.matchAll(CODE_SPAN)]
    .reduce((counted, span) => counted.slice(0, span.index) + CODE_SPAN_WORD.padEnd(span[0].length, " ") + counted.slice(span.index + span[0].length), prose);

  return proseWithCodeSpanWords.replace(LIST_MARKER, (marker) => " ".repeat(marker.length));
}

function sentencesOfLine(line, countedProse) {
  const boundaries = [...countedProse.matchAll(SENTENCE_BOUNDARY)].map((boundary) => ({ end: boundary.index, nextStart: boundary.index + boundary[0].length }));
  const starts = [0, ...boundaries.map((boundary) => boundary.nextStart)];
  const ends = [...boundaries.map((boundary) => boundary.end), countedProse.length];

  return starts
    .map((start, index) => ({
      text: line.slice(start, ends[index]).replace(/\s+/g, " ").trim(),
      wordCount: wordCountOf(countedProse.slice(start, ends[index])),
    }))
    .filter((sentence) => sentence.wordCount > 0);
}

function wordCountOf(text) {
  return text.split(/\s+/).filter((word) => WORD_CHARACTER.test(word)).length;
}
