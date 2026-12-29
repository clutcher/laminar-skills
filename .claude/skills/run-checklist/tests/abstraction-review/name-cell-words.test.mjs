import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { createGroupsOfTheLines } from "./textFixture.mjs";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const { createReadingOfStage1, createReadingOfStage2 } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextReading.mjs"));
const { listSentencesOfTheGroup } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextGroups.mjs"));
const { readNameCell } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/text/TextBlocks.mjs"));

const CHORE_LINES = Object.freeze(["| Chore | Season |", "|---|---|", "| Oil the hinges: the caretaker oils each hinge in spring | spring |"]);

const readName = text => readNameCell([{ text, line: 1 }]).text;

test("should name a row by the words before the separator and state the words after it of that row", () => {
  // given
  const groups = createGroupsOfTheLines(CHORE_LINES);
  const columns = [{ number: 1, holds: "name" }, { number: 2, holds: "label" }];
  const stage1 = createReadingOfStage1([{ askedPart: { ask: "EA1-what-each-column-holds", groupNumber: 1, tableIndex: 0 }, answer: { columns } }], groups);
  const sentences = groups.map(group => ({ ...group, sentences: listSentencesOfTheGroup(group, stage1) }));

  // when
  const stage2 = createReadingOfStage2([], sentences, new Map([[1, []]]));

  // then
  const [row] = stage1.readings.flatMap(reading => reading.abstractions);
  assert.equal(row.name.text, "Oil the hinges");
  assert.deepEqual(
    stage2.abstractions.map(each => [each.name.text, each.internals.text]),
    [["Oil the hinges", "the caretaker oils each hinge in spring"]],
  );
});

test("should keep a name cell whole where the separator is not certain", () => {
  // given
  const cells = [
    "10:30 in the morning of each day",
    "https://example.org/the/shed/key",
    "Mon: 8-12",
    "Mon: 8 - 12",
    "Shed :: the key of the shed",
    "The `key: the old brass one` hook",
    'Rel(tenant, shed, "Borrows: a ladder for a day")',
  ];

  // when
  const names = cells.map(readName);

  // then
  assert.deepEqual(names, cells.map(cell => cell.replaceAll("`", "")));
});

test("should split a name cell at a marked name or a spaced dash", () => {
  // when
  const names = ["**Sweep the yard:** the tenant sweeps it weekly", "Sweep the yard - the tenant sweeps it weekly"].map(readName);

  // then
  assert.deepEqual(names, ["Sweep the yard", "Sweep the yard"]);
});

test("should keep the whole cell as the name when the words before the separator only number the row", () => {
  // given
  const cells = ["Plan B — Rent a second shed nearby", "Round 2: Paint the fence and the gate", "2 — Paint the fence and the gate", "C - Paint the fence and the gate"];

  // when
  const names = cells.map(readName);

  // then
  assert.deepEqual(names, cells);
});

test("should end a numbered name at the second separator", () => {
  // when
  const cell = readNameCell([{ text: "Plan B — Rent a shed: the tenant pays the rent each month", line: 1 }]);

  // then
  assert.equal(cell.text, "Plan B — Rent a shed");
  assert.deepEqual(cell.restFragments, [{ text: "the tenant pays the rent each month", line: 1 }]);
});

test("should name 1 thing for each code span of a name cell that holds only code spans", () => {
  // when
  const names = ["`tenants`, `shed_keys` and `rents`", "`tenants` of the `sheds`"].map(text => readNameCell([{ text, line: 1 }]).names);

  // then
  assert.deepEqual(names, [["tenants", "shed_keys", "rents"], ["tenants of the sheds"]]);
});

test("should state the words of a row of each thing that its name cell names", () => {
  // given
  const groups = createGroupsOfTheLines(["| Part | Fate |", "|---|---|", "| `tenants`, `shed_keys` | moves to the new office |"]);
  const columns = [{ number: 1, holds: "name" }, { number: 2, holds: "text" }];
  const stage1 = createReadingOfStage1([{ askedPart: { ask: "EA1-what-each-column-holds", groupNumber: 1, tableIndex: 0 }, answer: { columns } }], groups);
  const sentences = groups.map(group => ({ ...group, sentences: listSentencesOfTheGroup(group, stage1) }));

  // when
  const stage2 = createReadingOfStage2([], sentences, new Map([[1, []]]));

  // then
  assert.deepEqual(stage1.readings.flatMap(reading => reading.abstractions).map(row => row.name.text), ["tenants", "shed_keys"]);
  assert.deepEqual(
    stage2.abstractions.map(each => [each.name.text, each.internals.text]),
    [["tenants", "moves to the new office"], ["shed_keys", "moves to the new office"]],
  );
});
