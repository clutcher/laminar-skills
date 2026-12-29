import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { ASK_SCRIPTS_FOLDER } from "./askFixture.mjs";
import { createAnswersOnTheRules, createGroupsOfTheLines } from "./textFixture.mjs";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const { DocumentOutline } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/DocumentOutline.mjs"));
const { createDocumentAbstractions } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "DocumentAbstractions.mjs"));
const { createReadingOfStage1, createReadingOfStage2 } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextReading.mjs"));
const { listSentencesOfTheGroup, listSentencesOfTheRuleQuestion, listSentencesOutsideTheRowsAndItems } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextGroups.mjs"));
const { listAbstractionFields } = await import("./handBuiltFilesFixture.mjs");

const NAME_AND_TEXT = Object.freeze({ columns: [{ number: 1, holds: "name" }, { number: 2, holds: "text" }] });

function createAnswersOfStage1(group) {
  const createTarget = ask => ({ ask, groupNumber: group.number });
  return [
    ...group.tables.map((_, tableIndex) => ({ askedPart: { ...createTarget("EA1-what-each-column-holds"), tableIndex }, answer: NAME_AND_TEXT })),
    ...group.lists.map((list, listIndex) => ({
      askedPart: { ...createTarget("EA2-what-each-list-item-is"), listIndex },
      answer: { items: list.items.map((item, index) => ({ number: index + 1, starts: item.text.startsWith("**") ? "name" : "statement" })) },
    })),
  ];
}

const createNameOfTheLine = (name, line) => ({ text: name, fromLine: line, toLine: line });

export function readTheMuseum(lines, { names = [], relations = [], ruleTexts = [], statements = [] } = {}) {
  const groups = createGroupsOfTheLines(lines);
  const stage1 = createReadingOfStage1(groups.flatMap(group => createAnswersOfStage1(group)), groups);
  const groupsWithTheirSentences = groups.map(group => {
    const sentences = listSentencesOfTheGroup(group, stage1);
    return { ...group, sentences, relationSentences: sentences };
  });
  const statedNames = names.map(([name, line]) => createNameOfTheLine(name, line));
  const findNumberOfTheName = name => statedNames.findIndex(statedName => statedName.text === name) + 1;
  const answers = groupsWithTheirSentences.flatMap(({ number: groupNumber, sentences }) => {
    const findNumberOfTheSentence = text => sentences.findIndex(sentence => sentence.text === text) + 1;
    const standsInTheGroup = ({ sentence }) => findNumberOfTheSentence(sentence) > 0;
    const rules = listSentencesOfTheRuleQuestion({ sentences }).map(({ text }, index) => ({ number: index + 1, rule: ruleTexts.includes(text) ? "states" : "none" }));
    return [
      ...createAnswersOnTheRules(rules, groupNumber),
      {
        askedPart: { ask: "EA5-how-things-relate", groupNumber },
        answer: { relations: relations.filter(standsInTheGroup).map(({ sentence, from, relation, to }) => ({ sentence: findNumberOfTheSentence(sentence), from: findNumberOfTheName(from), relation, to: findNumberOfTheName(to) })) },
      },
      {
        askedPart: { ask: "EA6-what-is-said-of-each-thing", groupNumber },
        answer: { statements: statements.filter(standsInTheGroup).map(({ sentence, name, says }) => ({ sentence: findNumberOfTheSentence(sentence), name: findNumberOfTheName(name), says })) },
      },
    ];
  });
  const stage2 = createReadingOfStage2(answers, groupsWithTheirSentences, new Map(groups.map(group => [group.number, statedNames])));
  const outlineJson = new DocumentOutline(".", "design.md", [...lines]).createOutlineJson({ textGroups: groups, blockReadings: [] });
  const sentencesOfTheSections = groups.flatMap(group => listSentencesOutsideTheRowsAndItems(group, stage1));
  const documentAbstractions = createDocumentAbstractions(outlineJson, { readings: [...stage1.readings, stage2], dropped: [], sentencesOfTheSections }, [...lines]);
  return { ...documentAbstractions, abstractionsFile: { ...documentAbstractions.abstractionsFile, enrichments: documentAbstractions.enrichments } };
}

export const listStatementsOf = (abstractionsFile, abstractionId) => listAbstractionFields(abstractionsFile, abstractionId).statements.map(statement => statement.text);

export const findEnclosingIdOf = (abstractionsFile, abstractionId) => abstractionsFile.abstractions.find(abstraction => abstraction.id === abstractionId)?.enclosingAbstractionId;
