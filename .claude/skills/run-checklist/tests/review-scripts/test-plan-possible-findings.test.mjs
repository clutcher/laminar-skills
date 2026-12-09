import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { MergeStep } = await import(path.join(scripts, "review/merge/MergeStep.mjs"));
const { formatTestPlanText } = await import(path.join(scripts, "review/prepare/relations/TestPlanText.mjs"));

const SOURCE = "parcel-locker/src/main/java/com/example/lockerpost/shipment";
const TEST_SOURCE = "parcel-locker/src/test/java/com/example/lockerpost/shipment";

const CONTROLLER_FILE = `${SOURCE}/web/ShipmentBookingController.java`;
const REPOSITORY_FILE = `${SOURCE}/domain/ShipmentRepository.java`;
const CALCULATOR_FILE = `${SOURCE}/domain/ShipmentPricingCalculator.java`;
const CALCULATOR_TEST_FILE = `${TEST_SOURCE}/domain/ShipmentPricingCalculatorTest.java`;
const CONTROLLER_TEST_FILE = `${TEST_SOURCE}/web/ShipmentBookingControllerTest.java`;

const CONTROLLER_LINES = [
  "20: @PostMapping(\"/shipments\")",
  "21: ResponseEntity<ShipmentBooked> book(@RequestBody ShipmentRequest request) {",
  "22: Shipment shipment = booking.book(request);",
  "23: return ResponseEntity.ok(ShipmentBooked.of(shipment));",
  "24: }",
];

const REPOSITORY_LINES = ["12: Shipment save(Shipment shipment);"];

const CALCULATOR_LINES = [
  "120: public class ShipmentPricingCalculator {",
  "122: int priceOf(Parcel parcel, ServiceLevel level) {",
  "123: int base = parcel.weightGrams() > 2000 ? 900 : 600;",
  "124: if (level == ServiceLevel.EXPRESS) {",
  "125: return base + serviceFeeCentsFor(level);",
  "126: }",
  "127: return parcel.isOversized() ? base + 350 : base;",
  "128: }",
];

const CALCULATOR_TEST_LINES = [
  "15: void shouldChargeTheExpressFeeWhenTheParcelShipsExpress() {",
  "16: Parcel parcel = Parcel.of(1500, false);",
  "17: int price = calculator.priceOf(parcel, ServiceLevel.EXPRESS);",
  "18: assertThat(price).isEqualTo(1090);",
  "19: }",
];

const CONTROLLER_TEST_LINES = [
  "30: void shouldBookALightParcelIntoASmallLockerOpenedByCode() {",
  "31: mockMvc.perform(post(\"/shipments\").content(LIGHT_PARCEL))",
  "32: .andExpect(jsonPath(\"$.lockerSize\").value(\"SMALL\"));",
  "33: }",
];

const PARTIAL_SUBSTITUTE = {
  kind: "PARTIAL_SUBSTITUTE",
  path: CALCULATOR_TEST_FILE,
  line: 31,
  text: "ShipmentPricingCalculator calculator = spy(new ShipmentPricingCalculator(table));",
};

const ASSIGNMENT_FILE = `${SOURCE}/domain/LockerAssignment.java`;

const DECLARATIONS = [
  { path: ASSIGNMENT_FILE, from: 7, to: 40, displayName: "LockerAssignment" },
  { path: ASSIGNMENT_FILE, from: 31, to: 35, displayName: "LockerAssignment#sizeFor" },
  { path: CONTROLLER_FILE, from: 10, to: 40, displayName: "ShipmentBookingController" },
  { path: CONTROLLER_FILE, from: 20, to: 24, displayName: "ShipmentBookingController#book" },
  { path: REPOSITORY_FILE, from: 5, to: 20, displayName: "ShipmentRepository" },
  { path: REPOSITORY_FILE, from: 12, to: 12, displayName: "ShipmentRepository#save" },
  { path: CALCULATOR_FILE, from: 120, to: 140, displayName: "ShipmentPricingCalculator" },
  { path: CALCULATOR_FILE, from: 122, to: 128, displayName: "ShipmentPricingCalculator#priceOf" },
  { path: CALCULATOR_TEST_FILE, from: 8, to: 60, displayName: "ShipmentPricingCalculatorTest" },
  { path: CALCULATOR_TEST_FILE, from: 15, to: 19, displayName: "ShipmentPricingCalculatorTest#shouldChargeTheExpressFeeWhenTheParcelShipsExpress" },
  { path: CONTROLLER_TEST_FILE, from: 10, to: 80, displayName: "ShipmentBookingControllerTest" },
  { path: CONTROLLER_TEST_FILE, from: 30, to: 33, displayName: "ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLockerOpenedByCode" },
];

const abstractionOf = (id, filePath, lines, fields) => ({ id, path: filePath, children: [], slice: { need: "OWN", sections: [{ section: "ownLines", lines }] }, ...fields });

const THE_ABSTRACTIONS = [
  abstractionOf("A1", CONTROLLER_FILE, CONTROLLER_LINES),
  abstractionOf("A2", REPOSITORY_FILE, REPOSITORY_LINES),
  abstractionOf("A3", CALCULATOR_FILE, CALCULATOR_LINES, { testFriction: [PARTIAL_SUBSTITUTE] }),
  abstractionOf("A4", CALCULATOR_TEST_FILE, CALCULATOR_TEST_LINES),
  abstractionOf("A5", CONTROLLER_TEST_FILE, CONTROLLER_TEST_LINES),
];

const TEST_PLAN_CHECKS = ["CD4", "CD5", "CD6", "CD7"].map(id => ({ id, name: id, fields: [] }));

const THE_TEST_PLAN = {
  id: "U12",
  abstractionId: "application:parcel-locker",
  displayName: "parcel-locker",
  name: "parcel-locker",
  scale: "APPLICATION",
  track: "TEST_PLAN",
  judgeType: "judge-correctness-test-plan",
  checks: TEST_PLAN_CHECKS,
  isTest: false,
  path: "parcel-locker",
  lines: null,
  slice: null,
  application: { key: "parcel-locker", root: "parcel-locker", family: "jvm", part: 1, parts: 1, modules: ["shipment"] },
  boundaries: [{
    mark: "B1",
    abstractionId: "A3",
    displayName: "ShipmentPricingCalculator",
    changeKind: "CREATED",
    path: CALCULATOR_FILE,
    lines: { from: 120, to: 140 },
    changedBranches: { count: 2, lines: [124, 127] },
    methods: [{ name: "priceOf", changeKind: "CREATED" }],
    reach: { known: true, reason: "", testedTypeName: "ShipmentPricingCalculator", supertypes: [], implementations: [], topClasses: [{ name: "ShipmentBookingController", path: CONTROLLER_FILE, line: 10, chain: ["ShipmentBookingController", "ShipmentPricingCalculator"], steps: 1 }] },
    testMarks: ["T1"],
    sliceLines: CALCULATOR_LINES,
  }],
  tests: [{ mark: "T1", path: CALCULATOR_TEST_FILE, kind: "by name", chain: [], changedInTheChange: true, exactFileName: true, sharedStems: [], fileNameStems: [], hops: 0, methods: [], boundaries: ["B1"] }],
  stops: [],
  minifiedSkipped: 0,
  onlyThePatch: false,
};

const THE_CLASS_JUDGE_CALL = {
  id: "U3",
  abstractionId: "A3",
  displayName: "ShipmentPricingCalculator",
  name: "ShipmentPricingCalculator",
  enclosing: "",
  path: CALCULATOR_FILE,
  lines: { from: 120, to: 140 },
  scale: "CLASS",
  track: "SIMPLICITY",
  judgeType: "judge-simplicity-class",
  isTest: false,
  checks: [{ id: "S5", name: "S5", fields: [] }],
};

const THE_TEST_PLAN_FILE = "code-under-review/U12-judge-correctness-test-plan.md";

const THE_TEST_PLAN_TEXT = [
  "### U12 · application `parcel-locker`",
  "Application: parcel-locker · Language family: jvm",
  "Repository root: /tmp/laminar-review/target",
  "Change file: none",
  "Tests file: none",
  "Stops: none",
  "",
  "#### B1 · class `ShipmentPricingCalculator` · created",
  "Branches on changed lines: 2 of 2 · lines: 124, 127",
  "Tests: T1",
  `path: ${CALCULATOR_FILE}`,
  "Slice:",
  "```",
  ...CALCULATOR_LINES,
  "```",
  "",
];

const codeUnderReviewLineOf = text => THE_TEST_PLAN_TEXT.indexOf(text) + 1;

const runFolderWith = ({ codeUnderReview, findings, covered, target }) => {
  const folder = createTemporaryFolder("laminar-test-plan-rows-");
  fs.mkdirSync(path.join(folder, "returns"), { recursive: true });
  fs.mkdirSync(path.join(folder, "code-under-review"), { recursive: true });
  fs.writeFileSync(path.join(folder, "review-abstractions.json"), JSON.stringify({ mode: "REPOSITORY", counts: { files: 5, abstractions: 5 }, abstractions: THE_ABSTRACTIONS, abstractionsOfTheChange: DECLARATIONS }));
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ mode: "REPOSITORY", target: target || "/tmp/laminar-review/target-that-holds-no-file", counts: {}, codeUnderReview: codeUnderReview || [THE_TEST_PLAN] }));
  fs.writeFileSync(path.join(folder, "returns", "possible-findings.json"), JSON.stringify({ findings: findings || [], covered: covered || [], notRun: [] }));
  fs.writeFileSync(path.join(folder, THE_TEST_PLAN_FILE), THE_TEST_PLAN_TEXT.join("\n"));
  return folder;
};

const repositoryWith = (file, lines) => {
  const repository = createTemporaryFolder("laminar-test-plan-repository-");
  fs.mkdirSync(path.join(repository, path.dirname(file)), { recursive: true });
  fs.writeFileSync(path.join(repository, file), lines.join("\n"));
  return repository;
};

const readHandedOffFiles = folder => Object.fromEntries(["refute", "verify"]
  .filter(handOffFolder => fs.existsSync(path.join(folder, handOffFolder)))
  .flatMap(handOffFolder => fs.readdirSync(path.join(folder, handOffFolder)).map(name => [`${handOffFolder}/${name}`, fs.readFileSync(path.join(folder, handOffFolder, name), "utf8")])));

const merged = given => {
  const folder = runFolderWith(given);
  const written = new MergeStep(folder, path.join(folder, "returns", "possible-findings.json")).run().writeTo();
  const result = {
    written,
    draft: fs.readFileSync(path.join(folder, "draft.md"), "utf8"),
    draftLines: JSON.parse(fs.readFileSync(path.join(folder, "merge.json"), "utf8")).draftLines,
    mergeFile: JSON.parse(fs.readFileSync(path.join(folder, "merge.json"), "utf8")),
    handedOff: readHandedOffFiles(folder),
  };
  fs.rmSync(folder, { recursive: true, force: true });
  return result;
};

const place = (file, line) => ({ file, line });

const testPlanItem = fields => ({
  codeUnderReviewId: "U12",
  summary: "No test books a parcel through the booking endpoint and checks the locker it gets.",
  direction: "add an integration test that enters at the booking endpoint",
  confidence: "moderate",
  whatWouldConfirm: "1 of 1 test read; a requirement for the booking outcome would close it",
  evidence: [],
  ...fields,
});

const bookingPathItem = outcome => testPlanItem({
  check: "CD4",
  abstractionPlace: place(CONTROLLER_FILE, 21),
  entry: place(CONTROLLER_FILE, 21),
  exit: place(REPOSITORY_FILE, 12),
  outcome,
  evidence: [{ file: CONTROLLER_FILE, lines: [22] }],
});

const expressFeeItem = testPlanItem({
  check: "CD5",
  abstractionPlace: place(CALCULATOR_FILE, 120),
  branches: [{ file: CALCULATOR_FILE, line: 127, outcome: "an oversized parcel pays the surcharge" }],
  input: "an oversized parcel of 1500 grams at the standard service level",
  evidence: [{ file: CALCULATOR_FILE, lines: [127] }],
});

const needlessUnitTestItem = testPlanItem({
  check: "CD6",
  abstractionPlace: place(CALCULATOR_TEST_FILE, 8),
  takenBy: [place(CONTROLLER_TEST_FILE, 31)],
  evidence: [{ file: CALCULATOR_TEST_FILE, lines: [17] }],
});

const coveredBookingPath = test => ({
  codeUnderReviewId: "U12",
  abstractionPlace: place(CONTROLLER_FILE, 21),
  test,
  outcome: "a light parcel is booked into a small locker",
});

test("should name an integration test item by its entry method and file it as production code when its subject is a controller method", () => {
  // given
  const findings = [bookingPathItem("a light parcel is booked into a small locker")];

  // when
  const { mergeFile } = merged({ findings });

  // then
  const [item] = mergeFile.items;
  assert.equal(item.displayName, "ShipmentBookingController#book");
  assert.equal(item.scale, "METHOD");
  assert.equal(item.file, CONTROLLER_FILE);
  assert.equal(item.line, 21);
  assert.equal(mergeFile.groups[0].possibleFindings[0].isTest, false);
  assert.deepEqual(mergeFile.groups[0].possibleFindings[0].abstraction, { scale: "METHOD", name: "book", displayName: "ShipmentBookingController#book", enclosing: "ShipmentBookingController", usedIn: "" });
  assert.equal(mergeFile.groups[0].possibleFindings[0].entry.displayName, "ShipmentBookingController#book");
  assert.equal(mergeFile.groups[0].possibleFindings[0].exit.displayName, "ShipmentRepository#save");
});

test("should file a unit test to remove as test code when its abstraction place is a test class", () => {
  // given
  const findings = [needlessUnitTestItem];

  // when
  const { mergeFile } = merged({ findings });

  // then
  const [member] = mergeFile.groups[0].possibleFindings;
  assert.equal(member.displayName, "ShipmentPricingCalculatorTest");
  assert.equal(member.scale, "CLASS");
  assert.equal(member.isTest, true);
  assert.equal(member.takenBy[0].displayName, "ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLockerOpenedByCode");
});

test("should keep two integration test items as two items when both name one entry method", () => {
  // given
  const findings = [
    bookingPathItem("a light parcel is booked into a small locker"),
    bookingPathItem("an oversized parcel is refused with the reason"),
  ];

  // when
  const { mergeFile } = merged({ findings });

  // then
  assert.equal(mergeFile.groups.length, 2);
  assert.deepEqual(mergeFile.groups.map(group => group.leadPossibleFindingId), ["U12|CD4|1", "U12|CD4|2"]);
});

const THE_TEST_METHOD_CALL = {
  id: "U4",
  abstractionId: "A4",
  displayName: "ShipmentPricingCalculatorTest#shouldChargeTheExpressFeeWhenTheParcelShipsExpress",
  name: "shouldChargeTheExpressFeeWhenTheParcelShipsExpress",
  enclosing: "ShipmentPricingCalculatorTest",
  path: CALCULATOR_TEST_FILE,
  lines: { from: 15, to: 19 },
  scale: "METHOD",
  track: "TEST_METHOD",
  judgeType: "judge-correctness-simplicity-test-method",
  isTest: true,
  checks: ["S2", "S4", "S5", "CD2"].map(id => ({ id, name: id, fields: [] })),
};

const testMethodFinding = (check, summary) => ({
  codeUnderReviewId: "U4",
  check,
  summary,
  direction: "state the outcome the test checks",
  confidence: "high",
  evidence: [{ file: CALCULATOR_TEST_FILE, lines: [18] }],
});

test("should keep a test behavior finding apart from the naming finding of the same test method when 1 judge answers both", () => {
  // given
  const findings = [
    testMethodFinding("S2", "The name states an express fee while the body checks the whole price."),
    testMethodFinding("CD2", "The assertion checks a total the test never ties to the express fee."),
  ];

  // when
  const { mergeFile } = merged({ codeUnderReview: [THE_TEST_METHOD_CALL], findings });

  // then
  assert.equal(mergeFile.groups.length, 2);
  assert.deepEqual(mergeFile.groups.map(group => group.possibleFindings.map(member => member.check).join(",")), ["S2", "CD2"]);
});

test("should keep the naming finding and the belonging finding of 1 test method in 1 group when both answer Simplicity", () => {
  // given
  const findings = [
    testMethodFinding("S2", "The name states an express fee while the body checks the whole price."),
    testMethodFinding("S5", "The then block asserts the base price the name does not state."),
  ];

  // when
  const { mergeFile } = merged({ codeUnderReview: [THE_TEST_METHOD_CALL], findings });

  // then
  assert.equal(mergeFile.groups.length, 1);
  assert.deepEqual(mergeFile.groups[0].possibleFindings.map(member => member.check), ["S2", "S5"]);
});

test("should number the items of one test plan call in the order the judge returned them when the call returns items of two checks", () => {
  // given
  const findings = [expressFeeItem, bookingPathItem("a light parcel is booked into a small locker")];

  // when
  const { mergeFile } = merged({ findings });

  // then
  const leadPossibleFindingIds = mergeFile.groups.map(group => group.leadPossibleFindingId).sort();
  assert.deepEqual(leadPossibleFindingIds, ["U12|CD4|2", "U12|CD5|1"]);
});

test("should keep an item when its entry is its only line in the code and drop an item when none of its lines is", () => {
  // given
  const enteredOnly = testPlanItem({
    check: "CD7",
    abstractionPlace: place(CONTROLLER_TEST_FILE, 400),
    entry: place(CONTROLLER_FILE, 21),
    exit: place(CONTROLLER_FILE, 900),
    unverified: "the booking service and the locker assignment",
    evidence: [{ file: CONTROLLER_TEST_FILE, lines: [401] }],
  });
  const nowhere = testPlanItem({
    check: "CD7",
    abstractionPlace: place(CONTROLLER_TEST_FILE, 500),
    entry: place(CONTROLLER_FILE, 800),
    exit: place(CONTROLLER_FILE, 900),
    unverified: "the booking service",
    evidence: [{ file: CONTROLLER_TEST_FILE, lines: [501] }],
  });

  // when
  const { mergeFile } = merged({ findings: [enteredOnly, nowhere] });

  // then
  assert.equal(mergeFile.items.length, 1);
  assert.deepEqual(mergeFile.items[0].quotedLines.map(quoted => `${quoted.file}:${quoted.line}`), [`${CONTROLLER_FILE}:21`]);
  assert.equal(mergeFile.dropped.length, 1);
  assert.equal(mergeFile.dropped[0].abstractionPlace.line, 500);
});

test("should number a covered path after the possible findings and list it in the draft beside the items and never as an item when its lines are in the code", () => {
  // given
  const covered = [coveredBookingPath(place(CONTROLLER_TEST_FILE, 31))];

  // when
  const { mergeFile, draft, draftLines } = merged({ findings: [expressFeeItem], covered });

  // then
  assert.equal(mergeFile.items.length, 1);
  assert.equal(mergeFile.coveredPaths.length, 1);
  assert.equal(mergeFile.counts.coveredPaths, 1);
  const [bookingPath] = mergeFile.coveredPaths;
  assert.equal(bookingPath.id, "P1");
  assert.equal(bookingPath.abstractionPlace.displayName, "ShipmentBookingController#book");
  assert.equal(bookingPath.test.displayName, "ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLockerOpenedByCode");
  assert.ok(draft.includes("## Covered paths"));
  assert.equal(bookingPath.number, 2);
  assert.ok(draft.includes("2. [P1] `ShipmentBookingController#book` by `ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLockerOpenedByCode`"));
  assert.ok(draft.includes("   - Outcome: a light parcel is booked into a small locker."));
  assert.equal(draftLines.items.length, 1);
  assert.deepEqual(draftLines.coveredPaths[0].quotedLines.map(quoted => `${quoted.file}:${quoted.line}`), [`${CONTROLLER_FILE}:21`, `${CONTROLLER_TEST_FILE}:31`]);
  assert.ok(Object.keys(draftLines.rules).includes("judge-correctness-test-plan"));
});

test("should send a covered path to the refuter with its claim, the lines it rests on, the rules of its check and its code under review", () => {
  // given
  const covered = [coveredBookingPath(place(CONTROLLER_TEST_FILE, 31))];

  // when
  const { written, handedOff } = merged({ findings: [expressFeeItem], covered });

  // then
  assert.deepEqual(written.verify.list, [[2, [2]]]);
  assert.equal(written.counts.refuterCalls, 1);
  assert.equal(written.counts.excludedFromRefutation, 1);
  const refuteFile = handedOff["refute/2.md"];
  assert.match(refuteFile, /^Covered path: 2 · CD4 · ShipmentBookingController#book\nCheck: CD4 · Integration Test Needed\nEntry: [^\n]+ShipmentBookingController\.java:21 · ShipmentBookingController#book\nTest: [^\n]+ShipmentBookingControllerTest\.java:31 · ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLockerOpenedByCode\nOutcome: a light parcel is booked into a small locker\nPlaces:\n- [^\n]+ShipmentBookingController\.java:21 · [^\n]+\n- [^\n]+ShipmentBookingControllerTest\.java:31 · /);
  assert.match(refuteFile, /\n\nRules: judge-correctness-test-plan\n\n## [^\n]+ rules\n/);
  assert.match(refuteFile, /\n\nCode under review: [^\n]+\n\n/);
  assert.equal(handedOff["verify/2.md"], refuteFile);
  assert.equal(handedOff["refute/1.md"], undefined);
});

test("should drop a covered path when neither its entry line nor its test line is in the code", () => {
  // given
  const covered = [{ ...coveredBookingPath(place(CONTROLLER_TEST_FILE, 700)), abstractionPlace: place(CONTROLLER_FILE, 800) }];

  // when
  const { mergeFile, draft, draftLines } = merged({ covered });

  // then
  assert.equal(mergeFile.coveredPaths.length, 0);
  assert.equal(mergeFile.dropped.length, 1);
  assert.equal(mergeFile.dropped[0].possibleFindingId, "U12|covered|1");
  assert.ok(!draft.includes("## Covered paths"));
  assert.deepEqual(draftLines.coveredPaths, []);
});

test("should hold a test friction line when a class finding cites it as evidence", () => {
  // given
  const classFinding = {
    codeUnderReviewId: "U3",
    check: "S5",
    summary: "The calculator holds the service fee rule its name does not name.",
    direction: "give the service fee rule its own part",
    confidence: "high",
    evidence: [{ file: CALCULATOR_TEST_FILE, lines: [31] }],
  };

  // when
  const { mergeFile } = merged({ codeUnderReview: [THE_CLASS_JUDGE_CALL], findings: [classFinding] });

  // then
  assert.equal(mergeFile.items.length, 1);
  assert.equal(mergeFile.items[0].quotedLines[0].text, PARTIAL_SUBSTITUTE.text);
});

test("should repair a bare slice line to the file of the path line above its fence when a judge names its reading number", () => {
  // given
  const namedByCodeUnderReviewLine = testPlanItem({
    check: "CD5",
    abstractionPlace: place(CALCULATOR_FILE, codeUnderReviewLineOf("120: public class ShipmentPricingCalculator {")),
    branches: [{ file: CALCULATOR_FILE, line: codeUnderReviewLineOf("127: return parcel.isOversized() ? base + 350 : base;"), outcome: "an oversized parcel pays the surcharge" }],
    input: "an oversized parcel of 1500 grams at the standard service level",
    evidence: [],
  });

  // when
  const { mergeFile } = merged({ findings: [namedByCodeUnderReviewLine] });

  // then
  const [member] = mergeFile.groups[0].possibleFindings;
  assert.deepEqual([member.file, member.line], [CALCULATOR_FILE, 120]);
  assert.equal(member.displayName, "ShipmentPricingCalculator");
  assert.equal(member.scale, "CLASS");
  assert.deepEqual([member.branches[0].file, member.branches[0].line], [CALCULATOR_FILE, 127]);
  assert.equal(mergeFile.repaired.length, 2);
});

test("should count each of the four test plan checks in the sweep when one call answers them", () => {
  // given
  const findings = [
    expressFeeItem,
    { ...expressFeeItem, branches: [{ file: CALCULATOR_FILE, line: 124, outcome: "an express parcel pays the service fee" }] },
    needlessUnitTestItem,
  ];

  // when
  const { mergeFile } = merged({ findings });

  // then
  assert.equal(mergeFile.sweep.selected, 4);
  assert.equal(mergeFile.sweep.withAFinding, 2);
  assert.equal(mergeFile.sweep.noFindingByAJudge, 2);
  assert.deepEqual(mergeFile.sweep.noFindingByAJudgeChecks.map(sweptCheck => sweptCheck.check), ["CD4", "CD7"]);
});

test("should read a line of a listed test back from the repository when the judge opened that test", () => {
  // given
  const openedTestLines = Array.from({ length: 44 }, () => "");
  openedTestLines.push("when(bookingService.book(any())).thenReturn(BOOKED_SHIPMENT);");
  const repository = repositoryWith(CALCULATOR_TEST_FILE, openedTestLines);
  const partialPath = testPlanItem({
    check: "CD7",
    abstractionPlace: place(CALCULATOR_TEST_FILE, 45),
    entry: place(CALCULATOR_TEST_FILE, 45),
    exit: place(CALCULATOR_TEST_FILE, 45),
    unverified: "the booking service and the locker assignment",
  });

  // when
  const { mergeFile } = merged({ findings: [partialPath], target: repository });

  // then
  fs.rmSync(repository, { recursive: true, force: true });
  assert.equal(mergeFile.items.length, 1);
  assert.equal(mergeFile.items[0].quotedLines[0].text, "when(bookingService.book(any())).thenReturn(BOOKED_SHIPMENT);");
});

const THE_ASSIGNMENT_SLICE = [
  "7: public class LockerAssignment {",
  "31: LockerSize sizeFor(Parcel parcel) {",
  "32: if (parcel.heightMm() > 400) return LockerSize.LARGE;",
  "33: return parcel.widthMm() > 300 ? LockerSize.MEDIUM : LockerSize.SMALL;",
  "34: }",
];

const theTestPlanOfAnExistingClass = () => ({
  ...THE_TEST_PLAN,
  boundaries: [{
    ...THE_TEST_PLAN.boundaries[0],
    abstractionId: "A9",
    displayName: "LockerAssignment",
    changeKind: "INTERNALS_CHANGED",
    path: ASSIGNMENT_FILE,
    lines: { from: 7, to: 40 },
    changedBranches: { counted: 2, onChangedLines: 2, lines: [32, 33] },
    methods: [{ name: "sizeFor", changeKind: "INTERNALS_CHANGED" }],
    sliceLines: THE_ASSIGNMENT_SLICE,
  }],
});

const lockerSizeItem = abstractionLine => testPlanItem({
  check: "CD5",
  abstractionPlace: place(ASSIGNMENT_FILE, abstractionLine),
  branches: [{ file: ASSIGNMENT_FILE, line: 33, outcome: "a wide parcel gets a medium locker" }],
  input: "a parcel 250 mm high and 320 mm wide",
  evidence: [{ file: ASSIGNMENT_FILE, lines: [33] }],
});

test("should read back the declaration line of an existing class from the test plan slice when a unit test needed names it as its subject", () => {
  // given
  const codeUnderReview = [theTestPlanOfAnExistingClass()];

  // when
  const { mergeFile } = merged({ codeUnderReview, findings: [lockerSizeItem(7)] });

  // then
  const [lockerSize] = mergeFile.groups[0].possibleFindings;
  assert.equal(mergeFile.counts.linesNotInTheCode, 0);
  assert.deepEqual(lockerSize.linesNotInTheCode, []);
  assert.deepEqual(lockerSize.quotes.map(quoted => `${quoted.line}: ${quoted.text}`).sort(), ["33: return parcel.widthMm() > 300 ? LockerSize.MEDIUM : LockerSize.SMALL;", "7: public class LockerAssignment {"]);
  assert.equal(lockerSize.displayName, "LockerAssignment");
});

test("should report an abstraction place line as not in the code when neither the test plan slice nor the repository holds it", () => {
  // given
  const codeUnderReview = [theTestPlanOfAnExistingClass()];

  // when
  const { mergeFile } = merged({ codeUnderReview, findings: [lockerSizeItem(5)] });

  // then
  assert.equal(mergeFile.counts.linesNotInTheCode, 1);
  assert.deepEqual(mergeFile.groups[0].possibleFindings[0].linesNotInTheCode.map(named => `${named.file}:${named.line}`), [`${ASSIGNMENT_FILE}:5`]);
});

const testPlanWithEntryMethods = methods => ({
  ...THE_TEST_PLAN,
  boundaries: THE_TEST_PLAN.boundaries.map(boundary => ({
    ...boundary,
    reach: { ...boundary.reach, topClasses: boundary.reach.topClasses.map(topClass => ({ ...topClass, methods })) },
  })),
});

const coveredFromTheControllerClass = () => ({ ...coveredBookingPath(place(CONTROLLER_TEST_FILE, 31)), abstractionPlace: place(CONTROLLER_FILE, 10) });

test("should name the entry method of a covered path when the judge named the line of the entry class and that class has 1 entry method", () => {
  // given
  const codeUnderReview = [testPlanWithEntryMethods([{ name: "book", line: 20 }])];

  // when
  const { mergeFile, draft } = merged({ codeUnderReview, covered: [coveredFromTheControllerClass()] });

  // then
  assert.equal(mergeFile.coveredPaths[0].abstractionPlace.displayName, "ShipmentBookingController#book");
  assert.ok(draft.includes("1. [P1] `ShipmentBookingController#book` by `ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLockerOpenedByCode`"));
});

test("should name the entry method of a missing integration test when the judge named the line of the entry class", () => {
  // given
  const codeUnderReview = [testPlanWithEntryMethods([{ name: "book", line: 20 }])];
  const fromTheClass = { ...bookingPathItem("a light parcel is booked into a small locker"), abstractionPlace: place(CONTROLLER_FILE, 10) };

  // when
  const { mergeFile } = merged({ codeUnderReview, findings: [fromTheClass] });

  // then
  assert.equal(mergeFile.items[0].displayName, "ShipmentBookingController#book");
});

test("should keep the class of a covered path when the entry class has 2 entry methods and the judge named neither", () => {
  // given
  const codeUnderReview = [testPlanWithEntryMethods([{ name: "book", line: 20 }, { name: "rebook", line: 30 }])];

  // when
  const { mergeFile } = merged({ codeUnderReview, covered: [coveredFromTheControllerClass()] });

  // then
  assert.equal(mergeFile.coveredPaths[0].abstractionPlace.displayName, "ShipmentBookingController");
});

test("should keep the production class of an untested branch item when that class is also the top of a search", () => {
  // given
  const codeUnderReview = [testPlanWithEntryMethods([{ name: "book", line: 20 }])];
  const onTheControllerClass = { ...expressFeeItem, abstractionPlace: place(CONTROLLER_FILE, 10), evidence: [{ file: CONTROLLER_FILE, lines: [22] }] };

  // when
  const { mergeFile } = merged({ codeUnderReview, findings: [onTheControllerClass] });

  // then
  assert.equal(mergeFile.items[0].displayName, "ShipmentBookingController");
});

test("should write the entry methods of a top with their declaration lines into the entry line of the test plan", () => {
  // given
  const plan = testPlanWithEntryMethods([{ name: "book", line: 20 }, { name: "rebook", line: 30 }]);

  // when
  const text = formatTestPlanText(plan, { repositoryRoot: "", changedTestListFile: "", testListFile: "", testNameListFile: "" });

  // then
  assert.ok(text.includes(`- \`ShipmentBookingController\` · ${CONTROLLER_FILE}:10 · entry methods: \`book\`:20, \`rebook\`:30 · ShipmentBookingController → ShipmentPricingCalculator`));
});
