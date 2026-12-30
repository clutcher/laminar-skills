import { cutBeforeThePunctuation, hasTheSameWords, normalizeWords } from "./WordsOfAName.mjs";

const WORDS_FOR_THE_WHOLE = Object.freeze(["itself", "own", "self"]);

const ENCLOSING_BEFORE_A_NAME = /^(?:the\s+)?enclosing\s+/i;

const KIND_AFTER_AN_ENCLOSING_NAME = /(?:^|\s+)(?:abstraction|section|heading)$/i;

const PATH_SEPARATOR = "/";

const readLastName = path => path.replace(/\/+$/, "").split(PATH_SEPARATOR).at(-1);

function listNamesInTheWordsOfAnEnclosingAbstraction(thing) {
  if (!ENCLOSING_BEFORE_A_NAME.test(thing)) return [thing];

  const nameWithItsKind = thing.replace(ENCLOSING_BEFORE_A_NAME, "");
  return [thing, nameWithItsKind, nameWithItsKind.replace(KIND_AFTER_AN_ENCLOSING_NAME, "")];
}

const removeTheEnclosingPath = (name, enclosingName) => (name.startsWith(`${enclosingName}${PATH_SEPARATOR}`) ? name.slice(enclosingName.length + 1) : name);

function writeEntry({ number, name, visiblePart }) {
  if (visiblePart === undefined) return `${number}. ${name}`;
  if (visiblePart.startsWith(name)) return `${number}. ${visiblePart}`;
  return `${number}. ${name} | ${visiblePart}`;
}

export class ListUnderReview {
  #name;
  #enclosingName;
  #isNamedInCode;
  #entryByNumberMap;

  constructor({ name, enclosingName, isNamedInCode }, innerAbstractions) {
    this.#name = name;
    this.#enclosingName = enclosingName;
    this.#isNamedInCode = isNamedInCode;
    this.#entryByNumberMap = new Map(innerAbstractions.map(inner => [inner.number, { ...inner, name: removeTheEnclosingPath(inner.name, name) }]));
  }

  writeMessage() {
    const enclosingLine = this.#enclosingName === undefined ? [] : [`Enclosing abstraction: ${this.#enclosingName}`];
    return `${[`Name: ${this.#name}`, ...enclosingLine, "Inner abstractions:", ...[...this.#entryByNumberMap.values()].map(writeEntry)].join("\n")}\n`;
  }

  isInCode() {
    return this.#isNamedInCode === true;
  }

  getEntryName(number) {
    return this.#entryByNumberMap.get(number)?.name;
  }

  listNumbersOutside(numbers) {
    return [...this.#entryByNumberMap.keys()].filter(number => !numbers.includes(number));
  }

  findEntryNameOfTheThing(thing) {
    return [...this.#entryByNumberMap.values()].map(({ name }) => name).find(name => hasTheSameWords(name, thing));
  }

  isTheWholeList(numbers) {
    return new Set(numbers).size >= this.#entryByNumberMap.size;
  }

  isTheName(thing) {
    return [this.#name, readLastName(this.#name)].some(name => hasTheSameWords(name, thing));
  }

  isTheEnclosingAbstraction(thing) {
    if (this.#enclosingName === undefined || this.isInCode() || normalizeWords(thing) === "") return false;
    const enclosingNames = [this.#enclosingName, cutBeforeThePunctuation(this.#enclosingName)];
    const statedNames = listNamesInTheWordsOfAnEnclosingAbstraction(thing);
    return statedNames.includes("") || enclosingNames.some(name => statedNames.some(statedName => hasTheSameWords(name, statedName)));
  }

  isAWordForTheWhole(thing) {
    const words = normalizeWords(thing);
    const lastName = normalizeWords(readLastName(this.#name));
    return [...WORDS_FOR_THE_WHOLE, normalizeWords(this.#name)].includes(words) || ` ${lastName}`.endsWith(` ${words}`);
  }

  isTheEntryItself(thing, number) {
    return normalizeWords(thing) === normalizeWords(this.getEntryName(number));
  }

  removeTheEntryOfTheThing(numbers, thing) {
    return numbers.filter(number => !hasTheSameWords(this.getEntryName(number), thing));
  }

  isNamedByItsColumn({ thing, members }) {
    const [columnName, ...otherColumnNames] = new Set(members.map(number => this.#entryByNumberMap.get(number).columnName));
    if (columnName === undefined || otherColumnNames.length > 0) return false;

    const rowCount = [...this.#entryByNumberMap.values()].filter(entry => entry.columnName === columnName).length;
    return rowCount === members.length || hasTheSameWords(columnName, thing);
  }
}
