import { AnswerOutcome } from "../../../results/second-look/SlotReturns.mjs";

const CaseResult = Object.freeze({ RULED_OUT: "ruled out", PROVED: "proved", OPEN: "open" });

const ENFORCEMENT = "what enforces it";

const PROOFS_OF_ENFORCEMENT = Object.freeze(["refusal", "constraint", "other owner"]);

const formatOneLine = text => String(text ?? "").replace(/\s+/g, " ").trim();

const readQuotedLine = ({ line }) => {
  const text = String(line?.text ?? "").trim();
  return text ? { source: formatOneLine(line.file), line: Number(line.line) || 0, text } : null;
};

// The agent can take a firm rule for its enforcement, so each case that it rules out is held against the kind of its proof.
function readResultOfTheCase({ result, asks, proof }) {
  if (result !== CaseResult.RULED_OUT || asks !== ENFORCEMENT) return result;
  return PROOFS_OF_ENFORCEMENT.includes(proof) ? CaseResult.RULED_OUT : CaseResult.OPEN;
}

export const readCase = given => {
  const quotedLine = readQuotedLine(given);
  return { quotedLine, result: quotedLine === null ? CaseResult.OPEN : readResultOfTheCase(given) };
};

export const holdsAnOpenCase = cases => cases.some(({ result }) => result === CaseResult.OPEN);

// Only the author knows whether a copy in another application is kept on purpose, so no line proves that it is a defect.
export function readOutcome(cases, { isACopyInAnotherApplication }) {
  if (cases.every(({ result }) => result === CaseResult.RULED_OUT)) return AnswerOutcome.CLEARED;
  return holdsAnOpenCase(cases) || isACopyInAnotherApplication ? AnswerOutcome.OPEN : AnswerOutcome.PROVED;
}

const listCasesThatAnswer = (cases, outcome) => (outcome === AnswerOutcome.PROVED ? cases.filter(({ result }) => result === CaseResult.PROVED) : cases);

// An answer that quotes 1 line that is not in the input counts as none, so it gives that line, and the engine takes no answer from it.
function readLinesOfTheAnswer(cases, outcome, answerLines) {
  const quotedLines = cases.map(({ quotedLine }) => quotedLine).filter(Boolean);
  const lineNotInTheInput = quotedLines.find(({ source, line, text }) => answerLines.checkQuotedLine({ file: source, line, text }) === null);
  if (lineNotInTheInput !== undefined) return [lineNotInTheInput];
  return listCasesThatAnswer(cases, outcome).map(({ quotedLine }) => quotedLine).filter(Boolean);
}

// What the answer finder says of 1 question, which finding holds: its outcome, the lines that settle it and what stays open.
export function readAnswerOfTheFinder({ cases, openQuestion }, finding, answerLines) {
  const read = cases.map(readCase);
  const outcome = readOutcome(read, finding);
  return { outcome, lines: readLinesOfTheAnswer(read, outcome, answerLines), openQuestion: formatOneLine(openQuestion) };
}
