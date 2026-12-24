import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { removeScratchRepositories, scratchChange, scripts, WalkedExtract } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));
const { MAX_KEY_CLASSES_PER_FILE } = await import(path.join(scripts, "code/inputs/change/KeyTreeChange.mjs"));
const { buildReaderReport } = await import(path.join(scripts, "review/render/reports/ReaderReport.mjs"));

const runFolders = [];

test.after(() => {
  removeScratchRepositories();
  for (const folder of runFolders) fs.rmSync(folder, { recursive: true, force: true });
});

const LENDING_SETTINGS = "lending/src/main/resources/application.yml";
const CATALOGUE_SETTINGS = "catalogue/src/main/resources/application.properties";
const LOAN_DESK = "lending/src/main/java/com/example/lending/LoanDesk.java";

const LIBRARY_BASE = {
  "lending/build.gradle": ["plugins { id 'java' }"],
  "catalogue/build.gradle": ["plugins { id 'java' }"],
  [LOAN_DESK]: ["package com.example.lending;", "", "public class LoanDesk {", "    public int maxRenewals() {", "        return 2;", "    }", "}"],
  [LENDING_SETTINGS]: [
    "spring:",
    "  application:",
    "    name: lending-desk",
    "lending:",
    "  renewals:",
    "    max-renewals: 2",
    "    grace-days: 1",
  ],
  [CATALOGUE_SETTINGS]: ["spring.application.name=catalogue"],
};

const MIXED_REMINDER_SETTINGS = [
  "spring:",
  "  application:",
  "    name: lending-desk",
  "lending:",
  "  renewals:",
  "    max-renewals: 2",
  "    grace-days: 1",
  "  reminders:",
  "    days-before-due: 3",
  "    email-template: renewal-reminder",
  "    pool-size: 4",
  "    queue-capacity: 50",
  "    execution:",
  "      thread-name-prefix: reminder-",
  "      batch-size: 200",
];

const GROUPED_REINDEXING_SETTINGS = [
  "spring.application.name=catalogue",
  "catalogue.reindexing.batch-size=200",
  "catalogue.reindexing.execution.pool-size=4",
  "catalogue.reindexing.execution.queue-capacity=50",
  "catalogue.reindexing.execution.thread-name-prefix=reindexing-",
];

const reviewOf = change => {
  const { repository } = scratchChange(LIBRARY_BASE, change);
  const runFolder = createTemporaryFolder("laminar-key-trees-run-");
  runFolders.push(runFolder);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const extracted = step.writeTo(runFolder, step.run());
  const prepared = new PrepareStep(extracted).run();
  prepared.writeTo(runFolder);
  return { step, prepared };
};

const keyAbstractionsOf = (review, filePath) => review.step.tree.listEveryAbstraction()
  .filter(abstraction => abstraction.path === filePath)
  .map(abstraction => `${abstraction.scale} ${abstraction.displayName} · ${abstraction.changeKind}`);

const codeUnderReviewNamed = (review, displayName) => review.prepared.codeUnderReview.filter(codeUnderReview => codeUnderReview.displayName === displayName);

const sectionOf = (codeUnderReview, name) => (codeUnderReview.slice.sections.find(section => section.section === name) || { lines: [] }).lines;

const keysOf = (filePath, lines) => findDriver(filePath).readKeyTree(lines).listKeys()
  .map(key => `${key.path} · ${key.line} · ${key.holdsChildren ? "children" : `value ${key.value}`}`);

test("should read nested maps, dotted keys, flow maps, lists of maps and every document of a YAML file into 1 tree of dotted key paths", () => {
  // given
  const settings = [
    "lending:",
    "  reminders:",
    "    days-before-due: 3   # counted in calendar days",
    "    channels: [email, sms]",
    "  fines.daily-rate: 0.25",
    "  branches:",
    "    - code: north",
    "      opening-hour: 9",
    "    - {code: south, opening-hour: 10}",
    "  notice: |",
    "    returns: closed on holidays",
    "---",
    "catalogue:",
    "  search: {page-size: 20, ranking: {boost-new: true}}",
  ];

  // when
  const keys = keysOf("lending/application.yml", settings);

  // then
  assert.deepEqual(keys, [
    "lending · 1 · children",
    "lending.reminders · 2 · children",
    "lending.reminders.days-before-due · 3 · value 3",
    "lending.reminders.channels · 4 · value [email, sms]",
    "lending.fines · 5 · children",
    "lending.fines.daily-rate · 5 · value 0.25",
    "lending.branches · 6 · children",
    "lending.branches[0] · 7 · children",
    "lending.branches[0].code · 7 · value north",
    "lending.branches[0].opening-hour · 8 · value 9",
    "lending.branches[1] · 9 · children",
    "lending.branches[1].code · 9 · value south",
    "lending.branches[1].opening-hour · 9 · value 10",
    "lending.notice · 10 · value ",
    "catalogue · 13 · children",
    "catalogue.search · 14 · children",
    "catalogue.search.page-size · 14 · value 20",
    "catalogue.search.ranking · 14 · children",
    "catalogue.search.ranking.boost-new · 14 · value true",
  ]);
});

test("should read the dotted keys of a properties file with either separator and a continued value into the same tree a YAML file gives", () => {
  // given
  const settings = [
    "# reminder settings",
    "lending.reminders.days-before-due=3",
    "lending.reminders.email-subject : Your loan is due \\",
    "    in three days",
    "! branch list",
    "lending.branches[0].code north",
  ];

  // when
  const keys = keysOf("lending/application.properties", settings);

  // then
  assert.deepEqual(keys, [
    "lending · 2 · children",
    "lending.reminders · 2 · children",
    "lending.reminders.days-before-due · 2 · value 3",
    "lending.reminders.email-subject · 3 · value Your loan is due",
    "lending.branches · 6 · children",
    "lending.branches[0] · 6 · children",
    "lending.branches[0].code · 6 · value north",
  ]);
});

test("should make a key that mixes the settings of an executor with the settings of reminders a class, and its changed leaves 1 named value, while keys the change left alone get no abstraction", () => {
  // given
  const change = { [LENDING_SETTINGS]: MIXED_REMINDER_SETTINGS };

  // when
  const review = reviewOf(change);

  // then
  assert.deepEqual(keyAbstractionsOf(review, LENDING_SETTINGS), [
    "CLASS lending · BOUNDARY_CHANGED",
    "CLASS lending.reminders · CREATED",
    "VARIABLE lending.reminders#days-before-due, email-template, pool-size, queue-capacity · CREATED",
    "CLASS lending.reminders.execution · CREATED",
    "VARIABLE lending.reminders.execution#thread-name-prefix, batch-size · CREATED",
  ]);
});

test("should give the class judge the whole key subtree of the mixed reminder key with the lines of the file", () => {
  // given
  const change = { [LENDING_SETTINGS]: MIXED_REMINDER_SETTINGS };

  // when
  const [classCodeUnderReview] = codeUnderReviewNamed(reviewOf(change), "lending.reminders");

  // then
  assert.equal(classCodeUnderReview.judgeType, "judge-simplicity-class");
  assert.deepEqual(sectionOf(classCodeUnderReview, "ownLines"), [
    "8:   reminders:",
    "9:     days-before-due: 3",
    "10:     email-template: renewal-reminder",
    "11:     pool-size: 4",
    "12:     queue-capacity: 50",
    "13:     execution:",
    "14:       thread-name-prefix: reminder-",
    "15:       batch-size: 200",
  ]);
});

test("should give the variable judge the batch size beside the executor settings it sits among, with the lines of its parent key", () => {
  // given
  const change = { [LENDING_SETTINGS]: MIXED_REMINDER_SETTINGS };

  // when
  const [variableCodeUnderReview] = codeUnderReviewNamed(reviewOf(change), "lending.reminders.execution#thread-name-prefix, batch-size");

  // then
  assert.equal(variableCodeUnderReview.judgeType, "judge-simplicity-variable");
  assert.deepEqual(sectionOf(variableCodeUnderReview, "ownLines"), ["14:       thread-name-prefix: reminder-", "15:       batch-size: 200"]);
  assert.deepEqual(sectionOf(variableCodeUnderReview, "typeHeads"), ["13:     execution:"]);
});

test("should read the clean twin grouped by module, then concept, then execution as 3 classes of a properties file", () => {
  // given
  const change = { [CATALOGUE_SETTINGS]: GROUPED_REINDEXING_SETTINGS };

  // when
  const review = reviewOf(change);

  // then
  assert.deepEqual(keyAbstractionsOf(review, CATALOGUE_SETTINGS), [
    "CLASS catalogue · CREATED",
    "CLASS catalogue.reindexing · CREATED",
    "VARIABLE catalogue.reindexing#batch-size · CREATED",
    "CLASS catalogue.reindexing.execution · CREATED",
    "VARIABLE catalogue.reindexing.execution#pool-size, queue-capacity, thread-name-prefix · CREATED",
  ]);
  assert.deepEqual(sectionOf(codeUnderReviewNamed(review, "catalogue.reindexing.execution")[0], "ownLines"), [
    "3: catalogue.reindexing.execution.pool-size=4",
    "4: catalogue.reindexing.execution.queue-capacity=50",
    "5: catalogue.reindexing.execution.thread-name-prefix=reindexing-",
  ]);
});

test("should judge the keys of a configuration file for simplicity only, with no prevention, performance or test plan call", () => {
  // given
  const change = { [LENDING_SETTINGS]: MIXED_REMINDER_SETTINGS, [CATALOGUE_SETTINGS]: GROUPED_REINDEXING_SETTINGS };

  // when
  const review = reviewOf(change);

  // then
  assert.deepEqual([...new Set(review.prepared.codeUnderReview.map(codeUnderReview => codeUnderReview.judgeType))].sort(), ["judge-simplicity-class", "judge-simplicity-class-inner-abstractions", "judge-simplicity-variable"]);
});

test("should keep a renewal limit whose value alone changed out of the judges, because neither its name nor the keys beside it changed", () => {
  // given
  const change = { [LENDING_SETTINGS]: ["spring:", "  application:", "    name: lending-desk", "lending:", "  renewals:", "    max-renewals: 3", "    grace-days: 1"] };

  // when
  const review = reviewOf(change);

  // then
  assert.deepEqual(keyAbstractionsOf(review, LENDING_SETTINGS), [
    "CLASS lending.renewals · INTERNALS_CHANGED",
    "VARIABLE lending.renewals#max-renewals · INTERNALS_CHANGED",
  ]);
  assert.deepEqual(review.prepared.codeUnderReview.map(codeUnderReview => codeUnderReview.displayName), []);
});

test("should judge the renewals key as a changed boundary when the change removes its grace days", () => {
  // given
  const change = { [LENDING_SETTINGS]: ["spring:", "  application:", "    name: lending-desk", "lending:", "  renewals:", "    max-renewals: 2"] };

  // when
  const review = reviewOf(change);

  // then
  assert.deepEqual(keyAbstractionsOf(review, LENDING_SETTINGS), ["CLASS lending.renewals · BOUNDARY_CHANGED"]);
});

test("should give 1 configuration file at most the cap of keys with children and note the keys left out", () => {
  // given
  const branchCount = MAX_KEY_CLASSES_PER_FILE + 3;
  const branches = Array.from({ length: branchCount }, (unused, at) => `catalogue.branches.branch-${at + 1}.opening-hour=9`);
  const change = { [CATALOGUE_SETTINGS]: ["spring.application.name=catalogue", ...branches] };

  // when
  const review = reviewOf(change);
  const classes = keyAbstractionsOf(review, CATALOGUE_SETTINGS).filter(text => text.startsWith("CLASS "));

  // then
  assert.equal(classes.length, MAX_KEY_CLASSES_PER_FILE);
  assert.ok(review.step.step.notParsed.some(note => note.startsWith(`${CATALOGUE_SETTINGS}: `) && note.includes(`at most ${MAX_KEY_CLASSES_PER_FILE}`)));
});

test("should name each changed file no language driver reads", () => {
  // given
  const change = { "catalogue/src/main/resources/genres.csv": ["code,name", "SF,Science fiction"], [CATALOGUE_SETTINGS]: GROUPED_REINDEXING_SETTINGS };

  // when
  const review = reviewOf(change);

  // then
  assert.deepEqual(review.step.step.listFilesWithNoLanguageDriver(), ["catalogue/src/main/resources/genres.csv"]);
});

const NO_FINDINGS = Object.freeze({ items: [], considerations: [] });

const readerReportWithLeftOutFiles = leftOutFiles => buildReaderReport({
  banner: "**Run**",
  scopeLine: "**Scope** · filtered at the cost check · paths: catalogue/",
  changeSummary: "The change created class `ReindexingSchedule`. It changed no other abstraction, in 1 file.",
  settled: NO_FINDINGS,
  covered: [],
  leftOutFiles,
});

test("should name the files no language driver reads on 1 line after the scope line of the reader report", () => {
  // given
  const leftOutFiles = [
    { path: "catalogue/build.gradle", reason: "build file" },
    { path: "catalogue/src/main/resources/genres.csv", reason: "no language driver" },
    { path: "catalogue/libs/isbn-lookup.jar", reason: "no language driver" },
  ];

  // when
  const lines = readerReportWithLeftOutFiles(leftOutFiles).split("\n\n");

  // then
  assert.equal(lines[1], "**Scope** · filtered at the cost check · paths: catalogue/");
  assert.equal(lines[2], "**Not read** · the review cannot read files of this kind: `catalogue/src/main/resources/genres.csv`, `catalogue/libs/isbn-lookup.jar`");
});

test("should print no line of files it cannot read when every changed file has a language driver or was left out for another reason", () => {
  // given
  const leftOutFiles = [{ path: "catalogue/build.gradle", reason: "build file" }];

  // when
  const report = readerReportWithLeftOutFiles(leftOutFiles);

  // then
  assert.ok(!report.includes("**Not read**"));
});
