import { formatPlacedSliceLine } from "../../../../code/index.mjs";
import { MAX_CALLED_BODY_LINES } from "../slices/CodeSlice.mjs";
import { formatStoppedLine } from "../../formats/SliceFormat.mjs";

export const SHAPE_CALLED_BODIES = "shapeCalledBodies";

const BARE_CALL_PATTERN = /(?<![\w$.])([A-Za-z_$][\w$]*)\s*\(/g;

// A method of the same object is called bare in Java, Kotlin and C#, and through this or self in TypeScript, JavaScript and Python.
const OWN_OBJECT_CALL_PATTERN = /(?<![\w$])(?:this|self)\.([A-Za-z_$][\w$]*)\s*\(/g;

const collectCalledNamesInOrder = texts => {
  const called = new Set();
  for (const text of texts) {
    const found = [...String(text).matchAll(BARE_CALL_PATTERN), ...String(text).matchAll(OWN_OBJECT_CALL_PATTERN)].sort((left, right) => left.index - right.index);
    for (const match of found) called.add(match[1]);
  }
  return [...called];
};

const listLineNumbers = ({ from, to }) => Array.from({ length: to - from + 1 }, (unused, offset) => from + offset);

export const listTheCalledBodyLines = (placement, methodPlacement, renderedLines) => {
  const ownTexts = renderedLines.slice(methodPlacement.lines.from - 1, methodPlacement.lines.to);
  const calledNames = collectCalledNamesInOrder(ownTexts);
  const isACalledBody = other => other !== methodPlacement && Boolean(other.method.body) && calledNames.includes(other.method.name);
  const calledInOrder = placement.methods.filter(isACalledBody).sort((left, right) => calledNames.indexOf(left.method.name) - calledNames.indexOf(right.method.name));
  return calledInOrder.flatMap(called => {
    const lineNumbers = listLineNumbers(called.lines);
    const shown = lineNumbers.slice(0, MAX_CALLED_BODY_LINES).map(line => formatPlacedSliceLine(placement.path, line, String(renderedLines[line - 1] ?? "").trim()));
    return lineNumbers.length > MAX_CALLED_BODY_LINES ? [...shown, formatStoppedLine(MAX_CALLED_BODY_LINES)] : shown;
  });
};
