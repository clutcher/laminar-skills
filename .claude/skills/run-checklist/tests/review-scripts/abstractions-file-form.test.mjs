import test from "node:test";
import { AbstractionsFile } from "../../../../../plugins/laminar/skills/review/scripts/abstractions/file/AbstractionsFile.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createAbstraction, createAbstractionsFile, createRelation, createStatedText, readGardenShopAbstractionsJson, REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "../abstraction-review/abstractionsFixture.mjs";

const { createAbstractionsFileFromJson } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../enrichments/file/AbstractionsFileReading.mjs"));
const { AbstractionsFileStop } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../abstractions/AbstractionsFileStop.mjs"));

const isStopThatNames = text => error => error instanceof AbstractionsFileStop && error.message.includes(text);

test("should load both roots of ids and the 2 lists of the garden shop abstractions file with no kind, users or siblings field", () => {
  // given
  const json = readGardenShopAbstractionsJson();

  // when
  const abstractionsFile = createAbstractionsFileFromJson(json);

  // then
  const idRoots = new Set(abstractionsFile.abstractions.map(abstraction => abstraction.id.split(":")[0]));
  assert.equal(abstractionsFile.version, 5);
  assert.deepEqual([...idRoots].sort(), ["design", "document"]);
  assert.equal(abstractionsFile.relations.length, 1);
  for (const forbiddenKey of ["kind", "users", "siblings"]) {
    assert.equal(abstractionsFile.abstractions.some(abstraction => forbiddenKey in abstraction), false);
  }
});

test("should keep the abstraction of a stated rule with its decision span under its section of the document tree", () => {
  // given
  const json = readGardenShopAbstractionsJson();

  // when
  const abstractionsFile = createAbstractionsFileFromJson(json);

  // then
  const rules = new AbstractionsFile(abstractionsFile).listAbstractionsAndDecisions().filter(abstraction => abstraction.decision !== undefined);
  assert.equal(rules.length, 1);
  assert.equal(rules[0].enclosingAbstractionId, "document:/invariants-and-decisions/ad-1-each-service-writes-only-its-own-tables");
});

for (const [condition, oldOrWrongField, namedText] of [
  ["an abstraction holds an unknown scale", { scale: "endpoint" }, '"endpoint"'],
  ["an abstraction holds the old field type", { type: "class-scale" }, '"type"'],
  ["an abstraction holds the old field tree", { tree: "design" }, '"tree"'],
]) {
  test(`should refuse the file and name the abstraction when ${condition}`, () => {
    // given
    const json = createAbstractionsFile([createAbstraction(oldOrWrongField)]);

    // when
    const readFile = () => createAbstractionsFileFromJson(json);

    // then
    assert.throws(readFile, error => isStopThatNames(namedText)(error) && error.message.includes("design:/get-delivery-slots"));
  });
}

test("should accept each scale of the closed list and an abstraction with no scale", () => {
  // given
  const scales = [undefined, "variable", "method", "class", "module", "system"];
  const json = createAbstractionsFile(scales.map((scale, index) => createAbstraction({ id: `design:/part-${index}`, ...(scale === undefined ? {} : { scale }) })));

  // when
  const abstractionsFile = createAbstractionsFileFromJson(json);

  // then
  assert.deepEqual(abstractionsFile.abstractions.map(abstraction => abstraction.scale), scales);
});

test("should refuse the file and name the key when an abstraction holds a misspelled key", () => {
  // given
  const json = readGardenShopAbstractionsJson();
  json.abstractions[7].boudary = json.abstractions[7].visiblePart;

  // when
  const readFile = () => createAbstractionsFileFromJson(json);

  // then
  assert.throws(readFile, error => isStopThatNames('"boudary"')(error) && error.message.includes("design:/delivery-service"));
});

test("should refuse the file and name the key when an abstraction holds a stored siblings, users or kind field", () => {
  // given
  const forbiddenKeys = ["siblings", "users", "kind"];

  // when
  const readFiles = forbiddenKeys.map(forbiddenKey => () => createAbstractionsFileFromJson(createAbstractionsFile([createAbstraction({ [forbiddenKey]: [] })])));

  // then
  forbiddenKeys.forEach((forbiddenKey, index) => assert.throws(readFiles[index], isStopThatNames(`"${forbiddenKey}"`)));
});

test("should refuse the file and name the key when a place holds an unknown key", () => {
  // given
  const json = readGardenShopAbstractionsJson();
  json.abstractions[8].namePlace.line = 57;

  // when
  const readFile = () => createAbstractionsFileFromJson(json);

  // then
  assert.throws(readFile, isStopThatNames('"line"'));
});

test("should refuse the file and name the key when the abstractions file itself holds an unknown key", () => {
  // given
  const json = { ...readGardenShopAbstractionsJson(), sourceFolder: "." };

  // when
  const readFile = () => createAbstractionsFileFromJson(json);

  // then
  assert.throws(readFile, isStopThatNames('"sourceFolder"'));
});

test("should refuse the file and name the key when an abstraction lacks a required key", () => {
  // given
  const json = createAbstractionsFile([createAbstraction()]);
  delete json.abstractions[0].places;

  // when
  const readFile = () => createAbstractionsFileFromJson(json);

  // then
  assert.throws(readFile, isStopThatNames('"places"'));
});

test("should refuse the file and name the key when a relation holds an unknown key or lacks one", () => {
  // given
  const abstractions = [createAbstraction({ id: "design:/order-service", name: "Order Service" }), createAbstraction({ id: "design:/order-shipped", name: "Order shipped" })];
  const withUnknownKey = createAbstractionsFile(abstractions, [createRelation({ sibling: "design:/other" })]);
  const withMissingKey = createAbstractionsFile(abstractions, [createRelation()]);
  delete withMissingKey.relations[0].kind;

  // when
  const readUnknown = () => createAbstractionsFileFromJson(withUnknownKey);
  const readMissing = () => createAbstractionsFileFromJson(withMissingKey);

  // then
  assert.throws(readUnknown, isStopThatNames('"sibling"'));
  assert.throws(readMissing, isStopThatNames('"kind"'));
});

test("should refuse the file when a relation holds a kind outside its closed list or an old field", () => {
  // given
  const abstractions = [createAbstraction({ id: "design:/order-service" }), createAbstraction({ id: "design:/order-shipped" })];
  const withUnknownKind = createAbstractionsFile(abstractions, [createRelation({ kind: "flows-to" })]);
  const withOldField = createAbstractionsFile(abstractions, [createRelation({ evidence: "stated" })]);

  // when
  const readUnknownKind = () => createAbstractionsFileFromJson(withUnknownKind);
  const readOldField = () => createAbstractionsFileFromJson(withOldField);

  // then
  assert.throws(readUnknownKind, isStopThatNames('"flows-to"'));
  assert.throws(readOldField, isStopThatNames('"evidence"'));
});

test("should refuse the file when a relation has an end that is no abstraction of the file", () => {
  // given
  const json = createAbstractionsFile([createAbstraction({ id: "design:/order-service" })], [createRelation()]);

  // when
  const readFile = () => createAbstractionsFileFromJson(json);

  // then
  assert.throws(readFile, isStopThatNames("design:/order-shipped"));
});

test("should refuse the file when 2 abstractions hold 1 id", () => {
  // given
  const json = createAbstractionsFile([createAbstraction(), createAbstraction()]);

  // when
  const readFile = () => createAbstractionsFileFromJson(json);

  // then
  assert.throws(readFile, isStopThatNames("design:/get-delivery-slots"));
});

test("should refuse the file and name the id when an enclosing abstraction is no abstraction of the file", () => {
  // given
  const withUnknownEnclosing = createAbstractionsFile([createAbstraction({ enclosingAbstractionId: "design:/delivery-service" })]);

  // when
  const readUnknownEnclosing = () => createAbstractionsFileFromJson(withUnknownEnclosing);

  // then
  assert.throws(readUnknownEnclosing, isStopThatNames('the enclosing abstraction "design:/delivery-service", which is no abstraction of the file'));
});

test("should refuse the file and name the key when an abstraction lists its inner abstractions", () => {
  // given
  const json = createAbstractionsFile([createAbstraction({ innerAbstractionIds: [] })]);

  // when
  const readFile = () => createAbstractionsFileFromJson(json);

  // then
  assert.throws(readFile, isStopThatNames('the unknown key "innerAbstractionIds"'));
});

test("should refuse the file when an abstraction encloses itself through its inner abstractions", () => {
  // given
  const cartId = "design:/cart";
  const basketId = "design:/basket";
  const json = createAbstractionsFile([
    createAbstraction({ id: cartId, enclosingAbstractionId: basketId }),
    createAbstraction({ id: basketId, enclosingAbstractionId: cartId }),
  ]);

  // when
  const readFile = () => createAbstractionsFileFromJson(json);

  // then
  assert.throws(readFile, isStopThatNames('the enclosing abstractions of "design:/cart" form a cycle'));
});

test("should load owns and further statements of the version 5", () => {
  // given
  const statement = createStatedText("Get delivery slots");
  const abstractions = [createAbstraction({ id: "design:/cart", furtherStatements: [statement] }), createAbstraction({ id: "design:/carts" })];
  const json = createAbstractionsFile(abstractions, [createRelation({ kind: "owns", fromId: "design:/cart", toId: "design:/carts" })]);

  // when
  const abstractionsFile = createAbstractionsFileFromJson(json);

  // then
  assert.deepEqual(abstractionsFile.abstractions[0].furtherStatements, [statement]);
});

for (const [key, json, enrichmentName] of [
  ["checkingTexts", { ...createAbstractionsFile([createAbstraction()]), checkingTexts: [] }, "textsThatCheckARule"],
  ["possiblePairs", { ...createAbstractionsFile([createAbstraction()]), possiblePairs: [] }, "possiblyTheSame"],
  ["ownText", createAbstractionsFile([createAbstraction({ ownText: [] })]), "textOnTheHeading"],
  ["innerParts", createAbstractionsFile([createAbstraction({ innerParts: [] })]), "piecesOfTheInternals"],
]) {
  test(`should name the enrichment and its file when the abstractions file still holds "${key}"`, () => {
    // when
    const readFile = () => createAbstractionsFileFromJson(json);

    // then
    assert.throws(readFile, isStopThatNames(`write what "${key}" held as the enrichment "${enrichmentName}" in enrichments.json beside this file`));
  });
}

test("should refuse a file of the version 2 and name the version", () => {
  // given
  const json = { ...createAbstractionsFile([createAbstraction()]), version: 2 };

  // when
  const readFile = () => createAbstractionsFileFromJson(json);

  // then
  assert.throws(readFile, isStopThatNames("the version 2"));
});

test("should refuse the file and name the key when an abstraction holds a retired key", () => {
  // given
  const retiredKeys = ["parentId", "childIds", "boundary", "contents", "onlyInSentences", "setApartElsewhere", "noEntryOfAList"];

  // when
  const readFiles = retiredKeys.map(retiredKey => () => createAbstractionsFileFromJson(createAbstractionsFile([createAbstraction({ [retiredKey]: [] })])));

  // then
  retiredKeys.forEach((retiredKey, index) => assert.throws(readFiles[index], isStopThatNames(`"${retiredKey}"`)));
});

for (const mark of ["mustBeOpened", "namesTheSubject", "mentionedInPassing", "notListedAsAPart", "listedByATemplate", "namedByAStandard"]) {
  test(`should refuse the file and name the key when ${mark} holds a text`, () => {
    // given
    const json = createAbstractionsFile([createAbstraction({ [mark]: "yes" })]);

    // when
    const readFile = () => createAbstractionsFileFromJson(json);

    // then
    assert.throws(readFile, isStopThatNames(`"${mark}"`));
  });
}

for (const mark of ["saysNothingOfTheName", "saysWhenTheStateEnds"]) {
  test(`should refuse the file and name the key when ${mark} of a stated text holds a text`, () => {
    // given
    const json = createAbstractionsFile([createAbstraction({ limits: [{ ...createStatedText("fee INT"), [mark]: "yes" }] })]);

    // when
    const readFile = () => createAbstractionsFileFromJson(json);

    // then
    assert.throws(readFile, isStopThatNames(`"${mark}"`));
  });
}

const createFileOfTheTill = () => createAbstractionsFile([createAbstraction({ name: "Till", decision: createStatedText("The till rounds the price") })]);

const BREAK_BY_KEY_WITH_A_TEXT_MAP = Object.freeze({
  '"sourceRoot"': (json, value) => { json.sourceRoot = value; },
  '"path"': (json, value) => { json.sources[0].path = value; },
  '"id"': (json, value) => { json.abstractions[0].id = value; },
  '"name"': (json, value) => { json.abstractions[0].name = value; },
  '"text"': (json, value) => { json.decisions[0].statements[0].text = value; },
});

for (const [quotedKey, breakTheFile] of Object.entries(BREAK_BY_KEY_WITH_A_TEXT_MAP)) {
  test(`should refuse the file and name the key when ${quotedKey} holds no text`, () => {
    for (const valueThatIsNoText of [5, null, true, [], {}]) {
      // given
      const json = createFileOfTheTill();
      breakTheFile(json, valueThatIsNoText);

      // when
      const readFile = () => createAbstractionsFileFromJson(json);

      // then
      assert.throws(readFile, isStopThatNames(`must hold a text in the key ${quotedKey}`));
    }
  });
}

test("should refuse the file when an abstraction holds an empty id", () => {
  // given
  const json = createAbstractionsFile([createAbstraction({ id: "" })]);

  // when
  const readFile = () => createAbstractionsFileFromJson(json);

  // then
  assert.throws(readFile, isStopThatNames("an empty id"));
});

test("should say what to change in the file when it has the version 4", () => {
  // given
  const json = { ...createAbstractionsFile([createAbstraction()]), version: 4 };

  // when
  const readFile = () => createAbstractionsFileFromJson(json);

  // then
  for (const change of ['"scale" in place of "type"', 'take "tree" out', '"kind" in place of "relation"', 'take "evidence" out']) assert.throws(readFile, isStopThatNames(change));
});

test("should tell the writer of a version 4 file to carry over a false and to order the abstractions", () => {
  // given
  const json = { ...createAbstractionsFile([createAbstraction()]), version: 4 };

  // when
  const readFile = () => createAbstractionsFileFromJson(json);

  // then
  assert.throws(readFile, error => isStopThatNames('write a "false" that a person wrote on purpose as "false"')(error) && error.message.includes("order of the list \"abstractions\""));
});

test("should name no key of version 4 as a key of the file in the abstraction model", () => {
  // given
  const model = fs.readFileSync(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../../abstraction-model.md"), "utf8");

  // when
  const namedOldKeys = ["mentionedInPassing", "notListedAsAPart", "givenAsContext", "listedByATemplate", "namedByAStandard", "changeText", "furtherChangeTexts", "innerAbstractionIds", "returnMessages", "isTheTypeOfAField"]
    .filter(key => model.includes(`\`${key}\``));

  // then
  assert.deepEqual(namedOldKeys, []);
});
