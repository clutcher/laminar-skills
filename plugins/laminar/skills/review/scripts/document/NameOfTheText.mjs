import { readStatedParts } from "./extract/StatedParts.mjs";

const BOLD_LABEL_PATTERN = /^\*\*([^*]{1,80}?):?\*\*:?\s+(.+)$/;

const PLAIN_LABEL_PATTERN = /^(?![-*+#>|]|\d+[.)])([^:.!?]{1,80}):\s+(.+)$/;

const END_OF_A_SENTENCE_PATTERN = /[.!?:;,]$/;

const LEAST_WORDS_AFTER_A_LABEL = 3;

const LONGEST_FIRST_LINE = 80;

const readOneLine = text => String(text ?? "").replace(/\s+/g, " ").trim();

const readFirstHeading = lines => readStatedParts("", lines).headings[0]?.text;

function readLabelAtTheStart(firstLine) {
  const [, label, rest] = BOLD_LABEL_PATTERN.exec(firstLine) ?? PLAIN_LABEL_PATTERN.exec(firstLine) ?? [];
  if (label === undefined) return undefined;
  return rest.split(/\s+/).length >= LEAST_WORDS_AFTER_A_LABEL ? label.trim() : undefined;
}

function readFirstLineOfItsOwn([firstLine, secondLine, ...linesBelow]) {
  const standsAlone = secondLine === "" && linesBelow.some(line => line !== "");
  const isShort = firstLine.length <= LONGEST_FIRST_LINE && !END_OF_A_SENTENCE_PATTERN.test(firstLine);
  return standsAlone && isShort ? firstLine : undefined;
}

export function findNameOfTheText(text, title) {
  const givenTitle = readOneLine(title);
  if (givenTitle !== "") return givenTitle;

  const lines = text.trim().split(/\r?\n/).map(line => line.trim());
  return readFirstHeading(lines) ?? readLabelAtTheStart(lines[0]) ?? readFirstLineOfItsOwn(lines) ?? "";
}
