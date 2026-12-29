import { findCallsOnLine, findDiffDriver, isACommentLine, joinStatementLines, numberFileLines } from "../../../../code/index.mjs";
import { findPlaceOfTheChain } from "./CallChain.mjs";
import { CodeForm } from "./CodeNode.mjs";
import { findLastLineOfTheHead, hideTexts, holdsWords, removeTheOpeningOfTheBody } from "./CodeText.mjs";

const GOES_ON_PATTERN = /^\s*(?:[)\]}.?:+*/%|&=]|-[^\w(]|(?:else|elif|elsif|catch|finally|except|rescue|ensure|and|or)\b)/;

const CHAINED_CALL_PATTERN = /^\s*[?!]{0,2}\.\s*([A-Za-z_$][\w$]*)/;

const CONTROL_HEAD_PATTERN = /^(?:if|for|foreach|while|switch|match|when|do|try|with|using|unless|until|loop|select|synchronized|lock)\b/;

const BODY_COLON_PATTERN = /\s*:\s*$/;

const measureIndent = line => line.length - line.trimStart().length;

function countBracketsLeftOpen(line) {
  const code = [...hideTexts(line)];
  return code.filter(character => "([{".includes(character)).length - code.filter(character => ")]}".includes(character)).length;
}

function holdsOnlyTheStartOfTheChain({ from, to }, placeOfTheCall, fileLines, diffDriver) {
  const holdsACall = fileLines.slice(from - 1, to).some(text => findCallsOnLine(hideTexts(text), diffDriver).length > 0);
  if (holdsACall) return false;

  const start = findPlaceOfTheChain(fileLines, placeOfTheCall);
  return from <= start.line && start.line <= to;
}

function joinTheStartOfEachChain(linesOfTheSteps, fileLines, diffDriver) {
  const matchChainedCall = ({ from }) => CHAINED_CALL_PATTERN.exec(fileLines[from - 1]);
  const joined = [];
  for (const [index, lines] of linesOfTheSteps.entries()) {
    const linesBefore = linesOfTheSteps[index - 1];
    const chainedCall = matchChainedCall(lines);
    const isTheFirstCallOfAChain = chainedCall !== null && linesBefore !== undefined && matchChainedCall(linesBefore) === null;
    const placeOfTheCall = { line: lines.from, col: chainedCall?.[0].lastIndexOf(chainedCall[1]) };
    if (isTheFirstCallOfAChain && holdsOnlyTheStartOfTheChain(linesBefore, placeOfTheCall, fileLines, diffDriver)) {
      joined.pop();
      joined.push({ from: linesBefore.from, to: lines.to, lineOfTheCall: lines.from });
    } else {
      joined.push({ ...lines, lineOfTheCall: lines.from });
    }
  }
  return joined;
}

function listLinesOfTheSteps(fileLines, { from, to }) {
  const linesOfTheSteps = [];
  let indentOfTheBody;
  let open = 0;
  for (let line = from; line <= to; line++) {
    const text = fileLines[line - 1] ?? "";
    const closesTheMethod = open === 0 && measureIndent(text) < (indentOfTheBody ?? 0) && !holdsWords(text);
    if (closesTheMethod) continue;

    const startsAChainedStep = open === 0 && CHAINED_CALL_PATTERN.test(text);
    const goesOn = !startsAChainedStep && (open > 0 || GOES_ON_PATTERN.test(text) || measureIndent(text) > (indentOfTheBody ?? Infinity));
    const isAlone = !goesOn && (isACommentLine(text) || !holdsWords(text));
    if (text.trim() === "" || isAlone) continue;

    open = Math.max(0, open + countBracketsLeftOpen(text));
    if (goesOn && linesOfTheSteps.length > 0) {
      linesOfTheSteps.at(-1).to = line;
      continue;
    }
    if (!holdsWords(hideTexts(text))) continue;

    indentOfTheBody ??= measureIndent(text);
    linesOfTheSteps.push({ from: line, to: line });
  }
  return linesOfTheSteps;
}

function countBracketsAround(code, column) {
  return Math.max(0, countBracketsLeftOpen(code.slice(0, column)));
}

function findOutermostCall(text, diffDriver) {
  const code = hideTexts(text);
  const calls = findCallsOnLine(code, diffDriver).filter(({ callee }) => callee && text.includes(callee));
  const depths = calls.map(({ col }) => countBracketsAround(code, col));
  return calls[depths.indexOf(Math.min(...depths))]?.callee;
}

function readNameOfTheStep(fileLines, { lineOfTheCall, to }, diffDriver) {
  const [{ text }] = joinStatementLines(numberFileLines(fileLines.slice(lineOfTheCall - 1, to)));
  const words = text.trim();
  const [, nameOfTheChainedCall] = CHAINED_CALL_PATTERN.exec(words) ?? [];
  if (nameOfTheChainedCall !== undefined) return nameOfTheChainedCall;
  if (CONTROL_HEAD_PATTERN.test(words)) return removeTheOpeningOfTheBody(words).replace(BODY_COLON_PATTERN, "");
  return findOutermostCall(words, diffDriver) ?? words;
}

export function listStepsOfTheMethod(method, fileLines) {
  const lastLineOfTheHead = findLastLineOfTheHead(fileLines, method.lines);
  const diffDriver = findDiffDriver(method.path);
  const linesOfTheSteps = joinTheStartOfEachChain(listLinesOfTheSteps(fileLines, { from: lastLineOfTheHead + 1, to: method.lines.to }), fileLines, diffDriver);
  return linesOfTheSteps.map(({ from, to, lineOfTheCall }) => ({
    form: CodeForm.STEP,
    ref: `${method.ref}#step:${from}`,
    enclosingRef: method.ref,
    name: readNameOfTheStep(fileLines, { lineOfTheCall, to }, diffDriver),
    path: method.path,
    lines: { from, to },
    isReviewed: false,
    isHidden: false,
  }));
}
