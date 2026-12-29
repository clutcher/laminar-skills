import test from "node:test";
import assert from "node:assert/strict";
import { readTheStages } from "./readStagesFixture.mjs";

const TABLE_NAME = "bread_orders";

const nameIn = (sentence, name) => ({ sentence, name });

const createWrites = writes => ({ shownFields: fields }) => {
  const findNumber = searched => fields.names.find(({ name }) => name === searched).number;
  return { relations: writes.map(({ sentence, from, to }) => ({ sentence, from: findNumber(from), relation: "writes", to: findNumber(to) })) };
};

const listNamesOf = ({ abstractionsFile }, word) => abstractionsFile.abstractions.filter(({ name, decision }) => decision === undefined && name.includes(word)).map(({ name }) => name);

for (const nameWithItsKind of [`table \`${TABLE_NAME}\``, `\`${TABLE_NAME}\` table`]) {
  test(`should join ${nameWithItsKind} with the name in code marks into 1 thing that the document sets apart`, () => {
    // given
    const lines = ["# Bakery", "", `The Till writes the ${nameWithItsKind}.`, "", `The Refund desk changes \`${TABLE_NAME}\`.`];
    const nameTheTable = () => ({ names: [nameIn(1, "Till"), nameIn(1, nameWithItsKind), nameIn(2, "Refund desk"), nameIn(2, TABLE_NAME)] });
    const relateThem = createWrites([{ sentence: 1, from: "Till", to: nameWithItsKind }, { sentence: 2, from: "Refund desk", to: TABLE_NAME }]);

    // when
    const reading = readTheStages(lines, { EA3: nameTheTable, EA5: relateThem });

    // then
    assert.deepEqual(listNamesOf(reading, TABLE_NAME), [TABLE_NAME]);
    const table = reading.abstractionsFile.abstractions.find(({ name }) => name === TABLE_NAME);
    assert.notEqual(table.mention, "in passing");
    assert.equal(reading.abstractionsFile.relations.filter(({ toId }) => toId === table.id).length, 2);
  });
}

test("should keep the word before a name that has no code marks", () => {
  // given
  const lines = ["# Bakery", "", "The Till writes the order table.", "", "The baker changes the order."];
  const nameBoth = () => ({ names: [nameIn(1, "Till"), nameIn(1, "order table"), nameIn(2, "baker"), nameIn(2, "order")] });
  const relateThem = createWrites([{ sentence: 1, from: "Till", to: "order table" }, { sentence: 2, from: "baker", to: "order" }]);

  // when
  const reading = readTheStages(lines, { EA3: nameBoth, EA5: relateThem });

  // then
  assert.deepEqual(listNamesOf(reading, "order"), ["order table", "order"]);
});

test("should keep apart a longer name that holds the marked name and the kind", () => {
  // given
  const lines = ["# Bakery", "", "The Till writes the table `loaves`, and the baker eats the loaves of the table."];
  const nameBoth = () => ({ names: [nameIn(1, "Till"), nameIn(1, "table `loaves`"), nameIn(1, "baker"), nameIn(1, "loaves of the table")] });
  const relateThem = createWrites([{ sentence: 1, from: "Till", to: "table `loaves`" }, { sentence: 1, from: "baker", to: "loaves of the table" }]);

  // when
  const reading = readTheStages(lines, { EA3: nameBoth, EA5: relateThem });

  // then
  assert.deepEqual(listNamesOf(reading, "loaves"), ["loaves", "loaves of the table"]);
});
