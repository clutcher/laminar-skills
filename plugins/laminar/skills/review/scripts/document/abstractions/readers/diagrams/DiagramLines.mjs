export const NotReadReason = Object.freeze({
  KIND_OF_MERMAID: "this kind of Mermaid diagram is not read",
  KIND_OF_PLANTUML: "this kind of PlantUML diagram is not read",
  NOTE: "a note is not read",
  REFERENCE: "a reference to another diagram is not read",
  BRANCH_WITH_NO_MESSAGE: "a loop or a choice with no message inside is not read",
  CONDITION_BOX: "a question of a flowchart is a condition and no thing",
  ARROW_AT_A_CONDITION: "an arrow at a condition is not read",
  WORDS_OF_NO_STATE: "the words of an arrow that leaves no state are not read",
  OUTSIDE_THE_DIAGRAM: "a message from or to outside the diagram is not read",
  PREPROCESSOR: "a preprocessor command is not read",
  OTHER_FILE: "an included file is never opened",
  LONG_DESCRIPTION: "a description over several lines is not read",
  UNFINISHED_PART: "a part that starts here does not end",
  ANSWER_ARROW: "an answer arrow is not read",
  TECHNOLOGY_OF_A_RELATION: "the technology of a relation is not read",
  COUNT_OF_A_RELATION: "the count at an end of a relation is not read",
  WORDS_OF_A_WHOLE_AND_PART: "the words of an arrow from a whole to its part are not read",
  NO_DIRECTION: "a line that shows no direction is not read as a relation",
  PART_OF_TWO_WHOLES: "a part of 2 wholes is placed in none of them",
  WHOLE_INSIDE_ITS_PART: "a whole that stands inside its own part does not hold that part",
  EMPTY_GROUP: "a group that holds nothing is not read",
  UNKNOWN_PART: "a part whose first line the reader does not know is not read",
  ARROW_AT_AN_UNREAD_THING: "an arrow at a thing whose declaration is not read is not read",
  WORDS_OF_AN_UNREAD_THING: "the words of a thing whose declaration is not read are not read",
  LABEL_OVER_SEVERAL_LINES: "a label over several lines is not read",
  END_WITH_NO_BRACES: "the end of a boundary with no braces is not read",
  STEREOTYPE: "a stereotype is not read",
  TYPE_PARAMETER: "a type parameter is not read",
});

export const createDiagramLines = ({ lines, firstLine }) => lines.map((text, index) => ({ text: text.trim(), number: firstLine + index }));

export const createStatedText = (text, { number }) => ({ text, fromLine: number, toLine: number });

export const removeQuotes = text => text.replace(/^"(.*)"$/, "$1").trim();

export function readStatedText(text, line) {
  const words = removeQuotes((text ?? "").trim());
  return words === "" ? undefined : createStatedText(words, line);
}

const UNKNOWN_PART = Object.freeze({ end: /^\}/, nested: /\{$/, reason: NotReadReason.UNKNOWN_PART });

const STEREOTYPE_PATTERN = /<<[^<>]+>>/;

export function listTheStereotypeAsUnread(line, model) {
  if (STEREOTYPE_PATTERN.test(line.text)) model.addUnreadLine(line.number, NotReadReason.STEREOTYPE);
}

function findEndOfSection(lines, startIndex, { start, end, nested = start }) {
  let depth = 1;
  for (let index = startIndex + 1; index < lines.length; index += 1) {
    if (end.test(lines[index].text)) depth -= 1;
    else if (nested.test(lines[index].text)) depth += 1;
    if (depth === 0) return index;
  }
  return undefined;
}

function readSection(lines, startIndex, section, model) {
  const endIndex = findEndOfSection(lines, startIndex, section);
  const sectionLines = lines.slice(startIndex, endIndex === undefined ? undefined : endIndex + 1);
  const reason = endIndex === undefined ? NotReadReason.UNFINISHED_PART : section.reason;
  for (const line of sectionLines.filter(({ text }) => text !== "")) {
    if (reason === undefined) model.addSkippedLine(line.number);
    else model.addUnreadLine(line.number, reason);
  }
  if (section.groupStart?.test(lines[startIndex].text)) model.openFragment();
  return startIndex + sectionLines.length;
}

export function listLinesOutsideSections(lines, sections) {
  const outsideLines = [];
  let index = 0;
  while (index < lines.length) {
    const section = sections.find(({ start }) => start.test(lines[index].text));
    const endIndex = section === undefined ? undefined : findEndOfSection(lines, index, section);
    if (endIndex === undefined) outsideLines.push(lines[index]);
    index = (endIndex ?? index) + 1;
  }
  return outsideLines;
}

export function readDiagramLines(lines, model, { sections, readLine }) {
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    const isInAMemberList = model.findMemberOwner() !== undefined;
    const section = sections.find(({ start, standsInAMemberList = false }) => (standsInAMemberList || !isInAMemberList) && start.test(line.text));
    if (section !== undefined) {
      index = readSection(lines, index, section, model);
      continue;
    }
    const isRead = readLine(line, model);
    if (!isRead && line.text.endsWith("{")) {
      index = readSection(lines, index, UNKNOWN_PART, model);
      continue;
    }
    if (isRead) model.addSkippedLine(line.number);
    index += 1;
  }
}
