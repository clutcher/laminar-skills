import { buildWholeWordPattern, Scale } from "../../../../code/index.mjs";

// TypeScript also writes a namespace as module with a brace; a Ruby module opens none.
const NAMESPACE_HEAD_PATTERN = /^\s*(?:(?:export|declare|inline)\s+)*(?:namespace|package)\b|^\s*(?:(?:export|declare)\s+)*module\s+[\w$.]+\s*\{|^\s*(?:pub(?:\([^)]*\))?\s+)?mod\b/;

// The extract step lists a namespace as a class, and only the head of its declaration tells the 2 apart.
export const isAHeadOfANamespace = text => NAMESPACE_HEAD_PATTERN.test(text);

export const isANamespace = ({ scale, signature }) => scale === Scale.CLASS.name && isAHeadOfANamespace(signature?.text ?? "");

// The code graph gives a method that it reads by no signature the line below its name, so its lines start 1 line earlier where the name stands there.
export function readLinesFromTheName({ scale, name, signature, place }, readLine) {
  if (place?.startLine === undefined) return undefined;
  const lines = { from: place.startLine, to: place.endLine ?? place.startLine };
  if (scale !== Scale.METHOD.name || signature !== undefined) return lines;

  const holdsTheName = line => buildWholeWordPattern(name).test(readLine(line));
  return !holdsTheName(lines.from) && holdsTheName(lines.from - 1) ? { ...lines, from: lines.from - 1 } : lines;
}
