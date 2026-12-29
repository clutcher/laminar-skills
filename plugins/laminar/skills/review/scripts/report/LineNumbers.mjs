export const capitalize = text => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

export function mergeIntoLineRanges(places) {
  const ranges = [];
  for (const { fromLine, toLine } of places) {
    const lastRange = ranges.at(-1);
    if (lastRange !== undefined && fromLine <= lastRange.toLine + 1) lastRange.toLine = Math.max(lastRange.toLine, toLine);
    else ranges.push({ fromLine, toLine });
  }
  return ranges;
}

export function formatLineNumbers(ranges) {
  const [firstRange] = ranges;
  const isOneLine = ranges.length === 1 && firstRange.fromLine === firstRange.toLine;
  const numbers = ranges.map(({ fromLine, toLine }) => (fromLine === toLine ? `${fromLine}` : `${fromLine}-${toLine}`));
  return `${isOneLine ? "line" : "lines"} ${numbers.join(", ")}`;
}
