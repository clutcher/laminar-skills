import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  ABSTRACTIONS_FILE_STEP_PATH,
  ABSTRACTIONS_SCRIPTS_FOLDER,
  GARDEN_SHOP_FOLDER,
  createAbstraction,
  createAbstractionsFile,
  createChange,
  readGardenShopAbstractionsJson,
  REVIEW_DOCUMENT_SCRIPTS_FOLDER,
} from "./abstractionsFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { readAbstractionsWithTheirCoverage } = await import(ABSTRACTIONS_FILE_STEP_PATH);
const { writeAbstractionsWithTheirCoverage } = await import(path.join(ABSTRACTIONS_SCRIPTS_FOLDER, "../document/abstractions/AbstractionsWithTheirCoverage.mjs"));
const { AbstractionsFileStop } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "../abstractions/AbstractionsFileStop.mjs"));

const createScratchFolder = () => createTemporaryFolder("abstractions-file-step-");

const writeAbstractionsFileOf = (scratchFolder, json) => {
  const abstractionsPath = path.join(scratchFolder, "hand-written.abstractions.json");
  fs.writeFileSync(abstractionsPath, JSON.stringify({ ...json, sourceRoot: GARDEN_SHOP_FOLDER }));
  return abstractionsPath;
};

test("should read a hand-written abstractions file as a source and write the abstractions and the coverage files", () => {
  // given
  const scratchFolder = createScratchFolder();
  const abstractionsPath = writeAbstractionsFileOf(scratchFolder, readGardenShopAbstractionsJson());
  const runFolder = path.join(scratchFolder, "run");

  // when
  const files = writeAbstractionsWithTheirCoverage(runFolder, readAbstractionsWithTheirCoverage(abstractionsPath, scratchFolder));

  // then
  assert.deepEqual(files, ["abstractions.json", "enrichments.json", "coverage.json", "coverage.md"]);
  const written = JSON.parse(fs.readFileSync(path.join(runFolder, "abstractions.json"), "utf8"));
  assert.equal(written.version, 5);
  assert.equal(written.abstractions.length, 12);
  assert.equal(written.relations.length, 1);
  assert.equal(written.sourceRoot, GARDEN_SHOP_FOLDER);
});

test("should mark each heading of a hand-written file as a name that must be opened and names the subject", () => {
  // given
  const scratchFolder = createScratchFolder();
  const abstractionsPath = writeAbstractionsFileOf(scratchFolder, readGardenShopAbstractionsJson());
  const runFolder = path.join(scratchFolder, "run");

  // when
  writeAbstractionsWithTheirCoverage(runFolder, readAbstractionsWithTheirCoverage(abstractionsPath, scratchFolder));

  // then
  const { abstractions } = JSON.parse(fs.readFileSync(path.join(runFolder, "abstractions.json"), "utf8"));
  const headingIds = abstractions.filter(({ id, name, namePlace }) => id.startsWith("document:") && name === namePlace.heading).map(({ id }) => id);
  assert.ok(headingIds.length > 0);
  assert.deepEqual(abstractions.filter(({ body, naming }) => body?.availability === "must be opened" && naming?.namesTheSubject).map(({ id }) => id), headingIds);
});

test("should refuse a hand-written file whose quoted name does not stand in its lines and name the abstraction and the reason", () => {
  // given
  const scratchFolder = createScratchFolder();
  const json = createAbstractionsFile([createAbstraction({ name: "Reserve delivery slots" })]);
  const abstractionsPath = writeAbstractionsFileOf(scratchFolder, json);

  // when
  const readFile = () => readAbstractionsWithTheirCoverage(abstractionsPath, scratchFolder);

  // then
  assert.throws(readFile, error => error instanceof AbstractionsFileStop && error.message.includes("design:/get-delivery-slots") && error.message.includes("Reserve delivery slots"));
});

const writeAbstractionsFileOfAContract = (scratchFolder, endpointName) => {
  const contractLines = ["paths:", "  /slots/{id}/reminders:", "    post:", "      summary: Reminds the customer of the slot"];
  fs.writeFileSync(path.join(scratchFolder, "contract.md"), contractLines.join("\n"));
  const namePlace = { source: "contract.md", heading: "", fromLine: 2, toLine: 3 };
  const abstractionsFile = createAbstractionsFile([createAbstraction({ name: endpointName, namePlace, places: [namePlace] })]);
  const abstractionsPath = path.join(scratchFolder, "contract.abstractions.json");
  fs.writeFileSync(abstractionsPath, JSON.stringify({ ...abstractionsFile, sourceRoot: scratchFolder, sources: [{ path: "contract.md", lineCount: contractLines.length }] }));
  return abstractionsPath;
};

test("should accept the name of an endpoint whose method and path stand on 2 lines of a contract", () => {
  // given
  const scratchFolder = createScratchFolder();
  const abstractionsPath = writeAbstractionsFileOfAContract(scratchFolder, "POST /slots/{id}/reminders");
  const runFolder = path.join(scratchFolder, "run");

  // when
  writeAbstractionsWithTheirCoverage(runFolder, readAbstractionsWithTheirCoverage(abstractionsPath, scratchFolder));

  // then
  const { abstractions } = JSON.parse(fs.readFileSync(path.join(runFolder, "abstractions.json"), "utf8"));
  assert.deepEqual(abstractions.map(({ name }) => name), ["POST /slots/{id}/reminders"]);
});

for (const inventedName of ["DELETE /slots/{id}/reminders", "POST /slots/{id}/invoices"]) {
  test(`should refuse the endpoint ${inventedName} when its lines hold only 1 of its 2 parts`, () => {
    // given
    const scratchFolder = createScratchFolder();
    const abstractionsPath = writeAbstractionsFileOfAContract(scratchFolder, inventedName);

    // when
    const readFile = () => readAbstractionsWithTheirCoverage(abstractionsPath, scratchFolder);

    // then
    assert.throws(readFile, error => error instanceof AbstractionsFileStop && error.message.includes(inventedName));
  });
}

test("should refuse a hand-written file with an unknown scale through the same form check", () => {
  // given
  const scratchFolder = createScratchFolder();
  const json = createAbstractionsFile([createAbstraction({ scale: "endpoint" })]);
  const abstractionsPath = writeAbstractionsFileOf(scratchFolder, json);

  // when
  const readFile = () => readAbstractionsWithTheirCoverage(abstractionsPath, scratchFolder);

  // then
  assert.throws(readFile, error => error instanceof AbstractionsFileStop && error.message.includes('"endpoint"'));
});

test("should refuse a hand-written file whose source is not under its source root", () => {
  // given
  const scratchFolder = createScratchFolder();
  const json = createAbstractionsFile([createAbstraction()]);
  const abstractionsPath = path.join(scratchFolder, "hand-written.abstractions.json");
  fs.writeFileSync(abstractionsPath, JSON.stringify({ ...json, sourceRoot: scratchFolder }));

  // when
  const readFile = () => readAbstractionsWithTheirCoverage(abstractionsPath, scratchFolder);

  // then
  assert.throws(readFile, error => error instanceof AbstractionsFileStop && error.message.includes("document.md"));
});

test("should mark a modified abstraction with no stated internals partial when the file is read as a source", () => {
  // given
  const scratchFolder = createScratchFolder();
  const change = createChange("design:/get-delivery-slots", "modified", { text: "Get delivery slots", place: createAbstraction().namePlace });
  const abstractionsPath = writeAbstractionsFileOf(scratchFolder, createAbstractionsFile([createAbstraction()], [], [change]));
  const runFolder = path.join(scratchFolder, "run");

  // when
  writeAbstractionsWithTheirCoverage(runFolder, readAbstractionsWithTheirCoverage(abstractionsPath, scratchFolder));

  // then
  const written = JSON.parse(fs.readFileSync(path.join(runFolder, "abstractions.json"), "utf8"));
  assert.equal(written.changes[0].isStatedOnlyInPart, true);
});
