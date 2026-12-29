import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { createAnswersOnTheRules, createGroupsOfTheLines } from "./textFixture.mjs";

const { createReadingOfStage1, createReadingOfStage2 } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextReading.mjs"));
const { listSentencesOfTheGroup } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextGroups.mjs"));

const LINES = ["- **Seed rule:** the gardener keeps the seeds of 1 year."];

const GARDENER = { text: "gardener", fromLine: 1, toLine: 1 };

test("should put the rule of a list item under the item when its words name another thing", () => {
  // given
  const [group] = createGroupsOfTheLines(LINES);
  const stage1 = createReadingOfStage1([{ askedPart: { ask: "EA2-what-each-list-item-is", groupNumber: 1, listIndex: 0 }, answer: { items: [{ number: 1, starts: "name" }] } }], [group]);
  const sentences = listSentencesOfTheGroup(group, stage1);
  const answered = createAnswersOnTheRules([{ number: 1, rule: "states" }]);

  // when
  const reading = createReadingOfStage2(answered, [{ ...group, sentences, relationSentences: sentences }], new Map([[1, [GARDENER]]]));

  // then
  const [statedRule] = reading.abstractions.filter(each => each.decision !== undefined);
  assert.equal(statedRule.enclosingKey, "seed rule in line 1");
});
