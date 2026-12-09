const PLURAL_ENDING = "(?:s|es)?";
const WORD_BEFORE = "(?<![\\w/-])";
const WORD_AFTER = "(?![\\w-])";

export function phraseExpression(phrase, flags = "gi") {
  const wordSources = phrase.trim().split(/\s+/).map((word) => `${escapeForExpression(word)}${endsInLetter(word) ? PLURAL_ENDING : ""}`);

  return new RegExp(`${WORD_BEFORE}${wordSources.join("\\s+")}${WORD_AFTER}`, flags);
}

export function exactPhraseExpression(phrase, flags = "gi") {
  return new RegExp(`${WORD_BEFORE}${escapeForExpression(phrase.trim()).replace(/\s+/g, "\\s+")}${WORD_AFTER}`, flags);
}

export function spansOf(expression, text) {
  return [...text.matchAll(expression)].map((match) => ({ from: match.index, to: match.index + match[0].length, text: match[0] }));
}

export function isInsideAny(span, coveringSpans) {
  return coveringSpans.some((covering) => covering.from <= span.from && span.to <= covering.to);
}

export function wordsOfName(name) {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
    .split(/[\s_\-.]+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase());
}

function endsInLetter(word) {
  return /[A-Za-z]$/.test(word);
}

function escapeForExpression(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
