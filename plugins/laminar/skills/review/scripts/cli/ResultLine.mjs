export const RESULT_LINE_PREFIX = "RESULT ";

export const createResult = (step, runFolder, files, details = {}) => ({ step, runFolder, files, ...details });

export const formatResultLine = result => `${RESULT_LINE_PREFIX}${JSON.stringify(result)}`;

export function readResultLine(outputText) {
  const resultLines = outputText.split("\n").filter(line => line.startsWith(RESULT_LINE_PREFIX));
  if (resultLines.length !== 1) throw new Error(`the output holds ${resultLines.length} RESULT lines, and a command ends with exactly 1`);
  return JSON.parse(resultLines[0].slice(RESULT_LINE_PREFIX.length));
}
