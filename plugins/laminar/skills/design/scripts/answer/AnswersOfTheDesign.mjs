import { ANSWER_GIVERS, isAText, readList } from "../model/DesignModel.mjs";
import { listPlannedCode } from "./PlannedCode.mjs";
import { listStatementsThatCloseAQuestion } from "./StatementsThatCloseAQuestion.mjs";

export const ANSWER_KINDS = Object.freeze({ SCRIPT_CASE: "recheck case", REVIEW_ITEM: "review item", QUESTION: "question by default" });

const REASONS_THAT_CLOSE_AN_ITEM = new Set(["shown by the code", "project convention", "exempt by the book", "fix apart"]);

const OUTSIDE_THE_CHANGE = "outside the change";

const ITEM_HEAD = /^(\d+)\. /;

const readItemText = (reviewText, number) => {
  const lines = (reviewText ?? "").split("\n");
  const start = lines.findIndex(line => ITEM_HEAD.exec(line)?.[1] === String(number));
  if (start < 0) return "";
  const length = lines.slice(start + 1).findIndex(line => ITEM_HEAD.test(line) || line.startsWith("## "));
  return lines.slice(start, length < 0 ? undefined : start + 1 + length).join("\n").trim();
};

const listOwnersOfTheInputs = scriptCase => readList(scriptCase.unrelatedInputs).map(({ parameter, belongsTo }) => `${parameter} belongs to ${belongsTo}`);

const listAnsweredScriptCases = model => readList(model.decisions.scriptCases).map(scriptCase => ({
  kind: ANSWER_KINDS.SCRIPT_CASE,
  about: scriptCase.name ?? "",
  question: `${scriptCase.code}: ${scriptCase.text}`,
  answer: [scriptCase.reason, ...readList(scriptCase.businessRules), ...listOwnersOfTheInputs(scriptCase)].filter(isAText).join("\n"),
  identity: [scriptCase.code, scriptCase.name, scriptCase.text],
  plannedCode: listPlannedCode(model, scriptCase.name ?? ""),
}));

const readNameOfTheItem = itemText => /`([^`]+)`/.exec(itemText)?.[1] ?? "";

const isOutsideTheChangeWithNoProof = finding => finding.reason === OUTSIDE_THE_CHANGE && finding.run === undefined;

const isClosedByTheDesigner = finding => !isAText(finding.decidedBy) && (REASONS_THAT_CLOSE_AN_ITEM.has(finding.reason) || isOutsideTheChangeWithNoProof(finding));

const listAnsweredItems = (model, readReviewText) => readList(model.decisions.findings)
  .filter(isClosedByTheDesigner)
  .map(finding => {
    const itemText = readItemText(readReviewText(finding.run), finding.number);
    const evidence = readList(finding.shownBy).map(shown => (isAText(shown.question) ? `question ${shown.question}` : `${shown.file} ${shown.member ?? ""}`));
    return {
      kind: ANSWER_KINDS.REVIEW_ITEM,
      about: readNameOfTheItem(itemText) || `item ${finding.number}`,
      question: itemText || `item ${finding.number}`,
      answer: [`${finding.reason}: ${finding.says ?? ""}`, ...evidence].join("\n"),
      identity: [finding.run ?? "input", finding.number, finding.check ?? ""],
      plannedCode: [],
    };
  });

const listQuestionsTakenByDefault = model => readList(model.decisions.questions)
  .filter(question => question.answer?.by === ANSWER_GIVERS.DEFAULT)
  .map(question => ({
    kind: ANSWER_KINDS.QUESTION,
    about: question.id,
    question: [question.fact, ...readList(question.options).map(option => [`Option ${option.name}: ${option.shape ?? ""}`, option.code].filter(isAText).join("\n"))].filter(isAText).join("\n"),
    answer: [question.answer.option, question.answer.says, question.recommendation].filter(isAText).join("\n"),
    identity: [question.id],
    plannedCode: [],
  }));

export const listAnswersOfTheDesign = (model, readReviewText) => [...listAnsweredScriptCases(model), ...listAnsweredItems(model, readReviewText), ...listQuestionsTakenByDefault(model), ...listStatementsThatCloseAQuestion(model)];
