import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createAbstractionsFile, listRecords } from "./abstractionsFixture.mjs";
import { NO_NARROWINGS, PARTY_ORDER_ID, createPartyFile } from "./matchFixture.mjs";
import { readTheMuseum } from "./museumFixture.mjs";
import { ASK_SCRIPTS_FOLDER, readShippedChecks } from "./planFixture.mjs";

const { listAbstractionFields } = await import("./handBuiltFilesFixture.mjs");
const { NotCheckedCause, matchChecksToAbstractions } = await import("./handBuiltFilesFixture.mjs");

const SHIPPED_CHECKS = await readShippedChecks();

const KEEPER_SENTENCE = "The night keeper fills the oil tank.";

const LAMP_RULE = "The lamp burns from dusk to dawn.";

const LIGHTHOUSE_LINES = ["# Lighthouse plan", "", "## Lamp room", "", KEEPER_SENTENCE, LAMP_RULE, "", "- **Lens**: turns the light", "- **Fog horn**: sounds in fog", "", "## Boat house", "", "The keeper paints the boats."];

const KEEPER_WRITES_THE_TANK = { sentence: KEEPER_SENTENCE, from: "night keeper", relation: "writes", to: "oil tank" };

const readTheLighthouse = (lines = LIGHTHOUSE_LINES) =>
  readTheMuseum(lines, {
    names: [["night keeper", 5], ["oil tank", 5]],
    relations: [KEEPER_WRITES_THE_TANK],
    ruleTexts: [LAMP_RULE],
    statements: [{ sentence: KEEPER_SENTENCE, name: "night keeper", says: "does" }],
  });

const findAbstraction = ({ abstractionsFile }, name) => listRecords(abstractionsFile).find(abstraction => abstraction.name === name);

const listNamesMentionedInPassing = ({ abstractionsFile }) => abstractionsFile.abstractions.filter(abstraction => abstraction.mention === "in passing").map(abstraction => abstraction.name);

function findReason({ abstractionsFile }, checkId, name) {
  const { id } = findAbstraction({ abstractionsFile }, name);
  const { unsent } = matchChecksToAbstractions(abstractionsFile, SHIPPED_CHECKS, NO_NARROWINGS);
  return unsent.find(pair => pair.checkId === checkId && pair.target.ids[0] === id)?.notCheckedReason.cause;
}

const addLineToTheLampRoom = addedLine => LIGHTHOUSE_LINES.flatMap(line => (line === LAMP_RULE ? [line, addedLine] : [line]));

test("should mark only the names that no heading, item or mark sets apart when a document is read", () => {
  // given
  const lines = LIGHTHOUSE_LINES;

  // when
  const lighthouse = readTheLighthouse(lines);

  // then
  assert.deepEqual(listNamesMentionedInPassing(lighthouse), ["night keeper", "oil tank"]);
});

for (const [mark, markedName] of [["bold", "**oil tank**"], ["code marks", "`oil tank`"]]) {
  test(`should set a name apart when another sentence of the document holds it in ${mark}`, () => {
    // given
    const lines = [...LIGHTHOUSE_LINES, "", `A pipe leads to the ${markedName}.`];

    // when
    const lighthouse = readTheLighthouse(lines);

    // then
    assert.deepEqual(listNamesMentionedInPassing(lighthouse), ["night keeper"]);
  });
}

test("should set a name apart when both a sentence and a list item name it", () => {
  // given
  const lines = [...LIGHTHOUSE_LINES, "", "- **Oil tank**: holds the oil"];

  // when
  const lighthouse = readTheLighthouse(lines);

  // then
  assert.deepEqual(listNamesMentionedInPassing(lighthouse), ["night keeper"]);
});

test("should ask PF/misleadingName, UP/detailsAmongParts and IM/changeInSeveralPlaces nothing about a name that only a sentence mentions", () => {
  // given
  const lighthouse = readTheLighthouse();

  // when
  const reasons = ["PF/misleadingName", "UP/detailsAmongParts", "IM/changeInSeveralPlaces"].map(checkId => findReason(lighthouse, checkId, "oil tank"));

  // then
  assert.deepEqual(reasons, Array(3).fill(NotCheckedCause.MENTIONED_IN_PASSING));
});

test("should keep a name that only a sentence mentions as a writer", () => {
  // given
  const { abstractionsFile } = readTheLighthouse();
  const { id } = findAbstraction({ abstractionsFile }, "oil tank");

  // when
  const { writers } = listAbstractionFields(abstractionsFile, id);

  // then
  assert.deepEqual(writers.map(writer => writer.name), ["night keeper"]);
});

test("should show UP/detailsAmongParts neither a name that only a sentence mentions nor the sentence of a rule", () => {
  // given
  const { abstractionsFile } = readTheLighthouse();
  const { id } = findAbstraction({ abstractionsFile }, "Lamp room");

  // when
  const { innerAbstractions } = listAbstractionFields(abstractionsFile, id);

  // then
  assert.deepEqual(innerAbstractions.map(inner => inner.name), ["Lens", "Fog horn"]);
});

for (const [condition, lines, expectedNames] of [
  ["only another section sets it apart", [...LIGHTHOUSE_LINES, "", "The `night keeper` sleeps by day."], ["Lens", "Fog horn"]],
  ["only a marked word of its own section sets it apart", addLineToTheLampRoom("The `night keeper` has a key."), ["Lens", "Fog horn"]],
  ["an item of its own section starts with it", [...LIGHTHOUSE_LINES.slice(0, 9), "- **night keeper**: has a key", ...LIGHTHOUSE_LINES.slice(9)], ["night keeper", "Lens", "Fog horn"]],
]) {
  test(`should show UP/detailsAmongParts ${expectedNames.length} names of a heading when a sentence names a thing and ${condition}`, () => {
    // given
    const { abstractionsFile } = readTheLighthouse(lines);
    const { id } = findAbstraction({ abstractionsFile }, "Lamp room");

    // when
    const { innerAbstractions } = listAbstractionFields(abstractionsFile, id);

    // then
    assert.deepEqual(innerAbstractions.map(inner => inner.name).sort(), [...expectedNames].sort());
  });
}

test("should still ask PF/misleadingName about a name that only another section sets apart", () => {
  // given
  const lighthouse = readTheLighthouse([...LIGHTHOUSE_LINES, "", "The `night keeper` sleeps by day."]);

  // when
  const reason = findReason(lighthouse, "PF/misleadingName", "night keeper");

  // then
  assert.equal(findAbstraction(lighthouse, "night keeper").mention, "not as a part");
  assert.equal(reason, undefined);
});

test("should still ask IM/decisionInSeveralPlaces about the decision of a sentence", () => {
  // given
  const lines = [...LIGHTHOUSE_LINES, "", LAMP_RULE.replace("dawn", "noon")];
  const secondRule = lines.at(-1);

  // when
  const { abstractionsFile } = readTheMuseum(lines, { ruleTexts: [LAMP_RULE, secondRule] });

  // then
  const { pairs } = matchChecksToAbstractions(abstractionsFile, SHIPPED_CHECKS, NO_NARROWINGS);
  assert.deepEqual(pairs.filter(pair => pair.check.id === "IM/decisionInSeveralPlaces").map(pair => pair.fields.decision), [LAMP_RULE, secondRule]);
});

test("should ask UP/detailsAmongParts nothing about the title of a document that the scripts read", () => {
  // given
  const lighthouse = readTheLighthouse();

  // when
  const reason = findReason(lighthouse, "UP/detailsAmongParts", "Lighthouse plan");

  // then
  assert.equal(reason, NotCheckedCause.LISTED_BY_A_TEMPLATE);
});

test("should ask UP/detailsAmongParts about the root and every name when the abstractions file carries no mark", () => {
  // given
  const abstractionsFile = createAbstractionsFile(createPartyFile().abstractions);

  // when
  const { pairs } = matchChecksToAbstractions(abstractionsFile, SHIPPED_CHECKS, NO_NARROWINGS);

  // then
  assert.deepEqual(pairs.filter(pair => pair.check.id === "UP/detailsAmongParts").map(pair => pair.target.ids[0]), [PARTY_ORDER_ID]);
});

test("should mark a heading as a name that must be opened and names the subject, and neither an item nor a rule, when a document is read", () => {
  // given
  const names = ["Lamp room", "Lens", LAMP_RULE];

  // when
  const lighthouse = readTheLighthouse();

  // then
  const marks = names.map(name => findAbstraction(lighthouse, name)).map(({ body, naming }) => [body?.availability, naming?.namesTheSubject]);
  assert.deepEqual(marks, [["must be opened", true], [undefined, undefined], [undefined, undefined]]);
});

test("should say in 1 line of found.md how many names no check judges", () => {
  // given
  const lines = LIGHTHOUSE_LINES;

  // when
  const { found } = readTheLighthouse(lines);

  // then
  assert.equal(found.split("\n")[1], "NOT JUDGED: 2 names that only a sentence mentions. What such a name decides or changes still counts.");
});
