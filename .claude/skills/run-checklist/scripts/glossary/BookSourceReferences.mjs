const SENTENCE_END = /(?<=\.)\s+(?=[A-Z])/;
const ANCHOR = String.raw`\bch\d+:\d+\b`;
const PARENTHETICAL_WITH_ANCHOR = new RegExp(String.raw`\s*\([^()]*${ANCHOR}[^()]*\)`, "gi");
const BARE_ANCHOR = new RegExp(String.raw`\s*\x60?${ANCHOR}\x60?`, "gi");
const OUTSIDE_REFERENCES = [
  /\bSource:/,
  /\bD-\d+\b/,
  /\bG\.\d+\b/,
  /`[^`]*\/[^`]*`/,
  /`[^`]*\.md`/,
  /\b[\w-]+\.(?:md|ya?ml)\b/,
  /\bNotes? \d+\.\d+/,
  /\b\d{4}-\d{2}-\d{2}\b/,
  /\bTO CURATE\b/,
  /\bCh(?:apter)? ?\d+\b/,
  /\bS\d+\.\d+\b/,
  /\bbank\b/,
  /\bGrounded on\b/,
];
const CITATION_KEYS = /\s*\[[A-Z][A-Za-z+]*\d{2}(?:,\s*[A-Z][A-Za-z+]*\d{2})*\]/g;
const CHAPTER_REFERENCE = String.raw`(?:\bCh(?:apter)? ?\d+|${ANCHOR}|\bS\d+\.\d+|\bNotes? \d+\.\d+|\bidea \d+\.\d+)`;
const PARENTHETICAL_WITH_CHAPTER_REFERENCE = new RegExp(String.raw`\s*\([^()]*${CHAPTER_REFERENCE}[^()]*\)`, "gi");
const LINK_MARKUP = /\[\[([^\]]+)\]\]/g;
const RULE_SENTENCE = /\b(?:LEGAL|legal|NEVER|ONLY|stay|stays)\b/;
const DANGLING_PREPOSITION = /\s+(?:at|in|see)(?=\s+[(\"]|[;,.])/g;
const MAX_CANONICAL_SENTENCES = 2;
const CHAPTER_NAME_IN_SENTENCE = /(?<=\b(?:the|in) )Ch\d+ /g;
const RETIRED_OR_CURATE = /^(?:\[TO CURATE|RETIRED\b)/;
const CHAPTER_PHRASE = /\s+(?:\w+ed )?in Chapter \d+/g;
const UPPER_CASE_WORD = /\b[A-Z]{2,}\b/g;
const MAX_ACRONYM_LENGTH = 4;
const ORDINARY_UPPER_CASE_WORDS = new Set(["NOT", "AND", "ONLY", "THE", "FOR", "ALL", "ANY", "BUT", "ONE", "TWO", "FIVE", "FOUR", "NINE", "ZERO", "EACH", "BOTH", "EVER", "NEVER", "ALWAYS"]);
const MAX_DEFINITION_SENTENCES = 2;
const SHOUTING_PHRASE = /\b[A-Z]{2,}(?:\s+[A-Z]{2,}){2,}\b/g;
const MARKUP_EMPHASIS = /(\*\*|\*|__)(?=\S)([^*_]+?)(?<=\S)\1/g;
// The glossary is a plain reference, so a sentence that speaks about the glossary, the manuscript, a ruling or the history of a wording stays out.
const EDITORIAL_SENTENCE = /\b(?:manuscript|glossary|the authors?|rul(?:ed|ing|ings)|judged|fixed to|became|was renamed|renamed|cross-references?|curat\w*|retired|earlier drafts?|the book now|sanctioned|licensed form|recorded for|drifted)\b|\b(?:this|that|the|an?) entry\b(?! (?:boundar|point|method))|\[\[/i;
const NOT_A_DEFINITION = /^(?:\[TO CURATE|RETIRED\b|Not a book concept|Not the book's)/;

export function getDefinitionOf(canonicalText) {
  const body = canonicalText.trim();

  if (body === "" || NOT_A_DEFINITION.test(body)) {
    return null;
  }

  const definition = body
    .replace(CHAPTER_PHRASE, "")
    .replace(PARENTHETICAL_WITH_ANCHOR, "")
    .replace(BARE_ANCHOR, "")
    .replace(CITATION_KEYS, "")
    .replace(LINK_MARKUP, "$1")
    .replace(MARKUP_EMPHASIS, "$2")
    .split(SENTENCE_END)
    .filter((sentence) => !pointsOutsideTheBook(sentence) && !EDITORIAL_SENTENCE.test(sentence))
    .slice(0, MAX_DEFINITION_SENTENCES)
    .map((sentence) => getSentenceCaseOf(sentence).replace(/\s+([:;,.])/g, "$1").replace(/\s{2,}/g, " ").trim())
    .join(" ");

  return definition === "" ? null : definition;
}

export function getUseOf(canonicalText, invariantsText) {
  const canonicalSentences = getUseSentencesOf(canonicalText);
  const invariantsSentences = getUseSentencesOf(invariantsText);
  const ruleSentence = getUseSentencesOf(invariantsText, { dropsAnchors: false }).find((sentence) => RULE_SENTENCE.test(sentence));
  const useSentences = canonicalSentences.length > 0 ? [...canonicalSentences.slice(0, MAX_CANONICAL_SENTENCES), ...(ruleSentence ? [ruleSentence] : [])] : invariantsSentences.slice(0, MAX_CANONICAL_SENTENCES);

  return useSentences.length === 0 ? null : useSentences.map(getSentenceCaseOf).join(" ");
}

function getSentenceCaseOf(sentence) {
  const unshouted = sentence.replace(SHOUTING_PHRASE, (phrase) => phrase.toLowerCase());

  return unshouted.replace(UPPER_CASE_WORD, (word, offset) => {
    if (word.length <= MAX_ACRONYM_LENGTH && !ORDINARY_UPPER_CASE_WORDS.has(word)) {
      return word;
    }

    const lowerCaseWord = word.toLowerCase();

    return offset === 0 ? lowerCaseWord[0].toUpperCase() + lowerCaseWord.slice(1) : lowerCaseWord;
  });
}

function getUseSentencesOf(text, { dropsAnchors = true } = {}) {
  return text
    .trim()
    .replace(PARENTHETICAL_WITH_CHAPTER_REFERENCE, "")
    .replace(CITATION_KEYS, "")
    .replace(LINK_MARKUP, "$1")
    .replace(MARKUP_EMPHASIS, "$2")
    .replace(CHAPTER_NAME_IN_SENTENCE, "")
    .split(SENTENCE_END)
    .filter((sentence) => !pointsOutsideTheBook(sentence) && !EDITORIAL_SENTENCE.test(sentence) && !RETIRED_OR_CURATE.test(sentence) && (!dropsAnchors || !new RegExp(CHAPTER_REFERENCE, "i").test(sentence)))
    .map((sentence) => (dropsAnchors ? sentence : sentence.replace(BARE_ANCHOR, "").replace(DANGLING_PREPOSITION, "")))
    .map((sentence) => sentence.replace(/\s+([:;,.])/g, "$1").replace(/\s{2,}/g, " ").trim())
    .filter((sentence) => sentence !== "");
}

function pointsOutsideTheBook(sentence) {
  return OUTSIDE_REFERENCES.some((pattern) => pattern.test(sentence));
}
