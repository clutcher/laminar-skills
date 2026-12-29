import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { createGroupsOfTheLines } from "./textFixture.mjs";

const { createReadingOfStage1, createReadingOfStage2, DropReason } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextReading.mjs"));
const { listCellSentencesWithTheirHeader } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextGroups.mjs"));

const createStated = (text, line) => ({ text, fromLine: line, toLine: line });

const createAnswered = (ask, answer, target = {}) => ({ askedPart: { ask, groupNumber: 1, ...target }, answer });

test("should list the second holder of a thing as dropped", () => {
  // given
  const sentences = [createStated("The van holds the box.", 1), createStated("The cold store holds the box.", 2)];
  const names = [createStated("van", 1), createStated("cold store", 2), createStated("box", 1)];
  const relations = [{ sentence: 1, from: 1, relation: "holds", to: 3 }, { sentence: 2, from: 2, relation: "holds", to: 3 }];

  // when
  const reading = createReadingOfStage2([createAnswered("EA5-how-things-relate", { relations })], [{ number: 1, sentences, relationSentences: sentences }], new Map([[1, names]]));

  // then
  assert.deepEqual(reading.dropped, [{ ask: "EA5-how-things-relate", fromLine: 2, toLine: 2, text: "cold store holds box", reason: DropReason.SECOND_HOLDER }]);
});

test("should read the cells of a second name column as cells of a label", () => {
  // given
  const groups = createGroupsOfTheLines(["| ID | Name |", "|---|---|", "| S1 | Van |"]);
  const columns = [{ number: 1, holds: "name" }, { number: 2, holds: "name" }];

  // when
  const { columnsByTableLineMap } = createReadingOfStage1([createAnswered("EA1-what-each-column-holds", { columns }, { tableIndex: 0 })], groups);

  // then
  const cellSentences = listCellSentencesWithTheirHeader(groups[0], columnsByTableLineMap);
  assert.deepEqual(cellSentences.map(sentence => [sentence.shownName, sentence.text]), [["S1 | Name", "Van"]]);
});
