import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { RenderStep } = await import(path.join(scripts, "review/render/RenderStep.mjs"));
const { BOOK_FIXES } = await import("./book-fixes.mjs");

const MAIN = "parcel-locker/src/main/java/com/example/lockerpost";
const TESTS = "parcel-locker/src/test/java/com/example/lockerpost";

const CONTROLLER_FILE = `${MAIN}/shipment/web/ShipmentBookingController.java`;
const CALCULATOR_FILE = `${MAIN}/shipment/domain/ShipmentPricingCalculator.java`;
const REPOSITORY_FILE = `${MAIN}/shipment/adapter/ShipmentRepository.java`;
const VALIDATOR_TEST_FILE = `${TESTS}/shipment/domain/ShipmentAdmissionTest.java`;
const SERVICE_TEST_FILE = `${TESTS}/shipment/ShipmentServiceIntegrationTest.java`;
const CONTROLLER_TEST_FILE = `${TESTS}/shipment/web/ShipmentBookingControllerTest.java`;
const RATES_FILE = `${MAIN}/shipment/domain/PostalRates.java`;

const place = (file, line, displayName) => ({ file, line, displayName });

const memberOf = fields => ({
  codeUnderReviewId: "U12",
  group: fields.group || "Correctness · Detection",
  isTest: false,
  confidence: "moderate",
  whatWouldConfirm: "the change file and the tests file hold 11 tests and 7 were read; the booking requirement would close the item",
  evidence: [{ file: fields.file, lines: [fields.line] }],
  abstraction: { displayName: fields.displayName, scale: fields.scale },
  ...fields,
});

const integrationTestNeeded = memberOf({
  check: "CD4", scale: "METHOD", displayName: "ShipmentBookingController#book",
  file: CONTROLLER_FILE, line: 22,
  summary: "No test books a parcel through the booking endpoint and reads the stored shipment",
  entry: place(CONTROLLER_FILE, 22, "ShipmentBookingController#book"),
  exit: place(REPOSITORY_FILE, 14, "ShipmentRepository#save"),
  outcome: "a light parcel is booked into a small locker and stored with its opening code",
  direction: "add a test that posts a booking and reads the stored shipment",
});

const unitTestNeeded = memberOf({
  check: "CD5", scale: "CLASS", displayName: "ShipmentPricingCalculator",
  file: CALCULATOR_FILE, line: 12,
  summary: "The express surcharge and the weight step of the new price are taken by no test",
  branches: [
    { ...place(CALCULATOR_FILE, 24, "ShipmentPricingCalculator#priceOf"), outcome: "an express parcel pays the 450 cent surcharge" },
    { ...place(CALCULATOR_FILE, 27, "ShipmentPricingCalculator#serviceFeeCentsFor"), outcome: "a parcel over 5 kg pays the heavy step" },
  ],
  input: "an express parcel of 6.2 kg to Lindenhof",
  direction: "add a unit-test class for the pricing calculator",
});

const unitTestToRemove = memberOf({
  check: "CD6", scale: "CLASS", displayName: "ShipmentAdmissionTest", isTest: true,
  file: VALIDATOR_TEST_FILE, line: 9,
  summary: "The admission tests repeat branches the booking tests already take",
  takenBy: [
    place(CONTROLLER_TEST_FILE, 41, "ShipmentBookingControllerTest#shouldRejectAParcelLargerThanTheLargestLocker"),
    place(CONTROLLER_TEST_FILE, 63, "ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker"),
  ],
  direction: "let the booking tests verify the admission rules",
  confidence: "high",
});

const partialPathTest = memberOf({
  check: "CD7", scale: "CLASS", displayName: "ShipmentServiceIntegrationTest", isTest: true,
  file: SERVICE_TEST_FILE, line: 18,
  summary: "The test calls the booking service directly and skips the endpoint above it",
  entry: place(SERVICE_TEST_FILE, 31, "ShipmentServiceIntegrationTest#shouldStoreTheBookedShipment"),
  exit: place(SERVICE_TEST_FILE, 25, "ShipmentServiceIntegrationTest#setUp"),
  unverified: "the request mapping and the validation of the booking endpoint",
  direction: "enter the test at the booking endpoint",
});

const coveredBooking = {
  id: "P1",
  number: 1,
  codeUnderReviewId: "U12",
  check: "CD4",
  abstractionPlace: place(CONTROLLER_FILE, 22, "ShipmentBookingController#book"),
  test: { ...place(CONTROLLER_TEST_FILE, 63, "ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker"), quote: "mockMvc.perform(post(\"/shipments\").content(lightParcelToLindenhof))" },
  outcome: "a light parcel is booked into a small locker",
};

const repeatedRetrieval = memberOf({
  check: "P2", group: "Performance", scale: "METHOD", displayName: "PostalRates#rateFor",
  file: RATES_FILE, line: 40,
  summary: "The rate table is read from the rate service once per parcel of the same booking",
  direction: "read the rate table once per booking",
  confidence: "high",
});

const groupsOf = findings => findings.map((finding, order) => ({ id: `G${order + 1}`, possibleFindings: [finding] }));

const renderedWith = ({ findings, coveredPaths, verdicts, refutations, sweep }) => {
  const folder = createTemporaryFolder("laminar-test-plan-render-");
  const groups = groupsOf(findings || []);
  fs.mkdirSync(path.join(folder, "returns"), { recursive: true });
  fs.writeFileSync(path.join(folder, "review-abstractions.json"), JSON.stringify({ mode: "REPOSITORY", modeReason: "the tree holds every path of the change", counts: { files: 9, abstractions: 14 }, excluded: [], abstractions: [], abstractionsOfTheChange: [] }));
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ mode: "REPOSITORY", target: "/tmp/laminar-review/parcel-locker", notAnswered: [], counts: { codeUnderReview: 1 }, codeUnderReview: [] }));
  fs.writeFileSync(path.join(folder, "merge.json"), JSON.stringify({
    groups,
    coveredPaths: coveredPaths || [],
    dropped: [],
    sweep: sweep || { selected: 4, withAFinding: groups.length, noFindingByAJudge: 0, noFindingByTheScreen: 0, failed: 0, noFindingByAJudgeChecks: [], noFindingByTheScreenChecks: [], failedChecks: [] },
  }));
  const readerFile = path.join(folder, "returns", "verdicts.json");
  fs.writeFileSync(readerFile, JSON.stringify({
    verifierVerdict: "The change adds a booking endpoint and a pricing calculator. It moves no code.",
    verdicts: verdicts || groups.map(group => ({ itemId: group.id, decision: "keep" })),
    ...(refutations ? { refutations, notVerified: [] } : {}),
  }));
  new RenderStep(folder, readerFile).run().writeTo();
  const out = {
    review: fs.readFileSync(path.join(folder, "review.md"), "utf8"),
    evidence: fs.readFileSync(path.join(folder, "review-evidence.md"), "utf8"),
    sarif: JSON.parse(fs.readFileSync(path.join(folder, "review.sarif"), "utf8")),
  };
  fs.rmSync(folder, { recursive: true, force: true });
  return out;
};

const itemsOf = review => review.split("\n## Limits")[0].split("\n## ").slice(1).join("\n## ");

test("should print an integration test needed with the path it enters, exits and checks", () => {
  // given
  const findings = [integrationTestNeeded];

  // when
  const out = renderedWith({ findings: findings });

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
  const out = renderedWith({ findings: findings });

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
  const out = renderedWith({ findings: findings });

  // then
  assert.ok(out.review.includes("## Correctness · Detection\n\n### Test code\n\n1. Class `ShipmentAdmissionTest`"));
  assert.ok(out.review.includes("   - Unit Test to Remove: The admission tests repeat branches the booking tests already take."));
  assert.ok(out.review.includes("   - Taken by `ShipmentBookingControllerTest#shouldRejectAParcelLargerThanTheLargestLocker`; `ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker`."));
});

test("should print a partial path test with where it enters, where it stops and the part it leaves unverified", () => {
  // given
  const findings = [partialPathTest];

  // when
  const out = renderedWith({ findings: findings });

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
  const out = renderedWith({ findings: findings, coveredPaths: [coveredBooking] });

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
  const out = renderedWith({ findings: findings, coveredPaths: [coveredBooking] });

  // then
  const covered = "### Already covered\n\n- `ShipmentBookingController#book` by `ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker`";
  assert.ok(out.review.includes(`Unverified: The request mapping and the validation of the booking endpoint.\n   - Direction: ${BOOK_FIXES.CD7}\n   - Confidence: Moderate. To confirm: the change file and the tests file hold 11 tests and 7 were read; the booking requirement would close the item.\n\n${covered}\n\n## Performance`));
  assert.equal((out.review.match(/^## Correctness · Detection$/gm) || []).length, 1);
});

test("should print the covered paths alone under correctness when the review kept no correctness item", () => {
  // given
  const findings = [repeatedRetrieval];

  // when
  const out = renderedWith({ findings: findings, coveredPaths: [coveredBooking] });

  // then
  assert.ok(out.review.includes("## Correctness · Detection\n\n### Already covered\n\n- `ShipmentBookingController#book` by `ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker`\n\n## Performance"));
});

test("should print the covered paths under correctness when the review found nothing", () => {
  // given
  const findings = [];

  // when
  const out = renderedWith({ findings: findings, coveredPaths: [coveredBooking] });

  // then
  assert.ok(out.review.includes("## Findings\n\nNothing was found.\n\n## Correctness · Detection\n\n### Already covered\n\n- `ShipmentBookingController#book` by"));
});

const THE_MOCKED_SERVICE = "The test mocks the booking service at line 63, so the path stops above the exit boundary.";

const refutedBooking = [{ possibleFinding: 1, answer: "refuted", line: `${CONTROLLER_TEST_FILE}:63`, rule: "", reason: THE_MOCKED_SERVICE }];

const judgedWithNoFinding = check => ({ codeUnderReviewId: "U12", displayName: "parcel-locker", check });

const sweepOfTheTestPlan = ({ withAFinding, noFinding }) => ({
  selected: 4,
  withAFinding: withAFinding.length,
  noFindingByAJudge: noFinding.length,
  noFindingByTheScreen: 0,
  failed: 0,
  noFindingByAJudgeChecks: noFinding.map(judgedWithNoFinding),
  noFindingByTheScreenChecks: [],
  failedChecks: [],
});

test("should raise an integration test needed on a covered path the verifier rejects and print it nowhere as covered", () => {
  // given
  const verdicts = [{ possibleFinding: 1, decision: "reject", fact: THE_MOCKED_SERVICE }];
  const sweep = sweepOfTheTestPlan({ withAFinding: [], noFinding: ["CD4", "CD5", "CD6", "CD7"] });

  // when
  const out = renderedWith({ findings: [], coveredPaths: [coveredBooking], verdicts, refutations: refutedBooking, sweep });

  // then
  assert.doesNotMatch(out.review, /### Already covered/);
  assert.ok(out.review.includes("## Correctness · Detection\n\n### Production code\n\n1. Method `book` in `ShipmentBookingController`\n   - Integration Test Needed: The test mocks the booking service at line 63, so the path stops above the exit boundary.\n   - Path: enters at `ShipmentBookingController#book`, checks a light parcel is booked into a small locker."));
  assert.ok(out.review.includes("   - Confidence: Moderate. To confirm: the requirement behind this outcome, because the verifier found that `ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker` does not run this path."));
  assert.ok(out.review.includes("4 check(s), 1 finished with a finding, 3 finished with no finding (3 by a judge, 0 by the screen)"));
  assert.ok(out.evidence.includes(`Covered by, a claim the verifier rejected: \`${CONTROLLER_TEST_FILE}:63\`, \`ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker\``));
  assert.ok(out.evidence.includes(`Covered paths the verifier rejected, so each prints as an Integration Test Needed finding and nowhere as covered:\n- \`${CONTROLLER_FILE}:22\`, \`ShipmentBookingController#book\` by \`${CONTROLLER_TEST_FILE}:63\``));
  assert.deepEqual(out.sarif.runs[0].results.map(result => [result.ruleId, result.properties.confidence]), [["CD4", "moderate"]]);
});

const THE_SWEEP_WORDS = /(\d+) check\(s\), (\d+) finished with a finding, (\d+) finished with no finding \((\d+) by a judge/;

const sweepNumbersOf = text => (THE_SWEEP_WORDS.exec(text) || []).slice(1).map(Number);

const noFindingByAJudgeOf = evidence => (/## No finding, by a judge\n\n([\s\S]*?)\n\n## /.exec(evidence) || ["", ""])[1];

test("should leave the check of a covered path the verifier keeps under no finding by a judge", () => {
  // given
  const sweep = sweepOfTheTestPlan({ withAFinding: [], noFinding: ["CD4", "CD5", "CD6", "CD7"] });

  // when
  const out = renderedWith({ findings: [], coveredPaths: [coveredBooking], sweep });

  // then
  assert.deepEqual(sweepNumbersOf(out.review), [4, 0, 4, 4]);
  assert.ok(noFindingByAJudgeOf(out.evidence).startsWith("- parcel-locker: CD4\n"));
});

test("should quote the held test line of a kept covered path in the evidence file when the judge wrote no quote", () => {
  // given
  const quotedBooking = {
    ...coveredBooking,
    test: place(CONTROLLER_TEST_FILE, 63, "ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker"),
    quotes: [
      { file: CONTROLLER_FILE, line: 22, text: "ResponseEntity<ShipmentBooked> book(@RequestBody ShipmentRequest request) {", lineCheckResult: "HELD" },
      { file: CONTROLLER_TEST_FILE, line: 63, text: "mockMvc.perform(post(\"/shipments\").content(lightParcelToLindenhof))", lineCheckResult: "HELD" },
    ],
  };

  // when
  const out = renderedWith({ findings: [], coveredPaths: [quotedBooking] });

  // then
  assert.ok(out.evidence.includes(`  > ${CONTROLLER_TEST_FILE}:63: mockMvc.perform(post("/shipments").content(lightParcelToLindenhof))`));
});

test("should keep a covered path the verifier keeps under already covered", () => {
  // given
  const verdicts = [{ possibleFinding: 1, decision: "keep", fact: "The test posts to the booking endpoint and reads the stored shipment." }];

  // when
  const out = renderedWith({ findings: [], coveredPaths: [coveredBooking], verdicts, refutations: refutedBooking });

  // then
  assert.ok(out.review.includes("### Already covered"));
  assert.equal(out.sarif.runs[0].results.length, 0);
});

test("should print every test plan field with its place in the evidence file", () => {
  // given
  const findings = [integrationTestNeeded, unitTestNeeded, unitTestToRemove, partialPathTest];

  // when
  const out = renderedWith({ findings: findings });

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
  const out = renderedWith({ findings: findings, coveredPaths: [coveredBooking] });

  // then
  assert.ok(out.evidence.includes(`Covered paths:\n- \`${CONTROLLER_FILE}:22\`, \`ShipmentBookingController#book\` by \`${CONTROLLER_TEST_FILE}:63\`, \`ShipmentBookingControllerTest#shouldBookALightParcelIntoASmallLocker\`, checks a light parcel is booked into a small locker\n  > mockMvc.perform(post("/shipments").content(lightParcelToLindenhof))\n\n## Performance`));
});

test("should print what a variable finding shows a repository convention by as established in the evidence file", () => {
  // given
  const shortName = memberOf({
    check: "S2", group: "Simplicity", scale: "VARIABLE", displayName: "fee in ShipmentPricingCalculator#priceOf",
    abstraction: { displayName: "fee in ShipmentPricingCalculator#priceOf", scale: "VARIABLE", enclosing: "ShipmentPricingCalculator#priceOf" },
    file: CALCULATOR_FILE, line: 25, confidence: "high",
    summary: "The name fee reads as the whole fee while the value holds only the express surcharge",
    prediction: "the whole fee of the shipment", found: "the express surcharge in cents",
    established: "PostalRates names the same value expressSurchargeCents at line 31",
    direction: "rename the value for the surcharge it holds",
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
  const out = renderedWith({ findings: findings });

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
  const out = renderedWith({ findings: findings });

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
  const out = renderedWith({ findings: findings });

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
  const out = renderedWith({ findings: findings, coveredPaths: [coveredBooking] });

  // then
  assert.deepEqual(out.sarif.runs[0].results.map(result => result.ruleId), ["CD7"]);
  assert.equal(out.sarif.runs[0].results[0].properties.unverified, "the request mapping and the validation of the booking endpoint");
});
