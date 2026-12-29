import test from "node:test";
import assert from "node:assert/strict";
import { listStatementsOf, readTheMuseum } from "./museumFixture.mjs";

const LAMP_ID = "design:/main-lamp";

const createTableLines = (header, cells) => [
  "# Lighthouse museum",
  "",
  "## Lamps",
  "",
  `| Lamp | ${header} |`,
  "|---|---|",
  ...cells.map(([lamp, cell]) => `| ${lamp} | ${cell} |`),
];

const listStatementsOfTheMainLamp = (header, cell, cellsOfTheOtherLamps = []) => {
  const { abstractionsFile } = readTheMuseum(createTableLines(header, [["Main lamp", cell], ...cellsOfTheOtherLamps]));
  return listStatementsOf(abstractionsFile, LAMP_ID);
};

const CELLS_THAT_SAY_NOTHING = [
  ["a number", "412"],
  ["a time", "06:30"],
  ["a number with its unit", "40 watts"],
  ["2 numbers, each with its label", "Dim 20%, Bright 80%"],
  ["1 word, such as a state", "broken"],
  ["1 word with a full stop", "Yes."],
  ["the name of another row", "Spare lamp"],
  ["the names of 2 other rows", "Spare lamp and Fog lamp"],
  ["the name of a heading", "Lamps"],
  ["names in code marks", "`LENS_A`, `LENS_B`"],
  ["references", "LH-12, LH-14"],
  ["only a link", "[The plan of the tower](plan.md)"],
];

for (const [form, cell] of CELLS_THAT_SAY_NOTHING) {
  test(`should state nothing of a row when its cell holds ${form}`, () => {
    // given
    const otherLamps = [["Spare lamp", "shines when the main lamp fails"], ["Fog lamp", "shines through the fog"]];

    // when
    const statements = listStatementsOfTheMainLamp("Notes", cell, otherLamps);

    // then
    assert.deepEqual(statements, []);
  });
}

const CELLS_THAT_STAY_A_STATEMENT = [
  ["a sentence with a number", "shines 40 miles"],
  ["2 words that no other row repeats", "red glass"],
  ["a list of plain words", "red, green or white"],
  ["a command in code marks", "`light the lamp`"],
  ["a name with words about it", "replaces the Spare lamp"],
];

for (const [form, cell] of CELLS_THAT_STAY_A_STATEMENT) {
  test(`should keep the cell as a statement when it holds ${form}`, () => {
    // given
    const otherLamps = [["Spare lamp", "shines when the main lamp fails"]];

    // when
    const statements = listStatementsOfTheMainLamp("Notes", cell, otherLamps);

    // then
    assert.equal(statements.length, 1);
  });
}

test("should state nothing of a row when another row repeats its 2 words in the same column", () => {
  // given
  const otherLamps = [["Spare lamp", "Not lit"]];

  // when
  const statements = listStatementsOfTheMainLamp("At noon", "Not lit", otherLamps);

  // then
  assert.deepEqual(statements, []);
});

test("should keep a longer cell as a statement when another row repeats it", () => {
  // given
  const otherLamps = [["Spare lamp", "goes out at dawn"]];

  // when
  const statements = listStatementsOfTheMainLamp("At dawn", "goes out at dawn", otherLamps);

  // then
  assert.deepEqual(statements, ["At dawn: goes out at dawn"]);
});

test("should decide from the form of the cell and never from the name of its column", () => {
  // when
  const statementsByHeader = ["State", "What it does"].map(header => listStatementsOfTheMainLamp(header, "broken"));

  // then
  assert.deepEqual(statementsByHeader, [[], []]);
});

test("should keep the text of the cell in the file with the mark", () => {
  // when
  const { abstractionsFile } = readTheMuseum(createTableLines("Power", [["Main lamp", "40 watts"]]));

  // then
  const { internals } = abstractionsFile.abstractions.find(({ id }) => id === LAMP_ID);
  assert.equal(internals.text, "40 watts");
  assert.equal(internals.saysNothingOfTheName, true);
});

test("should leave the same cell out of the own text of a heading when its row names no thing", () => {
  // given
  const lines = [...createTableLines("Hour", [["", "06:30"]]), "", "The keeper climbs the tower each day."];

  // when
  const { abstractionsFile } = readTheMuseum(lines);

  // then
  assert.deepEqual(listStatementsOf(abstractionsFile, "document:/lamps"), ["The keeper climbs the tower each day."]);
});
