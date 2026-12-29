const LINK_PATTERN = /\[([^\]]*)\]\([^)]*\)/g;

const MARKS_AND_QUOTES_PATTERN = /[*`~#"'“”‘’«»]/g;

const SMALL_LETTER_BEFORE_A_CAPITAL_PATTERN = /([\p{Ll}\p{Nd}])(\p{Lu})/gu;

const CAPITALS_BEFORE_A_WORD_PATTERN = /(\p{Lu})(\p{Lu}\p{Ll}{2})/gu;

const SEPARATORS_PATTERN = /[-_\s]+/g;

const LEADING_ARTICLE_PATTERN = /^(?:a|an|the) (?=\S)/;

export const createNameKeyOfAThing = name =>
  name
    .replace(LINK_PATTERN, "$1")
    .replace(MARKS_AND_QUOTES_PATTERN, "")
    .replace(SMALL_LETTER_BEFORE_A_CAPITAL_PATTERN, "$1 $2")
    .replace(CAPITALS_BEFORE_A_WORD_PATTERN, "$1 $2")
    .replace(SEPARATORS_PATTERN, " ")
    .trim()
    .toLowerCase()
    .replace(LEADING_ARTICLE_PATTERN, "");
