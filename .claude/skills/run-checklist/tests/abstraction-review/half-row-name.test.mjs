import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { createGroupsOfTheLines } from "./textFixture.mjs";

const { createReadingOfStage1 } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextReading.mjs"));
const { listSentencesOfTheGroup } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextGroups.mjs"));
const { listSentencesOfTheLongCells } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/CellNames.mjs"));

const ROW_NAME = "Larger kennels, same yard crew";

const createKennelLines = (note, sentenceBelow) => ["| Plan | Note |", "|---|---|", `| ${ROW_NAME} | ${note} |`, "", sentenceBelow];

function listNamesOfTheSentences(lines) {
  const groups = createGroupsOfTheLines(lines).map(group => ({ ...group, sentences: [...listSentencesOfTheGroup(group), ...listSentencesOfTheLongCells(group)] }));
  const nameCellNumber = groups[0].sentences.findIndex(sentence => sentence.text === ROW_NAME) + 1;
  const columns = [{ number: 1, holds: "name" }, { number: 2, holds: "text" }];
  const names = [{ sentence: nameCellNumber, name: "Larger kennels" }];
  const reading = createReadingOfStage1(
    [
      { askedPart: { ask: "EA1-what-each-column-holds", groupNumber: 1, tableIndex: 0 }, answer: { columns } },
      { askedPart: { ask: "EA3-which-things-are-named", groupNumber: 1 }, answer: { names } },
    ],
    groups,
  );
  return reading.readings.find(each => each.origin === "sentence").abstractions.map(abstraction => abstraction.name.text);
}

test("should make no second thing of a name that stands only inside the name cell of a row", () => {
  // given
  const lines = createKennelLines("costs a new roof", "The crew cleans the yard.");

  // when
  const names = listNamesOfTheSentences(lines);

  // then
  assert.deepEqual(names, []);
});

for (const [place, lines] of [
  ["a sentence below the table", createKennelLines("costs a new roof", "Larger kennels need a permit.")],
  ["another cell of the table", createKennelLines("Larger kennels", "The crew cleans the yard.")],
]) {
  test(`should keep a name of a name cell when it also stands in ${place}`, () => {
    // when
    const names = listNamesOfTheSentences(lines);

    // then
    assert.deepEqual(names, ["Larger kennels"]);
  });
}
