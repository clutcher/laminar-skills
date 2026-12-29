import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER, createReading, createReadingAbstraction } from "./documentExtractFixture.mjs";
import { ASK_SCRIPTS_FOLDER } from "./askFixture.mjs";
import { ABSTRACTIONS_FILE_STEP_PATH, ABSTRACTIONS_SCRIPTS_FOLDER, REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const { DocumentOutline } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/DocumentOutline.mjs"));
const { createDocumentAbstractions } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "DocumentAbstractions.mjs"));
const { createTextGroups, listEverySentenceOfTheGroup } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextGroups.mjs"));
const { listAbstractionFields } = await import(path.join(ASK_SCRIPTS_FOLDER, "AbstractionFields.mjs"));
const { writeAbstractionsWithTheirCoverage } = await import(path.join(ABSTRACTIONS_SCRIPTS_FOLDER, "../document/abstractions/AbstractionsWithTheirCoverage.mjs"));
const { readAbstractionsWithTheirCoverage } = await import(ABSTRACTIONS_FILE_STEP_PATH);

const SKILL_SOURCE = "SKILL.md";

const SKILL_ID = "document:/";

const SKILL_LINES = Object.freeze([
  "---",
  "name: ship-orders",
  "description: Packs paid orders and hands them to the carrier.",
  "---",
  "",
  "# Ship orders",
  "",
  "Ship each paid order on the day it is paid.",
  "",
  "1. Pick the items.",
  "2. Pack the box.",
  "3. Print the label.",
  "4. Hand the box over.",
  "5. Tell the customer.",
  "",
  "## When the carrier is closed",
  "",
  "Keep the box until the carrier opens.",
]);

const STEPS = createReading(["Pick the items", "Pack the box", "Print the label", "Hand the box over", "Tell the customer"]
  .map((name, index) => createReadingAbstraction(`step-${index}`, name, 10 + index, { isARowOrItem: true })));

function writeSource(lines) {
  const folder = createTemporaryFolder("name-in-the-front-matter-");
  fs.writeFileSync(path.join(folder, SKILL_SOURCE), `${lines.join("\n")}\n`);
  return folder;
}

const readOutlineOf = lines => DocumentOutline.readFromMarkdown(path.join(writeSource(lines), SKILL_SOURCE));

function createAbstractionsOfTheDocument(lines, readings = []) {
  const folder = writeSource(lines);
  const outline = DocumentOutline.readFromMarkdown(path.join(folder, SKILL_SOURCE));
  const textGroups = createTextGroups(outline, outline.listStatedParts());
  const outlineJson = outline.createOutlineJson({ textGroups, blockReadings: [] });
  const sentencesOfTheSections = textGroups.flatMap(listEverySentenceOfTheGroup);
  return { folder, ...createDocumentAbstractions(outlineJson, { readings, dropped: [], sentencesOfTheSections }, [...lines]) };
}

const listFields = ({ abstractionsFile, enrichments }, abstractionId) => listAbstractionFields({ ...abstractionsFile, enrichments }, abstractionId);

const createSkillLines = (...linesBelowTheFrontMatter) => [...SKILL_LINES.slice(0, 4), ...linesBelowTheFrontMatter];

const listCoveredLines = coverage => coverage.listCoverageEntries().map(({ part, status }) => `${part.place.fromLine}-${part.place.toLine} ${status}`);

const createLinesOfTheDescription = (...descriptionLines) => ["---", "name: ship-orders", ...descriptionLines, "---", "", "# Ship orders"];

const readDescription = descriptionLines => readOutlineOf(createLinesOfTheDescription(...descriptionLines)).listHeadingAbstractions()[0].visiblePart;

test("should make the outermost abstraction from the name of a skill and leave its title out", () => {
  // when
  const { abstractionsFile, coverage } = createAbstractionsOfTheDocument(SKILL_LINES, [STEPS]);

  // then
  const [skill, ...others] = abstractionsFile.abstractions;
  assert.deepEqual(skill, {
    id: SKILL_ID,
    name: "ship-orders",
    namePlace: { source: SKILL_SOURCE, heading: "", fromLine: 2, toLine: 2 },
    visiblePart: { text: "Packs paid orders and hands them to the carrier.", place: { source: SKILL_SOURCE, heading: "", fromLine: 3, toLine: 3 } },
    internals: { text: SKILL_LINES.slice(7, 14).join("\n"), place: { source: SKILL_SOURCE, heading: "Ship orders", fromLine: 8, toLine: 14 } },
    body: { availability: "must be opened" },
    places: skill.places,
  });
  assert.deepEqual(others.map(({ name, enclosingAbstractionId }) => `${name} in ${enclosingAbstractionId}`), [
    ...STEPS.abstractions.map(step => `${step.name.text} in ${SKILL_ID}`),
    `When the carrier is closed in ${SKILL_ID}`,
  ]);
  const entryOfTheTitle = coverage.listCoverageEntries().find(entry => entry.part.place.fromLine === 6);
  assert.equal(entryOfTheTitle.status, "left out by the script");
  assert.match(entryOfTheTitle.reason, /first heading of a skill/);
});

test("should ask the name of a skill as a promise in the document and in the file of its abstractions", () => {
  // given
  const { folder, abstractionsFile, enrichments, coverage } = createAbstractionsOfTheDocument(SKILL_LINES, [STEPS]);
  const runFolder = path.join(folder, "run");
  writeAbstractionsWithTheirCoverage(runFolder, { abstractionsFile, enrichments, coverage });

  // when
  const givenBack = readAbstractionsWithTheirCoverage(path.join(runFolder, "abstractions.json"), folder);

  // then
  const fieldsOfTheDocument = listAbstractionFields({ ...abstractionsFile, enrichments }, SKILL_ID);
  const fieldsOfTheFile = listAbstractionFields({ ...givenBack.abstractionsFile, enrichments: givenBack.enrichments }, SKILL_ID);
  assert.deepEqual(fieldsOfTheFile, fieldsOfTheDocument);
  assert.equal(fieldsOfTheDocument.namesTheSubject, undefined);
  assert.deepEqual(fieldsOfTheDocument.statements.map(({ place }) => place.fromLine), [3, 8, 10, 11, 12, 13, 14]);
});

test("should give the visible part the value of the description with the place of all its lines", () => {
  const descriptions = [
    { lines: ['description: "Packs paid orders."'], text: "Packs paid orders.", toLine: 3 },
    { lines: ["description: Packs paid orders", "  and hands them over", "  to the carrier. # note"], text: "Packs paid orders and hands them over to the carrier.", toLine: 5 },
    { lines: ["description: >-", "  Packs paid orders", "", "  and hands them over."], text: "Packs paid orders and hands them over.", toLine: 6 },
    { lines: ["description:", "  Packs paid orders."], text: "Packs paid orders.", toLine: 4 },
    { lines: ['description: "Packs \\"paid\\" orders."'], text: 'description: "Packs \\"paid\\" orders."', toLine: 3 },
    { lines: ["description: 'Packs the shop''s orders.'"], text: "description: 'Packs the shop''s orders.'", toLine: 3 },
  ];
  for (const { lines, text, toLine } of descriptions) {
    assert.deepEqual(readDescription(lines), { text, place: { source: SKILL_SOURCE, heading: "", fromLine: 3, toLine } }, lines[0]);
    const { failedSpans } = createAbstractionsOfTheDocument(createLinesOfTheDescription(...lines));
    assert.deepEqual(failedSpans, [], lines[0]);
  }
});

test("should read an agent file as a skill", () => {
  // given
  const lines = ["---", "name: parcel-checker", "description: Checks each parcel.", "tools: Read", "---", "", "You check parcels."];

  // when
  const { abstractionsFile } = createAbstractionsOfTheDocument(lines);

  // then
  const [agent] = abstractionsFile.abstractions;
  assert.equal(agent.name, "parcel-checker");
  assert.equal(agent.naming, undefined);
  assert.equal(agent.visiblePart.text, "Checks each parcel.");
});

test("should read a document as before when its front matter does not give both a name and a description", () => {
  const frontMatters = [
    ["---", "status: draft", "date: 2026-01-01", "---"],
    ["---", "name: ship-orders", "---"],
    ["---", "description: Packs paid orders.", "---"],
    ["---", "name: ship-orders", 'description: ""', "---"],
    ["---", "name: ship-orders", "description:", "---"],
    ["---", "name: ~", "description: Packs paid orders.", "---"],
    ["---", "name:", "  first: ship", "description: Packs paid orders.", "---"],
    ["---", "name: ship-orders", 'description: "Packs paid', "---"],
    ["---", "name: ship-orders", "description: Packs paid orders."],
    ["", "---", "name: ship-orders", "description: Packs paid orders.", "---"],
  ];
  for (const frontMatter of frontMatters) {
    // given
    const lines = [...frontMatter, "", "# Ship orders", "", "Ship each order."];

    // when
    const outline = readOutlineOf(lines);

    // then
    const outlineAsBefore = new DocumentOutline(outline.sourceRoot, outline.source, [...lines]);
    assert.deepEqual(outline.listHeadingAbstractions(), outlineAsBefore.listHeadingAbstractions(), frontMatter.join("|"));
    assert.deepEqual(outline.listStatedParts(), outlineAsBefore.listStatedParts(), frontMatter.join("|"));
  }
});

test("should keep the title of a skill as the outermost name when the document review reads its outline", () => {
  // when
  const outline = new DocumentOutline(".", SKILL_SOURCE, [...SKILL_LINES]);

  // then
  assert.deepEqual(outline.listHeadingAbstractions().map(({ name }) => name), ["Ship orders", "When the carrier is closed"]);
});

test("should give a skill its description and each sentence of its introduction once as statements and as texts inside", () => {
  // given
  const lines = createSkillLines(
    "",
    "# Ship orders",
    "",
    "Ship each paid order on the day it is paid. Never ship an",
    "unpaid order.",
    "",
    "```bash",
    "ship --all",
    "```",
    "",
    "## When the carrier is closed",
    "",
    "Keep the box until the carrier opens.",
  );

  // when
  const fields = listFields(createAbstractionsOfTheDocument(lines), SKILL_ID);

  // then
  const texts = ["Packs paid orders and hands them to the carrier.", "Ship each paid order on the day it is paid.", "Never ship an unpaid order."];
  assert.deepEqual(fields.statements.map(({ text }) => text), texts);
  assert.deepEqual(fields.textsInside.map(({ text }) => text), texts);
});

test("should leave the name of a skill out of the path of a decision", () => {
  // given
  const createThing = (id, name, heading, more) => {
    const namePlace = { source: SKILL_SOURCE, heading, fromLine: 2, toLine: 2 };
    return { id, name, namePlace, places: [namePlace], ...more };
  };
  const skill = createThing(SKILL_ID, "ship-orders", "");
  const courier = createThing("document:/courier", "courier", "Ship orders", { enclosingAbstractionId: SKILL_ID });
  const decision = { text: "The courier decides the route.", place: { source: SKILL_SOURCE, heading: "Ship orders", fromLine: 8, toLine: 8 } };
  const route = createThing("document:/courier/route", "route", "Ship orders", { enclosingAbstractionId: courier.id, decision });
  const carrier = createThing("design:/carrier", "carrier", "Ship orders");
  const abstractionsFile = { sources: [{ path: SKILL_SOURCE, lineCount: 8 }], abstractions: [skill, courier, route, carrier], changes: [], relations: [] };
  const enrichments = createAbstractionsOfTheDocument(SKILL_LINES).enrichments;

  // when
  const fields = listFields({ abstractionsFile, enrichments }, route.id);

  // then
  assert.equal(fields.path, "courier / route");
});

test("should keep the title of a skill as a statement where it says something else than the name", () => {
  // given
  const lines = createSkillLines("", "# Shipping the boxes", "", "Ship each order.");

  // when
  const created = createAbstractionsOfTheDocument(lines);

  // then
  assert.ok(listFields(created, SKILL_ID).statements.some(({ text }) => text === "Shipping the boxes"));
  assert.ok(listCoveredLines(created.coverage).includes("6-6 entered"));
});

test("should read the text between the front matter and the title of a skill as text under no heading", () => {
  // given
  const lines = createSkillLines("", "Read this before you ship.", "", "# Ship orders", "", "Ship each order.");

  // when
  const created = createAbstractionsOfTheDocument(lines);

  // then
  const [{ internals }] = created.abstractionsFile.abstractions;
  assert.equal(internals.place.heading, "");
  assert.deepEqual(listFields(created, SKILL_ID).statements.map(({ text, place }) => `${place.fromLine} "${place.heading}" ${text}`), [
    '3 "" Packs paid orders and hands them to the carrier.',
    '6 "" Read this before you ship.',
    '10 "Ship orders" Ship each order.',
  ]);
});

test("should enter the name and the description of a skill and leave the other lines of its front matter out", () => {
  // given
  const lines = ["---", "name: ship-orders", "description: Packs paid orders.", "tools: Read", "---", "", "Ship each order."];

  // when
  const { coverage } = createAbstractionsOfTheDocument(lines);

  // then
  assert.deepEqual(listCoveredLines(coverage).slice(0, 4), ["1-1 left out by the script", "2-2 entered", "3-3 entered", "4-5 left out by the script"]);
  const [{ reason }] = coverage.listCoverageEntries();
  assert.match(reason, /hold data for tools/);
  assert.doesNotMatch(reason, /does not read it as text/);
});

test("should say in the list of the found things that the outermost thing is a skill or an agent file", () => {
  // when
  const { found } = createAbstractionsOfTheDocument(SKILL_LINES, [STEPS]);

  // then
  assert.match(found, /ship-orders +line 2 +skill or agent file/);
});
