import { STATUS_CODES } from "node:http";

const NUMBER_PATTERN = /(?<![\w.,$€£-])[1-5]\d\d(?![\w%]|[.,]\d|\s*%)/g;

const TEXT_MARKS_PATTERN = /[`*_"']/g;

const FILLER = String.raw`(?:\s|:|=|\b(?:with|is|of|an?|the|http|status|code|always)\b)*`;

const STATUS_WORD_BEFORE_PATTERN = new RegExp(String.raw`(?:\bstatus(?:\s+code)?|\bhttp(?:/[\d.]+)?|\b(?:response|error)\s+code)${FILLER}$`, "i");

const ANSWER_WORD_BEFORE_PATTERN = new RegExp(String.raw`\b(?:answers?|answered|returns?|returned|responds?|responded|response|repl(?:y|ies|ied)|code)\b${FILLER}$`, "i");

const NO_COUNTED_THING_AFTER_PATTERN = /^\s*(?:$|[^\w\s%]|(?:and|or|with|when|where|if|for|on|to|plus|but|unless|as|without|once|after|because)\b)/i;

const STATUS_WORD_AFTER_PATTERN = /^\s*(?:response|answer|reply|status|error)\b/i;

function isBeforeItsReasonPhrase(number, textAfter) {
  const reasonPhrase = STATUS_CODES[number];
  return reasonPhrase !== undefined && textAfter.trimStart().toLowerCase().startsWith(reasonPhrase.toLowerCase());
}

const FURTHER_STATUS_BEFORE_PATTERN = /(?:,|\/|\b(?:and|or|else|otherwise))\s*$/i;

const isAFurtherStatus = ({ textBefore, textAfter }) => FURTHER_STATUS_BEFORE_PATTERN.test(textBefore) && NO_COUNTED_THING_AFTER_PATTERN.test(textAfter);

const isALabelOfItsOwn = (textBefore, textAfter) => /^\W*$/.test(textBefore) && /^\W*$/.test(textAfter);

const isNamedAsTheAnswer = (textBefore, textAfter) => ANSWER_WORD_BEFORE_PATTERN.test(textBefore) && NO_COUNTED_THING_AFTER_PATTERN.test(textAfter);

function isAStatus({ number, textBefore, textAfter }) {
  return isBeforeItsReasonPhrase(number, textAfter)
    || STATUS_WORD_BEFORE_PATTERN.test(textBefore)
    || STATUS_WORD_AFTER_PATTERN.test(textAfter)
    || isNamedAsTheAnswer(textBefore, textAfter)
    || isALabelOfItsOwn(textBefore, textAfter);
}

export function listAnswerStatuses(text) {
  const plainText = text.replace(TEXT_MARKS_PATTERN, "");
  const numbers = [...plainText.matchAll(NUMBER_PATTERN)]
    .map(({ 0: number, index }) => ({ number, textBefore: plainText.slice(0, index), textAfter: plainText.slice(index + number.length) }));
  if (!numbers.some(isAStatus)) return [];

  const statuses = numbers.filter(mention => isAStatus(mention) || isAFurtherStatus(mention));
  return [...new Set(statuses.map(({ number }) => number))];
}
