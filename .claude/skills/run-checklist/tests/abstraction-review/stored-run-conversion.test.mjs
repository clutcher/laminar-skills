import fs from "node:fs";
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { createAbstraction, createAbstractionsFile, createRelation, readGardenShopAbstractionsJson } from "./abstractionsFixture.mjs";
import { codeRunOfVersion4, documentRunOfVersion4, documentRunWithASentAnswerOfVersion4 } from "./versionFourFixture.mjs";

const scripts = path.resolve(import.meta.dirname, "../../../../../plugins/laminar/skills/review/scripts");

const { convertStoredFile, convertStoredRunFolder, convertToEnrichments, convertToVersion4, convertToVersion5 } = await import(path.resolve(import.meta.dirname, "../../../run-eval/scripts/version-5/convert-stored-run.mjs"));
const { createTextsThatCheckARule } = await import(path.join(scripts, "enrichments/declarations/TextsThatCheckARule.mjs"));
const { createTextOnTheHeading } = await import(path.join(scripts, "enrichments/declarations/TextOnTheHeading.mjs"));
const { createAbstractionsFileFromJson } = await import(path.join(scripts, "enrichments/file/AbstractionsFileReading.mjs"));

for (const [run, abstractionsFile] of [["document run", documentRunOfVersion4], ["code run", codeRunOfVersion4]]) {
  test(`should give the stored file back when a ${run} of version 4 is converted to version 5 and back`, () => {
    // when
    const converted = convertToVersion5(abstractionsFile);
    const enrichments = convertToEnrichments(abstractionsFile);

    // then
    assert.deepEqual(convertToVersion4(converted, enrichments), abstractionsFile);
  });

  test(`should pass the form check of version 5 when a ${run} of version 4 is converted`, () => {
    // when
    const readFile = () => createAbstractionsFileFromJson(convertToVersion5(abstractionsFile));

    // then
    assert.doesNotThrow(readFile);
  });
}

test("should give the scale of each type and no scale for the generic type", () => {
  // when
  const { abstractions } = convertToVersion5(codeRunOfVersion4);

  // then
  assert.deepEqual(abstractions.map(({ scale }) => scale), ["module", "class", "method", undefined]);
});

test("should give each mark of version 4 its part of version 5", () => {
  // when
  const { abstractions } = convertToVersion5(documentRunOfVersion4);

  // then
  assert.deepEqual(abstractions.map(({ naming, mention, body, reviewScope }) => ({ naming, mention, body, reviewScope })), [
    { naming: { namesTheSubject: true }, mention: undefined, body: { availability: "must be opened", hasTheListOfATemplate: true }, reviewScope: undefined },
    { naming: { isGivenByAStandard: true }, mention: "in passing", body: undefined, reviewScope: undefined },
    { naming: undefined, mention: "not as a part", body: undefined, reviewScope: "context only" },
  ]);
});

test("should give each change of version 4 its record beside the abstraction", () => {
  // when
  const { abstractions, changes } = convertToVersion5(documentRunOfVersion4);

  // then
  assert.deepEqual(changes.map(({ abstractionId, kind, statements, isStatedOnlyInPart }) => [abstractionId, kind, statements?.map(({ text }) => text), isStatedOnlyInPart]), [
    ["design:/feeder", "modified", ["changes", "grows"], true],
    ["design:/bowl", "removed", undefined, undefined],
  ]);
  assert.ok(abstractions.every(abstraction => ["change", "changeText", "furtherChangeTexts", "partial"].every(key => !(key in abstraction))));
});

test("should move the type of a field of version 4 to the declared types and leave out an empty list", () => {
  // when
  const { abstractions } = convertToVersion5(documentRunOfVersion4);

  // then
  assert.deepEqual(abstractions.map(({ declaredTypes, limits }) => [declaredTypes?.map(({ text }) => text), limits?.map(({ text }) => text)]), [[undefined, undefined], [["Bowl"], ["1 bowl"]], [undefined, undefined]]);
});

test("should give each sent answer of version 4 as a relation of the kind returns after the other relations, and back", () => {
  // when
  const converted = convertToVersion5(documentRunWithASentAnswerOfVersion4);

  // then
  assert.deepEqual(converted.relations.map(({ kind, statement }) => [kind, statement.text]), [["writes", "The feeder fills the bowl."], ["returns", "full"]]);
  assert.deepEqual(convertToVersion4(converted, convertToEnrichments(documentRunWithASentAnswerOfVersion4)), documentRunWithASentAnswerOfVersion4);
});

test("should leave a file of version 5 as it is when it is converted", () => {
  // given
  const abstractionsFile = createAbstractionsFile([createAbstraction()], [createRelation()]);

  // when
  const converted = convertToVersion5(abstractionsFile);

  // then
  assert.equal(converted, abstractionsFile);
  assert.equal(readGardenShopAbstractionsJson().version, converted.version);
});

const withTheFirstAbstraction = changes => ({ ...codeRunOfVersion4, abstractions: [{ ...codeRunOfVersion4.abstractions[0], ...changes }] });

for (const [condition, abstractionsFile, namedValue] of [
  ["an abstraction holds an unknown type", withTheFirstAbstraction({ type: "service-scale" }), "service-scale"],
  ["an abstraction holds a scale with no ending", withTheFirstAbstraction({ type: "module" }), "\"module\""],
  ["an abstraction holds a mark that does not hold", withTheFirstAbstraction({ mustBeOpened: false, innerAbstractionIds: [] }), "\"mustBeOpened\""],
  ["an abstraction holds both marks of its mention", withTheFirstAbstraction({ mentionedInPassing: true, notListedAsAPart: true, innerAbstractionIds: [] }), "2 marks of its mention"],
  ["a relation holds an unknown evidence", {...codeRunOfVersion4, relations: [{ ...codeRunOfVersion4.relations[0], evidence: "guessed" }] }, "guessed"],
]) {
  test(`should stop the conversion and name the value when ${condition}`, () => {
    // when
    const convert = () => convertToVersion5(abstractionsFile);

    // then
    assert.throws(convert, error => error.message.includes(namedValue));
  });
}

const withTheLimitsOfTheFeeder = limits => ({ ...documentRunOfVersion4, abstractions: documentRunOfVersion4.abstractions.map(abstraction => (abstraction.id === "design:/feeder" ? { ...abstraction, limits } : abstraction)) });

test("should keep the order of a limit that stands before the type of a field and give it back", () => {
  // given
  const place = fromLine => ({ source: "kennel.md", heading: "Feeding", fromLine, toLine: fromLine });
  const abstractionsFile = withTheLimitsOfTheFeeder([{ text: "1 bowl", place: place(8) }, { text: "Bowl", place: place(9), isTheTypeOfAField: true }]);

  // when
  const converted = convertToVersion5(abstractionsFile);

  // then
  assert.deepEqual(convertToVersion4(converted, convertToEnrichments(abstractionsFile)), abstractionsFile);
});

test("should give each of the 4 records of a document run of version 4 its enrichment", () => {
  // when
  const { enrichments } = convertToEnrichments(documentRunOfVersion4).convertToJson();

  // then
  assert.deepEqual(enrichments.map(({ name, target }) => [name, target?.ids]), [
    ["textsThatCheckARule", undefined],
    ["possiblyTheSame", undefined],
    ["textOnTheHeading", ["document:/"]],
    ["piecesOfTheInternals", ["document:/"]],
  ]);
});

test("should give no enrichment for the empty lists of a code run, which looked for nothing", () => {
  // when
  const { enrichments } = convertToEnrichments(codeRunOfVersion4).convertToJson();

  // then
  assert.deepEqual(enrichments, []);
});

test("should stop the conversion when an inner part holds a value that no enrichment keeps", () => {
  // given
  const abstractionsFile = { ...documentRunOfVersion4, abstractions: [{ ...documentRunOfVersion4.abstractions[0], innerParts: [{ text: "a", columnName: "b", place: createAbstraction().namePlace }] }] };

  // when
  const convert = () => convertToEnrichments(abstractionsFile);

  // then
  assert.throws(convert, /"innerParts" holds a value that no enrichment keeps/);
});

const convertedRun = convertToVersion5(documentRunOfVersion4);

const withTheFirstConverted = fields => ({ ...convertedRun, abstractions: convertedRun.abstractions.map((abstraction, index) => (index === 0 ? { ...abstraction, ...fields } : abstraction)) });

const withTheFirstChange = fields => ({ ...convertedRun, changes: convertedRun.changes.map((change, index) => (index === 0 ? { ...change, ...fields } : change)) });

for (const [field, abstractionsFile] of [
  ["body.stepCount", withTheFirstConverted({ body: { stepCount: 2 } })],
  ["body.availability", withTheFirstConverted({ body: { availability: "not given" } })],
  ["naming.namesTheSubject", withTheFirstConverted({ naming: { namesTheSubject: false } })],
  ["naming.leftOutOuterTypeName", withTheFirstConverted({ naming: { leftOutOuterTypeName: "Kennel" } })],
  ["shownName", withTheFirstConverted({ shownName: "Kennel.run" })],
  ["applicationRole", withTheFirstConverted({ applicationRole: { boundaryRank: "in code" } })],
  ["kindByItsLines", withTheFirstChange({ kindByItsLines: "renamed" })],
  ["kind", withTheFirstChange({ kind: "renamed" })],
]) {
  test(`should stop the way back and name the field when version 4 cannot keep "${field}"`, () => {
    // when
    const convert = () => convertToVersion4(abstractionsFile, convertToEnrichments(documentRunOfVersion4));

    // then
    assert.throws(convert, error => error.message.includes(`"${field}"`));
  });
}

const withoutTheEnrichment = (enrichments, leftOutName) => enrichments.createFileWithTheChanged(enrichment => (enrichment.name === leftOutName ? undefined : enrichment));

for (const name of ["textsThatCheckARule", "possiblyTheSame"]) {
  test(`should stop the way back when "${name}" was not looked for on a document run`, () => {
    // when
    const convert = () => convertToVersion4(convertedRun, withoutTheEnrichment(convertToEnrichments(documentRunOfVersion4), name));

    // then
    assert.throws(convert, error => error.message.includes(name) && error.message.includes("not looked for"));
  });
}

test("should stop the way back when a code run holds an enrichment that found nothing", () => {
  // given
  const enrichments = convertToEnrichments(codeRunOfVersion4);
  enrichments.addEnrichment(createTextsThatCheckARule([]));

  // when
  const convert = () => convertToVersion4(convertToVersion5(codeRunOfVersion4), enrichments);

  // then
  assert.throws(convert, /textsThatCheckARule/);
});

test("should stop the way back when an enrichment is about an unknown abstraction", () => {
  // given
  const enrichments = convertToEnrichments(documentRunOfVersion4);
  enrichments.addEnrichment(createTextOnTheHeading("document:/basket", []));

  // when
  const convert = () => convertToVersion4(convertedRun, enrichments);

  // then
  assert.throws(convert, /document:\/basket/);
});

for (const [key, storedFile] of [
  ["checkingTexts", { ...convertedRun, checkingTexts: [] }],
  ["possiblePairs", { ...convertedRun, possiblePairs: [] }],
  ["innerParts", withTheFirstConverted({ innerParts: [] })],
]) {
  test(`should stop and name the form when a file of version 5 still holds "${key}"`, () => {
    // when
    const convert = () => convertStoredFile(storedFile);

    // then
    assert.throws(convert, error => error.message.includes("the form before the enrichments") && error.message.includes(`"${key}"`));
  });
}
