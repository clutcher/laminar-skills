import test from "node:test";
import assert from "node:assert/strict";
import { BOOK_FIXES } from "./book-fixes.mjs";
import { writeTheReports } from "./report-fixture.mjs";

const MAIN = "parcel-locker/src/main/java/com/example/lockerpost";
const TESTS = "parcel-locker/src/test/java/com/example/lockerpost";

const CONTROLLER_FILE = `${MAIN}/shipment/web/ShipmentBookingController.java`;
const CALCULATOR_FILE = `${MAIN}/shipment/domain/ShipmentPricingCalculator.java`;
const REPOSITORY_FILE = `${MAIN}/shipment/adapter/ShipmentRepository.java`;
const VALIDATOR_TEST_FILE = `${TESTS}/shipment/domain/ShipmentAdmissionTest.java`;
const SERVICE_TEST_FILE = `${TESTS}/shipment/ShipmentServiceIntegrationTest.java`;
const CONTROLLER_TEST_FILE = `${TESTS}/shipment/web/ShipmentBookingControllerTest.java`;
const RATES_FILE = `${MAIN}/shipment/domain/PostalRates.java`;

const place = (file, line, shownName) => ({ file, line, shownName });

const createFinding = fields => ({
  judgeCallId: "U12",
  judgeType: "judge-correctness-test-plan",
  isTest: false,
  confidence: "moderate",
  whatWouldConfirm: "the change file and the tests file hold 11 tests and 7 were read; the booking requirement would close the item",
  citedLines: [{ field: "evidence", file: fields.file, line: fields.line, text: "" }],
  enclosingName: fields.shownName.split("#")[0],
  inChange: true,
  ...fields,
});

const integrationTestNeeded = createFinding({
  checkId: "CD4", scale: "method", shownName: "ShipmentBookingController#book",
  file: CONTROLLER_FILE, line: 22,
  summary: "No test books a parcel through the booking endpoint and reads the stored shipment",
  entry: place(CONTROLLER_FILE, 22, "ShipmentBookingController#book"),
  exit: place(REPOSITORY_FILE, 14, "ShipmentRepository#save"),
  outcome: "a light parcel is booked into a small locker and stored with its opening code",
});

const unitTestNeeded = createFinding({
  checkId: "CD5", scale: "class", shownName: "ShipmentPricingCalculator",
  file: CALCULATOR_FILE, line: 12,
  summary: "The express surcharge and the weight step of the new price are taken by no test",
  branches: [
    { ...place(CALCULATOR_FILE, 24, "ShipmentPricingCalculator#priceOf"), outcome: "an express parcel pays the 450 cent surcharge" },
    { ...place(CALCULATOR_FILE, 27, "ShipmentPricingCalculator#serviceFeeCentsFor"), outcome: "a parcel over 5 kg pays the heavy step" },
  ],
  input: "an express parcel of 6.2 kg to Lindenhof",
});

const unitTestToRemove = createFinding({
  checkId: "CD6", scale: "class", shownName: "ShipmentAdmissionTest", isTest: true,
  file: VALIDATOR_TEST_FILE, line: 9,
  summary: "The admission tests repeat branches the booking tests already take",
  takenBy: [
    place(CONTROLLER_TEST_FILE, 41, "ShipmentBookingControllerTest#shouldRejectAParcelLargerThanTheLargestLocker"),
    place(CONTROLLER_TEST_FILE, 63, "ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker"),
  ],
  confidence: "high",
});

const partialPathTest = createFinding({
  checkId: "CD7", scale: "class", shownName: "ShipmentServiceIntegrationTest", isTest: true,
  file: SERVICE_TEST_FILE, line: 18,
  summary: "The test calls the booking service directly and skips the endpoint above it",
  entry: place(SERVICE_TEST_FILE, 31, "ShipmentServiceIntegrationTest#shouldStoreTheBookedShipment"),
  exit: place(SERVICE_TEST_FILE, 25, "ShipmentServiceIntegrationTest#setUp"),
  unverified: "the request mapping and the validation of the booking endpoint",
});

const coveredBooking = {
  id: "P1",
  judgeCallId: "U12",
  checkId: "CD4",
  judgeType: "judge-correctness-test-plan",
  ...place(CONTROLLER_FILE, 22, "ShipmentBookingController#book"),
  citedLines: [],
  test: { ...place(CONTROLLER_TEST_FILE, 63, "ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker"), quote: "mockMvc.perform(post(\"/shipments\").content(lightParcelToLindenhof))" },
  outcome: "a light parcel is booked into a small locker",
};

const repeatedRetrieval = createFinding({
  checkId: "P2", scale: "method", shownName: "PostalRates#rateFor",
  file: RATES_FILE, line: 40,
  summary: "The rate table is read from the rate service once per parcel of the same booking",
  confidence: "high",
});

const createGroups = findings => findings.map((finding, order) => ({ id: `G${order + 1}`, inChange: true, findings: [{ ...finding, id: `F${order + 1}` }] }));

const NOT_REFUTED_BOOKING = [{ resultId: "P1", isRefuted: false, line: "63", reason: "the test posts the booking" }];

const renderedWith = ({ findings, coveredPaths, verdicts, refutationAttempts = NOT_REFUTED_BOOKING }) => writeTheReports({ groups: createGroups(findings), coveredPaths, secondLook: { verdicts, refutationAttempts } });

const itemsOf = review => review.split("\n## Limits")[0].split("\n## ").slice(1).join("\n## ");

test("should print an integration test needed with the path it enters, exits and checks", () => {
  // given
  const findings = [integrationTestNeeded];

  // when
  const out = renderedWith({ findings });

  // then
  assert.ok(out.review.includes("## Correctness · Detection\n\n### Production code\n\n1. Method `book` in `ShipmentBookingController`"));
  assert.ok(out.review.includes("   - Integration Test Needed: No test books a parcel through the booking endpoint and reads the stored shipment."));
  assert.ok(out.review.includes("   - Path: enters at `ShipmentBookingController#book`, exits at `ShipmentRepository#save`, checks a light parcel is booked into a small locker and stored with its opening code."));
  assert.ok(out.review.includes("   - Confidence: Moderate. To confirm:"));
});

test("should print a unit test needed with the branches no test takes and the input that tells the new code from the old", () => {
  // given
  const findings = [unitTestNeeded];

  // when
  const out = renderedWith({ findings });

  // then
  assert.ok(out.review.includes("1. Class `ShipmentPricingCalculator`"));
  assert.ok(out.review.includes("   - Unit Test Needed: The express surcharge and the weight step of the new price are taken by no test."));
  assert.ok(out.review.includes("   - Branches: an express parcel pays the 450 cent surcharge; a parcel over 5 kg pays the heavy step."));
  assert.ok(out.review.includes("   - Input: An express parcel of 6.2 kg to Lindenhof."));
});

test("should print a unit test to remove under test code with the integration tests that take its branches", () => {
  // given
  const findings = [unitTestToRemove];

  // when
  const out = renderedWith({ findings });

  // then
  assert.ok(out.review.includes("## Correctness · Detection\n\n### Test code\n\n1. Class `ShipmentAdmissionTest`"));
  assert.ok(out.review.includes("   - Unit Test to Remove: The admission tests repeat branches the booking tests already take."));
  assert.ok(out.review.includes("   - Taken by `ShipmentBookingControllerTest#shouldRejectAParcelLargerThanTheLargestLocker`; `ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker`."));
});

test("should print a partial path test with where it enters, where it stops and the part it leaves unverified", () => {
  // given
  const findings = [partialPathTest];

  // when
  const out = renderedWith({ findings });

  // then
  assert.ok(out.review.includes("1. Class `ShipmentServiceIntegrationTest`"));
  assert.ok(out.review.includes("   - Partial Path Test: The test calls the booking service directly and skips the endpoint above it."));
  assert.ok(out.review.includes("   - Path: enters at `ShipmentServiceIntegrationTest#shouldStoreTheBookedShipment`, stops at `ShipmentServiceIntegrationTest#setUp`."));
  assert.ok(out.review.includes("   - Unverified: The request mapping and the validation of the booking endpoint."));
});

test("should name no file and no line in the test plan items of the reader's file", () => {
  // given
  const findings = [integrationTestNeeded, unitTestNeeded, unitTestToRemove, partialPathTest];

  // when
  const out = renderedWith({ findings, coveredPaths: [coveredBooking] });

  // then
  const items = itemsOf(out.review);
  assert.doesNotMatch(items, /\.java/);
  assert.doesNotMatch(items, /:\d+/);
});

test("should print a place with no declaration by no name rather than by its file and line", () => {
  // given
  const unnamedExit = { ...integrationTestNeeded, exit: place(REPOSITORY_FILE, 14, `${REPOSITORY_FILE}:14`) };

  // when
  const out = renderedWith({ findings: [unnamedExit] });

  // then
  assert.ok(out.review.includes("   - Path: enters at `ShipmentBookingController#book`, checks a light parcel is booked into a small locker and stored with its opening code."));
});

test("should print the covered paths under already covered after the last correctness item and before performance", () => {
  // given
  const findings = [integrationTestNeeded, partialPathTest, repeatedRetrieval];

  // when
  const out = renderedWith({ findings, coveredPaths: [coveredBooking] });

  // then
  const covered = "### Already covered\n\n- `ShipmentBookingController#book` by `ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker`";
  assert.ok(out.review.includes(`Unverified: The request mapping and the validation of the booking endpoint.\n   - Direction: ${BOOK_FIXES.CD7}\n   - Confidence: Moderate. To confirm: the change file and the tests file hold 11 tests and 7 were read; the booking requirement would close the item.\n\n${covered}\n\n## Performance`));
  assert.equal((out.review.match(/^## Correctness · Detection$/gm) || []).length, 1);
});

test("should print the covered paths alone under correctness when the review kept no correctness item", () => {
  // given
  const findings = [repeatedRetrieval];

  // when
  const out = renderedWith({ findings, coveredPaths: [coveredBooking] });

  // then
  assert.ok(out.review.includes("## Correctness · Detection\n\n### Already covered\n\n- `ShipmentBookingController#book` by `ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker`\n\n## Performance"));
});

test("should print the covered paths under correctness when the review found nothing", () => {
  // given
  const findings = [];

  // when
  const out = renderedWith({ findings, coveredPaths: [coveredBooking] });

  // then
  assert.ok(out.review.includes("## Findings\n\nNothing was found.\n\n## Correctness · Detection\n\n### Already covered\n\n- `ShipmentBookingController#book` by"));
});

const THE_MOCKED_SERVICE = "The test mocks the booking service at line 63, so the path stops above the exit boundary.";

const refutedBooking = [{ resultId: "P1", isRefuted: true, line: `${CONTROLLER_TEST_FILE}:63`, rule: "", reason: THE_MOCKED_SERVICE }];

test("should raise an integration test needed on a covered path the verifier rejects and print it nowhere as covered", () => {
  // given
  const verdicts = [{ resultId: "P1", ruling: "reject", fact: THE_MOCKED_SERVICE }];

  // when
  const out = renderedWith({ findings: [], coveredPaths: [coveredBooking], verdicts, refutationAttempts: refutedBooking });

  // then
  assert.doesNotMatch(out.review, /### Already covered/);
  assert.ok(out.review.includes("## Correctness · Detection\n\n### Production code\n\n1. Method `book` in `ShipmentBookingController`\n   - Integration Test Needed: The test mocks the booking service at line 63, so the path stops above the exit boundary.\n   - Path: enters at `ShipmentBookingController#book`, checks a light parcel is booked into a small locker."));
  assert.ok(out.review.includes("   - Confidence: Moderate. To confirm: the requirement behind this outcome, because the verifier found that `ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker` does not run this path."));
  assert.ok(out.evidence.includes(`Covered by, a claim the verifier rejected: \`${CONTROLLER_TEST_FILE}:63\`, \`ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker\``));
  assert.ok(out.evidence.includes(`Covered paths the verifier rejected, so each prints as an Integration Test Needed finding and nowhere as covered:\n- \`${CONTROLLER_FILE}:22\`, \`ShipmentBookingController#book\` by \`${CONTROLLER_TEST_FILE}:63\``));
  assert.deepEqual(out.sarif.runs[0].results.map(result => [result.ruleId, result.properties.confidence]), [["CD4", "moderate"]]);
});

test("should quote the held test line of a kept covered path in the evidence file when the judge wrote no quote", () => {
  // given
  const quotedBooking = {
    ...coveredBooking,
    test: place(CONTROLLER_TEST_FILE, 63, "ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker"),
    citedLines: [
      { file: CONTROLLER_FILE, line: 22, text: "ResponseEntity<ShipmentBooked> book(@RequestBody ShipmentRequest request) {" },
      { file: CONTROLLER_TEST_FILE, line: 63, text: "mockMvc.perform(post(\"/shipments\").content(lightParcelToLindenhof))" },
    ],
  };

  // when
  const out = renderedWith({ findings: [], coveredPaths: [quotedBooking] });

  // then
  assert.ok(out.evidence.includes(`  > ${CONTROLLER_TEST_FILE}:63: mockMvc.perform(post("/shipments").content(lightParcelToLindenhof))`));
});

test("should keep a covered path the verifier keeps under already covered", () => {
  // given
  const verdicts = [{ resultId: "P1", ruling: "keep", fact: "The test posts to the booking endpoint and reads the stored shipment." }];

  // when
  const out = renderedWith({ findings: [], coveredPaths: [coveredBooking], verdicts, refutationAttempts: refutedBooking });

  // then
  assert.ok(out.review.includes("### Already covered"));
  assert.equal(out.sarif.runs[0].results.length, 0);
});

test("should print every test plan field with its place in the evidence file", () => {
  // given
  const findings = [integrationTestNeeded, unitTestNeeded, unitTestToRemove, partialPathTest];

  // when
  const out = renderedWith({ findings });

  // then
  assert.ok(out.evidence.includes(`Entry: \`${CONTROLLER_FILE}:22\`, \`ShipmentBookingController#book\``));
  assert.ok(out.evidence.includes(`Exit: \`${REPOSITORY_FILE}:14\`, \`ShipmentRepository#save\``));
  assert.ok(out.evidence.includes("Outcome: a light parcel is booked into a small locker and stored with its opening code"));
  assert.ok(out.evidence.includes(`Branches:\n- \`${CALCULATOR_FILE}:24\`, \`ShipmentPricingCalculator#priceOf\`: an express parcel pays the 450 cent surcharge`));
  assert.ok(out.evidence.includes("Input: an express parcel of 6.2 kg to Lindenhof"));
  assert.ok(out.evidence.includes(`Taken by:\n- \`${CONTROLLER_TEST_FILE}:41\`, \`ShipmentBookingControllerTest#shouldRejectAParcelLargerThanTheLargestLocker\``));
  assert.ok(out.evidence.includes("Unverified: the request mapping and the validation of the booking endpoint"));
  assert.ok(out.evidence.split("\n").includes("CD5 Unit Test Needed"));
});

test("should end the correctness section of the evidence file with the covered paths and their quoted test line", () => {
  // given
  const findings = [integrationTestNeeded];

  // when
  const out = renderedWith({ findings, coveredPaths: [coveredBooking] });

  // then
  assert.ok(out.evidence.includes(`Covered paths:\n- \`${CONTROLLER_FILE}:22\`, \`ShipmentBookingController#book\` by \`${CONTROLLER_TEST_FILE}:63\`, \`ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker\`, checks a light parcel is booked into a small locker\n  > mockMvc.perform(post("/shipments").content(lightParcelToLindenhof))\n  Refutation: not refuted · 63 · the test posts the booking\n\n## Performance`));
});

test("should print what a variable finding shows a repository convention by as established in the evidence file", () => {
  // given
  const shortName = createFinding({
    checkId: "S2", scale: "variable", shownName: "fee in ShipmentPricingCalculator#priceOf",
    enclosingName: "ShipmentPricingCalculator#priceOf",
    file: CALCULATOR_FILE, line: 25, confidence: "high",
    summary: "The name fee reads as the whole fee while the value holds only the express surcharge",
    prediction: "the whole fee of the shipment", found: "the express surcharge in cents",
    established: "PostalRates names the same value expressSurchargeCents at line 31",
   
  });

  // when
  const out = renderedWith({ findings: [shortName] });

  // then
  assert.ok(out.evidence.includes("Established: PostalRates names the same value expressSurchargeCents at line 31"));
});

test("should list the four test plan checks as rules and neither the test span nor the test obligation", () => {
  // given
  const findings = [integrationTestNeeded];

  // when
  const out = renderedWith({ findings });

  // then
  const ruleIds = out.sarif.runs[0].tool.driver.rules.map(rule => rule.id);
  for (const id of ["CD2", "CD4", "CD5", "CD6", "CD7"]) assert.ok(ruleIds.includes(id), id);
  assert.ok(!ruleIds.includes("CD1"));
  assert.ok(!ruleIds.includes("CD3"));
  assert.deepEqual(out.sarif.runs[0].tool.driver.rules.filter(rule => rule.id.startsWith("CD")).map(rule => rule.name),
    ["Test Behavior", "Integration Test Needed", "Unit Test Needed", "Unit Test to Remove", "Partial Path Test"]);
});

test("should give an integration test needed its entry and its exit as related locations in the SARIF file", () => {
  // given
  const findings = [integrationTestNeeded];

  // when
  const out = renderedWith({ findings });

  // then
  const result = out.sarif.runs[0].results[0];
  assert.equal(result.ruleId, "CD4");
  assert.deepEqual(result.relatedLocations.map(location => [location.physicalLocation.artifactLocation.uri, location.physicalLocation.region.startLine, location.message.text]),
    [[CONTROLLER_FILE, 22, "entry"], [REPOSITORY_FILE, 14, "exit"]]);
  assert.equal(result.properties.outcome, "a light parcel is booked into a small locker and stored with its opening code");
});

test("should give a unit test needed its branches as related locations and its input as a property in the SARIF file", () => {
  // given
  const findings = [unitTestNeeded];

  // when
  const out = renderedWith({ findings });

  // then
  const result = out.sarif.runs[0].results[0];
  assert.deepEqual(result.relatedLocations.map(location => location.message.text),
    ["branch: an express parcel pays the 450 cent surcharge", "branch: a parcel over 5 kg pays the heavy step"]);
  assert.equal(result.properties.input, "an express parcel of 6.2 kg to Lindenhof");
});

test("should report no covered path as a SARIF result", () => {
  // given
  const findings = [partialPathTest];

  // when
  const out = renderedWith({ findings, coveredPaths: [coveredBooking] });

  // then
  assert.deepEqual(out.sarif.runs[0].results.map(result => result.ruleId), ["CD7"]);
  assert.equal(out.sarif.runs[0].results[0].properties.unverified, "the request mapping and the validation of the booking endpoint");
});
