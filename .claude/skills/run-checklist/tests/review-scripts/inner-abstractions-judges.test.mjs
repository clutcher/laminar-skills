import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createTemporaryFolder } from "./temporary-folders.mjs";
import { WalkedExtract, removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { SliceLines } = await import(path.join(scripts, "review/merge/lines/SliceLines.mjs"));
const { CodeUnderReviewPlaces } = await import(path.join(scripts, "review/merge/abstractions/CodeUnderReviewPlaces.mjs"));
const { checkLines } = await import(path.join(scripts, "review/merge/lines/LineCheck.mjs"));
const { readCheckRules } = await import(path.join(scripts, "checks/CheckText.mjs"));
const { INNER_ABSTRACTIONS_JUDGE_TYPE_BY_SCALE_MAP } = await import(path.join(scripts, "checks/JudgeType.mjs"));

const runFolders = [];

after(() => {
  removeScratchRepositories();
  for (const folder of runFolders) fs.rmSync(folder, { recursive: true, force: true });
});

const MODULE_JUDGE = "judge-simplicity-module";
const CLASS_JUDGE = "judge-simplicity-class";
const INNER_MODULE_JUDGE = INNER_ABSTRACTIONS_JUDGE_TYPE_BY_SCALE_MAP.MODULE;
const INNER_CLASS_JUDGE = INNER_ABSTRACTIONS_JUDGE_TYPE_BY_SCALE_MAP.CLASS;

const SOURCE_ROOT = "parcel-desk/src/main/java";
const LABELS = `${SOURCE_ROOT}/com/example/parcel/labels`;
const LABEL_PRINTER = `${LABELS}/LabelPrinter.java`;
const LINE_THE_SLICE_SHOWS = 3;
const LINE_THE_SLICE_DOES_NOT_SHOW = 400;

const javaClass = (packageName, name) => [`package ${packageName};`, "", `public class ${name} {`, "  public int count() {", "    return 3;", "  }", "}"];

const BASE = {
  "parcel-desk/pom.xml": ["<project><artifactId>parcel-desk</artifactId></project>"],
  [`${SOURCE_ROOT}/com/example/parcel/booking/CarrierBooking.java`]: javaClass("com.example.parcel.booking", "CarrierBooking"),
};

const CHANGE = {
  [LABEL_PRINTER]: javaClass("com.example.parcel.labels", "LabelPrinter"),
  [`${LABELS}/rolls/LabelRoll.java`]: javaClass("com.example.parcel.labels.rolls", "LabelRoll"),
};

const prepareTheChange = () => {
  const runFolder = createTemporaryFolder("laminar-inner-abstractions-run-");
  runFolders.push(runFolder);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(scratchChange(BASE, CHANGE).repository, "main...change", [], []));
  new PrepareStep(step.writeTo(runFolder, step.run())).run().writeTo(runFolder);
  return { runFolder, prepared: JSON.parse(fs.readFileSync(path.join(runFolder, "prepare.json"), "utf8")) };
};

const findCall = (run, judgeType, filePath) => run.prepared.codeUnderReview.find(call => call.judgeType === judgeType && call.path === filePath);

const readSlice = (run, call) => /^Slice:\n([\s\S]*)$/m.exec(fs.readFileSync(path.join(run.runFolder, "code-under-review", `${call.id}-${call.judgeType}.md`), "utf8"))[1];

const showAnImportLineOf = (run, file) => {
  const call = findCall(run, INNER_MODULE_JUDGE, LABELS);
  call.slice.sections.push({ section: "crossModuleReferences", lines: [`${file}:${LINE_THE_SLICE_SHOWS}: import com.example.parcel.booking.CarrierBooking;`] });
  return call;
};

const checkTheEvidence = (run, call, evidence) => checkLines({ codeUnderReviewId: call.id, evidence: [evidence] }, new SliceLines(run.runFolder, run.prepared), new CodeUnderReviewPlaces(run.runFolder, run.prepared.codeUnderReview));

test("should give each folder and each class with the unnamed part failure a second call that answers only that check when the change is prepared", () => {
  // when
  const run = prepareTheChange();

  // then
  const listChecks = (judgeType, filePath) => findCall(run, judgeType, filePath).checks.map(check => check.id);
  assert.deepEqual(listChecks(MODULE_JUDGE, LABELS), ["S2", "S5"]);
  assert.deepEqual(listChecks(INNER_MODULE_JUDGE, LABELS), ["S5"]);
  assert.deepEqual(listChecks(INNER_CLASS_JUDGE, LABEL_PRINTER), ["S5"]);
});

test("should show both judges of 1 abstraction the same slice when the change is prepared", () => {
  // when
  const run = prepareTheChange();

  // then
  assert.equal(readSlice(run, findCall(run, INNER_MODULE_JUDGE, LABELS)), readSlice(run, findCall(run, MODULE_JUDGE, LABELS)));
  assert.equal(readSlice(run, findCall(run, INNER_CLASS_JUDGE, LABEL_PRINTER)), readSlice(run, findCall(run, CLASS_JUDGE, LABEL_PRINTER)));
});

test("should give the refuter the rules of each inner abstractions judge when a finding of the unnamed part failure is checked", () => {
  for (const judgeType of [INNER_MODULE_JUDGE, INNER_CLASS_JUDGE]) {
    // when
    const rules = readCheckRules(judgeType, ["S5"]);

    // then
    assert.match(rules, /nothing is a detail of one of those parts/);
    assert.match(rules, /inner abstractions stand where a quoted sentence says operation/);
  }
});

test("should confirm a listed file named with no line when the slice also shows an import line of that file", () => {
  // given
  const run = prepareTheChange();
  const call = showAnImportLineOf(run, LABEL_PRINTER);

  // when
  const checked = checkTheEvidence(run, call, { file: "com/example/parcel/labels/LabelPrinter.java" });

  // then
  assert.equal(checked.dropped, false);
  assert.equal(checked.confirmedLines[0].file, LABEL_PRINTER);
});

test("should drop a finding when it names a line the slice does not show of a listed file whose import line it shows", () => {
  // given
  const run = prepareTheChange();
  const call = showAnImportLineOf(run, LABEL_PRINTER);

  // when
  const checked = checkTheEvidence(run, call, { file: LABEL_PRINTER, lines: [LINE_THE_SLICE_DOES_NOT_SHOW] });

  // then
  assert.equal(checked.dropped, true);
});

test("should confirm a subfolder named with a closing slash when the slice lists it", () => {
  // given
  const run = prepareTheChange();
  const call = findCall(run, INNER_MODULE_JUDGE, LABELS);

  // when
  const checked = checkTheEvidence(run, call, { file: "com/example/parcel/labels/rolls/" });

  // then
  assert.equal(checked.dropped, false);
});
