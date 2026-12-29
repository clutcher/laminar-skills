import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { createAnswersOnTheRules, createGroupsOfTheLines } from "./textFixture.mjs";

const { createReadingOfStage1, createReadingOfStage2 } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextReading.mjs"));
const { listSentencesOfTheGroup } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextGroups.mjs"));

const LIBRARY_LINES = Object.freeze([
  "| Plan | What happens |",
  "|---|---|",
  "| Night return box | a book left after closing counts as returned that day |",
  "",
  "- **Reading room:** stays open while an exam week runs",
]);

const createStated = (text, line) => ({ text, fromLine: line, toLine: line });

const createAnswered = (ask, answer, target = {}) => ({ askedPart: { ask, groupNumber: 1, ...target }, answer });

const RETURNS_THAT_DAY = { ...createStated("a book left after closing counts as returned that day", 3), columnName: "What happens" };

const OPEN_IN_EXAM_WEEK = createStated("stays open while an exam week runs", 5);

function readStage2(answers, names = []) {
  const groups = createGroupsOfTheLines(LIBRARY_LINES);
  const columns = [{ number: 1, holds: "name" }, { number: 2, holds: "text" }];
  const items = [{ number: 1, starts: "name" }];
  const stage1 = createReadingOfStage1(
    [createAnswered("EA1-what-each-column-holds", { columns }, { tableIndex: 0 }), createAnswered("EA2-what-each-list-item-is", { items }, { listIndex: 0 })],
    groups,
  );
  const groupsWithTheirSentences = groups.map(group => ({ ...group, sentences: listSentencesOfTheGroup(group, stage1) }));
  return createReadingOfStage2(answers, groupsWithTheirSentences, new Map([[1, names]]));
}

const listWhatIsSaid = reading => reading.abstractions.filter(each => each.decision === undefined).map(each => [each.name.text, each.internals]);

test("should say the words after the name of a row or an item of it when no answer says them", () => {
  // given
  const answered = [createAnswered("EA6-what-is-said-of-each-thing", { statements: [] })];

  // when
  const reading = readStage2(answered);

  // then
  assert.deepEqual(listWhatIsSaid(reading), [["Night return box", RETURNS_THAT_DAY], ["Reading room", OPEN_IN_EXAM_WEEK]]);
});

test("should put a rule into the row whose words state it and not say the words of the row a second time", () => {
  // given
  const answered = createAnswersOnTheRules([{ number: 1, rule: "states" }, { number: 2, rule: "none" }]);

  // when
  const reading = readStage2(answered);

  // then
  const rule = reading.abstractions.find(each => each.decision !== undefined);
  assert.equal(rule.enclosingKey, "night return box in line 3");
  assert.deepEqual(listWhatIsSaid(reading), [["Night return box", undefined], ["Reading room", OPEN_IN_EXAM_WEEK]]);
});

test("should keep the words of a row on it when only 1 of the 2 questions calls them a rule", () => {
  // given
  const answered = createAnswersOnTheRules([{ number: 1, rule: "states", ruleAlone: "none" }, { number: 2, rule: "none" }]);

  // when
  const reading = readStage2(answered);

  // then
  assert.deepEqual(reading.abstractions.filter(each => each.decision !== undefined), []);
  assert.deepEqual(listWhatIsSaid(reading), [["Night return box", RETURNS_THAT_DAY], ["Reading room", OPEN_IN_EXAM_WEEK]]);
});
