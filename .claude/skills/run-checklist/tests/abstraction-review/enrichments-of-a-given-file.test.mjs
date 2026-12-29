import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  ABSTRACTIONS_FILE_STEP_PATH,
  ABSTRACTIONS_SCRIPTS_FOLDER,
  GARDEN_SHOP_FOLDER,
  createPlace,
  createStatedText,
  readGardenShopAbstractionsJson,
  REVIEW_DOCUMENT_SCRIPTS_FOLDER,
} from "./abstractionsFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { runTheReview } from "./commandLineFixture.mjs";

const { readAbstractionsWithTheirCoverage } = await import(ABSTRACTIONS_FILE_STEP_PATH);
const { writeAbstractionsWithTheirCoverage } = await import(path.join(ABSTRACTIONS_SCRIPTS_FOLDER, "../document/abstractions/AbstractionsWithTheirCoverage.mjs"));
const { readAbstractionsWithTheirEnrichments } = await import(path.join(ABSTRACTIONS_SCRIPTS_FOLDER, "../run-files/abstractions/AbstractionsWithTheirEnrichments.mjs"));
const { listAbstractionFields } = await import(path.join(ABSTRACTIONS_SCRIPTS_FOLDER, "../ask/AbstractionFields.mjs"));
const { matchChecksToAbstractions } = await import(path.join(ABSTRACTIONS_SCRIPTS_FOLDER, "../ask/StageCalls.mjs"));
const { EnrichmentDeclaration } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../enrichments/EnrichmentDeclaration.mjs"));
const { AbstractionsCheck } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/AbstractionsCheck.mjs"));
const { createTextsThatCheckARule } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../enrichments/declarations/TextsThatCheckARule.mjs"));
const { EnrichmentsFile } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../enrichments/file/EnrichmentsFile.mjs"));
const { AbstractionsFileStop } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../abstractions/AbstractionsFileStop.mjs"));
const { listTextsThatCheckARule } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../enrichments/declarations/TextsThatCheckARule.mjs"));
const { listPairsThatArePossiblyTheSame } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../enrichments/declarations/PossiblyTheSame.mjs"));

const SENDS_THE_EVENT = createStatedText("the Order Service sends this event when the payment of an order is captured", createPlace(68, 68, "Events"));

const createTextItem = ({ text, place }) => ({ role: "text", place, text });

const createChecks = statedTexts => ({ name: "textsThatCheckARule", items: statedTexts.map(createTextItem) });

const createPairs = ids => ({ name: "possiblyTheSame", items: [{ role: "pair", items: [...ids.map(recordId => ({ role: "member", recordId })), { role: "reason", value: "the plural of 1 word" }] }] });

function writeGivenFiles(enrichments) {
  const folder = createTemporaryFolder("given-enrichments-");
  const abstractionsPath = path.join(folder, "abstractions.json");
  const abstractionsFile = readGardenShopAbstractionsJson();
  fs.writeFileSync(abstractionsPath, JSON.stringify({ ...abstractionsFile, sourceRoot: GARDEN_SHOP_FOLDER }));
  if (enrichments !== undefined) fs.writeFileSync(path.join(folder, "enrichments.json"), JSON.stringify({ enrichments }));
  return { folder, abstractionsPath, ids: abstractionsFile.abstractions.map(({ id }) => id) };
}

const readGivenFiles = ({ folder, abstractionsPath }) => readAbstractionsWithTheirCoverage(abstractionsPath, folder);

test("should read the enrichments beside a hand-written file when they stand there", () => {
  // given
  const [firstId, secondId] = writeGivenFiles().ids;
  const givenFiles = writeGivenFiles([createChecks([SENDS_THE_EVENT]), createPairs([firstId, secondId])]);

  // when
  const { enrichments } = readGivenFiles(givenFiles);

  // then
  assert.deepEqual(listTextsThatCheckARule(enrichments), [SENDS_THE_EVENT]);
  assert.deepEqual(listPairsThatArePossiblyTheSame(enrichments).map(({ ids }) => ids), [[firstId, secondId]]);
});

test("should accept the files of a run when they are given back", () => {
  // given
  const givenFiles = writeGivenFiles([createChecks([SENDS_THE_EVENT])]);
  const runFolder = path.join(givenFiles.folder, "run");
  writeAbstractionsWithTheirCoverage(runFolder, readGivenFiles(givenFiles));

  // when
  const read = readAbstractionsWithTheirCoverage(path.join(runFolder, "abstractions.json"), givenFiles.folder);

  // then
  assert.deepEqual(read.enrichments.convertToJson(), readAbstractionsWithTheirEnrichments(runFolder).enrichments.convertToJson());
  assert.deepEqual(listTextsThatCheckARule(read.enrichments), [SENDS_THE_EVENT]);
});

test("should hold no enrichment when no file stands beside the abstractions file", () => {
  // when
  const { enrichments } = readGivenFiles(writeGivenFiles());

  // then
  assert.deepEqual(enrichments.convertToJson().enrichments.filter(({ name }) => name !== "piecesOfTheInternals"), []);
});

for (const [fault, enrichments, namedFault] of [
  ["a text that checks a rule does not stand in its lines", [createChecks([createStatedText("a parcel costs 4 euros", createPlace(68, 68, "Events"))])], "textsThatCheckARule[0] textsThatCheckARule"],
  ["a pair names an id that is no abstraction", [createPairs(["design:/basket", "design:/basket"])], '"design:/basket"'],
  ["a pair holds 1 name", [createPairs(["design:/basket"])], "2 items of the role \"member\""],
  ["a target is no abstraction", [{ name: "textOnTheHeading", target: { ids: ["design:/basket"] }, items: [] }], '"design:/basket"'],
  ["an enrichment about the run holds a target", [{ ...createChecks([SENDS_THE_EVENT]), target: { ids: ["design:/basket"] } }], "takes no target"],
]) {
  test(`should stop and name the fault when ${fault}`, () => {
    // given
    const givenFiles = writeGivenFiles(enrichments);

    // when
    const read = () => readGivenFiles(givenFiles);

    // then
    assert.throws(read, error => error instanceof AbstractionsFileStop && error.message.includes(namedFault));
  });
}

test("should say which enrichments file was read when the command takes a hand-written file", async () => {
  // given
  const { folder, abstractionsPath } = writeGivenFiles([createChecks([SENDS_THE_EVENT])]);

  // when
  const { lines } = await runTheReview(["extract", "--by-failure", "--abstractions", abstractionsPath, "--run", path.join(createTemporaryFolder("run-of-given-"), "run")], folder);

  // then
  assert.ok(lines.includes(`enrichments: read ${fs.realpathSync(path.join(folder, "enrichments.json"))}`), lines.join("\n"));
});

test("should say that no enrichments file stands beside when the command takes a file alone", async () => {
  // given
  const { folder, abstractionsPath } = writeGivenFiles();

  // when
  const { lines } = await runTheReview(["extract", "--by-failure", "--abstractions", abstractionsPath, "--run", path.join(createTemporaryFolder("run-of-given-"), "run")], folder);

  // then
  assert.ok(lines.includes(`enrichments: none stands beside the abstractions file ${abstractionsPath}`), lines.join("\n"));
});

test("should read the enrichments beside the target when the abstractions file is a symbolic link", () => {
  // given
  const givenFiles = writeGivenFiles([createChecks([SENDS_THE_EVENT])]);
  const linkPath = path.join(createTemporaryFolder("link-to-given-"), "abstractions.json");
  fs.symlinkSync(givenFiles.abstractionsPath, linkPath);

  // when
  const { enrichments } = readGivenFiles({ folder: givenFiles.folder, abstractionsPath: linkPath });

  // then
  assert.deepEqual(listTextsThatCheckARule(enrichments), [SENDS_THE_EVENT]);
});

for (const [fault, enrichments, namedPlace] of [
  ["a text does not stand in its lines", [createChecks([SENDS_THE_EVENT, createStatedText("a parcel costs 4 euros", createPlace(68, 68, "Events"))])], "items[1]"],
  ["an item of an item has a role that is not declared", [{ name: "textsThatCheckARule", items: [{ ...createTextItem(SENDS_THE_EVENT), items: [{ role: "colum" }] }] }], "items[0].items[0]"],
  ["a target is no abstraction", [{ name: "textOnTheHeading", target: { ids: ["design:/basket"] }, items: [] }], "may belong to another abstractions file"],
]) {
  test(`should name the enrichments file and the place in it when ${fault}`, () => {
    // given
    const givenFiles = writeGivenFiles(enrichments);
    const enrichmentsPath = fs.realpathSync(path.join(givenFiles.folder, "enrichments.json"));

    // when
    const read = () => readGivenFiles(givenFiles);

    // then
    assert.throws(read, error => error.message.includes(enrichmentsPath) && error.message.includes(namedPlace));
  });
}

test("should keep an enrichment about the run that the check of the quoted words does not know", () => {
  // given
  const carriers = new EnrichmentDeclaration("carriersOfARun", { carrier: { has: ["name"] } }, { targetIdCount: 0 });
  const enrichments = new EnrichmentsFile();
  enrichments.addEnrichment(carriers.createEnrichment([{ role: "carrier", name: "Parcel Post" }]));
  const check = new AbstractionsCheck({ abstractions: [], decisions: [], changes: [], relations: [] }, new Map(), enrichments);

  // when
  const kept = check.createEnrichmentsWithoutTheFailedSpans();

  // then
  assert.deepEqual(kept.convertToJson(), enrichments.convertToJson());
});

for (const [reader, read] of [
  ["the fields of an abstraction", file => listAbstractionFields(file, file.abstractions[0].id)],
  ["the matching of the checks", file => matchChecksToAbstractions(file, [], [], undefined, new Map())],
]) {
  test(`should stop ${reader} when the file comes without its enrichments`, () => {
    // given
    const abstractionsFile = readGardenShopAbstractionsJson();

    // when
    const reading = () => read(abstractionsFile);

    // then
    assert.throws(reading, /comes without its enrichments/);
  });
}

test("should keep a text that checks a rule when the same text fails at another place", () => {
  // given
  const sourceTextByPathMap = new Map([["document.md", ["a parcel costs 4 euros"]]]);
  const stated = createStatedText("a parcel costs 4 euros", createPlace(1));
  const enrichments = new EnrichmentsFile();
  enrichments.addEnrichment(createTextsThatCheckARule([{ ...stated, place: createPlace(2) }, stated]));
  const check = new AbstractionsCheck({ abstractions: [], decisions: [], changes: [], relations: [] }, sourceTextByPathMap, enrichments);

  // when
  const kept = check.createEnrichmentsWithoutTheFailedSpans();

  // then
  assert.deepEqual(listTextsThatCheckARule(kept), [stated]);
});
