import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const FIXTURE = path.join(here, "fixtures/design/repair-jobs-design-model.json");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { writeDesignText } = await import(path.join(scripts, "render/DesignText.mjs"));

const readFixture = () => JSON.parse(fs.readFileSync(FIXTURE, "utf8"));

test("should hold every class and every question when the fixture model is rendered", () => {
  // given
  const given = readFixture();

  // when
  const designText = writeDesignText(createDesignModel(given));

  // then
  for (const theClass of given.classes) assert.match(designText, new RegExp(`\\b${theClass.kindWord} ${theClass.name}\\b`));
  for (const question of given.decisions.questions) assert.ok(designText.includes(`### ${question.id}`), question.id);
});

test("should say on the first line that no conventions were found when the model found none", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const designText = writeDesignText(model);

  // then
  assert.match(designText.split("\n")[0], /^Project conventions: none found/);
});

test("should write the tree block before the decisions, questions and stops when the model is rendered", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const designText = writeDesignText(model);

  // then
  const headings = ["## Tree", "## Owners", "## Entries", "## Exits", "## Unit tests", "## Questions", "## Stops"].map(heading => designText.indexOf(heading));
  assert.ok(headings.every(position => position >= 0));
  assert.deepEqual(headings, [...headings].sort((first, second) => first - second));
});

test("should print a forecast as a guess when its evidence is churn", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const designText = writeDesignText(model);

  // then
  assert.match(designText, /new variant, a guess, because its evidence is churn/);
});

test("should mark each forecast line as an expectation, not evidence, when the model is rendered", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const designText = writeDesignText(model);

  // then
  assert.match(designText, /^ {2}- Forecast \(expectation, not evidence\): 6 months /m);
  assert.doesNotMatch(designText, /^ {2}- Forecast: /m);
});

test("should print a question answered by default as a decision taken by default", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const designText = writeDesignText(model);

  // then
  assert.match(designText, /Taken by default: fail fast\./);
});

test("should print each stop with its round and reason when the model holds a stop", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const designText = writeDesignText(model);

  // then
  assert.match(designText, /\| 1 \| behavior-the-design-did-not-decide \| `RepairJobErrorHandler#answerFailure` \|/);
});

test("should write design.md and a RESULT line when the command renders the fixture model", () => {
  // given
  const outPath = path.join(createTemporaryFolder("design-render-"), "design.md");

  // when
  const run = spawnSync(process.execPath, [path.join(scripts, "renderDesign.mjs"), "--model", FIXTURE, "--out", outPath], { encoding: "utf8" });

  // then
  assert.equal(run.status, 0);
  assert.match(run.stdout, /^RESULT \{"design":".*design\.md","classes":28,"questions":3\}/m);
  assert.match(fs.readFileSync(outPath, "utf8"), /## Tree/);
});

test("should print the UML mark of each visibility of a method when the model gives it", () => {
  // given
  const given = readFixture();
  const jobCompletion = given.classes.find(theClass => theClass.name === "JobCompletion");
  jobCompletion.methods = [
    { visibility: "public", name: "completeJob", parameters: [], returns: "CompletedJob" },
    { visibility: "protected", name: "JobCompletion", parameters: [{ name: "repairDesk", type: "RepairDesk" }] },
    { visibility: "protected", name: "closeJob", parameters: [] },
    { visibility: "package", name: "findOpenJob", parameters: [] },
    { visibility: "package-private", name: "countOpenJobs", parameters: [], returns: "int" },
    { visibility: "private", name: "priceWork", parameters: [] },
    { visibility: "internal", name: "reopenJob", parameters: [] },
    { name: "describeJob", parameters: [], returns: "String" },
  ];

  // when
  const designText = writeDesignText(createDesignModel(given));

  // then
  assert.match(designText, /^ +\+ completeJob\(\): CompletedJob$/m);
  assert.match(designText, /^ +# JobCompletion\(repairDesk: RepairDesk\)$/m);
  assert.match(designText, /^ +# closeJob\(\)$/m);
  assert.match(designText, /^ +~ findOpenJob\(\)$/m);
  assert.match(designText, /^ +~ countOpenJobs\(\): int$/m);
  assert.match(designText, /^ +- priceWork\(\)$/m);
  assert.match(designText, /^ +internal reopenJob\(\)$/m);
  assert.match(designText, /^ +\+ describeJob\(\): String$/m);
});

test("should print the UML mark of a field only when the model gives the field a visibility", () => {
  // given
  const given = readFixture();
  const jobCompletion = given.classes.find(theClass => theClass.name === "JobCompletion");
  jobCompletion.fields = [
    { visibility: "public", name: "MAX_OPEN_JOBS", type: "int" },
    { visibility: "protected", name: "repairDesk", type: "RepairDesk" },
    { visibility: "package", name: "jobInvoicing", type: "JobInvoicing" },
    { visibility: "private", name: "customerMessenger", type: "CustomerMessenger" },
    { name: "completionClock", type: "Clock" },
  ];

  // when
  const designText = writeDesignText(createDesignModel(given));

  // then
  assert.match(designText, /^ +\+ MAX_OPEN_JOBS: int$/m);
  assert.match(designText, /^ +# repairDesk: RepairDesk$/m);
  assert.match(designText, /^ +~ jobInvoicing: JobInvoicing$/m);
  assert.match(designText, /^ +- customerMessenger: CustomerMessenger$/m);
  assert.match(designText, /^ +completionClock: Clock$/m);
});

test("should print the uses of each method under its calls when the model is rendered", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const designText = writeDesignText(model);

  // then
  assert.match(designText, /\+ priceWork\(work: WorkDone\): List<InvoiceLine>\n\s+calls InvoicePricing#priceLines\n\s+uses invoicePricing, findUsedPartByNumberMap\n/);
});

test("should print the script cases, the findings and an integration object of no entry when the model holds them", () => {
  // given
  const given = readFixture();
  given.decisions.scriptCases = [{ code: "cycle", name: "JobCompletion", text: "the classes reach each other in a cycle", reason: "The edge reads a type | of a comment." }];
  given.decisions.findings = [{ number: 3, closedBy: "InvoicePricing#priceLines" }, { number: 5, reason: "outside the change", says: "its cause lines stay" }, { run: 2, number: 1, closedBy: "split the price out of the desk" }];
  given.decisions.tests.integration.push({ entry: "RepairDesk#openJob", file: "src/test/java/DeskTest.java", substitutes: [], tests: ["shouldOpenAJobWhenTheCustomerIsKnown"] });

  // when
  const designText = writeDesignText(createDesignModel(given));

  // then
  assert.match(designText, /## Defects of the script\n\n\| Code \| Name \| Text \| Reason \|\n\|---\|---\|---\|---\|\n\| cycle \| `JobCompletion` \| the classes reach each other in a cycle \| The edge reads a type \\\| of a comment\. \|/);
  assert.match(designText, /- 3: closed by `InvoicePricing#priceLines`\n- 5: left, outside the change: its cause lines stay\n- shape run 2, item 1: closed by `split the price out of the desk`/);
  assert.match(designText, /- Defect of the model: the integration tests in `src\/test\/java\/DeskTest\.java` name the entry `RepairDesk#openJob`, which decisions\.entries does not hold/);
});

test("should leave a blank line before the findings when the model holds no question", () => {
  // given
  const given = readFixture();
  given.decisions.questions = [];
  for (const exit of given.decisions.exits) delete exit.failure.question;

  // when
  const designText = writeDesignText(createDesignModel(given));

  // then
  assert.match(designText, /## Questions\n\nNone\.\n\n## Findings/);
});

test("should escape a bar in a stop when the stops table is rendered", () => {
  // given
  const given = readFixture();
  given.decisions.stops[0].says = "The status is 400 | 422.";

  // when
  const designText = writeDesignText(createDesignModel(given));

  // then
  assert.match(designText, /\| The status is 400 \\\| 422\. \|$/m);
});

test("should list each class under its folder when the folder path ends in a slash", () => {
  // given
  const given = readFixture();
  for (const folder of given.folders) folder.path = `${folder.path}/`;

  // when
  const designText = writeDesignText(createDesignModel(given));

  // then
  assert.doesNotMatch(designText, /listed in no folder|\/\/ \[/);
  assert.match(designText, /^src\/main\/java\/com\/example\/workshop\/completion\/ \[created\]$/m);
});

test("should print each changed class that computes and has no unit tests", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const designText = writeDesignText(model);

  // then
  assert.match(designText, /- `FinishJobRequest` computes and has no unit tests/);
  assert.doesNotMatch(designText, /- `InvoicePricing` computes and has no unit tests/);
});

test("should print each response of an entry with its outcome, status and type", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const designText = writeDesignText(model);

  // then
  assert.match(designText, /- Response: the job is not open: 409, `FailureResponse`\n/);
});

test("should write under each created class the classes that use it and list each existing defect in its own section", () => {
  // given
  const given = readFixture();
  given.decisions.existingDefects = [{ class: "RepairDesk", member: "clock", defect: "the field holds a bare zone name", fix: "takes Clock", group: 4 }];

  // when
  const designText = writeDesignText(createDesignModel(given));

  // then
  assert.match(designText, /class JobInvoicing[^\n]*\n {6}used by JobCompletion\n/);
  assert.match(designText, /class JobCompletion[^\n]*\n {6}used by no class of the model, and through ApiForCompletingJobs by its users\n/);
  assert.match(designText, /## Existing defects of modified classes\n\n- `RepairDesk#clock`: the field holds a bare zone name; fixed in migration group 4: takes Clock\n/);
});

test("should print an answer given on the author's delegation with who gave it", () => {
  // given
  const given = readFixture();
  const question = given.decisions.questions[0];
  question.answer = { option: question.options[0].name, by: "delegate", says: "the workshop lead" };

  // when
  const designText = writeDesignText(createDesignModel(given));

  // then
  assert.ok(designText.includes(`Answered on the author's delegation by the workshop lead: ${question.options[0].name}.`));
});

test("should print an existing defect that is not fixed with its reason", () => {
  // given
  const given = readFixture();
  given.decisions.existingDefects = [{ class: "RepairDesk", member: "clock", defect: "the field holds a bare zone name", notFixed: "the clock moves to the shared module next quarter" }];

  // when
  const designText = writeDesignText(createDesignModel(given));

  // then
  assert.match(designText, /- `RepairDesk#clock`: the field holds a bare zone name; not fixed: the clock moves to the shared module next quarter\n/);
});

test("should print each finding open after the ceiling in its own section with its intended change", () => {
  // given
  const given = readFixture();
  given.decisions.findings = [{ run: 3, number: 2, openAfterCeiling: "move the part lookup into PartsCatalogue" }];

  // when
  const designText = writeDesignText(createDesignModel(given));

  // then
  assert.match(designText, /## Open after the ceiling\n\n- shape run 3, item 2: move the part lookup into PartsCatalogue\n/);
});

test("should print the decided reason after the intended change of a finding open after the ceiling and keep it out of the findings", () => {
  // given
  const given = readFixture();
  given.decisions.findings = [{ run: 3, number: 2, openAfterCeiling: "move the part lookup into PartsCatalogue", reason: "fix apart", says: "the catalogue moves with the stock change", decidedBy: "user" }];

  // when
  const designText = writeDesignText(createDesignModel(given));

  // then
  assert.match(designText, /## Open after the ceiling\n\n- shape run 3, item 2: move the part lookup into PartsCatalogue; left, fix apart, decided by user: the catalogue moves with the stock change\n/);
  assert.doesNotMatch(designText, /## Findings\n\n- shape run 3/);
});

test("should print 1 row per round with its loop line and the dollars so far when the round records are given", () => {
  // given
  const model = createDesignModel(readFixture());
  const createRecord = (round, open, loopLine, dollars) => ({
    round,
    counts: { findings: open, open, withAReason: 0, closedByAnAnswer: 0, carried: 0, toTheDesigner: open, toTheWriters: 0, stillOpen: 0 },
    loopLine,
    dollars,
  });
  const roundRecords = [
    createRecord(1, 2, { word: "continue", code: "first-round" }, { round: 1.5, soFar: 1.5 }),
    createRecord(2, 0, { word: "pass", code: "open-count-zero" }, { round: null, soFar: 1.5 }),
  ];

  // when
  const designText = writeDesignText(model, roundRecords);
  const designTextWithoutRounds = writeDesignText(model);

  // then
  assert.match(designText, /## Rounds\n\n\| Round \| Findings \| Open \|.*\n\|---\|/);
  assert.ok(designText.includes("| 1 | 2 | 2 | 0 | 0 | 0 | 2 | 0 | 0 | continue first-round | 1.50 | 1.50 |"));
  assert.ok(designText.includes("| 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | pass open-count-zero | not given | 1.50 |"));
  assert.ok(!designTextWithoutRounds.includes("## Rounds"));
});

test("should write the placement of an owner beside the owner when the model is rendered", () => {
  // given
  const given = readFixture();
  given.decisions.owners[0].placement = "RepairJob holds the state of the job, so whether it can be finished stands there";

  // when
  const designText = writeDesignText(createDesignModel(given));

  // then
  const lines = designText.split("\n");
  const ownerAt = lines.findIndex(line => line.startsWith("- whether a repair job can be finished: owned by `RepairJob#isOpen`"));
  assert.equal(lines[ownerAt + 1], "  - Placement: RepairJob holds the state of the job, so whether it can be finished stands there");
});

test("should print each removed test with its file, its class and why, and no section where the design removes no test", () => {
  // given
  const given = readFixture();
  given.decisions.tests.removed = [{ class: "InvoicePricing", file: "src/test/java/com/example/workshop/invoicing/InvoicePricingTest.java", test: "shouldRejectALabourLineWhenItsMinutesAreNegative", why: "the check of the minutes moves to FinishJobRequest" }];

  // when
  const designText = writeDesignText(createDesignModel(given));
  const fixtureText = writeDesignText(createDesignModel(readFixture()));

  // then
  assert.match(designText, /## Removed tests\n\n- `shouldRejectALabourLineWhenItsMinutesAreNegative` of `src\/test\/java\/com\/example\/workshop\/invoicing\/InvoicePricingTest.java`, by `InvoicePricing`: the check of the minutes moves to FinishJobRequest\n/);
  assert.doesNotMatch(fixtureText, /## Removed tests/);
});

test("should list each renamed configuration key with its reason between the tree and the owners", () => {
  // given
  const given = readFixture();
  given.decisions.renamedKeys = [{ oldKey: "shop.orders.max-retries", newKey: "shop.orders.retry-limit", reason: "The first try counts too." }];

  // when
  const designText = writeDesignText(createDesignModel(given));

  // then
  assert.match(designText, /```\n\n## Renamed configuration keys\n\n- `shop\.orders\.retry-limit` \(renamed from `shop\.orders\.max-retries`\): The first try counts too\.\n\n## Owners/);
});

test("should write no section of renamed configuration keys when the model renames none", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const designText = writeDesignText(model);

  // then
  assert.doesNotMatch(designText, /Renamed configuration keys/);
});
