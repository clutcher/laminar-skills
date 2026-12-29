import { createNameKeyOfAThing } from "../../../abstractions/NameKeyCreation.mjs";
import { createEndpointKey } from "../../extract/EndpointName.mjs";

const LEADING_SECTION_NUMBER_PATTERN = /^\s*\d+(\.\d+)*\.?\s+(?=\S)/;

export const NameDifference = Object.freeze({
  PLURAL: "the plural of 1 word",
  FIRST_LETTERS: "1 name is the first letters of the words of the other",
  ONE_MORE_WORD: "1 name has 1 more word at its end",
  NO_DIFFERENCE: "1 name stands in the tables or lists of 2 headings",
  DECLARED_IN_TWO_FORMS: "1 name is a type of a schema and a table of a database",
  FIELD_OF_A_SCHEMA: "1 name is a field of a schema and also stands apart from its type",
  DECLARED_IN_OTHER_FORMS: "1 name is declared in 2 forms",
  INSIDE_ANOTHER_THING: "1 name is a value or a part inside 1 thing and also stands apart from it",
  PREFIX_OF_A_PATH: "1 path is the end of the other",
});

const removeTheSectionNumber = headingName => headingName.replace(LEADING_SECTION_NUMBER_PATTERN, "");

export const createNameKeyWithoutTheSectionNumber = headingName => createNameKeyOfAThing(removeTheSectionNumber(headingName));

export const createJoinKey = name => createEndpointKey(name) ?? createNameKeyOfAThing(name);

export const createJoinKeyWithoutTheSectionNumber = headingName => createJoinKey(removeTheSectionNumber(headingName));

const isThePluralOf = (word, otherWord) =>
  otherWord === `${word}s` || otherWord === `${word}es` || (word.endsWith("y") && otherWord === `${word.slice(0, -1)}ies`);

function differInThePluralOfOneWord(words, otherWords) {
  if (words.length !== otherWords.length) return false;
  const differingIndices = [...words.keys()].filter(index => words[index] !== otherWords[index]);
  if (differingIndices.length !== 1) return false;
  const [index] = differingIndices;
  return isThePluralOf(words[index], otherWords[index]) || isThePluralOf(otherWords[index], words[index]);
}

const areTheFirstLettersOf = (words, longerWords) => words.length === 1 && longerWords.length > 1 && words[0] === longerWords.map(word => word[0]).join("");

const hasOneMoreWordThan = (words, shorterWords) => words.length === shorterWords.length + 1 && shorterWords.every((word, index) => words[index] === word);

export function findDifferenceOfPossiblySameNames(left, right) {
  const leftKey = createNameKeyOfAThing(left);
  const rightKey = createNameKeyOfAThing(right);
  if (leftKey === rightKey) return undefined;

  const leftWords = leftKey.split(" ");
  const rightWords = rightKey.split(" ");
  if (differInThePluralOfOneWord(leftWords, rightWords)) return NameDifference.PLURAL;
  if (areTheFirstLettersOf(leftWords, rightWords) || areTheFirstLettersOf(rightWords, leftWords)) return NameDifference.FIRST_LETTERS;
  if (hasOneMoreWordThan(leftWords, rightWords) || hasOneMoreWordThan(rightWords, leftWords)) return NameDifference.ONE_MORE_WORD;
  return undefined;
}
