import { collapseWhitespace } from "../../../abstractions/StatedLines.mjs";
import { NameDifference } from "../join/NameKey.mjs";

export const FOUND_FILE = "found.md";

const MAXIMUM_WORDS_LENGTH = 100;

const COLUMN_OF_THE_LINE = 54;

const LINE_COLUMN_WIDTH = 9;

const RELATION_COLUMN_WIDTHS = Object.freeze({ from: 18, word: 8, to: 16 });

const NOTHING = "nothing";

const ONLY_IN_SENTENCES_REASON = "text: only a sentence names it, so no check judges the name";

const DIFFERENCE_TEXT_BY_DIFFERENCE_MAP = new Map([
  [NameDifference.PLURAL, "they differ only by a plural"],
  [NameDifference.FIRST_LETTERS, NameDifference.FIRST_LETTERS],
  [NameDifference.ONE_MORE_WORD, NameDifference.ONE_MORE_WORD],
  [NameDifference.FIELD_OF_A_SCHEMA, NameDifference.FIELD_OF_A_SCHEMA],
]);

const cutWords = text => {
  const words = collapseWhitespace(text);
  return words.length <= MAXIMUM_WORDS_LENGTH ? words : `${words.slice(0, MAXIMUM_WORDS_LENGTH)}…`;
};

const quoteWords = statedText => `"${cutWords(statedText.text)}"`;

const quoteRule = ({ decision, decisionLabel }) => (decisionLabel === undefined ? quoteWords(decision) : `${collapseWhitespace(decisionLabel)}: ${quoteWords(decision)}`);

const formatCount = (count, noun) => `${count} ${noun}${count === 1 ? "" : "s"}`;

const padColumn = (text, width) => (text.length < width ? text.padEnd(width) : `${text}  `);

const formatLineNumber = line => padColumn(`line ${line}`, LINE_COLUMN_WIDTH);

const formatNameWithItsLine = ({ name, namePlace }) => `${name} (line ${namePlace.fromLine})`;

function wrapWords(text, maximumLength) {
  const lines = [];
  for (const word of text.split(" ")) {
    const lineWithTheWord = lines.length === 0 ? word : `${lines.at(-1)} ${word}`;
    if (lines.length > 0 && lineWithTheWord.length <= maximumLength) lines[lines.length - 1] = lineWithTheWord;
    else lines.push(word);
  }
  return lines;
}

function formatReason({ reason: readerReason = "", isOnlyInSentences, namePlace, places }) {
  const reason = isOnlyInSentences ? ONLY_IN_SENTENCES_REASON : readerReason;
  const otherLines = [...new Set(places.map(place => place.fromLine))].filter(line => line !== namePlace.fromLine);
  if (otherLines.length === 0) return reason;
  return `${reason}; also ${otherLines.length === 1 ? "line" : "lines"} ${otherLines.join(", ")}`;
}

const isNothingSaidOfTheListItem = (thing, innerThings) =>
  thing.isListItem && innerThings.length === 0 && thing.visiblePart === undefined && thing.internals === undefined && thing.limits.length === 0;

const compareInTreeOrder = (first, second) => Number(first.isRule) - Number(second.isRule) || first.namePlace.fromLine - second.namePlace.fromLine;

class FoundTree {
  constructor(things) {
    this.things = things;
    this.thingsByRefMap = new Map(things.map(thing => [thing.ref, thing]));
    this.innerThingsByRefMap = Map.groupBy([...things].sort(compareInTreeOrder), thing => thing.enclosingRef);
  }

  findThing(ref) {
    return this.thingsByRefMap.get(ref);
  }

  listInnerThings(thing) {
    return this.innerThingsByRefMap.get(thing.ref) ?? [];
  }

  formatLinesBelowTheHeadings() {
    const roots = (this.innerThingsByRefMap.get(undefined) ?? []).filter(thing => thing.isHeading);
    return roots.flatMap(root => (root.name === "" ? this.listInnerThings(root) : [root])).flatMap(thing => this.formatTopThing(thing));
  }

  formatLinesInNoHeading() {
    return (this.innerThingsByRefMap.get(undefined) ?? []).filter(thing => !thing.isHeading).flatMap(thing => this.formatTopThing(thing));
  }

  formatTopThing(thing) {
    return this.formatThing(thing, "", "");
  }

  formatThing(thing, firstPrefix, innerPrefix) {
    const innerThings = this.listInnerThings(thing);
    const innerLines = innerThings.flatMap((innerThing, index) => {
      const isLast = index === innerThings.length - 1;
      return this.formatThing(innerThing, `${innerPrefix}${isLast ? "└─ " : "├─ "}`, `${innerPrefix}${isLast ? "   " : "│  "}`);
    });
    const detailPrefix = innerPrefix === "" ? "    " : `${innerPrefix}  `;
    const detailLines = this.listDetails(thing, innerThings).map(detail => `${detailPrefix}${detail}`);
    return [...this.formatNameLines(thing, firstPrefix, innerPrefix), ...detailLines, ...innerLines];
  }

  formatNameLines(thing, firstPrefix, innerPrefix) {
    const label = thing.isRule ? `RULE ${quoteRule(thing)}` : collapseWhitespace(thing.name);
    const wrappedLabel = wrapWords(label, COLUMN_OF_THE_LINE - 1 - firstPrefix.length);
    const lines = wrappedLabel.map((words, index) => `${index === 0 ? firstPrefix : innerPrefix}${words}`);
    const lastLine = `${padColumn(lines.pop(), COLUMN_OF_THE_LINE)}${formatLineNumber(thing.namePlace.fromLine)}${formatReason(thing)}`;
    return [...lines, lastLine.trimEnd()];
  }

  listDetails(thing, innerThings) {
    const statements = [
      ["is for", thing.visiblePart],
      ["does", thing.isHeading ? undefined : thing.internals],
      ...thing.limits.map(limit => ["limit", limit]),
      ...thing.furtherStatements.map(statement => ["also", statement]),
      ["RULE", thing.isRule ? undefined : thing.decision],
      [`change${thing.change === undefined ? "" : ` (${thing.change})`}`, thing.changeText],
    ];
    return [
      ...statements.filter(([, statedText]) => statedText !== undefined).map(([label, statedText]) => `${label}: ${quoteWords(statedText)}`),
      ...thing.alsoSaidToStandIn.map(name => `also said to stand in: ${name}`),
      ...thing.droppedEnclosingRefs.map(ref => `the link to ${this.findThing(ref).name} is dropped: it would close a circle`),
      ...(isNothingSaidOfTheListItem(thing, innerThings) ? ["nothing said of what it is for"] : []),
    ];
  }

  formatNameWithItsEnclosingName(ref) {
    const thing = this.findThing(ref);
    const enclosingName = this.findThing(thing.enclosingRef)?.name;
    const name = enclosingName === undefined ? thing.name : `${enclosingName} / ${thing.name}`;
    return `${name} (line ${thing.namePlace.fromLine})`;
  }
}

const formatAround = (around = []) => (around.length === 0 ? "" : ` [${around.map(({ word, text = "" }) => cutWords(`${word} ${text}`)).join("; ")}]`);

function formatRelation({ relation = "answers", fromRef, toRef, place, text, around, form }, tree) {
  const columns = [
    padColumn(tree.findThing(fromRef).name, RELATION_COLUMN_WIDTHS.from),
    padColumn(relation, RELATION_COLUMN_WIDTHS.word),
    padColumn(tree.findThing(toRef).name, RELATION_COLUMN_WIDTHS.to),
    place === undefined ? "" : formatLineNumber(place.fromLine),
    `"${cutWords(text)}"`,
    formatAround(around),
    form === undefined ? "" : ` (${form})`,
  ];
  return columns.join("");
}

function formatPossiblePair({ refs, reason }, tree) {
  const [left, right] = refs.map(ref => formatNameWithItsLine(tree.findThing(ref)));
  return `${left} and ${right}: ${DIFFERENCE_TEXT_BY_DIFFERENCE_MAP.get(reason) ?? reason}`;
}

function formatUnclearMention({ name, candidateRefs, statements }, tree) {
  const candidates = candidateRefs.map(ref => tree.formatNameWithItsEnclosingName(ref)).join(" or ");
  return [`${name.text} (line ${name.place.fromLine}): ${candidates}`, ...statements.map(statement => `    said: ${quoteWords(statement)}`)];
}

function formatNotReadEntry({ fromLine, toLine, form, reason }) {
  const what = form === undefined ? reason : `${form}: ${reason}`;
  if (fromLine === undefined) return what;
  const lines = toLine === undefined || toLine === fromLine ? formatLineNumber(fromLine) : padColumn(`lines ${fromLine}-${toLine}`, LINE_COLUMN_WIDTH);
  return `${lines}${what}`;
}

function formatNamesThatAreNotJudged(things) {
  const count = things.filter(thing => thing.isOnlyInSentences).length;
  if (count === 0) return [];
  return [`NOT JUDGED: ${formatCount(count, "name")} that only a sentence mentions. What such a name decides or changes still counts.`];
}

const formatSection = (title, lines) => (lines.length === 0 ? [] : ["", title, ...lines]);

export function formatFound({ things, relations, returnMessages = [], checkingTexts, questionsOfTheDocument = [], possiblePairs, unclearMentions, namedOnly, notRead }) {
  const tree = new FoundTree(things);
  const abstractionCount = things.filter(thing => thing.name !== "").length;
  const treeLines = tree.formatLinesBelowTheHeadings();
  const notReadLines = [...notRead].sort((first, second) => (first.fromLine ?? 0) - (second.fromLine ?? 0)).map(formatNotReadEntry);
  return [
    `FOUND: ${formatCount(abstractionCount, "abstraction")}, ${formatCount(relations.length, "relation")}`,
    ...formatNamesThatAreNotJudged(things),
    ...(treeLines.length === 0 ? [] : ["", ...treeLines]),
    ...formatSection("IN NO HEADING", tree.formatLinesInNoHeading()),
    ...formatSection("RELATIONS", relations.map(relation => formatRelation(relation, tree))),
    ...formatSection("ANSWERS OF THE DIAGRAMS", returnMessages.map(returnMessage => formatRelation(returnMessage, tree))),
    ...formatSection("CHECKS OF A RULE", checkingTexts.map(checkingText => `${formatLineNumber(checkingText.place.fromLine)}${quoteWords(checkingText)}`)),
    ...formatSection("QUESTIONS OF THE DOCUMENT", questionsOfTheDocument.map(question => `${formatLineNumber(question.fromLine)}${quoteWords(question)}`)),
    ...formatSection("MAY BE 1 THING, NOT JOINED", possiblePairs.map(pair => formatPossiblePair(pair, tree))),
    ...formatSection("NOT CLEAR WHICH ONE", unclearMentions.flatMap(mention => formatUnclearMention(mention, tree))),
    "",
    "NOT READ",
    ...(notReadLines.length === 0 ? [NOTHING] : notReadLines),
    ...formatSection("NAMED, BUT NOTHING SAID OF THEM", namedOnly.length === 0 ? [] : [namedOnly.map(formatNameWithItsLine).join(", ")]),
    "",
  ].join("\n");
}
