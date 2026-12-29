import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createNarrowing } from "./matchFixture.mjs";
import {
  BASKET_NOTE_ID,
  BOTH_OTHERS_BY_RULE_ID_MAP,
  CHECKOUT_FOLDER_ID,
  CHECKS_OF_THE_COGNITIVE_FAILURES,
  FREE_SHIPPING_ID,
  RESULTS_FOLDER,
  SHIPPING_BANNER_ID,
  STAGE_COSTS,
  answerTheStages,
  createAnswerOfTheCheckout,
  createAnswerThatLeadsNowhere,
  createCheckoutFolder,
  createCheckoutHeading,
  createChecksThatAskTheWriter,
  createDecision,
  createRunFolder,
  createSameDecisionAnswer,
  createShippingRules,
  readFindingsFile,
  readReport,
  writeDecidedFindingsFile,
  writeResults,
} from "./resultsFixture.mjs";
import { createAnswerWithNoGroup } from "./unnamedPartFixture.mjs";

const RENDER_SCRIPTS_FOLDER = path.join(RESULTS_FOLDER, "../report");

const { CONSIDERATION_KEYS, FINDING_KEYS, REVIEW_RESULT_KEYS, stopOnAResultOutsideItsForm } = await import(path.join(RENDER_SCRIPTS_FOLDER, "ReviewResult.mjs"));
const { RenderStop } = await import(path.join(RENDER_SCRIPTS_FOLDER, "RenderStop.mjs"));
const { AbstractionPaths } = await import(path.join(RENDER_SCRIPTS_FOLDER, "AbstractionPaths.mjs"));

const createRunOfTheCheckout = (createAnswer = createAnswerOfTheCheckout, narrowings = undefined) => {
  const run = createRunFolder(createCheckoutFolder(), CHECKS_OF_THE_COGNITIVE_FAILURES, narrowings);
  answerTheStages(run, createAnswer);
  return run;
};

const createRunOfTheRules = () => {
  const run = createRunFolder(createShippingRules());
  answerTheStages(run, createSameDecisionAnswer(BOTH_OTHERS_BY_RULE_ID_MAP));
  return run;
};

const readFromTheHeading = (report, heading) => report.slice(report.indexOf(`${heading}\n`));

test("should report the checkout folder with its failure, sentence and source lines", () => {
  // given
  const run = createRunOfTheCheckout();

  // when
  writeResults(run);

  // then
  assert.equal(readReport(run.runFolder), `# Abstraction review

**Run** · document.md · 1 finding(s), 0 to consider, 0 decided, 0 not judged

## Findings

### Details that stand outside their part

Each detail stands beside the part that it belongs to, or that part has no name, so a reader must work out alone what belongs together.

#### checkout

Unnamed Part Failure, UP/detailsAmongParts:

- **storage** has no name here. Its details: CartRepository, VoucherRepository (lines 5-6).

2 checks ran: PF/misleadingName, UP/detailsAmongParts.
`);
});

test("should print the places in the order of the source and not of the answer", () => {
  // given
  const reversedStorage = { anyGroup: "some", groups: [{ members: [4, 3], thing: "storage" }] };
  const run = createRunOfTheCheckout(call => (call.label.startsWith("UP1 ") ? reversedStorage : createAnswerOfTheCheckout(call)));

  // when
  writeResults(run);

  // then
  assert.deepEqual(readFindingsFile(run.runFolder).findings[0].places.map(place => place.fromLine), [5, 6]);
});

test("should name the line of a statement that stands below and not repeat it in the sentence", () => {
  // given
  const run = createRunOfTheRules();

  // when
  writeResults(run);
  const report = readReport(run.runFolder);

  // then
  assert.ok(readFindingsFile(run.runFolder).findings[0].why.includes('"orders ship free above 50 euros"'));
  assert.ok(report.includes("The text answers 1 question in different ways: lines 1-3. (Incomplete Mental Model, IM/decisionInSeveralPlaces)"));
  assert.equal(report.split("orders ship free above 60 euros").length, 2);
});

test("should keep the keys of the findings file and name the joined abstractions", () => {
  // given
  const run = createRunOfTheRules();

  // when
  writeResults(run);
  const result = readFindingsFile(run.runFolder);

  // then
  assert.deepEqual(Object.keys(result), REVIEW_RESULT_KEYS);
  assert.deepEqual(Object.keys(result.findings[0]), FINDING_KEYS);
  assert.deepEqual(result.findings[0].joinedAbstractionIds, [SHIPPING_BANNER_ID, BASKET_NOTE_ID]);
  assert.deepEqual(result.findings[0].places.map(place => place.text), ["orders ship free above 50 euros", "orders ship free above 60 euros", "an order above 50 euros pays no shipping"]);
  assert.deepEqual(result.stageCosts, STAGE_COSTS);
});

const QUESTION = "Does the checkout read the carts and the vouchers on its own?";

const createRunWithAQuestion = () => {
  const run = createRunFolder(createCheckoutFolder(), createChecksThatAskTheWriter(CHECKS_OF_THE_COGNITIVE_FAILURES, "UP/detailsAmongParts", QUESTION));
  answerTheStages(run, createAnswerOfTheCheckout);
  return run;
};

test("should print a question to the writer under To consider and never among the findings", () => {
  // given
  const run = createRunWithAQuestion();

  // when
  writeResults(run);
  const report = readReport(run.runFolder);
  const result = readFindingsFile(run.runFolder);

  // then
  assert.ok(report.includes("0 finding(s), 1 to consider, 0 decided, 0 not judged"));
  assert.ok(!report.includes("## Findings"));
  assert.ok(readFromTheHeading(report, "## To consider").includes(`${QUESTION} (Unnamed Part Failure, UP/detailsAmongParts)`));
  assert.deepEqual(result.findings, []);
  assert.deepEqual(Object.keys(result.considerations[0]), CONSIDERATION_KEYS);
  assert.equal(result.considerations[0].consider, QUESTION);
  assert.deepEqual(result.considerations[0].places.map(place => place.fromLine), [5, 6]);
});

test("should print a decided question in the decided section with the decision", () => {
  // given
  const run = createRunWithAQuestion();
  const decidedFile = writeDecidedFindingsFile(run.runFolder, [createDecision({ checkId: "UP/detailsAmongParts", abstractionId: CHECKOUT_FOLDER_ID })]);

  // when
  writeResults(run, decidedFile);
  const report = readReport(run.runFolder);
  const result = readFindingsFile(run.runFolder);

  // then
  assert.ok(!report.includes("## To consider"));
  assert.ok(readFromTheHeading(report, "## Decided findings").includes(QUESTION));
  assert.ok(report.includes("- Question to the writer, decided by the writer (project convention, scope abstraction): "));
  assert.deepEqual(result.considerations, []);
  assert.deepEqual(result.decidedFindings, []);
  assert.equal(result.decidedConsiderations[0].consideration.consider, QUESTION);
});

test("should print a decided finding in its own section with the decision", () => {
  // given
  const run = createRunOfTheRules();
  const decidedFile = writeDecidedFindingsFile(run.runFolder, [createDecision()]);

  // when
  writeResults(run, decidedFile);
  const report = readReport(run.runFolder);

  // then
  assert.ok(!report.includes("## Findings"));
  assert.ok(readFromTheHeading(report, "## Decided findings").includes("- Decided by the writer (project convention, scope abstraction): the banner is a teaser"));
  assert.deepEqual(readFindingsFile(run.runFolder).findings, []);
});

test("should list a pair that a narrowing left out under the line that left it out", () => {
  // given
  const narrowing = createNarrowing("UP/detailsAmongParts", CHECKOUT_FOLDER_ID);
  const run = createRunOfTheCheckout(createAnswerOfTheCheckout, [narrowing]);

  // when
  writeResults(run);
  const section = readFromTheHeading(readReport(run.runFolder), "## Left out by a narrowing");

  // then
  assert.ok(section.includes(`### \`\` ${narrowing.line} \`\` (${narrowing.conventionsFile})`));
  assert.ok(section.includes("- checkout · UP/detailsAmongParts"));
});

test("should list a pair that is not judged at the end of the report, without its step", () => {
  // given
  const run = createRunOfTheCheckout(call => (call.label.startsWith("PF2 ") ? undefined : createAnswerOfTheCheckout(call)));

  // when
  writeResults(run);
  const end = readReport(run.runFolder).split("## Not judged")[1];

  // then
  assert.ok(end.includes("- checkout · PF/misleadingName"));
  assert.ok(!end.includes("whatEachStatementDoes"));
});

test("should hold the coverage counts of the coverage file", () => {
  // given
  const run = createRunOfTheCheckout();
  const countsByStatus = { "entered": 5, "read, and nothing found": 2, "not read": 1, "dropped by the quoted-name check": 3, "left out by the script": 4 };
  fs.writeFileSync(path.join(run.runFolder, "coverage.json"), JSON.stringify({ version: 3, countsByStatus, entries: [], failedSpans: [], unresolvedRelations: [] }));

  // when
  writeResults(run);

  // then
  assert.deepEqual(readFindingsFile(run.runFolder).coverage, { entered: 5, readAndNothingFound: 2, notRead: 1, droppedBySpanCheck: 3, leftOutByTheScript: 4 });
});

const NOT_READ = Object.freeze([
  { form: "java", reason: "calls inside the code are not read as relations" },
  { fromLine: 40, toLine: 44, form: "picture", reason: "no reader for pictures yet" },
  { fromLine: 29, toLine: 29, form: "picture", reason: "no reader for pictures yet" },
]);

const FOUND_TEXT = "FOUND: 0 abstractions, 0 relations\n";

const createRunWithAFoundFile = () => {
  const run = createRunOfTheCheckout();
  fs.writeFileSync(path.join(run.runFolder, "coverage.json"), JSON.stringify({ version: 3, countsByStatus: { "entered": 5 }, entries: [], notRead: NOT_READ, failedSpans: [], unresolvedRelations: [] }));
  fs.writeFileSync(path.join(run.runFolder, "found.md"), FOUND_TEXT);
  return run;
};

const readFoundFile = runFolder => fs.readFileSync(path.join(runFolder, "found.md"), "utf8");

test("should end with the checks that ran, the count of the places that were not read and the file that lists them", () => {
  // given
  const run = createRunWithAFoundFile();

  // when
  writeResults(run);

  // then
  assert.ok(readReport(run.runFolder).endsWith("\n2 checks ran: PF/misleadingName, UP/detailsAmongParts. 3 places were not read; `found.md` lists them.\n"));
  assert.deepEqual(readFindingsFile(run.runFolder).notRead, NOT_READ);
});

test("should add the coverage and the stage costs to the found file and not to the report", () => {
  // given
  const run = createRunWithAFoundFile();

  // when
  writeResults(run);

  // then
  assert.equal(readFoundFile(run.runFolder), `${FOUND_TEXT}
COVERAGE
entered: 5
read, and nothing found: 0
not read: 0
dropped by the quoted-name check: 0
left out by the script: 0

STAGE COSTS
stage 1, planned: 2 call(s), haiku, estimated $0.01
`);
  assert.ok(!readReport(run.runFolder).includes("estimated"));
});

test("should replace the counts of an earlier results step and keep the words that a reader added", () => {
  // given
  const run = createRunWithAFoundFile();
  writeResults(run);
  fs.appendFileSync(path.join(run.runFolder, "found.md"), "my own note\n");

  // when
  writeResults(run);
  const found = readFoundFile(run.runFolder);

  // then
  assert.equal(found.split("STAGE COSTS").length, 2);
  assert.ok(found.includes("my own note"));
});

test("should name the lines of the statements without a quote or a prediction when PF/misleadingName asks the writer about a heading", () => {
  // given
  const run = createRunFolder(createCheckoutHeading());
  answerTheStages(run, createAnswerThatLeadsNowhere);

  // when
  writeResults(run);
  const section = readFromTheHeading(readReport(run.runFolder), "## To consider");

  // then
  assert.ok(section.includes("Does the name checkout tell a reader what stands behind it? (Prediction Failure, PF/misleadingName)\n\n- Lines 3-6\n"), section);
  assert.ok(!section.includes("promises"));
});

test("should print no section that holds nothing", () => {
  // given
  const run = createRunOfTheCheckout(call => (call.label.startsWith("UP") ? createAnswerWithNoGroup(call) : createAnswerOfTheCheckout(call)));

  // when
  writeResults(run);

  // then
  assert.equal(readReport(run.runFolder), `# Abstraction review

**Run** · document.md · 0 finding(s), 0 to consider, 0 decided, 0 not judged

2 checks ran: PF/misleadingName, UP/detailsAmongParts.
`);
});

test("should stop when a finding holds a key outside the form", () => {
  // given
  const finding = { abstractionId: "a", abstractionPath: "A", failure: "f", checkId: "PF/misleadingName", why: "w", places: [], joinedAbstractionIds: [], fix: "rename it" };
  const result = { version: 5, source: "document.md", findings: [finding], considerations: [], decidedFindings: [], decidedConsiderations: [], leftOutByANarrowing: [], checksNotAsked: [], coverage: {}, notRead: [], stageCosts: [] };

  // when
  const checkTheResult = () => stopOnAResultOutsideItsForm(result);

  // then
  assert.throws(checkTheResult, RenderStop);
});

test("should join the names from the root into the path of an abstraction", () => {
  // given
  const abstractionsFile = { abstractions: [{ id: "x", name: "Order", innerAbstractionIds: ["y"] }, { id: "y", name: "discountValue", enclosingAbstractionId: "x", innerAbstractionIds: [] }] };

  // when
  const abstractionPaths = new AbstractionPaths(abstractionsFile);

  // then
  assert.equal(abstractionPaths.createAbstractionPath("y"), "Order / discountValue");
  assert.equal(abstractionPaths.createAbstractionPath("x"), "Order");
  assert.equal(abstractionPaths.createAbstractionPath("unknown"), "unknown");
});

const readLastLine = report => report.trimEnd().split("\n").at(-1);

test("should say that no check has a target when no check is asked", () => {
  // given
  const run = createRunFolder(createCheckoutFolder(), []);

  // when
  writeResults(run);

  // then
  assert.equal(readLastLine(readReport(run.runFolder)), "No check ran. No check has a target in this source.");
});

test("should point to the coverage file for the 1 place that was not read when the run wrote no found file", () => {
  // given
  const run = createRunOfTheCheckout();
  fs.writeFileSync(path.join(run.runFolder, "coverage.json"), JSON.stringify({ version: 3, countsByStatus: { "entered": 5 }, entries: [], notRead: NOT_READ.slice(0, 1), failedSpans: [], unresolvedRelations: [] }));

  // when
  writeResults(run);

  // then
  assert.equal(readLastLine(readReport(run.runFolder)), "2 checks ran: PF/misleadingName, UP/detailsAmongParts. 1 place was not read; `coverage.md` lists it.");
});

function addSources(runFolder, sourcePaths) {
  const filePath = path.join(runFolder, "abstractions.json");
  const file = JSON.parse(fs.readFileSync(filePath, "utf8"));
  for (const sourcePath of sourcePaths) {
    fs.copyFileSync(path.join(runFolder, "document.md"), path.join(runFolder, sourcePath));
    file.sources.push({ ...file.sources[0], path: sourcePath });
  }
  fs.writeFileSync(filePath, JSON.stringify(file));
}

test("should give the count of the sources in the run line when the review reads more than 3", () => {
  // given
  const run = createRunOfTheCheckout();
  addSources(run.runFolder, ["basket.md", "payment.md", "shipping.md"]);

  // when
  writeResults(run);

  // then
  assert.match(readReport(run.runFolder), /^\*\*Run\*\* · 4 sources · /m);
});
