const SHOWN_LENGTH = 240;

const shorten = text => (text.length > SHOWN_LENGTH ? `${text.slice(0, SHOWN_LENGTH)}...` : text);

const formatValue = value => (typeof value === "string" ? value : (JSON.stringify(value) ?? "nothing"));

export function formatFirstDifferentLine(expected, actual) {
  if (expected === undefined) return `not in the stored run: ${shorten(formatValue(actual))}`;
  if (actual === undefined) return `missing: ${shorten(formatValue(expected))}`;

  const expectedLines = formatValue(expected).split("\n");
  const actualLines = formatValue(actual).split("\n");
  const position = expectedLines.findIndex((line, index) => line !== actualLines[index]);
  const at = position < 0 ? expectedLines.length : position;
  return `line ${at + 1}: ${shorten(expectedLines[at] ?? "nothing")} -> ${shorten(actualLines[at] ?? "nothing")}`;
}

const sortTheKeys = (_, value) => (value !== null && typeof value === "object" && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).sort(([left], [right]) => (left < right ? -1 : 1))) : value);

export const isTheSameValue = (expected, actual) => JSON.stringify(expected, sortTheKeys) === JSON.stringify(actual, sortTheKeys);
