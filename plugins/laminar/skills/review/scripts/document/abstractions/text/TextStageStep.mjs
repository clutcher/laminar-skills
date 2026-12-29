import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { readJsonFile, writeJsonFile } from "../../../files/jsonFile.mjs";
import { findAnswer, listPendingCalls, saveAnswers } from "../../../ask/AnswerFolder.mjs";
import { MAXIMUM_CALLS_OF_A_STAGE } from "../../../ask/CostPlan.mjs";
import { writeStageFile } from "../../../ask/StageFiles.mjs";
import { DocumentExtractStop } from "../DocumentExtractStop.mjs";
import { OUTLINE_FILE } from "../../extract/DocumentOutline.mjs";
import { createNameKeyOfAThing } from "../../../abstractions/NameKeyCreation.mjs";
import { ReadingOrigin } from "../join/ThingJoin.mjs";
import { listSentencesOfTheLongCells } from "./CellNames.mjs";
import { createCallsOfTheFirstTextStage, createCallsOfTheSecondTextStage, createCallsOfTheThirdTextStage } from "./TextCalls.mjs";
import { listCellSentencesWithTheirHeader, listEverySentenceOfTheGroup, listLongLabelCells, listSentencesOfTheGroup, listSentencesOutsideTheRowsAndItems } from "./TextGroups.mjs";
import { formatTextStageName, readTextQuestionsWithTheirAgents, TextStage } from "./TextQuestions.mjs";
import { createReadingOfStage1, createReadingOfStage2, standsAsWords } from "./TextReading.mjs";

export const EXTRACTION_FOLDER = "extraction";

const OPEN_STAGE_FILE = "open-stage.json";

const QUESTIONS_OF_STAGE_2_PER_GROUP = 4;

const ENDS_WITH_A_QUESTION_MARK_PATTERN = /\?["'”’)\]*_]*$/;

const ENDS_WITH_A_QUOTED_QUESTION_PATTERN = /\?[)\]*_]*["'”’]["'”’)\]*_]*$/;

const IS_1_QUOTATION_PATTERN = /^[([*_]*(?:"[^"]*"|“[^”]*”|'.*'|‘.*’)[)\]*_]*$/;

const asksAQuestion = text => ENDS_WITH_A_QUESTION_MARK_PATTERN.test(text) && (!ENDS_WITH_A_QUOTED_QUESTION_PATTERN.test(text) || IS_1_QUOTATION_PATTERN.test(text));

const isAQuestion = sentence => sentence.arrow === undefined && asksAQuestion(sentence.text);

const isNoQuestion = sentence => !isAQuestion(sentence);

function listOpenArrows(blockReadings) {
  return blockReadings.flatMap((reading, readingIndex) => {
    const nameByKeyMap = new Map(reading.abstractions.map(abstraction => [abstraction.key, abstraction.name]));
    return reading.relations.flatMap(({ relation, fromKey, toKey, text }, relationIndex) => {
      if (relation !== undefined || !nameByKeyMap.has(fromKey) || !nameByKeyMap.has(toKey)) return [];
      const shownName = `${nameByKeyMap.get(fromKey).text} -> ${nameByKeyMap.get(toKey).text}`;
      return [{ ...text, shownName, arrow: { readingIndex, relationIndex } }];
    });
  });
}

const listNamesOfTheBlocks = blockReadings => blockReadings.flatMap(reading => reading.abstractions.filter(({ joinsOnlyInItsOwner }) => joinsOnlyInItsOwner !== true).map(abstraction => abstraction.name));

const sortByTheirLines = sentences => sentences.sort((left, right) => left.fromLine - right.fromLine);

function createGroupsOfStage1({ textGroups, blockReadings }) {
  const arrows = listOpenArrows(blockReadings);
  return textGroups.map(group => ({ ...group, sentences: sortByTheirLines([...listSentencesOfTheGroup(group, { arrows }), ...listSentencesOfTheLongCells(group)]) }));
}

function createBlockReadingsWithTheWordsOfTheArrows(blockReadings, wordsOfTheArrows) {
  const wordByArrowMap = new Map();
  for (const { readingIndex, relationIndex, relation } of wordsOfTheArrows) {
    const arrow = `${readingIndex}/${relationIndex}`;
    if (!wordByArrowMap.has(arrow)) wordByArrowMap.set(arrow, relation);
  }
  return blockReadings.map((reading, readingIndex) => ({
    ...reading,
    relations: reading.relations.map((relation, relationIndex) => {
      const word = wordByArrowMap.get(`${readingIndex}/${relationIndex}`);
      return word === undefined ? relation : { ...relation, relation: word };
    }),
  }));
}

const isInTheGroup = (statedText, group) => statedText.fromLine >= group.fromLine && statedText.fromLine <= group.toLine;

function listNamesOfTheGroup(group, sentences, stage1, blockReadings) {
  const thingsOfTheText = stage1.readings.flatMap(reading => reading.abstractions.map(abstraction => abstraction.name));
  const ownNames = [...thingsOfTheText.filter(name => isInTheGroup(name, group)), ...group.headings];
  const namesFromElsewhere = [
    ...thingsOfTheText,
    ...listNamesOfTheBlocks(blockReadings),
  ];
  const sentenceKeys = sentences.map(sentence => createNameKeyOfAThing(`${sentence.shownName ?? ""} ${sentence.text}`));
  const standingNames = namesFromElsewhere.filter(name => sentenceKeys.some(sentenceKey => standsAsWords(sentenceKey, createNameKeyOfAThing(name.text))));

  const nameByKeyMap = new Map();
  for (const name of [...ownNames, ...standingNames]) {
    const key = createNameKeyOfAThing(name.text);
    if (key !== "" && !nameByKeyMap.has(key)) nameByKeyMap.set(key, name);
  }
  return [...nameByKeyMap.values()];
}

function createCheckOfTheNamesOnlyInSentences(textGroups, stage1, blockReadings) {
  const namesOfTheStructures = [
    ...stage1.readings.filter(reading => reading.origin !== ReadingOrigin.SENTENCE).flatMap(reading => reading.abstractions.map(abstraction => abstraction.name)),
    ...listNamesOfTheBlocks(blockReadings),
    ...textGroups.flatMap(group => group.headings),
  ];
  const keysOfTheStructures = new Set(namesOfTheStructures.map(name => createNameKeyOfAThing(name.text)));
  return name => !keysOfTheStructures.has(createNameKeyOfAThing(name.text));
}

function createGroupsOfStage2({ textGroups, blockReadings }, stage1) {
  const arrows = listOpenArrows(blockReadings);
  const standsOnlyInSentences = createCheckOfTheNamesOnlyInSentences(textGroups, stage1, blockReadings);
  return textGroups.map(group => {
    const groupSentences = listSentencesOfTheGroup(group, { ...stage1, arrows });
    const labelCells = listCellSentencesWithTheirHeader(group, stage1.columnsByTableLineMap);
    const allSentences = [...groupSentences, ...labelCells];
    const sentences = groupSentences.filter(isNoQuestion);
    const relationSentences = allSentences.filter(isNoQuestion);
    const names = listNamesOfTheGroup(group, relationSentences, stage1, blockReadings);
    const standsInASentence = name => sentences.some(sentence => standsAsWords(createNameKeyOfAThing(sentence.text), createNameKeyOfAThing(name.text)));
    const namesOnlyInSentences = names.filter(standsOnlyInSentences).filter(standsInASentence);
    return { ...group, sentences, longLabelCells: listLongLabelCells(labelCells).filter(isNoQuestion), relationSentences, questions: allSentences.filter(isAQuestion), names, namesOnlyInSentences };
  });
}

const listAnswersOfTheCalls = (runFolder, askedCalls) => askedCalls.map(({ askedPart, call }) => ({ askedPart, answer: findAnswer(path.join(runFolder, EXTRACTION_FOLDER), call.callHash) }));

function readStage1(runFolder, outlineJson, questions) {
  const groups = createGroupsOfStage1(outlineJson);
  const calls = createCallsOfTheFirstTextStage({ groups, questions });
  return { calls, answered: createReadingOfStage1(listAnswersOfTheCalls(runFolder, calls), groups, listNamesOfTheBlocks(outlineJson.blockReadings)) };
}

function createCallsOfStages2And3(runFolder, groups, questions) {
  const callsOfStage2 = createCallsOfTheSecondTextStage({ groups, questions });
  const callsOfStage3 = createCallsOfTheThirdTextStage(listAnswersOfTheCalls(runFolder, callsOfStage2), { groups, questions });
  return { callsOfStage2, callsOfStage3 };
}

function listPendingTextCalls(runFolder, askedCalls) {
  const pendingCalls = listPendingCalls(path.join(runFolder, EXTRACTION_FOLDER), askedCalls.map(({ call }) => call));
  return [...new Map(pendingCalls.map(call => [call.callHash, call])).values()];
}

function openTheStage(runFolder, stage, pendingCalls) {
  const calls = pendingCalls.slice(0, MAXIMUM_CALLS_OF_A_STAGE);
  fs.mkdirSync(path.join(runFolder, EXTRACTION_FOLDER), { recursive: true });
  writeJsonFile(path.join(runFolder, EXTRACTION_FOLDER, OPEN_STAGE_FILE), { stage, askId: crypto.randomUUID(), calls });
  return { stage, callCount: calls.length, workflowCall: writeStageFile(runFolder, formatTextStageName(stage), calls) };
}

const readOutlineJson = runFolder => readJsonFile(path.join(runFolder, OUTLINE_FILE));

export function openNextTextStage(runFolder, { questions = readTextQuestionsWithTheirAgents() } = {}) {
  const outlineJson = readOutlineJson(runFolder);
  const stage1 = readStage1(runFolder, outlineJson, questions);
  const pendingCallsOfStage1 = listPendingTextCalls(runFolder, stage1.calls);
  if (pendingCallsOfStage1.length > 0) return openTheStage(runFolder, TextStage.FIRST, pendingCallsOfStage1);

  const groups = createGroupsOfStage2(outlineJson, stage1.answered);
  const { callsOfStage2, callsOfStage3 } = createCallsOfStages2And3(runFolder, groups, questions);
  const pendingCallsOfStage2 = listPendingTextCalls(runFolder, callsOfStage2);
  if (pendingCallsOfStage2.length > 0) return openTheStage(runFolder, TextStage.SECOND, pendingCallsOfStage2);

  const pendingCallsOfStage3 = listPendingTextCalls(runFolder, callsOfStage3);
  if (pendingCallsOfStage3.length > 0) return openTheStage(runFolder, TextStage.THIRD, pendingCallsOfStage3);
  return undefined;
}

function stopOnACallOfTheFormerForm(openStagePath, calls) {
  if (calls.every(({ shownFields }) => shownFields !== undefined)) return;
  throw new DocumentExtractStop(`${openStagePath} holds calls of an earlier version of these scripts, with "fields" in place of "shownFields"; run extract --by-failure again without --return, which opens the stage anew, and give it the return that you have, because a return that is already paid for is accepted after the reopen`);
}

export function saveTextAnswers(runFolder, returned) {
  const openStagePath = path.join(runFolder, EXTRACTION_FOLDER, OPEN_STAGE_FILE);
  if (!fs.existsSync(openStagePath)) throw new DocumentExtractStop(`${openStagePath} is missing; no text stage is open`);
  const { calls, askId } = readJsonFile(openStagePath);
  stopOnACallOfTheFormerForm(openStagePath, calls);
  return saveAnswers(path.join(runFolder, EXTRACTION_FOLDER), calls, returned, askId);
}

export function readTextReadings(runFolder, { questions = readTextQuestionsWithTheirAgents() } = {}) {
  const outlineJson = readOutlineJson(runFolder);
  const { answered: stage1 } = readStage1(runFolder, outlineJson, questions);
  const groups = createGroupsOfStage2(outlineJson, stage1);
  const { callsOfStage2, callsOfStage3 } = createCallsOfStages2And3(runFolder, groups, questions);
  const calls = [...callsOfStage2, ...callsOfStage3];
  const namesByGroupNumberMap = new Map(groups.map(group => [group.number, group.names]));
  const { dropped, wordsOfTheArrows, ...readingOfTheSentences } = createReadingOfStage2(listAnswersOfTheCalls(runFolder, calls), groups, namesByGroupNumberMap);
  const blockReadings = createBlockReadingsWithTheWordsOfTheArrows(outlineJson.blockReadings, wordsOfTheArrows);
  const questionsOfTheDocument = groups.flatMap(group => group.questions).map(({ text, fromLine, toLine }) => ({ text, fromLine, toLine }));
  const sentencesOfTheSections = outlineJson.textGroups.flatMap(group => listSentencesOutsideTheRowsAndItems(group, stage1));
  return { readings: [...blockReadings, ...stage1.readings, readingOfTheSentences], dropped: [...stage1.dropped, ...dropped], questionsOfTheDocument, sentencesOfTheSections };
}

export function countCallsOfTheTextStages({ textGroups, blockReadings }) {
  const groups = createGroupsOfStage1({ textGroups, blockReadings });
  const callsOfStage1 = groups.reduce(
    (total, group) => total + group.tables.filter(table => table.rows.length > 0).length + group.lists.length + (group.sentences.length > 0 ? 1 : 0),
    0,
  );
  const groupsThatStage2MayAsk = groups.filter(group => group.sentences.length > 0 || group.tables.length > 0);
  return {
    [formatTextStageName(TextStage.FIRST)]: callsOfStage1,
    [formatTextStageName(TextStage.SECOND)]: groupsThatStage2MayAsk.length * QUESTIONS_OF_STAGE_2_PER_GROUP,
    [formatTextStageName(TextStage.THIRD)]: textGroups.flatMap(listEverySentenceOfTheGroup).length,
  };
}
