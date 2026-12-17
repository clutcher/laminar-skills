import path from "node:path";
import { countAllowedRunsOfThePlan, countReturnedRunsOfThePlan, createReaderOfTheProofs, readAnswerCheckRuns, sortItemsByVerdict } from "./AnswerCheckRuns.mjs";
import { isAnAnswer, readAnswerCheckItems } from "./AnswerCheckItems.mjs";
import { ACCEPTING_OPTION } from "./DecisionsOnItems.mjs";

export const ANSWER_CHECK_STOP = "answer check";

export const ANSWER_CHECK_CODES = Object.freeze({ NOT_CHECKED: "answer-not-checked", SHOWN_FALSE: "answer-shown-false", BEHAVIOR_LOST: "behavior-lost", ORDER_NOT_FOLLOWED: "order-not-in-the-model" });

const DEFECT_MARK = "defect";

const writeLine = (code, name, text) => [DEFECT_MARK, code, name, text.replace(/\s+/g, " ").trim()].join("\t");

const describeTheQuestion = id => `write it as a question of the model with the id ${id}, with autonomous set to stop and with 1 option named ${ACCEPTING_OPTION}, so a person decides it`;

const describeFalseAnswer = ({ item, against, run }) => `${item.id} of answer check ${run}: ${against[0].at}: ${against[0].quote}: ${against[0].says}`;

const describeLostBehavior = ({ item, against, run }) => `${item.id} of answer check ${run}: ${against.map(loss => `old: ${loss.old}; new: ${loss.new || "none"}; example: ${loss.example}`).join(" | ")}`;

const writeLineAgainst = (verdictOfTheItem, isAtTheCap) => {
  const { item } = verdictOfTheItem;
  const isAnswer = isAnAnswer(item);
  const proof = isAnswer ? describeFalseAnswer(verdictOfTheItem) : describeLostBehavior(verdictOfTheItem);
  const nextStep = isAnswer ? "change the model, or give an answer that this proof does not contradict" : "keep the old behavior in the model";
  return writeLine(isAnswer ? ANSWER_CHECK_CODES.SHOWN_FALSE : ANSWER_CHECK_CODES.BEHAVIOR_LOST, item.about, `${proof}; ${isAtTheCap ? describeTheQuestion(item.id) : `${nextStep}, or where you hold the proof wrong, ${describeTheQuestion(item.id)}`}`);
};

const writeLineOfTheOrder = ({ item, option }) => writeLine(ANSWER_CHECK_CODES.ORDER_NOT_FOLLOWED, item.about, `${item.id}: a person chose the option ${option}, and the model still holds the same code; change the model as the option says`);

const describeTheLapsed = lapsed => (lapsed.length ? `; the quoted words of ${lapsed.length} earlier verdict(s) do not stand in the file they name, such as a line that changed since: ${lapsed.map(({ id }) => id).join(", ")}` : "");

const listLinesOfTheUnchecked = ({ unchecked, lapsed }, allowedRuns, isAtTheCap) => {
  if (!unchecked.length) return [];
  if (isAtTheCap) return unchecked.map(item => writeLine(ANSWER_CHECK_CODES.NOT_CHECKED, item.about, `${item.id} has no verdict, and the plan has used its ${allowedRuns} answer checks; ${describeTheQuestion(item.id)}`));

  const answerCount = unchecked.filter(isAnAnswer).length;
  return [writeLine(ANSWER_CHECK_CODES.NOT_CHECKED, ANSWER_CHECK_STOP, `${answerCount} answer(s) and ${unchecked.length - answerCount} changed behavior(s) have no verdict of an agent that did not write the design; run scripts/prepareAnswerCheck.mjs and start the agent design-answer-check on its input${describeTheLapsed(lapsed)}`)];
};

const NO_TREE_LINE = writeLine(ANSWER_CHECK_CODES.NOT_CHECKED, ANSWER_CHECK_STOP, "no --repo is given, so no changed behavior was compared; give --repo");

export const checkTheAnswers = ({ model, resultsFolder, plan, reviewPath, repositoryRoot, treeCommit, isAStartedPlan }) => {
  const { items, currentTree } = readAnswerCheckItems({ model, resultsFolder, reviewPath: reviewPath ? path.resolve(reviewPath) : null, repositoryRoot, treeCommit });
  const runs = readAnswerCheckRuns(resultsFolder);
  const allowedRuns = countAllowedRunsOfThePlan(runs, plan, model);
  const isAtTheCap = countReturnedRunsOfThePlan(runs, plan) >= allowedRuns;
  const { unchecked, against, ordered, lapsed } = sortItemsByVerdict({ items, runs, model, readText: createReaderOfTheProofs(currentTree) });
  return {
    counts: { items: items.length, unchecked: unchecked.length, against: against.length, ordered: ordered.length, runs: countReturnedRunsOfThePlan(runs, plan) },
    lines: [...(isAStartedPlan && !repositoryRoot ? [NO_TREE_LINE] : []), ...against.map(verdictOfTheItem => writeLineAgainst(verdictOfTheItem, isAtTheCap)), ...ordered.map(writeLineOfTheOrder), ...listLinesOfTheUnchecked({ unchecked, lapsed }, allowedRuns, isAtTheCap)],
  };
};
