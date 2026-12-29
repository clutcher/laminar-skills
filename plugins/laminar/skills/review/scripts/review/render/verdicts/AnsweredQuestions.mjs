import { SlotName } from "../../../checks/Slots.mjs";
import { AnswerOutcome } from "../../../results/second-look/SlotReturns.mjs";
import { isAConsideration } from "../../findings/marks/Considerations.mjs";
import { holdsAnOpenCase, readCase, readOutcome } from "../../findings/second-look/FinderAnswers.mjs";

export const ANSWER_OUTCOMES = Object.freeze({ CLEARED: "answered, nothing is wrong", PROVED: "answered, the defect is real", OPEN: "not found", COPY_IN_ANOTHER_APPLICATION: "answered, and a copy in another application stays a question to the author" });

const OUTCOME_BY_ANSWER_MAP = new Map([[AnswerOutcome.CLEARED, ANSWER_OUTCOMES.CLEARED], [AnswerOutcome.PROVED, ANSWER_OUTCOMES.PROVED], [AnswerOutcome.OPEN, ANSWER_OUTCOMES.OPEN]]);

export const ASKED_ON = Object.freeze({ QUESTION: "question", LOWERED_FINDING: "lowered finding" });

const CASE_PROVED = "proved";

const NOTHING_TO_CONSIDER = "";

const trimText = given => String(given || "").trim();

const formatOneLine = given => trimText(given).replace(/\s+/g, " ");

const holdsTheOutcome = (finding, outcome) => Boolean(finding.answer) && finding.answer.isInTheInput && finding.answer.outcome === outcome;

export const isClearedByAnAnswer = finding => holdsTheOutcome(finding, ANSWER_OUTCOMES.CLEARED);

export const isProvedByAnAnswer = finding => holdsTheOutcome(finding, ANSWER_OUTCOMES.PROVED);

export const isLeftOpenByAnAnswer = finding => holdsTheOutcome(finding, ANSWER_OUTCOMES.OPEN);

const settlesThePoint = outcome => outcome === ANSWER_OUTCOMES.CLEARED || outcome === ANSWER_OUTCOMES.PROVED;

const checkCase = (given, answerLines) => {
  const { quotedLine, result } = readCase(given);
  const quoted = quotedLine && { file: quotedLine.source, line: quotedLine.line, text: quotedLine.text };
  return { name: formatOneLine(given.case), result, quoted, place: quoted && answerLines.checkQuotedLine(quoted) };
};

const nameTheOutcome = (cases, finding) => {
  const outcome = readOutcome(cases, finding);
  return outcome === AnswerOutcome.OPEN && !holdsAnOpenCase(cases) ? ANSWER_OUTCOMES.COPY_IN_ANOTHER_APPLICATION : OUTCOME_BY_ANSWER_MAP.get(outcome);
};

const checkAnswer = ({ cases: givenCases, openQuestion }, finding, answerLines) => {
  const cases = givenCases.map(given => checkCase(given, answerLines));
  const outcome = nameTheOutcome(cases, finding);
  const linesNotInTheInput = cases.filter(({ quoted, place }) => quoted && !place).map(({ quoted }) => quoted);
  return {
    asked: isAConsideration(finding) ? ASKED_ON.QUESTION : ASKED_ON.LOWERED_FINDING,
    question: trimText(finding.consider),
    outcome,
    openQuestion: formatOneLine(openQuestion),
    cases,
    linesNotInTheInput,
    isInTheInput: !linesNotInTheInput.length && (cases.some(({ place }) => place) || !settlesThePoint(outcome)),
  };
};

export const listProvingLines = finding => finding.answer.cases.filter(({ result }) => result === CASE_PROVED).map(({ place }) => place);

const chooseConsider = finding => {
  if (isProvedByAnAnswer(finding)) return NOTHING_TO_CONSIDER;
  return isLeftOpenByAnAnswer(finding) && finding.answer.openQuestion ? finding.answer.openQuestion : finding.consider;
};

// An answer counts only for a finding that its call was asked about, and of 2 answers to 1 question the first one counts. It names the question by the number of the finding.
function findAnswerTo({ id, number }, slotCalls) {
  const call = slotCalls.find(({ slot, resultIds = [] }) => slot === SlotName.ANSWER_QUESTIONS && resultIds.includes(id));
  return call?.answer?.answers.find(({ question, cases }) => question === number && cases.length > 0);
}

const listIdsNotAnswered = missingLooks => new Set(missingLooks.filter(({ slot }) => slot === SlotName.ANSWER_QUESTIONS).map(({ resultId }) => resultId));

const addTheAnswer = (finding, answer, answerLines) => {
  const answered = { ...finding, answer: checkAnswer(answer, finding, answerLines) };
  return isAConsideration(finding) ? { ...answered, consider: chooseConsider(answered) } : answered;
};

// Gives each finding what the answer finder said of it, as results.json holds the calls of the finder.
export function addTheAnswers(groups, { slotCalls = [], missingLooks = [] }, answerLines) {
  const idsNotAnswered = listIdsNotAnswered(missingLooks);
  const addTo = finding => {
    const answer = findAnswerTo(finding, slotCalls);
    if (answer !== undefined) return addTheAnswer(finding, answer, answerLines);
    return idsNotAnswered.has(finding.id) ? { ...finding, isNotAnswered: true } : finding;
  };
  return groups.map(group => ({ ...group, findings: group.findings.map(addTo) }));
}

// The refuter and the verifier read a question as a finding on the word of the finder, so their rulings fall with a quote that is not in the input.
export const isAQuestionWhoseAnswerDoesNotHold = finding => Boolean(finding.answer) && !finding.answer.isInTheInput && finding.answer.asked === ASKED_ON.QUESTION;
