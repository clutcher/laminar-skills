import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const GRADER = path.resolve(here, "../../../../../plugins/laminar/evals/grade-one-shot.mjs");
const STORED_SELF_CHECK_RUNS = path.resolve(here, "../../../../../.workspace/eval-runs/self-check");

const RANGE = "main...change";

const FOLDER = "src/main/java/org/example/library/loan";
const CHANGED_FILE = `${FOLDER}/LoanDesk.java`;
const ADDED_FILE = `${FOLDER}/LoanRenewalController.java`;
const UNCHANGED_FILE = `${FOLDER}/LoanRepository.java`;
const OTHER_FOLDER = "src/main/java/org/example/library/member";

// LoanDesk.java changes only its line 4 on the branch change, so line 4 is on the change and line 2 is not.
const CHANGED_LINE = 4;
const UNCHANGED_LINE = 2;

const git = (repository, ...args) => execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args], { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });

const writeFile = (folder, filePath, text) => {
  fs.mkdirSync(path.dirname(path.join(folder, filePath)), { recursive: true });
  fs.writeFileSync(path.join(folder, filePath), text);
};

const buildTheRepository = () => {
  const repository = createTemporaryFolder("laminar-one-shot-repository-");
  git(repository, "init", "--quiet", "--initial-branch=main");
  writeFile(repository, CHANGED_FILE, "class LoanDesk {\n  int days = 14;\n  void lend() {}\n  void renew() {}\n}\n");
  writeFile(repository, UNCHANGED_FILE, "interface LoanRepository {}\n");
  writeFile(repository, `${OTHER_FOLDER}/Member.java`, "record Member() {}\n");
  git(repository, "add", "-A");
  git(repository, "commit", "--quiet", "-m", "base");
  git(repository, "checkout", "--quiet", "-b", "change");
  writeFile(repository, CHANGED_FILE, "class LoanDesk {\n  int days = 14;\n  void lend() {}\n  Loan renew(String loanId) { return null; }\n}\n");
  writeFile(repository, ADDED_FILE, "class LoanRenewalController {\n  void renewLoan() {}\n}\n");
  git(repository, "add", "-A");
  git(repository, "commit", "--quiet", "-m", "change");
  return repository;
};

const REPOSITORY = buildTheRepository();

const createResult = ({ displayName, check = "S2", scale = "METHOD", file = CHANGED_FILE, line = CHANGED_LINE, level = "warning", testCode = false, baselineState = "new", suppressions }) => ({
  ruleId: check,
  level,
  baselineState,
  ...(suppressions ? { suppressions } : {}),
  message: { text: `${check} on ${displayName}` },
  locations: [{ physicalLocation: { artifactLocation: { uri: file }, ...(line ? { region: { startLine: line } } : {}) }, logicalLocations: [{ fullyQualifiedName: displayName }] }],
  properties: { abstraction: displayName, scale, changeKind: "modified", test_code: testCode, check },
});

const writeTheReview = (results, codeUnderReview = []) => {
  const folder = createTemporaryFolder("laminar-one-shot-review-");
  fs.writeFileSync(path.join(folder, "review.sarif"), JSON.stringify({ runs: [{ tool: {}, results }] }));
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ codeUnderReview }));
  return folder;
};

const FINISHED_GROUP = group => ({ group, outcome: "finished", files: [], filled: [], build: { result: "passed" }, selfCheck: { kept: [], fixed: 0, recorded: {} } });

const writeTheResults = ({ outcome = "ready", groups = [FINISHED_GROUP(1), FINISHED_GROUP(2)], selfChecks = null, model = null, findings = null, roundCounts = null, shapeRuns = 0 } = {}) => {
  const results = createTemporaryFolder("laminar-one-shot-results-");
  writeFile(results, "plans/1/outcome.json", JSON.stringify({ plan: 1, outcome, questions: [], considerations: [], stop: null }));
  if (outcome === "ready") writeFile(results, "writers-return.json", JSON.stringify({ groups }));
  if (selfChecks) writeFile(results, "plans/1/self-check.json", JSON.stringify(selfChecks));
  if (model) writeFile(results, "design-model.json", JSON.stringify(model));
  if (findings) writeFile(results, "findings.json", JSON.stringify(findings));
  if (roundCounts) writeFile(results, "rounds/1/counts.json", JSON.stringify(roundCounts));
  for (let run = 1; run <= shapeRuns; run++) fs.mkdirSync(path.join(results, "shape-runs", String(run)), { recursive: true });
  return results;
};

const writeTheBuild = (result = "passed", testsRun = 12, testsFailed = 0) => {
  const buildFile = path.join(createTemporaryFolder("laminar-one-shot-build-"), "build.txt");
  fs.writeFileSync(buildFile, `BUILD SUCCESSFUL\nbuild: ${result}\ntests: ${testsRun} run, ${testsFailed} failed\n`);
  return buildFile;
};

const PLANTED_EXPECTED = "# a case\n\n## Design\n\n1. Method `LoanRenewalController#renewLoan`\n   - Leaked Details\n   - Judge: design-leaked-details\n\n## Level 1\n\n- checkDesign: no defect\n";

const writeTheChangeDiff = plantedFiles => plantedFiles.map(filePath => `diff --git a/${filePath} b/${filePath}\n--- a/${filePath}\n+++ b/${filePath}\n@@ -1 +1 @@\n-old\n+new\n`).join("");

// The case folder of a planted change: expected.md, and change.diff beside it with the files the planted change touched.
const writeTheExpected = (text = PLANTED_EXPECTED, plantedFiles = [CHANGED_FILE, ADDED_FILE]) => {
  const caseFolder = createTemporaryFolder("laminar-one-shot-expected-");
  fs.writeFileSync(path.join(caseFolder, "change.diff"), writeTheChangeDiff(plantedFiles));
  const expectedFile = path.join(caseFolder, "expected.md");
  fs.writeFileSync(expectedFile, text);
  return expectedFile;
};

// A list of the case, such as the known findings of the base, written into a new folder.
const writeTheCaseList = (fileName, list) => {
  const listFile = path.join(createTemporaryFolder("laminar-one-shot-case-list-"), fileName);
  fs.writeFileSync(listFile, JSON.stringify(list));
  return listFile;
};

const gradeTheRun = ({ review, results, build = writeTheBuild(), inputReview, expected = writeTheExpected(), known, decided, repository = REPOSITORY, runRange, usage = [], withoutTheReview = false }) => {
  const jsonFile = path.join(createTemporaryFolder("laminar-one-shot-grade-"), "grade.json");
  const args = [GRADER, "--results", results, "--json", jsonFile];
  if (!withoutTheReview) args.push("--review", review, "--repo", repository, "--range", RANGE, "--build", build);
  if (runRange) args.push("--run-range", runRange);
  if (inputReview) args.push("--input-review", inputReview, "--expected", expected);
  if (known) args.push("--known", known);
  if (decided) args.push("--decided", decided);
  for (const usageFile of usage) args.push("--usage", usageFile);
  const answered = spawnSync(process.execPath, args, { encoding: "utf8" });
  const grade = fs.existsSync(jsonFile) ? JSON.parse(fs.readFileSync(jsonFile, "utf8")) : null;
  return { status: answered.status, stdout: answered.stdout, stderr: answered.stderr, grade };
};

test("should count a kept finding on a class of an added file as kept on the change", () => {
  const review = writeTheReview([createResult({ displayName: "LoanRenewalController", scale: "CLASS", file: ADDED_FILE, line: 1 })]);

  const graded = gradeTheRun({ review, results: writeTheResults() });

  assert.equal(graded.status, 1);
  assert.equal(graded.grade.review.kept.byScale.class, 1);
  assert.equal(graded.grade.oneShot, false);
  assert.match(graded.stdout, /^one shot: no · kept on the change 1 \(application 0 · module 0 · class 1 · method 0 · variable 0; test code 0\)/m);
});

test("should count a kept method finding on a changed line of a modified file as kept on the change", () => {
  const review = writeTheReview([createResult({ displayName: "LoanDesk#renew", line: CHANGED_LINE })]);

  const graded = gradeTheRun({ review, results: writeTheResults() });

  assert.equal(graded.grade.review.kept.byScale.method, 1);
  assert.deepEqual(graded.grade.review.kept.byTrack, { SIMPLICITY: 1 });
});

test("should leave a kept finding on an unchanged line of a changed file apart when the change did not touch the line", () => {
  const review = writeTheReview([createResult({ displayName: "LoanDesk#days", scale: "VARIABLE", line: UNCHANGED_LINE })]);

  const graded = gradeTheRun({ review, results: writeTheResults() });

  assert.equal(graded.status, 0);
  assert.equal(graded.grade.review.kept.total, 0);
  assert.deepEqual(graded.grade.review.apart, { "not on the change": 1 });
});

test("should leave a kept finding on an unchanged file apart when the change did not touch the file", () => {
  const review = writeTheReview([createResult({ displayName: "LoanRepository", scale: "CLASS", file: UNCHANGED_FILE, line: 1 })]);

  const graded = gradeTheRun({ review, results: writeTheResults() });

  assert.equal(graded.grade.review.kept.total, 0);
  assert.equal(graded.grade.oneShot, true);
});

test("should count a note on the change as to consider and not as open when the review only asks", () => {
  const review = writeTheReview([createResult({ displayName: "LoanDesk#renew", level: "note" })]);

  const graded = gradeTheRun({ review, results: writeTheResults() });

  assert.equal(graded.grade.review.toConsiderOnTheChange, 1);
  assert.equal(graded.grade.oneShot, true);
  assert.match(graded.stdout, /^one shot: yes · kept on the change 0 .* · to consider 1 · decided 0 · carried but changed since 0 · stops 0 · build passed · rounds 1 · \$0\.00$/m);
});

test("should count a module finding as kept on the change when its folder holds a changed file", () => {
  const review = writeTheReview([
    createResult({ displayName: FOLDER, check: "S5", scale: "MODULE", file: FOLDER, line: null }),
    createResult({ displayName: OTHER_FOLDER, check: "S5", scale: "MODULE", file: OTHER_FOLDER, line: null }),
  ]);

  const graded = gradeTheRun({ review, results: writeTheResults() });

  assert.equal(graded.grade.review.kept.byScale.module, 1);
  assert.deepEqual(graded.grade.review.apart, { "not on the change": 1 });
});

test("should count a test-code finding in the test code share when the finding stands on a test", () => {
  const review = writeTheReview([createResult({ displayName: "LoanRenewalController#renewLoan", check: "CD2", file: ADDED_FILE, line: 2, testCode: true })]);

  const graded = gradeTheRun({ review, results: writeTheResults() });

  assert.equal(graded.grade.review.kept.testCode, 1);
  assert.deepEqual(graded.grade.review.kept.byTrack, { TEST_METHOD: 1 });
});

test("should leave a finding apart as not new when its baseline state is not new", () => {
  const review = writeTheReview([createResult({ displayName: "LoanDesk#renew", baselineState: "unchanged" })]);

  const graded = gradeTheRun({ review, results: writeTheResults() });

  assert.deepEqual(graded.grade.review.apart, { "not new": 1 });
  assert.equal(graded.grade.oneShot, true);
});

test("should count a suppressed result as decided by the design and never as open when the design decided it", () => {
  const suppressions = [{ kind: "external", status: "accepted", justification: "the design keeps the name" }];
  const review = writeTheReview([createResult({ displayName: "LoanDesk#renew", suppressions })]);

  const graded = gradeTheRun({ review, results: writeTheResults() });

  assert.equal(graded.status, 0);
  assert.deepEqual(graded.grade.review.apart, { "decided by the design": 1 });
  assert.equal(graded.grade.review.kept.total, 0);
});

test("should place a kept finding off the change on a known key of the base apart as known of the base and never count it open", () => {
  const known = writeTheCaseList("known-findings-of-the-base.json", [{ displayName: "LoanRepository", check: "P3", foundBy: "base-review-001", says: "measured on the base" }]);
  const review = writeTheReview([createResult({ displayName: "LoanRepository", check: "P3", scale: "CLASS", file: UNCHANGED_FILE, line: 1 })]);

  const graded = gradeTheRun({ review, results: writeTheResults(), known });

  assert.equal(graded.status, 0);
  assert.deepEqual(graded.grade.review.apart, { "known of the base": 1 });
  assert.match(graded.stdout, /^ {2}known of the base: class P3 LoanRepository /m);
  assert.match(graded.stdout, /^one shot: yes .* · carried but changed since 0 · known of the base 1 · stops /m);
});

test("should count a kept finding on a known key of the base as kept on the change when the run changed its code", () => {
  const known = writeTheCaseList("known-findings-of-the-base.json", [{ displayName: "LoanDesk", check: "P3", foundBy: "base-review-001", says: "measured on the base" }]);
  const review = writeTheReview([createResult({ displayName: "LoanDesk", check: "P3", scale: "CLASS", line: 1 })]);

  const graded = gradeTheRun({ review, results: writeTheResults(), known });

  assert.equal(graded.status, 1);
  assert.equal(graded.grade.review.kept.total, 1);
  assert.deepEqual(graded.grade.review.apart, {});
});

test("should stop with exit 2 when an entry of the known findings of the base names no foundBy", () => {
  const known = writeTheCaseList("known-findings-of-the-base.json", [{ displayName: "LoanDesk", check: "P3", says: "measured on the base" }]);

  const graded = gradeTheRun({ review: writeTheReview([]), results: writeTheResults(), known });

  assert.equal(graded.status, 2);
  assert.match(graded.stderr, /known\[0\] .* names no displayName, check, foundBy, says as text/);
});

test("should count no stop when every group finished", () => {
  const graded = gradeTheRun({ review: writeTheReview([]), results: writeTheResults() });

  assert.equal(graded.grade.writers.stops, 0);
  assert.equal(graded.grade.writers.counts.finished, 2);
  assert.equal(graded.grade.oneShot, true);
});

test("should count the stop by its reason when 1 group stopped", () => {
  const stopped = { group: 2, outcome: "stopped", files: [], stop: { reason: "behavior-the-design-did-not-decide", at: "RenewalMail", says: "the subject is not given" } };

  const graded = gradeTheRun({ review: writeTheReview([]), results: writeTheResults({ groups: [FINISHED_GROUP(1), stopped] }) });

  assert.equal(graded.status, 1);
  assert.equal(graded.grade.writers.stops, 1);
  assert.deepEqual(graded.grade.writers.stopsByReason, { "behavior-the-design-did-not-decide": 1 });
});

test("should count a group with no answer as stopped without a reason when the writer returned nothing", () => {
  const noAnswer = { group: 2, outcome: "no answer", files: [], stop: { reason: "stopped-without-a-reason" } };

  const graded = gradeTheRun({ review: writeTheReview([]), results: writeTheResults({ groups: [FINISHED_GROUP(1), noAnswer] }) });

  assert.equal(graded.grade.writers.counts["no answer"], 1);
  assert.deepEqual(graded.grade.writers.stopsByReason, { "stopped-without-a-reason": 1 });
  assert.equal(graded.grade.oneShot, false);
});

test("should count a finished group with a failed build as a stop when its build failed", () => {
  const failedBuild = { ...FINISHED_GROUP(2), build: { result: "failed" } };

  const graded = gradeTheRun({ review: writeTheReview([]), results: writeTheResults({ groups: [FINISHED_GROUP(1), failedBuild] }) });

  assert.equal(graded.grade.writers.buildFailed, 1);
  assert.equal(graded.grade.writers.stops, 1);
});

test("should read the self-check of each group from self-check.json when the results folder holds it", () => {
  const selfChecks = [{ group: 1, kept: [{ number: 1 }, { number: 2 }], fixed: 1, recorded: { "changes-the-model": 1 }, needsModelChange: [{ number: 2 }] }, { group: 2, notRun: "the build failed" }];

  const graded = gradeTheRun({ review: writeTheReview([]), results: writeTheResults({ selfChecks }) });

  assert.deepEqual(graded.grade.writers.groups[0].selfCheck, { kept: 2, fixed: 1, recorded: { "changes-the-model": 1 }, needsModelChange: 1 });
  assert.deepEqual(graded.grade.writers.groups[1].selfCheck, { notRun: "the build failed" });
});

test("should grade the run as not one shot with no review when plan 1 ends in a question", () => {
  const graded = gradeTheRun({ results: writeTheResults({ outcome: "question" }), withoutTheReview: true });

  assert.equal(graded.status, 1);
  assert.equal(graded.grade.planOutcome, "question");
  assert.equal(graded.grade.writers.ran, false);
  assert.match(graded.stdout, /^review: not run$/m);
});

test("should grade the run as not one shot when no test ran", () => {
  const graded = gradeTheRun({ review: writeTheReview([]), results: writeTheResults(), build: writeTheBuild("passed", 0, 0) });

  assert.equal(graded.grade.oneShot, false);
  assert.match(graded.stdout, /· build failed ·/);
});

test("should print the older pass rule and the shape runs when the results folder holds them", () => {
  const roundCounts = { round: 1, counts: { open: 0 }, loopLine: { word: "pass", code: "open-count-zero", text: "" } };

  const graded = gradeTheRun({ review: writeTheReview([]), results: writeTheResults({ roundCounts, shapeRuns: 2 }) });

  assert.match(graded.stdout, /^older rule: round 1 open 0 · loop pass open-count-zero$/m);
  assert.match(graded.stdout, /^plan 1: ready · shape runs 2$/m);
});

test("should sum the cost of every usage file by its part when usage files are given", () => {
  const usageFolder = createTemporaryFolder("laminar-one-shot-usage-");
  fs.writeFileSync(path.join(usageFolder, "usage-designer.json"), JSON.stringify({ dollars: 3.1, agents: 1, new_tokens: 100 }));
  fs.writeFileSync(path.join(usageFolder, "usage-review.json"), JSON.stringify({ dollars: 2.4, agents: 90, new_tokens: 900 }));

  const graded = gradeTheRun({ review: writeTheReview([]), results: writeTheResults(), usage: [path.join(usageFolder, "usage-designer.json"), path.join(usageFolder, "usage-review.json")] });

  assert.equal(graded.grade.cost.dollars, 5.5);
  assert.match(graded.stdout, /^cost: designer \$3\.10 · review \$2\.40 · total \$5\.50 · agents 91 · new tokens 1000$/m);
});

test("should stop with exit 2 when the results folder holds no plan outcome", () => {
  const graded = gradeTheRun({ results: createTemporaryFolder("laminar-one-shot-empty-"), withoutTheReview: true });

  assert.equal(graded.status, 2);
  assert.match(graded.stderr, /plan: .*outcome\.json is missing/);
});

test("should stop with exit 2 when plan 1 is ready and no review is given", () => {
  const graded = gradeTheRun({ results: writeTheResults(), withoutTheReview: true });

  assert.equal(graded.status, 2);
  assert.match(graded.stderr, /--review, --repo and --range are needed/);
});

const INPUT_REVIEW_MD = "## Simplicity\n\n1. Class `LoanDesk`\n   - Unnamed Part Failure\n2. Method `renew` in `LoanDesk`\n   - Open Construct Overload\n\n## Design\n\n3. Method `renewLoan` in `LoanRenewalController`\n   - Leaked Details\n";

const writeTheInputReview = (results = [
  createResult({ displayName: "LoanDesk", check: "S5", scale: "CLASS", line: 1 }),
  createResult({ displayName: "LoanDesk#renew", check: "S6" }),
  createResult({ displayName: "LoanRenewalController#renewLoan", check: "D3", file: ADDED_FILE, line: 2 }),
], reviewText = INPUT_REVIEW_MD) => {
  const folder = createTemporaryFolder("laminar-one-shot-input-review-");
  fs.writeFileSync(path.join(folder, "review.sarif"), JSON.stringify({ runs: [{ tool: {}, results }] }));
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ codeUnderReview: [] }));
  fs.writeFileSync(path.join(folder, "review.md"), reviewText);
  return folder;
};

test("should grade each stored finding as left, back or closed when the input is a stored review", () => {
  const model = { decisions: { findings: [{ number: 1, reason: "fix apart", says: "the mail moves later", decidedBy: "caller" }] } };
  const closingReview = writeTheReview(
    [createResult({ displayName: "LoanDesk", check: "S5", scale: "CLASS", line: 1 }), createResult({ displayName: "LoanDesk#renew", check: "S6" })],
    [{ displayName: "LoanRenewalController#renewLoan", checks: [{ id: "D3" }] }],
  );

  const graded = gradeTheRun({ review: closingReview, results: writeTheResults({ model }), inputReview: writeTheInputReview() });

  assert.deepEqual(graded.grade.stored.counts, { closed: 1, left: 1, "decided again": 0, "decided again, changed since": 0, back: 1 });
  assert.deepEqual(graded.grade.stored.findings.map(finding => `${finding.state} ${finding.displayName}`), ["left LoanDesk", "back LoanDesk#renew", "closed LoanRenewalController#renewLoan"]);
  assert.deepEqual(graded.grade.review.apart, { "left with a reason": 1 });
  assert.equal(graded.grade.input, "fix-from-review");
  assert.equal(graded.grade.oneShot, false);
  assert.match(graded.stdout, / · stored findings: closed 1 · left 1 \(by the decided list 1 · by the design 0\) · decided again 0 · decided again, changed since 0 · back 1$/m);
});

test("should count a stored finding as left when findings.json gives its key a reason class", () => {
  const findings = [{ number: 2, check: "S6", displayName: "LoanDesk#renew", scale: "method", reason: "fix apart", says: "decided", decidedBy: "caller" }];
  const closingReview = writeTheReview([createResult({ displayName: "LoanDesk#renew", check: "S6" })]);

  const graded = gradeTheRun({ review: closingReview, results: writeTheResults({ findings }), inputReview: writeTheInputReview() });

  assert.deepEqual(graded.grade.stored.counts, { closed: 2, left: 1, "decided again": 0, "decided again, changed since": 0, back: 0 });
  assert.equal(graded.grade.oneShot, true);
});

test("should split the left keys by the decided list and by the design when 1 left key has decidedBy and 1 has none", () => {
  const model = { decisions: { findings: [{ number: 1, reason: "fix apart", says: "the mail moves later", decidedBy: "caller" }] } };
  const findings = [{ number: 2, check: "S6", displayName: "LoanDesk#renew", scale: "method", reason: "outside the change", says: "the design keeps the nesting" }];
  const closingReview = writeTheReview([createResult({ displayName: "LoanDesk", check: "S5", scale: "CLASS", line: 1 }), createResult({ displayName: "LoanDesk#renew", check: "S6" })]);

  const graded = gradeTheRun({ review: closingReview, results: writeTheResults({ model, findings }), inputReview: writeTheInputReview() });

  assert.deepEqual(graded.grade.stored.counts, { closed: 1, left: 2, "decided again": 0, "decided again, changed since": 0, back: 0 });
  assert.deepEqual(graded.grade.stored.leftBySource, { "by the decided list": 1, "by the design": 1 });
  assert.deepEqual(graded.grade.stored.closingLeftBySource, { "by the decided list": 1, "by the design": 1 });
  assert.match(graded.stdout, /^stored findings: closed 1 · left 2 \(by the decided list 1 · by the design 1\) · decided again 0 · decided again, changed since 0 · back 0$/m);
  assert.match(graded.stdout, /^apart, not graded: left with a reason 2 \(by the decided list 1 · by the design 1\)$/m);
  assert.match(graded.stdout, / · stored findings: closed 1 · left 2 \(by the decided list 1 · by the design 1\) · decided again 0 · decided again, changed since 0 · back 0$/m);
});

test("should count a key left by both the decided list and the design as left by the decided list", () => {
  const model = { decisions: { findings: [{ number: 2, reason: "outside the change", says: "the design keeps the nesting" }] } };
  const findings = [{ number: 2, check: "S6", displayName: "LoanDesk#renew", scale: "method", reason: "fix apart", says: "decided", decidedBy: "caller" }];

  const graded = gradeTheRun({ review: writeTheReview([]), results: writeTheResults({ model, findings }), inputReview: writeTheInputReview() });

  assert.deepEqual(graded.grade.stored.leftBySource, { "by the decided list": 1, "by the design": 0 });
});

test("should grade a stored finding as decided again when the closing review marks it decided by the design", () => {
  const model = { decisions: { findings: [{ number: 1, reason: "fix apart", says: "the mail moves later", decidedBy: "caller" }] } };
  const suppressions = [{ kind: "external", status: "accepted", justification: "fix apart: the mail moves later" }];
  const closingReview = writeTheReview([createResult({ displayName: "LoanDesk", check: "S5", scale: "CLASS", line: 1, suppressions })]);

  const graded = gradeTheRun({ review: closingReview, results: writeTheResults({ model }), inputReview: writeTheInputReview() });

  assert.deepEqual(graded.grade.stored.findings.map(finding => `${finding.state} ${finding.displayName}`), ["decided again LoanDesk", "closed LoanDesk#renew", "closed LoanRenewalController#renewLoan"]);
  assert.deepEqual(graded.grade.stored.leftBySource, { "by the decided list": 0, "by the design": 0 });
  assert.equal(graded.grade.review.kept.total, 0);
  assert.match(graded.stdout, / · stored findings: closed 2 · left 0 \(by the decided list 0 · by the design 0\) · decided again 1 · decided again, changed since 0 · back 0$/m);
});

const UNDER_REVIEW = [{ kind: "external", status: "underReview", justification: "fix apart: the mail moves later; the class changed since the decision", properties: { linesFingerprint: "0a1b2c3d4e5f", linesFingerprintNow: "5f4e3d2c1b0a" } }];

test("should count a closing result decided but changed since with no carried decision as kept on the change and mark it in the list of the kept findings", () => {
  const model = { decisions: { findings: [{ number: 1, reason: "fix apart", says: "the mail moves later", decidedBy: "caller" }] } };
  const closingReview = writeTheReview([createResult({ displayName: "LoanDesk", check: "S5", scale: "CLASS", line: 1, suppressions: UNDER_REVIEW })]);

  const graded = gradeTheRun({ review: closingReview, results: writeTheResults({ model }), inputReview: writeTheInputReview() });

  assert.equal(graded.grade.review.kept.total, 1);
  assert.match(graded.stdout, /^ {2}class S5 LoanDesk \S+ \(decided but changed since\)$/m);
  assert.match(graded.stdout, /^one shot: no .* · decided 0 · carried but changed since 0 · stops /m);
});

test("should grade a stored finding as decided again, changed since and never as back when the closing review sets its key apart as decided but changed since", () => {
  const model = { decisions: { findings: [{ number: 1, reason: "fix apart", says: "the mail moves later", decidedBy: "caller" }] } };
  const closingReview = writeTheReview([createResult({ displayName: "LoanDesk", check: "S5", scale: "CLASS", line: 1, suppressions: UNDER_REVIEW })]);

  const graded = gradeTheRun({ review: closingReview, results: writeTheResults({ model }), inputReview: writeTheInputReview() });

  assert.deepEqual(graded.grade.stored.findings.map(finding => `${finding.state} ${finding.displayName}`), ["decided again, changed since LoanDesk", "closed LoanDesk#renew", "closed LoanRenewalController#renewLoan"]);
  assert.equal(graded.grade.stored.counts.back, 0);
  assert.match(graded.stdout, / · stored findings: closed 2 · left 0 \(by the decided list 0 · by the design 0\) · decided again 0 · decided again, changed since 1 · back 0$/m);
});

const CASE_DECIDED_RESULT_OF_THE_RENEWAL = { displayName: "LoanDesk", check: "S5", reason: "question to the author", says: "the plan fixes the mail state in the answer of the renewal", decidedBy: "the case" };

test("should count a closing result on a key of the case as decided by the case and never as open when the input is fix-from-review", () => {
  const closingReview = writeTheReview([createResult({ displayName: "LoanDesk", check: "S5", scale: "CLASS", line: 1 })]);

  const graded = gradeTheRun({ review: closingReview, results: writeTheResults(), inputReview: writeTheInputReview(), decided: writeTheCaseList("decided-by-the-case.json", [CASE_DECIDED_RESULT_OF_THE_RENEWAL]) });

  assert.equal(graded.grade.review.kept.total, 0);
  assert.deepEqual(graded.grade.review.apart, { "decided by the case": 1 });
});

test("should count a closing result decided but changed since as decided by the case when the case decides its key", () => {
  const model = { decisions: { findings: [{ number: 1, reason: "fix apart", says: "the mail moves later", decidedBy: "caller" }] } };
  const closingReview = writeTheReview([createResult({ displayName: "LoanDesk", check: "S5", scale: "CLASS", line: 1, suppressions: UNDER_REVIEW })]);

  const graded = gradeTheRun({ review: closingReview, results: writeTheResults({ model }), inputReview: writeTheInputReview(), decided: writeTheCaseList("decided-by-the-case.json", [CASE_DECIDED_RESULT_OF_THE_RENEWAL]) });

  assert.equal(graded.grade.review.kept.total, 0);
  assert.deepEqual(graded.grade.review.apart, { "decided by the case": 1 });
});

const LOAN_ID = { name: "loanId", type: "String" };

// LoanDesk implements the api method ApiForRenewals#renew with the same parameters, and lend is another method of the class.
const RENEWAL_MODEL = {
  version: 1,
  folders: [],
  classes: [
    { file: `${FOLDER}/api/ApiForRenewals.java`, kindWord: "interface", name: "ApiForRenewals", zone: "api", methods: [{ name: "renew", parameters: [LOAN_ID], returns: "Loan" }] },
    { file: CHANGED_FILE, kindWord: "class", name: "LoanDesk", zone: "domain", implements: ["ApiForRenewals"], methods: [{ name: "renew", parameters: [LOAN_ID], returns: "Loan" }, { name: "lend", parameters: [], returns: "void" }] },
  ],
  decisions: {},
};

const CASE_DECIDED_RENEWAL_METHOD = { displayName: "ApiForRenewals#renew", check: "S2", reason: "question to the author", says: "the plan sends the mail inside the renewal", decidedBy: "the case" };

test("should count a closing result on the implementer of an api method of the case as decided by the case through its interface method, and leave another method of the class open", () => {
  const closingReview = writeTheReview([createResult({ displayName: "LoanDesk#renew", check: "S2" }), createResult({ displayName: "LoanDesk#lend", check: "S2" })]);

  const graded = gradeTheRun({ review: closingReview, results: writeTheResults({ model: RENEWAL_MODEL }), decided: writeTheCaseList("decided-by-the-case.json", [CASE_DECIDED_RENEWAL_METHOD]) });

  assert.deepEqual(graded.grade.review.apart, { "decided by the case": 1 });
  assert.deepEqual(graded.grade.review.decidedThroughInterfaceMethod.map(finding => [finding.displayName, finding.decidedThrough]), [["LoanDesk#renew", "ApiForRenewals#renew"]]);
  assert.equal(graded.grade.review.kept.total, 1);
  assert.match(graded.stdout, /^ {2}method S2 LoanDesk#lend \S+$/m);
  assert.match(graded.stdout, /^ {2}decided by the case: method S2 LoanDesk#renew \S+ \(through its interface method ApiForRenewals#renew\)$/m);
});

const WATERING_INPUT_REVIEW_MD = "## Correctness\n\n1. Method `startWatering` in `IrrigationController`\n   - Integration Test Needed\n";

const writeTheWateringInputReview = () => writeTheInputReview([createResult({ displayName: "IrrigationController#startWatering", check: "CD4", file: ADDED_FILE, line: 2 })], WATERING_INPUT_REVIEW_MD);

const createTheApplicationUnit = checkIds => ({ displayName: ".", scale: "APPLICATION", checks: checkIds.map(id => ({ id })) });

test("should count a stored key judged again when an application unit judged its check", () => {
  const closingReview = writeTheReview([], [createTheApplicationUnit(["CD4"])]);

  const graded = gradeTheRun({ review: closingReview, results: writeTheResults(), inputReview: writeTheWateringInputReview() });

  assert.deepEqual(graded.grade.stored.findings.map(finding => `${finding.check} ${finding.displayName} ${finding.judgedAgain}`), ["CD4 IrrigationController#startWatering true"]);
  assert.match(graded.stdout, /^ {2}closed method CD4 IrrigationController#startWatering$/m);
});

test("should count a stored key not judged again when no unit judged its check", () => {
  const closingReview = writeTheReview([], [createTheApplicationUnit(["CD5"])]);

  const graded = gradeTheRun({ review: closingReview, results: writeTheResults(), inputReview: writeTheWateringInputReview() });

  assert.deepEqual(graded.grade.stored.findings.map(finding => `${finding.check} ${finding.displayName} ${finding.judgedAgain}`), ["CD4 IrrigationController#startWatering false"]);
  assert.match(graded.stdout, /^ {2}closed method CD4 IrrigationController#startWatering \(its key was not judged again\)$/m);
});

test("should leave a result with a suppression that is not accepted a finding of the grade", () => {
  const suppressions = [{ kind: "external", status: "underReview", justification: "still under review" }];
  const review = writeTheReview([createResult({ displayName: "LoanDesk#renew", suppressions })]);

  const graded = gradeTheRun({ review, results: writeTheResults() });

  assert.equal(graded.grade.review.apart["decided by the design"], undefined);
});

const RENAMED_FOLDER = "src/main/java/org/example/library/loan/app";
const OLD_RENAMED_FILE = `${RENAMED_FOLDER}/RenewalCheck.java`;
const NEW_RENAMED_FILE = `${RENAMED_FOLDER}/RenewalRequest.java`;
const RENEWAL_BODY = "  String loanId;\n  String memberId;\n  int renewalCount;\n  int maximumRenewals;\n  boolean allowsRenewal() { return renewalCount < maximumRenewals; }\n}\n";

// The branch change renames RenewalCheck.java to RenewalRequest.java and its class with it, so git reports the file renamed.
const buildTheRepositoryWithARename = () => {
  const repository = createTemporaryFolder("laminar-one-shot-rename-repository-");
  git(repository, "init", "--quiet", "--initial-branch=main");
  writeFile(repository, OLD_RENAMED_FILE, `record RenewalCheck {\n${RENEWAL_BODY}`);
  git(repository, "add", "-A");
  git(repository, "commit", "--quiet", "-m", "base");
  git(repository, "checkout", "--quiet", "-b", "change");
  git(repository, "mv", OLD_RENAMED_FILE, NEW_RENAMED_FILE);
  writeFile(repository, NEW_RENAMED_FILE, `record RenewalRequest {\n${RENEWAL_BODY}`);
  git(repository, "add", "-A");
  git(repository, "commit", "--quiet", "-m", "change");
  return repository;
};

test("should count a kept finding with a decided finding of the same check when the fix renamed the planted file of that finding", () => {
  const inputReview = writeTheInputReview([createResult({ displayName: "RenewalCheck", check: "S5", scale: "CLASS", file: OLD_RENAMED_FILE, line: 1 })], "## Simplicity\n\n1. Class `RenewalCheck`\n   - Unnamed Part Failure\n");
  const findings = [{ check: "S5", displayName: "RenewalCheck", scale: "class", reason: "fix apart", says: "not a planted defect", decidedBy: "the operator" }];
  const expected = writeTheExpected("# a case\n\n## Simplicity\n\n1. Method `RenewalRequest#allowsRenewal`\n   - Open Construct Overload\n   - Judge: simplicity-method\n\n## Level 1\n", [OLD_RENAMED_FILE]);
  const closingReview = writeTheReview([
    createResult({ displayName: "RenewalRequest", check: "S5", scale: "CLASS", file: NEW_RENAMED_FILE, line: 1 }),
    createResult({ displayName: "RenewalRequest#allowsRenewal", check: "S6", file: NEW_RENAMED_FILE, line: 6 }),
    createResult({ displayName: "RenewalRequest", check: "S2", scale: "CLASS", file: NEW_RENAMED_FILE, line: 1 }),
  ]);

  const graded = gradeTheRun({ review: closingReview, results: writeTheResults({ findings }), inputReview, expected, repository: buildTheRepositoryWithARename() });

  assert.equal(graded.grade.review.kept.total, 3);
  assert.deepEqual(graded.grade.stored.keptByKey, { "on planted keys": 1, "with a decided finding of the same check in a planted file": 1, other: 1 });
  assert.match(graded.stdout, /^  by key: on planted keys 1 · with a decided finding of the same check in a planted file 1 · other 1$/m);
  assert.match(graded.stdout, /^  class S5 RenewalRequest \S+RenewalRequest\.java:1$/m);
});

const OTHER_PLANTED_FILE = `${FOLDER}/app/api/ApiForMemberLoans.java`;

const DECIDED_S2_FINDINGS = [
  { check: "S2", displayName: "check in LoanDesk#renewLoan", scale: "variable", reason: "fix apart", says: "not a planted defect", decidedBy: "the operator" },
  { check: "S2", displayName: "ApiForMemberLoans#renewLoan", scale: "method", reason: "fix apart", says: "not a planted defect", decidedBy: "the operator" },
];

const writeTheS2InputReview = () => writeTheInputReview([
  createResult({ displayName: "check in LoanDesk#renewLoan", check: "S2", scale: "VARIABLE" }),
  createResult({ displayName: "ApiForMemberLoans#renewLoan", check: "S2", file: OTHER_PLANTED_FILE, line: 3 }),
], "## Simplicity\n\n1. Variable `check` in `LoanDesk#renewLoan`\n   - Prediction Failure\n2. Method `renewLoan` in `ApiForMemberLoans`\n   - Prediction Failure\n");

test("should count a kept finding once and name no stored key when more than 1 decided finding of the check stands in the planted files", () => {
  const closingReview = writeTheReview([createResult({ displayName: "LoanDesk#renewLoan", check: "S2" })]);
  const expected = writeTheExpected(PLANTED_EXPECTED, [CHANGED_FILE, OTHER_PLANTED_FILE]);

  const graded = gradeTheRun({ review: closingReview, results: writeTheResults({ findings: DECIDED_S2_FINDINGS }), inputReview: writeTheS2InputReview(), expected });

  assert.deepEqual(graded.grade.stored.keptByKey, { "on planted keys": 0, "with a decided finding of the same check in a planted file": 1, other: 0 });
  assert.match(graded.stdout, /^  method S2 LoanDesk#renewLoan \S+LoanDesk\.java:4$/m);
});

test("should count a kept finding as other when no decided finding of its check stands in the planted files", () => {
  const closingReview = writeTheReview([createResult({ displayName: "LoanDesk#renewLoan", check: "S2" })]);
  const expected = writeTheExpected(PLANTED_EXPECTED, [ADDED_FILE]);

  const graded = gradeTheRun({ review: closingReview, results: writeTheResults({ findings: DECIDED_S2_FINDINGS }), inputReview: writeTheS2InputReview(), expected });

  assert.deepEqual(graded.grade.stored.keptByKey, { "on planted keys": 0, "with a decided finding of the same check in a planted file": 0, other: 1 });
  assert.match(graded.stdout, /^  method S2 LoanDesk#renewLoan \S+LoanDesk\.java:4$/m);
});

test("should count a kept finding as on planted keys when it stands on an abstraction the planted item also accepts", () => {
  const expected = writeTheExpected("# a case\n\n## Correctness\n\n1. Class `RenewedLoan`\n   - Exclude Illegal States\n   - Also accepted on: Method `LoanDesk#renewLoan` or Method `renew` in `LoanDesk`\n   - Judge: correctness-prevention\n\n## Level 1\n");
  const closingReview = writeTheReview([
    createResult({ displayName: "LoanDesk#renewLoan", check: "CP1" }),
    createResult({ displayName: "LoanDesk#renew", check: "CP1" }),
    createResult({ displayName: "LoanDesk#renewLoan", check: "S2" }),
  ]);

  const graded = gradeTheRun({ review: closingReview, results: writeTheResults(), inputReview: writeTheInputReview(), expected });

  assert.deepEqual(graded.grade.stored.keptByKey, { "on planted keys": 2, "with a decided finding of the same check in a planted file": 0, other: 1 });
});

test("should stop with exit 2 when a stored input review is given without its expected.md", () => {
  const jsonFile = path.join(createTemporaryFolder("laminar-one-shot-grade-"), "grade.json");

  const answered = spawnSync(process.execPath, [GRADER, "--results", writeTheResults(), "--input-review", writeTheInputReview(), "--json", jsonFile], { encoding: "utf8" });

  assert.equal(answered.status, 2);
  assert.match(answered.stderr, /--input-review needs --expected/);
});

// The branch change holds the planted change as its first commit and the commit of the run after it. The planted change adds LoanRenewalController.java and changes renew in LoanDesk.java; the run adds the line weeks as line 2 of LoanDesk.java and changes lend, now line 4, so renew moves from line 4 to line 5 untouched.
const buildTheRepositoryWithARun = () => {
  const repository = createTemporaryFolder("laminar-one-shot-run-repository-");
  git(repository, "init", "--quiet", "--initial-branch=main");
  writeFile(repository, CHANGED_FILE, "class LoanDesk {\n  int days = 14;\n  void lend() {}\n  void renew() {}\n}\n");
  git(repository, "add", "-A");
  git(repository, "commit", "--quiet", "-m", "the base state");
  git(repository, "checkout", "--quiet", "-b", "change");
  writeFile(repository, CHANGED_FILE, "class LoanDesk {\n  int days = 14;\n  void lend() {}\n  Loan renew(String loanId) { return null; }\n}\n");
  writeFile(repository, ADDED_FILE, "class LoanRenewalController {\n  void renewLoan() {}\n}\n");
  git(repository, "add", "-A");
  git(repository, "commit", "--quiet", "-m", "the change under review");
  writeFile(repository, CHANGED_FILE, "class LoanDesk {\n  int days = 14;\n  int weeks = 2;\n  void lend(String memberId) {}\n  Loan renew(String loanId) { return null; }\n}\n");
  git(repository, "add", "-A");
  git(repository, "commit", "--quiet", "-m", "the run");
  return repository;
};

const REPOSITORY_WITH_A_RUN = buildTheRepositoryWithARun();

const RUN_RANGE = "change~1...change";

const LINE_OF_RENEW_BEFORE_THE_RUN = 4;
const LINE_OF_RENEW_AFTER_THE_RUN = 5;
const LINE_OF_LEND_AFTER_THE_RUN = 4;

const CODE_WITH_ITS_LINES = [
  { displayName: "LoanRenewalController#renewLoan", scale: "METHOD", path: ADDED_FILE, lines: { from: 2, to: 2 }, checks: [{ id: "S2" }] },
  { displayName: "LoanDesk#lend", scale: "METHOD", path: CHANGED_FILE, lines: { from: LINE_OF_LEND_AFTER_THE_RUN, to: LINE_OF_LEND_AFTER_THE_RUN }, checks: [{ id: "S2" }] },
  { displayName: "LoanDesk#renew", scale: "METHOD", path: CHANGED_FILE, lines: { from: LINE_OF_RENEW_AFTER_THE_RUN, to: LINE_OF_RENEW_AFTER_THE_RUN }, checks: [{ id: "S2" }, { id: "S6" }] },
];

const writeTheRenewInputReview = () => writeTheInputReview([createResult({ displayName: "LoanDesk#renew", check: "S6", line: LINE_OF_RENEW_BEFORE_THE_RUN })], "## Simplicity\n\n1. Method `renew` in `LoanDesk`\n   - Open Construct Overload\n");

const gradeTheRunWithItsOwnDiff = closingResults => gradeTheRun({ review: writeTheReview(closingResults, CODE_WITH_ITS_LINES), results: writeTheResults(), inputReview: writeTheRenewInputReview(), repository: REPOSITORY_WITH_A_RUN, runRange: RUN_RANGE });

test("should count a kept finding in a file the run did not touch on code the run left untouched and not as kept on the change", () => {
  const graded = gradeTheRunWithItsOwnDiff([createResult({ displayName: "LoanRenewalController#renewLoan", file: ADDED_FILE, line: 2 })]);

  assert.equal(graded.status, 0);
  assert.equal(graded.grade.review.kept.total, 0);
  assert.deepEqual(graded.grade.review.onUntouchedCode.map(finding => `${finding.check} ${finding.displayName}`), ["S2 LoanRenewalController#renewLoan"]);
  assert.deepEqual(graded.grade.review.apart, {});
  assert.match(graded.stdout, /^on code the run left untouched: 1\n {2}method S2 LoanRenewalController#renewLoan \S+LoanRenewalController\.java:2$/m);
  assert.match(graded.stdout, /^one shot: yes · kept on the change 0 \(.*\) · on code the run left untouched 1 · to consider 0 · decided 0 /m);
});

test("should count a kept finding on a line the run did not change in a file the run touched on code the run left untouched when the input raised its abstraction only under another check", () => {
  const graded = gradeTheRunWithItsOwnDiff([createResult({ displayName: "LoanDesk#renew", line: LINE_OF_RENEW_AFTER_THE_RUN })]);

  assert.equal(graded.grade.review.kept.total, 0);
  assert.deepEqual(graded.grade.review.onUntouchedCode.map(finding => `${finding.check} ${finding.displayName}`), ["S2 LoanDesk#renew"]);
});

test("should keep a kept finding on a line the run changed as kept on the change", () => {
  const graded = gradeTheRunWithItsOwnDiff([createResult({ displayName: "LoanDesk#lend", line: LINE_OF_LEND_AFTER_THE_RUN })]);

  assert.equal(graded.status, 1);
  assert.equal(graded.grade.review.kept.total, 1);
  assert.deepEqual(graded.grade.review.onUntouchedCode, []);
});

test("should keep a kept finding on untouched lines as kept on the change when the input review raised its key on the same lines before the run", () => {
  const graded = gradeTheRunWithItsOwnDiff([createResult({ displayName: "LoanDesk#renew", check: "S6", line: LINE_OF_RENEW_AFTER_THE_RUN })]);

  assert.equal(graded.grade.review.kept.total, 1);
  assert.deepEqual(graded.grade.review.onUntouchedCode, []);
  assert.equal(graded.grade.stored.counts.back, 1);
});

for (const runName of ["a1", "b1"]) {
  const reviewFolder = path.join(STORED_SELF_CHECK_RUNS, runName, "review");
  const skipReason = fs.existsSync(path.join(reviewFolder, "review.sarif")) ? false : `the stored self-check run ${runName} is not in .workspace/eval-runs/self-check`;

  test(`should read every result of the stored review of the self-check run ${runName} when its SARIF is given`, { skip: skipReason }, () => {
    const resultCount = JSON.parse(fs.readFileSync(path.join(reviewFolder, "review.sarif"), "utf8")).runs[0].results.length;

    const graded = gradeTheRun({ review: reviewFolder, results: writeTheResults() });

    const apartCount = Object.values(graded.grade.review.apart).reduce((sum, count) => sum + count, 0);
    assert.equal(apartCount, resultCount);
    assert.equal(graded.grade.review.kept.total, 0);
  });
}
