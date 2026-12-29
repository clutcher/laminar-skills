import test, { after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { removeScratchRepositories, scripts } from "./scratch-change.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { checkTheLinesOfAFinding } from "./lines-of-a-finding.mjs";

const { readCheckRules } = await import(path.join(scripts, "checks/CheckText.mjs"));
const { SLICE } = await import(path.join(scripts, "enrichments/declarations/Slice.mjs"));
const { INNER_ABSTRACTIONS_JUDGE_TYPE_BY_SCALE_MAP } = await import(path.join(scripts, "checks/JudgeType.mjs"));

after(removeScratchRepositories);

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

const planTheReview = change => planTheReviewOfAChange(BASE, change);

const readSlice = ({ text }) => /^Slice:\n([\s\S]*)$/m.exec(text)[1];

const planTheCallOnTheLabels = () => {
  const review = planTheReview(CHANGE);
  return { review, call: review.findJudgeCall(INNER_MODULE_JUDGE, LABELS) };
};

const createImportLineOf = file => ({ role: "section", name: "crossModuleReferences", items: [
  { role: "line", place: { source: file, fromLine: LINE_THE_SLICE_SHOWS, toLine: LINE_THE_SLICE_SHOWS }, text: "import com.example.parcel.booking.CarrierBooking;" },
] });

// The same call where the slice also shows a line of a listed file, in a run that holds no other slice.
const showAnImportLineOf = ({ review, call }, file) => {
  const items = [...review.enrichments.findEnrichment(SLICE, call.target).items.convertToJson(), createImportLineOf(file)];
  const slice = SLICE.createEnrichment(items, call.target);
  const enrichments = review.enrichments.createFileWithTheChanged(enrichment => (enrichment.name === SLICE.name ? undefined : enrichment));
  enrichments.addEnrichment(slice);
  return { review: { given: { ...review.given, enrichments } }, call };
};

const checkTheEvidence = (asked, evidence) => checkTheLinesOfAFinding({ ...asked, finding: { evidence: [evidence] } });

test("should give each folder and each class with the unnamed part failure a second call that answers only that check when the change is prepared", () => {
  // when
  const review = planTheReview(CHANGE);

  // then
  const listChecks = (judgeType, filePath) => review.judgeCalls.find(call => call.judgeType === judgeType && call.path === filePath).checkIds;
  assert.deepEqual(listChecks(MODULE_JUDGE, LABELS), ["S2", "S5"]);
  assert.deepEqual(listChecks(INNER_MODULE_JUDGE, LABELS), ["S5"]);
  assert.deepEqual(listChecks(INNER_CLASS_JUDGE, LABEL_PRINTER), ["S5"]);
});

test("should show both judges of 1 abstraction the same slice when the change is prepared", () => {
  // when
  const review = planTheReview(CHANGE);

  // then
  const findCall = (judgeType, filePath) => review.judgeCalls.find(call => call.judgeType === judgeType && call.path === filePath);
  assert.equal(readSlice(findCall(INNER_MODULE_JUDGE, LABELS)), readSlice(findCall(MODULE_JUDGE, LABELS)));
  assert.equal(readSlice(findCall(INNER_CLASS_JUDGE, LABEL_PRINTER)), readSlice(findCall(CLASS_JUDGE, LABEL_PRINTER)));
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
  // when
  const checked = checkTheEvidence(showAnImportLineOf(planTheCallOnTheLabels(), LABEL_PRINTER), { file: "com/example/parcel/labels/LabelPrinter.java" });

  // then
  assert.equal(checked.isDropped, false);
  assert.equal(checked.finding.citedLines[0].file, LABEL_PRINTER);
});

test("should drop a finding when it names a line the slice does not show of a listed file whose import line it shows", () => {
  // when
  const checked = checkTheEvidence(showAnImportLineOf(planTheCallOnTheLabels(), LABEL_PRINTER), { file: LABEL_PRINTER, lines: [LINE_THE_SLICE_DOES_NOT_SHOW] });

  // then
  assert.equal(checked.isDropped, true);
});

test("should confirm a subfolder named with a closing slash when the slice lists it", () => {
  // when
  const checked = checkTheEvidence(planTheCallOnTheLabels(), { file: "com/example/parcel/labels/rolls/" });

  // then
  assert.equal(checked.isDropped, false);
});
