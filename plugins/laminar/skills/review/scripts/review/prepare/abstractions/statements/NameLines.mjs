import { buildWholeWordPattern } from "../../../../code/index.mjs";

// The line in which a name stands is the first line of the thing that holds it as a whole word, else the first that holds it inside a longer word, and the first line of the thing where no line does.
export function findLineOfTheName(readLine, name, { from, to }) {
  const wholeWord = buildWholeWordPattern(name);
  let firstLineWithTheName;
  for (let line = from; line <= to; line++) {
    const text = readLine(line);
    if (wholeWord.test(text)) return line;
    if (firstLineWithTheName === undefined && text.includes(name)) firstLineWithTheName = line;
  }
  return firstLineWithTheName ?? from;
}
