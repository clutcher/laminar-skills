import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createTemporaryFolder } from "./temporary-folders.mjs";
import { scripts } from "./judged-code-fixture.mjs";

const { writeReportOfTheReview } = await import(path.join(scripts, "review/render/ReportOfTheReview.mjs"));

const FILE = "lockers/src/main/java/com/example/lockers/LockerRental.java";

const createPlace = (fromLine, toLine = fromLine) => ({ source: FILE, fromLine, toLine });

const createAbstraction = fields => ({ ...fields, namePlace: createPlace(fields.places[0].fromLine) });

const ABSTRACTIONS = {
  version: 5,
  sourceRoot: "source",
  sources: [{ path: FILE, lineCount: 20 }],
  abstractions: [
    createAbstraction({ id: "A1", scale: "class", name: "LockerRental", places: [createPlace(3, 20)] }),
    createAbstraction({ id: "A2", scale: "method", name: "withoutPaidRentals", enclosingAbstractionId: "A1", places: [createPlace(12, 14)] }),
  ],
  decisions: [],
  changes: [{ abstractionId: "A1", kind: "internals modified", kindByItsLines: "modified" }, { abstractionId: "A2", kind: "created", kindByItsLines: "created" }],
  relations: [],
};

const JUDGE_CALL = { id: "U1", judgeType: "judge-simplicity-method", checkIds: ["S2", "S5"], target: { ids: ["A2"] } };

const RUN_FACTS = {
  mode: "REPOSITORY", modeReason: "the tree holds every path of the change", target: "", counts: { files: 1, abstractions: 2 }, excluded: [], notParsed: [],
  dependencies: { identity: "", files: [] }, publicChangeKinds: { kindBase: null, files: [], folders: [] }, codeGraphHash: "", applicationRoots: [],
  filter: { paths: [], scales: [], judges: [] }, judgedOrder: [{ id: "A1" }, { id: "A2" }], judgeCalls: [JUDGE_CALL], ioRuleKey: "",
};

function createRunFolder(runFacts = RUN_FACTS) {
  const runFolder = createTemporaryFolder("report-");
  const write = (name, content) => fs.writeFileSync(path.join(runFolder, name), JSON.stringify(content));
  write("abstractions.json", ABSTRACTIONS);
  write("enrichments.json", { enrichments: [{ name: "slice", target: { ids: ["A2"] }, items: [{ role: "section", name: "ownLines", items: [{ role: "line", text: "List<Rental> withoutPaidRentals() {", place: createPlace(12) }] }] }] });
  write("run-facts.json", runFacts);
  return runFolder;
}

const CLAIM = "The name opens with a relating word and has no verb.";

const FINDING = {
  id: "F1", checkId: "PF/simplicityMethod", failure: "PF", target: { ids: ["A2"] }, state: "fail", claim: CLAIM, confidence: "high", inChange: true,
  reportedAt: { place: createPlace(12), shownName: "LockerRental#withoutPaidRentals", recordId: "A2" },
  citations: [{ field: "evidence", place: createPlace(12), text: "List<Rental> withoutPaidRentals() {" }], joinedRecordIds: [],
  judgeAnswer: { judgeCallId: "U1", checkId: "S2" },
};

const ANSWER = { findings: [{ check: "S2", confidence: "high", summary: CLAIM, evidence: [{ file: FILE, lines: [12] }] }] };

const createResults = ({ answer = ANSWER, findings = [FINDING], ...secondLook } = {}) => {
  const steps = { judge: { state: answer === null ? "unanswered" : "answered", calls: [{ answer: answer ?? undefined }] } };
  return { checkResults: [{ checkId: "PF/simplicityMethod", target: { ids: ["A2"] }, findings, steps }, { checkId: "UP/simplicityMethod", target: { ids: ["A2"] }, findings: [], steps }], joinedFindings: [], ...secondLook };
};

const NOT_REFUTED = { resultId: "F1", isRefuted: false, line: "12", reason: "The name holds no verb." };

const REFUTED = { resultId: "F1", isRefuted: true, line: "12", rule: "a rule", reason: "A framework fixes the name." };

const readReport = (runFolder, name) => fs.readFileSync(path.join(runFolder, name), "utf8");

test("should write the 3 report files with the finding, its evidence and the summary of the change", () => {
  // given
  const runFolder = createRunFolder();

  // when
  const { files, counts, banner } = writeReportOfTheReview(runFolder, { results: createResults({ refutationAttempts: [NOT_REFUTED] }) });

  // then
  assert.deepEqual(files, ["review.md", "review-evidence.md", "review.sarif"]);
  assert.deepEqual([counts.kept, counts.rejected, counts.notVerified], [1, 0, 0]);
  assert.match(banner, /1 abstraction\(s\) under review, 2 check\(s\), 1 finished with a finding, 1 finished with no finding \(1 by a judge, 0 by the screen\), 0 failed/);
  assert.match(readReport(runFolder, "review.md"), /The change created method `LockerRental#withoutPaidRentals`\./);
  assert.match(readReport(runFolder, "review.md"), /1\. Method `withoutPaidRentals` in `LockerRental`\n {3}- Prediction Failure: The name opens with a relating word and has no verb\./);
  assert.match(readReport(runFolder, "review-evidence.md"), /> .*LockerRental\.java:12: List<Rental> withoutPaidRentals\(\) \{/);
  assert.equal(JSON.parse(readReport(runFolder, "review.sarif")).runs[0].results[0].properties.changeKind, "created");
});

test("should show a finding that the verifier rejects with its fact and among the rejected ones alone", () => {
  // given
  const runFolder = createRunFolder();
  const verdicts = [{ resultId: "F1", ruling: "reject", fact: "The framework reads the method by this name." }];

  // when
  const { counts } = writeReportOfTheReview(runFolder, { results: createResults({ refutationAttempts: [REFUTED], verdicts }) });

  // then
  assert.deepEqual([counts.kept, counts.rejected], [0, 1]);
  assert.match(readReport(runFolder, "review.md"), /Nothing was found\./);
  assert.match(readReport(runFolder, "review-evidence.md"), /Rejection reason: The framework reads the method by this name\./);
});

test("should print the count of the findings whose decision names a check that their call did not ask, and no line where there is none", () => {
  // given
  const [claimed] = ANSWER.findings;
  const answer = { findings: [claimed, { ...claimed, decision: "Fail Fast" }] };

  // when
  const { lines, counts } = writeReportOfTheReview(createRunFolder(), { results: createResults({ answer }) });
  const { lines: linesWithNone } = writeReportOfTheReview(createRunFolder(), { results: createResults() });

  // then
  assert.equal(counts.kept, 1);
  assert.ok(lines.includes("results: 1 dropped as filed under a check their call did not answer"), lines.join("\n"));
  assert.equal(linesWithNone.some(line => line.includes("did not answer")), false);
});

test("should say that a finding is not verified where no refuter call came back", () => {
  // given
  const runFolder = createRunFolder();

  // when
  const { counts } = writeReportOfTheReview(runFolder, { results: createResults({ missingLooks: [{ resultId: "F1", slot: "refute" }] }) });

  // then
  assert.deepEqual([counts.kept, counts.notVerified], [1, 1]);
  assert.match(readReport(runFolder, "review-evidence.md"), /S2: no refuter call answered, so it stands as its judge wrote it/);
});

test("should count each check of a judge call that never came back as failed", () => {
  // given
  const runFolder = createRunFolder();

  // when
  const { banner } = writeReportOfTheReview(runFolder, { results: createResults({ answer: null, findings: [] }) });

  // then
  assert.match(banner, /2 check\(s\), 0 finished with a finding, 0 finished with no finding \(0 by a judge, 0 by the screen\), 2 failed/);
  assert.match(readReport(runFolder, "review-evidence.md"), /LockerRental#withoutPaidRentals, S2: the judge call returned nothing/);
});

test("should name a finding with no line in the code among the dropped ones", () => {
  // given
  const runFolder = createRunFolder();
  const answer = { findings: [{ ...ANSWER.findings[0], evidence: [{ file: FILE, lines: [400] }] }] };

  // when
  const { banner } = writeReportOfTheReview(runFolder, { results: createResults({ answer, findings: [] }) });

  // then
  assert.match(banner, /1 dropped by the line check/);
  assert.match(readReport(runFolder, "review-evidence.md"), /S2: no line it names is in the code\n> .*LockerRental\.java:400/);
});

test("should list a file that the review cannot read and the abstractions that no judge was asked about", () => {
  // given
  const runFolder = createRunFolder({
    ...RUN_FACTS,
    leftOutFiles: [{ path: "lockers/schema.sql", reason: "no language driver" }],
    notAnswered: [{ reason: "S2 Prediction Failure not scheduled", classes: [{ name: "LockerSize", path: "lockers/LockerSize.java" }] }],
  });

  // when
  writeReportOfTheReview(runFolder, { results: createResults({ refutationAttempts: [NOT_REFUTED] }) });

  // then
  assert.match(readReport(runFolder, "review-evidence.md"), /- `lockers\/schema\.sql`/);
  assert.match(readReport(runFolder, "review-evidence.md"), /- S2 Prediction Failure not scheduled\n {2}- `LockerSize`, `lockers\/LockerSize\.java`/);
});
