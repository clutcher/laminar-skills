import { readNamedReviewItems } from "../check/ReviewItems.mjs";
import { ANSWER_GIVERS, isAText, readList } from "../model/DesignModel.mjs";
import { isAnAnswer } from "./AnswerCheckItems.mjs";
import { ID_OF_AN_ITEM } from "./DecisionsOnItems.mjs";
import { CODE_STYLE_FOLDER } from "./NamedSources.mjs";

const NONE = "none";

const FENCE = "~~~";

const joinNames = names => (names.length ? names.join(", ") : NONE);

const writeCode = (label, code) => (isAText(code) ? `${label}\n${FENCE}\n${code}\n${FENCE}` : `${label} ${NONE}`);

const namesTheClass = (item, className) => [item.name, item.enclosing, ...item.alsoIn.flatMap(alsoIn => alsoIn.names)]
  .some(name => name === className || name.startsWith(`${className}#`) || name.startsWith(`${className}.`));

const listAskedChanges = (behavior, reviewItems) => reviewItems
  .filter(reviewItem => behavior.classNames.some(className => namesTheClass(reviewItem, className)))
  .map(reviewItem => `${reviewItem.number}. ${reviewItem.name}: ${reviewItem.summary ?? ""}`);

const writeAnswer = (answer, namedSources, writtenCodes) => {
  const namingText = [answer.about, answer.question, answer.answer].join("\n");
  const plannedCode = answer.plannedCode.join("\n\n");
  const idOfTheSameCode = writtenCodes.get(plannedCode);
  if (isAText(plannedCode) && !idOfTheSameCode) writtenCodes.set(plannedCode, answer.id);
  return [
    `### ${answer.id}`,
    `Kind: ${answer.kind}`,
    `About: ${answer.about}`,
    `Question: ${answer.question}`,
    `Answer: ${answer.answer}`,
    ...(answer.keptTests ? [`Kept tests that expect the lost text: ${joinNames(answer.keptTests)}`] : []),
    `Code files: ${joinNames(namedSources.listCodeFiles(namingText))}`,
    `Rule files: ${joinNames(namedSources.listRuleFiles(namingText))}`,
    idOfTheSameCode ? `Planned code: as ${idOfTheSameCode}` : writeCode("Planned code:", plannedCode),
  ].join("\n");
};

const writeBehavior = (behavior, reviewItems) => [
  `### ${behavior.id}`,
  `Kind: ${behavior.kind}`,
  `About: ${behavior.about}`,
  `Old files: ${joinNames(behavior.files)}`,
  `Asked changes: ${joinNames(listAskedChanges(behavior, reviewItems))}`,
  writeCode("Old code:", behavior.oldText),
  writeCode("New code:", behavior.newText),
].join("\n");

const writeNewCode = ({ about, newText }) => [`### ${about}`, writeCode("New code:", newText)].join("\n");

const listDecidedQuestions = model => readList(model.decisions.questions)
  .filter(question => isAText(question.answer?.option) && question.answer.by !== ANSWER_GIVERS.DEFAULT)
  .map(question => `${question.id}: ${[isAText(question.fact) && ID_OF_AN_ITEM.test(question.id) ? question.fact.replace(/\s+/g, " ") : "", question.answer.option, question.answer.says].filter(isAText).join(", ")}`);

export const writeAnswerCheckInput = ({ items, newCode, model, namedSources, reviewText, paths }) => {
  const writtenCodes = new Map();
  const reviewItems = reviewText ? readNamedReviewItems(reviewText) : [];
  const answers = items.filter(isAnAnswer);
  const behaviors = items.filter(item => !isAnAnswer(item));
  return `${[
    [
      "# Answer check",
      `Repository: ${paths.repository ?? NONE}`,
      `Commit of the old code: ${paths.treeCommit ?? NONE}`,
      `Design: ${paths.design}`,
      `Design model: ${paths.model}`,
      `Request: ${paths.request ?? NONE}`,
      `Review of the input: ${paths.review ?? NONE}`,
      `Decided questions: ${joinNames(listDecidedQuestions(model))}`,
      `Rule files of the project: ${joinNames(namedSources.projectRuleFiles)}`,
      `Zone order: ${namedSources.holdsTheZoneOrderFile() ? namedSources.zoneOrderFile : NONE}`,
      `Rules of code-style: ${CODE_STYLE_FOLDER}`,
      `Return file: ${paths.returnFile}`,
      `Answers: ${answers.length}`,
      `Behaviors: ${behaviors.length}`,
    ].join("\n"),
    "## Answers",
    ...answers.map(answer => writeAnswer(answer, namedSources, writtenCodes)),
    "## Behaviors",
    ...behaviors.map(behavior => writeBehavior(behavior, reviewItems)),
    "## New code with no old code",
    ...newCode.map(writeNewCode),
  ].join("\n\n")}\n`;
};
