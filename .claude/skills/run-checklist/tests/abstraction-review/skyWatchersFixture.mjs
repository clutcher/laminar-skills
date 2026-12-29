import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { createAnswersOnTheRules, createGroupsOfTheLines } from "./textFixture.mjs";

const { createReadingOfStage1, createReadingOfStage2 } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextReading.mjs"));
const { listSentencesOfTheGroup } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextGroups.mjs"));

export const SKY_WATCHERS_LINES = Object.freeze([
  "The star map shows the planets of the night.",
  "",
  "A visitor reads the star map.",
  "",
  "| Room | Use |",
  "|---|---|",
  "| Dome | the large telescope turns 5 degrees at most |",
]);

export const createStated = (text, line) => ({ text, fromLine: line, toLine: line });

export const STAR_MAP = Object.freeze({ number: 1, ...createStated("star map", 1) });

export const VISITOR = Object.freeze({ number: 2, ...createStated("visitor", 3) });

export const DOME = Object.freeze({ number: 3, ...createStated("Dome", 7) });

const NAMES = Object.freeze([STAR_MAP, VISITOR, DOME].map(({ text, fromLine }) => createStated(text, fromLine)));

const COLUMNS = Object.freeze([{ number: 1, holds: "name" }, { number: 2, holds: "text" }]);

function createGroupWithItsSentences() {
  const groups = createGroupsOfTheLines([...SKY_WATCHERS_LINES]);
  const stage1 = createReadingOfStage1([{ askedPart: { ask: "EA1-what-each-column-holds", groupNumber: 1, tableIndex: 0 }, answer: { columns: COLUMNS } }], groups);
  const sentences = listSentencesOfTheGroup(groups[0], stage1);
  return { ...groups[0], sentences, relationSentences: sentences, names: NAMES, namesOnlyInSentences: NAMES.slice(0, 2) };
}

export const createRuleAnswers = rules => createAnswersOnTheRules(rules).map(({ askedPart: { ask, sentenceNumber }, answer }) => [ask, answer, { sentenceNumber }]);

export function readAnswersOfStage2(...answersByGroup) {
  const group = createGroupWithItsSentences();
  const groups = answersByGroup.map((_, index) => ({ ...group, number: index + 1 }));
  const answered = answersByGroup.flatMap((answers, index) => answers.map(([ask, answer, target = {}]) => ({ askedPart: { ask, groupNumber: index + 1, ...target }, answer })));
  return createReadingOfStage2(answered, groups, new Map(groups.map(each => [each.number, NAMES])));
}
