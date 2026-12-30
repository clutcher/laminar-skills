const LEADING_ARTICLE = /^(?:an?|the)\s+/;

const NOT_A_LETTER_OR_DIGIT = /[^\p{L}\p{N}]+/gu;

const SMALL_LETTER_BEFORE_A_CAPITAL = /([\p{Ll}\p{Nd}])(\p{Lu})/gu;

const POSSESSIVE_ENDING = /['’]s?(?![\p{L}\p{N}])/gu;

const PUNCTUATION_AFTER_A_NAME = /[,;:(]/;

const WORDS_THAT_NAME_NOTHING = Object.freeze(["other", "elsewhere", "somewhere else", "something else", "another thing", "another part", "another place", "other thing", "other part", "miscellaneous", "misc", "unknown", "not sure", "unclear"]);

const splitWords = text => text.replace(SMALL_LETTER_BEFORE_A_CAPITAL, "$1 $2").toLowerCase().replace(LEADING_ARTICLE, "").replace(NOT_A_LETTER_OR_DIGIT, " ").trim();

const removeThePluralEnding = word => (word.length > 3 && word.endsWith("s") && !word.endsWith("ss") ? word.slice(0, -1) : word);

const joinWords = text => splitWords(text).replaceAll(" ", "");

export const normalizeWords = text => splitWords(text.replace(POSSESSIVE_ENDING, "")).split(" ").map(removeThePluralEnding).join(" ");

export const cutBeforeThePunctuation = text => text.split(PUNCTUATION_AFTER_A_NAME)[0].trim();

export const namesNothing = text => WORDS_THAT_NAME_NOTHING.includes(normalizeWords(text));

export const hasTheSameWords = (left, right) => joinWords(left) === joinWords(right);
