const COMMAND_START = /^(?=>>> )/m;
const PASSED_LINE = /^(?:\s*✔ |PASS\b)/;
const PASSED_TESTS_HEADING = /^\s*▶ /;
const NO_DEFECT_LINE = /^TOTAL\s+0 defects/m;
const ITEM_LINE = /^(\S+)\t([a-z][a-z-]*)\t/;

export function writeChecklistDigest(output, changedPaths) {
  return `${output.split(COMMAND_START).map((commandOutput) => shortenCommandOutput(commandOutput, changedPaths)).filter(Boolean).join("\n\n")}\n`;
}

function shortenCommandOutput(commandOutput, changedPaths) {
  const lines = commandOutput.trim().split("\n");
  const passedCount = lines.filter((line) => PASSED_LINE.test(line)).length;
  const remainingLines = lines.filter((line) => !PASSED_LINE.test(line) && !PASSED_TESTS_HEADING.test(line));
  const unrelatedItemLines = NO_DEFECT_LINE.test(commandOutput) ? remainingLines.filter((line) => isItemOfAnUnchangedFile(line, changedPaths)) : [];
  const shownLines = remainingLines.filter((line) => !unrelatedItemLines.includes(line));

  if (passedCount > 0) {
    shownLines.push(`${passedCount} passed line(s) left out`);
  }

  if (unrelatedItemLines.length > 0) {
    shownLines.push(`${unrelatedItemLines.length} item(s) that are no defect left out, in files with no change`);
  }

  return shownLines.join("\n").trim();
}

function isItemOfAnUnchangedFile(line, changedPaths) {
  const place = line.match(ITEM_LINE)?.[1];
  return place !== undefined && !changedPaths.some((changedPath) => place === changedPath || place.startsWith(`${changedPath}:`));
}
