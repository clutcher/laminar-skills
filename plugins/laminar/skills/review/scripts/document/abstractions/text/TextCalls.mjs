import { formatMessage } from "../../../ask/MessageText.mjs";
import { QuestionCall } from "../../../ask/QuestionCall.mjs";
import { parseAsk } from "../../../checks/QuestionId.mjs";
import { readCellText } from "../../extract/text/TextBlocks.mjs";
import { formatShownSentence, listSentencesOfTheRuleQuestion } from "./TextGroups.mjs";
import { RuleAnswer, TextAsk } from "./TextQuestions.mjs";

const SHOWN_ROWS_OF_A_TABLE = 5;

const CELL_SEPARATOR = " | ";

const numberTheLines = lines => lines.map((line, index) => ({ number: index + 1, ...line }));

const findHeadingPathOfTheLine = (sectionStarts, line) => sectionStarts.findLast(start => start.fromLine <= line)?.headingPath;

function createFieldsOfTheSentences({ headingPath, sectionStarts = [] }, sentences) {
  const headingPaths = sentences.map(sentence => findHeadingPathOfTheLine(sectionStarts, sentence.fromLine) ?? headingPath);
  const standsInSeveralSections = new Set(headingPaths).size > 1;
  const startsASection = index => standsInSeveralSections && headingPaths[index] !== headingPaths[index - 1];
  return {
    headingPath: standsInSeveralSections ? undefined : readHeadingPath(headingPaths[0] ?? headingPath),
    sentences: numberTheLines(
      sentences.map((sentence, index) => ({ ...(startsASection(index) ? { headingPath: headingPaths[index] } : {}), text: formatShownSentence(sentence) })),
    ),
  };
}

const listNameLines = names => numberTheLines(names.map(name => ({ name: name.text })));

const readHeadingPath = headingPath => (headingPath === "" ? undefined : headingPath);

const createFieldsOfTheTable = ({ headingPath, columns, rows }) => ({
  headingPath: readHeadingPath(headingPath),
  columns: numberTheLines(columns.map(name => ({ name }))),
  rows: numberTheLines(rows.slice(0, SHOWN_ROWS_OF_A_TABLE).map(row => ({ cells: row.cells.map(readCellText).join(CELL_SEPARATOR) }))),
});

const createFieldsOfTheList = ({ headingPath, items }) => ({
  headingPath: readHeadingPath(headingPath),
  items: numberTheLines(items.map(({ text, level }) => ({ text, level }))),
});

function createCall(questions, askedPart, shownFields) {
  const question = questions[askedPart.ask];
  const { agentType, agentText, model, effort, answer: answerForm } = question;
  const message = formatMessage(question, shownFields, {}, questions);
  const label = `${parseAsk(askedPart.ask).questionId} ${askedPart.groupNumber}`;
  return { askedPart, call: QuestionCall.createForAgent({ agentType, agentText, model, effort, answerForm }, { label, message, shownFields }) };
}

function listCallsOfStage1(group, questions) {
  const tableCalls = group.tables
    .map((table, tableIndex) => ({ table, tableIndex }))
    .filter(({ table }) => table.rows.length > 0)
    .map(({ table, tableIndex }) => createCall(questions, { ask: TextAsk.COLUMNS, groupNumber: group.number, tableIndex }, createFieldsOfTheTable(table)));
  const listCalls = group.lists.map((list, listIndex) => createCall(questions, { ask: TextAsk.ITEMS, groupNumber: group.number, listIndex }, createFieldsOfTheList(list)));
  if (group.sentences.length === 0) return [...tableCalls, ...listCalls];

  const nameFields = createFieldsOfTheSentences(group, group.sentences);
  return [...tableCalls, ...listCalls, createCall(questions, { ask: TextAsk.NAMES, groupNumber: group.number }, nameFields)];
}

function listCallsOfStage2(group, questions) {
  const createCallOfTheAsk = (ask, sentences, names = group.names) =>
    createCall(questions, { ask, groupNumber: group.number }, { ...createFieldsOfTheSentences(group, sentences), names: listNameLines(names) });
  const sentencesOfTheRuleQuestion = listSentencesOfTheRuleQuestion(group);
  const calls = [];
  if (sentencesOfTheRuleQuestion.length > 0) calls.push(createCall(questions, { ask: TextAsk.RULES, groupNumber: group.number }, createFieldsOfTheSentences(group, sentencesOfTheRuleQuestion)));
  if (group.names.length >= 2 && group.relationSentences.length > 0) calls.push(createCallOfTheAsk(TextAsk.RELATIONS, group.relationSentences));
  if (group.names.length >= 1 && group.sentences.length > 0) calls.push(createCallOfTheAsk(TextAsk.STATEMENTS, group.sentences));
  if (group.namesOnlyInSentences.length >= 1) calls.push(createCallOfTheAsk(TextAsk.DESCRIBED, group.sentences, group.namesOnlyInSentences));
  return calls;
}

const holdsAnswersOnTheRules = ({ askedPart, answer }) => askedPart.ask === TextAsk.RULES && answer !== undefined;

const listNumbersOfTheStatedRules = ({ sentences }) => sentences.filter(({ rule }) => rule === RuleAnswer.STATES).map(({ number }) => number);

function listCallsOfStage3(group, sentenceNumbers, questions) {
  const sentences = listSentencesOfTheRuleQuestion(group);
  return sentenceNumbers.map(sentenceNumber => {
    const askedPart = { ask: TextAsk.RULE_ALONE, groupNumber: group.number, sentenceNumber };
    return createCall(questions, askedPart, createFieldsOfTheSentences(group, [sentences[sentenceNumber - 1]]));
  });
}

export const createCallsOfTheFirstTextStage = ({ groups, questions }) => groups.flatMap(group => listCallsOfStage1(group, questions));

export const createCallsOfTheSecondTextStage = ({ groups, questions }) => groups.flatMap(group => listCallsOfStage2(group, questions));

export function createCallsOfTheThirdTextStage(answersOfStage2, { groups, questions }) {
  return answersOfStage2.filter(holdsAnswersOnTheRules).flatMap(({ askedPart, answer }) => {
    const group = groups.find(({ number }) => number === askedPart.groupNumber);
    return listCallsOfStage3(group, listNumbersOfTheStatedRules(answer), questions);
  });
}
