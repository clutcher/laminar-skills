import test from "node:test";
import assert from "node:assert/strict";
import { answerTheReview, createFileWithLinesAt } from "./answered-review-fixture.mjs";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories } from "./scratch-change.mjs";

test.after(removeScratchRepositories);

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

const PARTIAL_SUBSTITUTE_LINE = "31: ShipmentPricingCalculator calculator = spy(new ShipmentPricingCalculator(table));";

const ASSIGNMENT_FILE = `${SOURCE}/domain/LockerAssignment.java`;

const BOOKING_FILE = `${SOURCE}/domain/ShipmentBooking.java`;

const createSourceFile = (packageName, ...lines) => createFileWithLinesAt(`1: package com.example.lockerpost.shipment.${packageName};`, ...lines);

const createController = (...furtherLines) => createSourceFile("web", "9: @RestController", "10: public class ShipmentBookingController {", "12: private final ShipmentBooking booking;", "14: public ShipmentBookingController(ShipmentBooking booking) {", "15: this.booking = booking;", "16: }", ...CONTROLLER_LINES, ...furtherLines, "40: }");

const createLockerAssignment = height => createSourceFile("domain", "7: public class LockerAssignment {", "31: LockerSize sizeFor(Parcel parcel) {", `32: if (parcel.heightMm() > ${height}) return LockerSize.LARGE;`, `33: return parcel.widthMm() > ${height - 100} ? LockerSize.MEDIUM : LockerSize.SMALL;`, "34: }", "40: }");

const THE_BASE = {
  "parcel-locker/pom.xml": ["<project><artifactId>parcel-locker</artifactId><dependencies><dependency><groupId>org.junit.jupiter</groupId><artifactId>junit-jupiter</artifactId><scope>test</scope></dependency></dependencies></project>"],
  [CONTROLLER_FILE]: createController(),
  [REPOSITORY_FILE]: createSourceFile("domain", "5: public interface ShipmentRepository {", ...REPOSITORY_LINES, "20: }"),
  [BOOKING_FILE]: createSourceFile("domain", "5: public class ShipmentBooking {", "6: private final ShipmentRepository repository;", "8: public ShipmentBooking(ShipmentRepository repository) {", "9: this.repository = repository;", "10: }", "12: public Shipment book(ShipmentRequest request) {", "13: return repository.save(new Shipment(request.parcel()));", "14: }", "15: }"),
  [ASSIGNMENT_FILE]: createLockerAssignment(500),
  [CONTROLLER_TEST_FILE]: createSourceFile("web", "10: class ShipmentBookingControllerTest {", "12: private ShipmentBookingController controller;", "29: @Test", ...CONTROLLER_TEST_LINES, "80: }"),
};

const THE_CALCULATOR_CHANGE = {
  [CALCULATOR_FILE]: createSourceFile("domain", ...CALCULATOR_LINES, "140: }"),
  [CALCULATOR_TEST_FILE]: createSourceFile("domain", "8: class ShipmentPricingCalculatorTest {", "10: private ShipmentPricingCalculator calculator;", "14: @Test", ...CALCULATOR_TEST_LINES, "28: @Test", "29: void shouldChargeTheBaseFeeWhenTheParcelIsLight() {", PARTIAL_SUBSTITUTE_LINE, "32: assertThat(calculator.priceOf(Parcel.of(900, false), ServiceLevel.STANDARD)).isEqualTo(600);", "33: }", "60: }"),
  [BOOKING_FILE]: createSourceFile("domain", "5: public class ShipmentBooking {", "6: private final ShipmentRepository repository;", "7: private final ShipmentPricingCalculator calculator;", "8: public ShipmentBooking(ShipmentRepository repository, ShipmentPricingCalculator calculator) {", "9: this.repository = repository;", "10: this.calculator = calculator;", "11: }", "12: public Shipment book(ShipmentRequest request) {", "13: return repository.save(new Shipment(request.parcel(), calculator.priceOf(request.parcel(), request.level())));", "14: }", "15: }"),
};

const TEST_PLAN_JUDGE = "judge-correctness-test-plan";

const planTheReviewOfTheCalculator = ({ base = THE_BASE, change = THE_CALCULATOR_CHANGE, judges = [TEST_PLAN_JUDGE] } = {}) => planTheReviewOfAChange(base, change, { judges });

const merged = ({ findings = [], covered = [], planned = planTheReviewOfTheCalculator() }) => {
  const [{ id: judgeCallId }] = planned.listJudgeCalls(TEST_PLAN_JUDGE);
  return answerTheReview(planned, { findings: findings.map(finding => ({ judgeCallId, ...finding })), coveredPaths: covered.map(coveredPath => ({ judgeCallId, ...coveredPath })) });
};

const listItems = ({ groupsOfTheJudges }) => groupsOfTheJudges;

const listQuotedPlaces = citedLines => citedLines.map(({ file, line }) => `${file}:${line}`);

const readDroppedSection = ({ evidence }) => evidence.split("## Dropped\n\n")[1].split("\n\n## ")[0];

const place = (file, line) => ({ file, line });

const testPlanItem = fields => ({
  summary: "No test books a parcel through the booking endpoint and checks the locker it gets.",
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
  abstractionPlace: place(CONTROLLER_FILE, 21),
  test,
  outcome: "a light parcel is booked into a small locker",
});

test("should name an integration test item by its entry method and file it as production code when its subject is a controller method", async () => {
  // given
  const findings = [bookingPathItem("a light parcel is booked into a small locker")];

  // when
  const reviewed = await merged({ findings });

  // then
  const [{ shownName, scale, file, line, findings: [bookingPath] }] = listItems(reviewed);
  assert.deepEqual({ shownName, scale, file, line }, { shownName: "ShipmentBookingController#book", scale: "method", file: CONTROLLER_FILE, line: 21 });
  assert.equal(bookingPath.isTest, false);
  assert.equal(bookingPath.enclosingName, "ShipmentBookingController");
  assert.equal(bookingPath.entry.shownName, "ShipmentBookingController#book");
  assert.equal(bookingPath.exit.shownName, "ShipmentRepository#save");
});

test("should file a unit test to remove as test code when its abstraction place is a test class", async () => {
  // given
  const findings = [needlessUnitTestItem];

  // when
  const reviewed = await merged({ findings });

  // then
  const [{ findings: [needlessTest] }] = listItems(reviewed);
  assert.equal(needlessTest.shownName, "ShipmentPricingCalculatorTest");
  assert.equal(needlessTest.scale, "class");
  assert.equal(needlessTest.isTest, true);
  assert.equal(needlessTest.takenBy[0].shownName, "ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLockerOpenedByCode");
});

test("should keep two integration test items as two items when both name one entry method", async () => {
  // given
  const findings = [
    bookingPathItem("a light parcel is booked into a small locker"),
    bookingPathItem("an oversized parcel is refused with the reason"),
  ];

  // when
  const reviewed = await merged({ findings });

  // then
  assert.deepEqual(listItems(reviewed).map(({ findings: [lead] }) => lead.outcome), ["a light parcel is booked into a small locker", "an oversized parcel is refused with the reason"]);
});

const TEST_METHOD_JUDGE = "judge-correctness-simplicity-test-method";

const testMethodFinding = (check, summary) => ({ check, summary, confidence: "high", evidence: [{ file: CALCULATOR_TEST_FILE, lines: [18] }] });

const reviewTheTestMethod = findings => {
  const planned = planTheReviewOfTheCalculator({ judges: [TEST_METHOD_JUDGE] });
  const { id: judgeCallId } = planned.findJudgeCall(TEST_METHOD_JUDGE, "ShipmentPricingCalculatorTest#shouldChargeTheExpressFeeWhenTheParcelShipsExpress");
  return answerTheReview(planned, { findings: findings.map(finding => ({ ...finding, judgeCallId })) });
};

test("should keep a test behavior finding apart from the naming finding of the same test method when 1 judge answers both", async () => {
  // given
  const findings = [
    testMethodFinding("S2", "The name states an express fee while the body checks the whole price."),
    testMethodFinding("CD2", "The assertion checks a total the test never ties to the express fee."),
  ];

  // when
  const reviewed = await reviewTheTestMethod(findings);

  // then
  assert.deepEqual(listItems(reviewed).map(group => group.findings.map(({ checkId }) => checkId).join(",")), ["S2", "CD2"]);
});

test("should keep the naming finding and the belonging finding of 1 test method in 1 group when both answer Simplicity", async () => {
  // given
  const findings = [
    testMethodFinding("S2", "The name states an express fee while the body checks the whole price."),
    testMethodFinding("S5", "The then block asserts the base price the name does not state."),
  ];

  // when
  const reviewed = await reviewTheTestMethod(findings);

  // then
  assert.deepEqual(listItems(reviewed).map(group => group.findings.map(({ checkId }) => checkId)), [["S2", "S5"]]);
});

test("should keep an item when its entry is its only line in the code and drop an item when none of its lines is", async () => {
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
  const reviewed = await merged({ findings: [enteredOnly, nowhere] });

  // then
  const items = listItems(reviewed);
  assert.equal(items.length, 1);
  assert.deepEqual(listQuotedPlaces(items[0].findings[0].citedLines), [`${CONTROLLER_FILE}:21`]);
  assert.deepEqual(readDroppedSection(reviewed).split("\n").filter(line => line.startsWith("- ")), [`- \`${CONTROLLER_TEST_FILE}:500\`, CD7: no line it names is in the code`]);
});

test("should number a covered path after the possible findings and never list it as an item when its lines are in the code", async () => {
  // given
  const covered = [coveredBookingPath(place(CONTROLLER_TEST_FILE, 31))];

  // when
  const reviewed = await merged({ findings: [expressFeeItem], covered });

  // then
  assert.equal(listItems(reviewed).length, 1);
  const { coveredPaths: [bookingPath, ...otherPaths] } = reviewed.grouped;
  assert.deepEqual(otherPaths, []);
  assert.equal(bookingPath.number, 2);
  assert.equal(bookingPath.shownName, "ShipmentBookingController#book");
  assert.equal(bookingPath.test.shownName, "ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLockerOpenedByCode");
  assert.equal(bookingPath.outcome, "a light parcel is booked into a small locker");
  assert.deepEqual(listQuotedPlaces(bookingPath.citedLines), [`${CONTROLLER_FILE}:21`, `${CONTROLLER_TEST_FILE}:31`]);
});

test("should send a covered path to the refuter with its claim, the lines it rests on, the rules of its check and its code under review", async () => {
  // given
  const covered = [coveredBookingPath(place(CONTROLLER_TEST_FILE, 31))];

  // when
  const reviewed = await merged({ findings: [expressFeeItem], covered });

  // then
  const [refuteFile, ...otherFiles] = reviewed.listFilesOf("refuter");
  assert.deepEqual(otherFiles, []);
  assert.match(refuteFile, /^Covered path: 2 · CD4 · ShipmentBookingController#book\nCheck: CD4 · Integration Test Needed\nEntry: [^\n]+ShipmentBookingController\.java:21 · ShipmentBookingController#book\nTest: [^\n]+ShipmentBookingControllerTest\.java:31 · ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLockerOpenedByCode\nOutcome: a light parcel is booked into a small locker\n/);
  assert.match(refuteFile, /\n\nRules: judge-correctness-test-plan\n\n## [^\n]+ rules\n/);
  assert.match(refuteFile, /\n\nCode under review: [^\n]+\n\n/);
});

test("should read a covered path as the test plan found it when another judge is asked about the same class", async () => {
  // given
  const planned = planTheReviewOfTheCalculator({ change: { [CALCULATOR_FILE]: THE_CALCULATOR_CHANGE[CALCULATOR_FILE] }, judges: ["judge-simplicity-class", TEST_PLAN_JUDGE] });
  const [{ id: judgeCallId, target }] = planned.listJudgeCalls(TEST_PLAN_JUDGE);
  const coveredPaths = [{ ...coveredBookingPath(place(CONTROLLER_TEST_FILE, 31)), judgeCallId, abstractionPlace: place(CALCULATOR_FILE, 122) }];

  // when
  const reviewed = await answerTheReview(planned, { coveredPaths, verdicts: [{ possibleFinding: 1, decision: "reject", fact: "the test books no express parcel" }] });

  // then
  assert.deepEqual(planned.findJudgeCall("judge-simplicity-class", "ShipmentPricingCalculator").target, target);
  assert.match(reviewed.listFilesOf("refuter")[0], /\n\nRules: judge-correctness-test-plan\n/);
  assert.match(reviewed.evidence, /CD4 Integration Test Needed/);
  assert.doesNotMatch(reviewed.evidence.split("## No finding, by a judge")[1], /: CD4$/m);
  assert.doesNotMatch(reviewed.evidence.split("## Rejected")[0], /^Refutation: /m);
});

test("should drop a covered path when neither its entry line nor its test line is in the code", async () => {
  // given
  const covered = [{ ...coveredBookingPath(place(CONTROLLER_TEST_FILE, 700)), abstractionPlace: place(CONTROLLER_FILE, 800) }];

  // when
  const reviewed = await merged({ covered });

  // then
  assert.deepEqual(reviewed.grouped.coveredPaths, []);
  assert.match(reviewed.banner, /, 1 dropped by the line check/);
  assert.match(readDroppedSection(reviewed), /^- `[^`]+:800`, CD4: no line it names is in the code/);
  assert.equal(reviewed.countCallsOf("refuter"), 0);
});

test("should hold a test friction line when a class finding cites it as evidence", async () => {
  // given
  const planned = planTheReviewOfTheCalculator({ judges: ["judge-simplicity-class"] });
  const classFinding = {
    judgeCallId: planned.findJudgeCall("judge-simplicity-class", "ShipmentPricingCalculator").id,
    check: "S5",
    summary: "The calculator holds the service fee rule its name does not name.",
    confidence: "high",
    evidence: [{ file: CALCULATOR_TEST_FILE, lines: [31] }],
  };

  // when
  const reviewed = await answerTheReview(planned, { findings: [classFinding] });

  // then
  assert.deepEqual(listItems(reviewed).map(({ findings: [lead] }) => lead.citedLines[0].text), ["ShipmentPricingCalculator calculator = spy(new ShipmentPricingCalculator(table));"]);
});

test("should repair a bare slice line to the file of the path line above its fence when a judge names its reading number", async () => {
  // given
  const planned = planTheReviewOfTheCalculator();
  const linesOfTheText = planned.listJudgeCalls(TEST_PLAN_JUDGE)[0].text.split("\n");
  const codeUnderReviewLineOf = numberedLine => linesOfTheText.findIndex(line => line.replace(/ +/g, " ") === numberedLine) + 1;
  const namedByCodeUnderReviewLine = testPlanItem({
    check: "CD5",
    abstractionPlace: place(CALCULATOR_FILE, codeUnderReviewLineOf("120: public class ShipmentPricingCalculator {")),
    branches: [{ file: CALCULATOR_FILE, line: codeUnderReviewLineOf("127: return parcel.isOversized() ? base + 350 : base;"), outcome: "an oversized parcel pays the surcharge" }],
    input: "an oversized parcel of 1500 grams at the standard service level",
    evidence: [],
  });

  // when
  const reviewed = await merged({ findings: [namedByCodeUnderReviewLine], planned });

  // then
  const [{ findings: [untestedBranch] }] = listItems(reviewed);
  assert.deepEqual([untestedBranch.file, untestedBranch.line], [CALCULATOR_FILE, 120]);
  assert.equal(untestedBranch.shownName, "ShipmentPricingCalculator");
  assert.equal(untestedBranch.scale, "class");
  assert.deepEqual([untestedBranch.branches[0].file, untestedBranch.branches[0].line], [CALCULATOR_FILE, 127]);
  assert.match(reviewed.banner, /, 2 repaired from the numbering of the code under review/);
});

test("should count each of the four test plan checks in the sweep when one call answers them", async () => {
  // given
  const findings = [
    expressFeeItem,
    { ...expressFeeItem, branches: [{ file: CALCULATOR_FILE, line: 124, outcome: "an express parcel pays the service fee" }] },
    needlessUnitTestItem,
  ];

  // when
  const { banner, evidence } = await merged({ findings });

  // then
  assert.match(banner, /, 4 check\(s\), 2 finished with a finding, 2 finished with no finding \(2 by a judge, /);
  assert.deepEqual(evidence.split("## No finding, by a judge\n\n")[1].split("\n\n## ")[0].match(/CD\d/g), ["CD4", "CD7"]);
});

test("should read a line of a listed test back from the repository when the judge opened that test", async () => {
  // given
  const OPENED_LINE = "when(bookingService.book(any())).thenReturn(BOOKED_SHIPMENT);";
  const planned = planTheReviewOfTheCalculator({ change: { ...THE_CALCULATOR_CHANGE, [CALCULATOR_TEST_FILE]: THE_CALCULATOR_CHANGE[CALCULATOR_TEST_FILE].with(44, OPENED_LINE) } });
  const partialPath = testPlanItem({
    check: "CD7",
    abstractionPlace: place(CALCULATOR_TEST_FILE, 45),
    entry: place(CALCULATOR_TEST_FILE, 45),
    exit: place(CALCULATOR_TEST_FILE, 45),
    unverified: "the booking service and the locker assignment",
  });

  // when
  const reviewed = await merged({ findings: [partialPath], planned });

  // then
  assert.deepEqual(listItems(reviewed).map(({ findings: [lead] }) => lead.citedLines[0].text), [OPENED_LINE]);
});

const planTheReviewOfTheAssignment = () => planTheReviewOfTheCalculator({ change: { [ASSIGNMENT_FILE]: createLockerAssignment(400) } });

const lockerSizeItem = abstractionLine => testPlanItem({
  check: "CD5",
  abstractionPlace: place(ASSIGNMENT_FILE, abstractionLine),
  branches: [{ file: ASSIGNMENT_FILE, line: 33, outcome: "a wide parcel gets a medium locker" }],
  input: "a parcel 250 mm high and 320 mm wide",
  evidence: [{ file: ASSIGNMENT_FILE, lines: [33] }],
});

test("should read back the declaration line of an existing class from the test plan slice when a unit test needed names it as its subject", async () => {
  // given
  const planned = planTheReviewOfTheAssignment();

  // when
  const reviewed = await merged({ planned, findings: [lockerSizeItem(7)] });

  // then
  const [{ findings: [lockerSize] }] = listItems(reviewed);
  assert.deepEqual(lockerSize.linesNotInTheCode ?? [], []);
  assert.deepEqual(lockerSize.citedLines.map(({ line, text }) => `${line}: ${text}`).sort(), ["33: return parcel.widthMm() > 300 ? LockerSize.MEDIUM : LockerSize.SMALL;", "7: public class LockerAssignment {"]);
  assert.equal(lockerSize.shownName, "LockerAssignment");
});

const A_LINE_PAST_THE_END = 900;

test("should report an abstraction place line as not in the code when neither the test plan slice nor the repository holds it", async () => {
  // given
  const planned = planTheReviewOfTheAssignment();

  // when
  const reviewed = await merged({ planned, findings: [lockerSizeItem(A_LINE_PAST_THE_END)] });

  // then
  const [{ findings: [lockerSize] }] = listItems(reviewed);
  assert.deepEqual(listQuotedPlaces(lockerSize.linesNotInTheCode), [`${ASSIGNMENT_FILE}:${A_LINE_PAST_THE_END}`]);
  assert.match(reviewed.banner, /, 1 named line\(s\) not in the code/);
});

const REBOOK_LINES = ["30: @PostMapping(\"/shipments/rebook\")", "31: ResponseEntity<ShipmentBooked> rebook(@RequestBody ShipmentRequest request) {", "32: return ResponseEntity.ok(ShipmentBooked.of(booking.book(request)));", "33: }"];

const planWithASecondEntryMethod = () => planTheReviewOfTheCalculator({ base: { ...THE_BASE, [CONTROLLER_FILE]: createController(...REBOOK_LINES) } });

const coveredFromTheControllerClass = { ...coveredBookingPath(place(CONTROLLER_TEST_FILE, 31)), abstractionPlace: place(CONTROLLER_FILE, 10) };

test("should name the entry method of a covered path when the judge named the line of the entry class and that class has 1 entry method", async () => {
  // when
  const { grouped } = await merged({ covered: [coveredFromTheControllerClass] });

  // then
  assert.deepEqual(grouped.coveredPaths.map(({ shownName }) => shownName), ["ShipmentBookingController#book"]);
});

test("should name the entry method of a missing integration test when the judge named the line of the entry class", async () => {
  // given
  const fromTheClass = { ...bookingPathItem("a light parcel is booked into a small locker"), abstractionPlace: place(CONTROLLER_FILE, 10) };

  // when
  const reviewed = await merged({ findings: [fromTheClass] });

  // then
  assert.deepEqual(listItems(reviewed).map(({ shownName }) => shownName), ["ShipmentBookingController#book"]);
});

test("should keep the class of a covered path when the entry class has 2 entry methods and the judge named neither", async () => {
  // given
  const planned = planWithASecondEntryMethod();

  // when
  const { grouped } = await merged({ planned, covered: [coveredFromTheControllerClass] });

  // then
  assert.deepEqual(grouped.coveredPaths.map(({ shownName }) => shownName), ["ShipmentBookingController"]);
});

test("should keep the production class of an untested branch item when that class is also the top of a search", async () => {
  // given
  const onTheControllerClass = { ...expressFeeItem, abstractionPlace: place(CONTROLLER_FILE, 10), evidence: [{ file: CONTROLLER_FILE, lines: [22] }] };

  // when
  const reviewed = await merged({ findings: [onTheControllerClass] });

  // then
  assert.deepEqual(listItems(reviewed).map(({ shownName }) => shownName), ["ShipmentBookingController"]);
});

test("should write the entry methods of a top with their declaration lines into the entry line of the test plan", () => {
  // when
  const [{ text }] = planWithASecondEntryMethod().listJudgeCalls(TEST_PLAN_JUDGE);

  // then
  assert.ok(text.includes(`- \`ShipmentBookingController\` · ${CONTROLLER_FILE}:10 · entry methods: \`book\`:21, \`rebook\`:31 · ShipmentBookingController → ShipmentBooking → ShipmentPricingCalculator`), text);
});
