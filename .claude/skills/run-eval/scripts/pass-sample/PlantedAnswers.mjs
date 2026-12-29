import fs from "node:fs";
import path from "node:path";
import { getAgentOfTheReview } from "../../../../../plugins/laminar/skills/review/scripts/review/judges/AgentsOfTheReview.mjs";

export const isAScreenOfThePresence = agentType => agentType.endsWith(":review-screen-presence");

const SCREEN_FIELDS = ["repeatsWork", "callsOutsideProcess", "createsReusableResource", "changesStateBeyondTheCall", "encodesCaseAsPrimitiveOrFallback", "signalsFailureAsValueOrError", "recoversFromFailureInPlace"];

// The answers of the stored run for the same message, and none for a call that the stored run never made.
export function createStoredAnswer(calls) {
  const answerByMessageMap = new Map(calls.map(({ message, answer }) => [message, answer]));
  return message => answerByMessageMap.get(message.trimEnd()) ?? null;
}

const readNamedFile = (message, runFolder) => fs.readFileSync(message.split("\n")[0].replace("<run>", runFolder), "utf8");

// Every second abstraction of a batch has a sign, so a judge behind the screen is asked with and without its gated checks.
const answerTheScreen = text => ({
  answers: JSON.parse(text).abstractions.map(({ abstractionId }, index) => ({ abstractionId, ...Object.fromEntries(SCREEN_FIELDS.map(field => [field, index % 2 === 0])), namesMechanism: index % 2 === 0, decidesBusinessRule: index % 2 === 0 })),
});

const QUESTION_LINE = /^Question:? (\d+)/gm;

const CASE_LINE = Object.freeze({ file: "", line: 0, text: "" });

// The first question is cleared by a rule of the text and the second one is proved, so both ways behind the answer finder are walked.
const answerTheQuestions = text => ({
  answers: [...text.matchAll(QUESTION_LINE)].map(([, number], index) => ({
    question: Number(number),
    cases: [{ case: "the planted case", asks: "what holds", line: { ...CASE_LINE, file: "planted", line: 1, text: "a planted line" }, proof: "stated rule", result: index % 2 === 0 ? "ruled out" : "proved" }],
    openQuestion: "",
  })),
});

const ANSWER_BY_AGENT_MAP = new Map([
  ["laminar:review-screen-presence", answerTheScreen],
  ["laminar:review-screen-io", () => ({ rules: [] })],
  ["laminar:review-answer-finder", answerTheQuestions],
  ["laminar:review-refuter", () => ({ answer: "not refuted", line: "a planted line", rule: "", reason: "A planted answer." })],
]);

const AGENT_PREFIX = "laminar:review-";

// The smallest answer that the schema of an agent takes, so a judge that must answer for each inner abstraction gives a usable answer with no finding.
export function createSmallestValue({ type, enum: values, properties = {}, required = [], items, minItems = 0 }) {
  if (values !== undefined) return values[0];
  if (type === "array") return Array.from({ length: minItems }, () => createSmallestValue(items));
  if (type === "object") return Object.fromEntries(required.map(key => [key, createSmallestValue(properties[key])]));
  if (type === "boolean") return false;
  return type === "string" ? "planted" : 0;
}

export function createPlantedAnswer(message, agentType, runFolder) {
  const answer = ANSWER_BY_AGENT_MAP.get(agentType);
  if (answer !== undefined) return answer(readNamedFile(message, runFolder));
  return createSmallestValue(getAgentOfTheReview(agentType.replace(AGENT_PREFIX, "")).answerSchema);
}

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

const listCodeUnderReview = runFolder => readJson(path.join(runFolder, "prepare.json")).codeUnderReview;

const JUDGE_BY_DECIDED_SCALE_MAP = new Map([["variable", "judge-simplicity-variable"], ["class", "judge-simplicity-class"], ["module", "judge-simplicity-module"]]);

const isJudgedByTheCall = ({ scale, displayName }, { judgeType, displayName: askedName, fields = [] }) => judgeType === JUDGE_BY_DECIDED_SCALE_MAP.get(scale) && (askedName === displayName || fields.some(field => field.displayName === displayName));

const createFindingOnADecision = ({ check, scale, displayName, file }) => ({ check, evidence: [{ file, lines: [] }], summary: `A planted finding on ${displayName}.`, confidence: "high", inChange: true, ...(scale === "variable" ? { field: displayName.split("#").at(-1) } : {}) });

const JUDGE_FILE = /code-under-review\/(U\d+)-/;

// The findings of a stored return for the same judge and the same abstraction, because the present review can number its calls otherwise than the version of the stored run.
// Each decision gets 1 planted finding beside them, so the report meets a decision that it confirms, one whose code changed and one with no fingerprint.
export function createAnswerOfTheStoredReturn(storedFolder, decided) {
  const storedCalls = listCodeUnderReview(storedFolder);
  const { findings } = readJson(path.join(storedFolder, "returns", "possible-findings.json"));
  return (message, agentType, runFolder) => {
    const [, id] = JUDGE_FILE.exec(message.split("\n")[0]) ?? [];
    const asked = listCodeUnderReview(runFolder).find(call => call.id === id);
    const stored = asked && storedCalls.find(({ judgeType, displayName }) => judgeType === asked.judgeType && displayName === asked.displayName);
    const ofTheReturn = stored === undefined ? [] : findings.filter(({ codeUnderReviewId }) => codeUnderReviewId === stored.id).map(({ codeUnderReviewId, ...finding }) => finding);
    const ofTheDecisions = asked === undefined ? [] : decided.filter(decision => isJudgedByTheCall(decision, asked) && !ofTheReturn.some(({ check, field }) => check === decision.check && field === undefined)).map(createFindingOnADecision);
    const planted = createPlantedAnswer(message, agentType, runFolder);
    return planted.findings === undefined ? planted : { ...planted, findings: [...ofTheReturn, ...ofTheDecisions] };
  };
}
