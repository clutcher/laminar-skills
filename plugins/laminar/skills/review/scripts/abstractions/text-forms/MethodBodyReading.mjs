export const ANNOTATION_LINE_PATTERN = /^\s*(?:@|#\[|\[[A-Za-z])/;

export const ELLIPSIS_LINE_PATTERN = /^\s*(?:(?:\/\/|#)\s*)?(?:\.{3}|…)\s*$/;

const BODY_OPENING_PATTERN = /\{|:(?=\s*(?:#|\.{3}|…|$))/m;

const CLOSING_AT_THE_END_PATTERN = /[\s};]+$/;

export function holdsOnlyAnEllipsis(codeOfAMethod) {
  const code = codeOfAMethod.split("\n").filter(line => !ANNOTATION_LINE_PATTERN.test(line)).join("\n");
  const opening = BODY_OPENING_PATTERN.exec(code);
  if (opening === null) return false;

  const linesOfTheBody = code.slice(opening.index + 1).replace(CLOSING_AT_THE_END_PATTERN, "").split("\n").filter(line => line.trim() !== "");
  return linesOfTheBody.length > 0 && linesOfTheBody.every(line => ELLIPSIS_LINE_PATTERN.test(line));
}
