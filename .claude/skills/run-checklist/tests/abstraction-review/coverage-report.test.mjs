import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import {
  SAMPLE_LINES,
  SAMPLE_SOURCE,
  createAbstractionsOfTheReadings,
  createReading,
  createReadingAbstraction,
  createStatedText,
  createStatedTextOfTheLine,
} from "./documentExtractFixture.mjs";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const { CodeRunCoverageReport, CoverageReport, CoverageStatus } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/CoverageReport.mjs"));

const createSampleCoverage = readings => createAbstractionsOfTheReadings(SAMPLE_LINES, readings).coverage;

const createStatusesByPartIdMap = coverage => new Map(coverage.listCoverageEntries().map(entry => [entry.part.partId, entry.status]));

const createPart = (partId, form, fromLine, toLine = fromLine) => ({ partId, form, place: { source: SAMPLE_SOURCE, heading: "Services", fromLine, toLine } });

const createKeptAbstraction = (id, fromLine, toLine = fromLine) => ({
  id,
  name: id,
  namePlace: { source: SAMPLE_SOURCE, heading: "Services", fromLine, toLine: fromLine },
  limits: [],
  places: [{ source: SAMPLE_SOURCE, heading: "Services", fromLine, toLine }],
});

test("should mark a stated part entered only where a kept abstraction cites its lines", () => {
  // given
  const parts = [createPart("design.md:13:table-row", "table row", 13), createPart("design.md:15:list-item", "list item", 15)];
  const coverage = new CoverageReport(parts, [createKeptAbstraction("design:/order-service", 13)], [], []);

  // when
  const entries = coverage.listCoverageEntries();

  // then
  assert.deepEqual(entries.map(entry => [entry.part.partId, entry.status, entry.abstractionIds]), [
    ["design.md:13:table-row", CoverageStatus.ENTERED, ["design:/order-service"]],
    ["design.md:15:list-item", CoverageStatus.READ_AND_NOTHING_FOUND, []],
  ]);
});

test("should not mark the parts below a heading entered when only the heading abstraction stands over them", () => {
  // given
  const parts = [createPart("design.md:9:heading", "heading", 9), createPart("design.md:13:table-row", "table row", 13)];
  const headingAbstraction = { ...createKeptAbstraction("document:/services", 9), internals: createStatedText("| Order Service | orders |", 13) };
  const coverage = new CoverageReport(parts, [headingAbstraction], [], []);

  // when
  const statusesByPartIdMap = createStatusesByPartIdMap(coverage);

  // then
  assert.equal(statusesByPartIdMap.get("design.md:9:heading"), CoverageStatus.ENTERED);
  assert.equal(statusesByPartIdMap.get("design.md:13:table-row"), CoverageStatus.READ_AND_NOTHING_FOUND);
});

test("should cite no part for the document root with no title when it counts the parts entered", () => {
  // given
  const parts = [createPart("design.md:1:paragraph", "paragraph", 1)];
  const root = { ...createKeptAbstraction("document:/", 1), name: "", places: [] };
  const coverage = new CoverageReport(parts, [root], [], []);

  // when
  const statusesByPartIdMap = createStatusesByPartIdMap(coverage);

  // then
  assert.equal(statusesByPartIdMap.get("design.md:1:paragraph"), CoverageStatus.READ_AND_NOTHING_FOUND);
});

test("should list each stated part as entered, read and nothing found or dropped by the quoted-name check when the readings hold abstractions", () => {
  // given
  const reading = createReading([createReadingAbstraction("i1", "Order Service", 13), createReadingAbstraction("i2", "Place ordr", 15)]);

  // when
  const statusesByPartIdMap = createStatusesByPartIdMap(createSampleCoverage([reading]));

  // then
  assert.equal(statusesByPartIdMap.get("design.md:5:heading"), CoverageStatus.ENTERED);
  assert.equal(statusesByPartIdMap.get("design.md:13:table-row"), CoverageStatus.ENTERED);
  assert.equal(statusesByPartIdMap.get("design.md:11:table-row"), CoverageStatus.READ_AND_NOTHING_FOUND);
  assert.equal(statusesByPartIdMap.get("design.md:15:list-item"), CoverageStatus.DROPPED_BY_THE_QUOTED_NAME_CHECK);
  assert.equal(statusesByPartIdMap.get("design.md:17:list-item"), CoverageStatus.READ_AND_NOTHING_FOUND);
});

test("should list the front matter, the comment and the separator row as left out by the script with their reasons", () => {
  // given
  const coverage = createSampleCoverage([]);

  // when
  const entriesLeftOutByTheScript = coverage.listCoverageEntries().filter(entry => entry.status === CoverageStatus.LEFT_OUT_BY_THE_SCRIPT);

  // then
  assert.deepEqual(entriesLeftOutByTheScript.map(entry => [entry.part.form, entry.part.place.fromLine, entry.part.place.toLine]), [
    ["front matter", 1, 3],
    ["comment", 7, 7],
    ["table separator", 12, 12],
  ]);
  assert.ok(entriesLeftOutByTheScript.every(entry => entry.reason !== undefined && entry.reason !== ""));
});

test("should mark a part entered and not dropped when a kept abstraction cites it beside an abstraction that the check dropped", () => {
  // given
  const reading = createReading([createReadingAbstraction("i1", "Order Service", 13), createReadingAbstraction("i2", "Orders Service", 13)]);

  // when
  const statusesByPartIdMap = createStatusesByPartIdMap(createSampleCoverage([reading]));

  // then
  assert.equal(statusesByPartIdMap.get("design.md:13:table-row"), CoverageStatus.ENTERED);
});

const createReadingWithARelationWithNoEnd = (abstractions, fromKey, toKey) =>
  createReading(abstractions, { relations: [{ relation: "calls", fromKey, toKey, text: createStatedTextOfTheLine("The Order Service sends the order closed event", 29) }] });

test("should list every relation dropped for an end with no abstraction in the coverage report", () => {
  // given
  const reading = createReadingWithARelationWithNoEnd([createReadingAbstraction("i1", "order closed event", 29)], "Order Service", "i1");

  // when
  const coverage = createSampleCoverage([reading]);

  // then
  assert.deepEqual(coverage.createCoverageJson().unresolvedRelations.map(unresolved => [unresolved.end, unresolved.name]), [["from", "Order Service"]]);
  assert.match(coverage.formatCoverageMarkdown(), /\| The Order Service sends the order closed event \| Order Service \| no 1 abstraction has this name \|/);
});

test("should count the parts of each status, a status with no part included, when it writes the coverage file", () => {
  // given
  const coverage = createSampleCoverage([]);

  // when
  const coverageJson = coverage.createCoverageJson();

  // then
  assert.equal(coverageJson.version, 3);
  assert.deepEqual(Object.keys(coverageJson.countsByStatus), [
    CoverageStatus.ENTERED,
    CoverageStatus.READ_AND_NOTHING_FOUND,
    CoverageStatus.NOT_READ,
    CoverageStatus.DROPPED_BY_THE_QUOTED_NAME_CHECK,
    CoverageStatus.LEFT_OUT_BY_THE_SCRIPT,
  ]);
  assert.equal(coverageJson.countsByStatus[CoverageStatus.ENTERED], 3);
  assert.equal(coverageJson.countsByStatus[CoverageStatus.LEFT_OUT_BY_THE_SCRIPT], 3);
  assert.equal(coverageJson.countsByStatus[CoverageStatus.READ_AND_NOTHING_FOUND], 8);
});

test("should list the skipped abstractions after the dropped relations when the small questions leave one out", () => {
  // given
  const skippedAbstraction = { path: "src/OrderTest.java", name: "OrderTest", reason: "it is test code" };
  const coverage = new CodeRunCoverageReport([], [], [], [skippedAbstraction]);

  // when
  const coverageJson = coverage.createCoverageJson();
  const markdown = coverage.formatCoverageMarkdown();

  // then
  assert.deepEqual(coverageJson.skippedAbstractions, [skippedAbstraction]);
  assert.ok(markdown.endsWith([
    "## Relations dropped with an end that has no abstraction",
    "",
    "None.",
    "",
    "## Abstractions that the small questions leave out",
    "",
    "| Path | Name | Reason |",
    "|---|---|---|",
    "| src/OrderTest.java | OrderTest | it is test code |",
    "",
  ].join("\n")));
});

test("should write no list of skipped abstractions for a document", () => {
  // given
  const coverage = createSampleCoverage([]);

  // when
  const coverageJson = coverage.createCoverageJson();

  // then
  assert.equal("skippedAbstractions" in coverageJson, false);
  assert.doesNotMatch(coverage.formatCoverageMarkdown(), /that the small questions leave out/);
});

test("should report no absence as a finding when it formats the coverage report", () => {
  // given
  const coverage = createSampleCoverage([]);

  // when
  const markdown = coverage.formatCoverageMarkdown();

  // then
  assert.doesNotMatch(markdown, /finding/i);
  assert.match(markdown, /^# Coverage report$/m);
  assert.match(markdown, /\| design\.md:15:list-item \| list item \| 15-15 \| read, and nothing found \|/);
});

test("should keep the count by status equal to the number of entries when a document holds a dropped relation", () => {
  // given
  const reading = createReadingWithARelationWithNoEnd([createReadingAbstraction("i1", "Order Service", 13)], "i1", "i9");

  // when
  const coverageJson = createSampleCoverage([reading]).createCoverageJson();

  // then
  const total = Object.values(coverageJson.countsByStatus).reduce((sum, count) => sum + count, 0);
  assert.equal(total, coverageJson.entries.length);
  assert.equal(coverageJson.unresolvedRelations.length, 1);
  assert.equal(Object.keys(coverageJson).includes("findings"), false);
});

test("should mark a part not read and list each unread entry when a reader could not read its lines", () => {
  // given
  const parts = [createPart("design.md:13:fenced-block", "fenced block", 13, 17), createPart("design.md:29:picture", "picture", 29)];
  const unread = [
    { fromLine: 29, toLine: 29, form: "picture", reason: "no reader for pictures yet" },
    { form: "java", reason: "calls inside the code are not read as relations" },
    { fromLine: 14, toLine: 15, form: "mermaid", reason: "the reader does not know this line" },
  ];
  const coverage = new CoverageReport(parts, [], [], [], [], unread);

  // when
  const coverageJson = coverage.createCoverageJson();

  // then
  assert.deepEqual(coverageJson.entries.map(entry => [entry.status, entry.reason]), [
    [CoverageStatus.NOT_READ, "the reader does not know this line"],
    [CoverageStatus.NOT_READ, "no reader for pictures yet"],
  ]);
  assert.equal(coverageJson.notRead.length, 3);
  assert.match(coverage.formatCoverageMarkdown(), /## Not read\n\n\| Lines \| Form \| Reason \|/);
});
