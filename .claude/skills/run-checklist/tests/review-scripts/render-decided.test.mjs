import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");
const designScripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { MergeStep } = await import(path.join(scripts, "review/merge/MergeStep.mjs"));
const { RenderStep } = await import(path.join(scripts, "review/render/RenderStep.mjs"));
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));
const { readJudgeType } = await import(path.join(scripts, "checks/JudgeType.mjs"));
const { DecidedResults, MATCHED_BY } = await import(path.join(scripts, "review/render/verdicts/DecidedResults.mjs"));
const { readNamedReviewItems } = await import(path.join(designScripts, "check/ReviewItems.mjs"));
const { formatDecidedLine } = await import(path.join(scripts, "review/render/reports/ReaderReport.mjs"));
const { buildSarifReport } = await import(path.join(scripts, "review/render/reports/SarifReport.mjs"));
const { findWhyThePlanBaseLiesOutsideTheRevisions } = await import(path.join(scripts, "review/render/verdicts/PlanBaseOfTheRevisions.mjs"));
const { computeLinesFingerprint, LinesFingerprintsOfTheRun } = await import(path.join(scripts, "review/render/verdicts/LinesFingerprint.mjs"));

const SARIF_CHECK = path.resolve(here, "../../scripts/fake-run/sarif-check.mjs");
const { findMainWorktreeRoot } = await import(path.resolve(here, "../../scripts/settings/MaintainerSettings.mjs"));
const SARIF_SCHEMA = path.join(findMainWorktreeRoot(path.resolve(here, "../../../../..")), ".workspace/cache/sarif-schema-2.1.0.json");

const SHELF_FILE = "library/src/main/java/com/example/library/ShelfLedger.java";
const FINE_FILE = "library/src/main/java/com/example/library/FinePolicy.java";

const SHELF_LINES = ["20: void returnBook(Book book) {", "21: boolean late = book.dueDate().isBefore(today);", "22: if (late) fines.charge(book);", "23: }"];
const FINE_LINES = ["40: Money fineFor(Book book) {", "41: return rates.dailyRate().times(daysLate(book));", "42: }"];

const PATH_OF_ABSTRACTION = { A1: SHELF_FILE, A2: FINE_FILE };

const codeUnderReview = (id, abstractionId, displayName, name, enclosing, track, scale, checkIds) => ({
  id, abstractionId, displayName, name, enclosing, path: PATH_OF_ABSTRACTION[abstractionId], lines: null, scale, track,
  judgeType: readJudgeType({ track, scale }),
  checks: checkIds.map(check => ({ id: check, name: check, fields: [] })),
});

const EVERY_CODE_UNDER_REVIEW = [
  codeUnderReview("U1", "A1", "late in ShelfLedger#returnBook", "late", "ShelfLedger#returnBook", "SIMPLICITY", "VARIABLE", ["S2"]),
  codeUnderReview("U2", "A1", "ShelfLedger#returnBook", "returnBook", "ShelfLedger", "SIMPLICITY", "METHOD", ["S1"]),
  codeUnderReview("U3", "A2", "FinePolicy#fineFor", "fineFor", "FinePolicy", "CORRECTNESS", "METHOD", ["CP5"]),
];

const finding = fields => ({
  codeUnderReviewId: fields.codeUnderReviewId,
  check: fields.check,
  abstraction: { scale: fields.scale, name: fields.name, displayName: fields.displayName, enclosing: fields.enclosing },
  file: fields.file,
  line: fields.line,
  summary: fields.summary,
  sentence: fields.summary,
  failureScenario: "a reader who trusts the name reads the wrong rule",
  evidence: [{ file: fields.file, lines: [fields.line] }],
  group: fields.group,
  direction: fields.direction,
  confidence: "high",
  whatWouldConfirm: "",
});

const lateFinding = finding({
  codeUnderReviewId: "U1", check: "S2", scale: "VARIABLE", name: "late", displayName: "late in ShelfLedger#returnBook", enclosing: "ShelfLedger#returnBook",
  file: SHELF_FILE, line: 21, group: "Simplicity", summary: "The name late does not say that it compares the due date with today.", direction: "rename the value for what it holds",
});

const ownerFinding = finding({
  codeUnderReviewId: "U2", check: "S1", scale: "METHOD", name: "returnBook", displayName: "ShelfLedger#returnBook", enclosing: "ShelfLedger",
  file: SHELF_FILE, line: 22, group: "Simplicity", summary: "Whether a book is late is decided here and again in the fine policy.", direction: "give the late rule 1 owner",
});

const hiddenRateFinding = finding({
  codeUnderReviewId: "U3", check: "CP5", scale: "METHOD", name: "fineFor", displayName: "FinePolicy#fineFor", enclosing: "FinePolicy",
  file: FINE_FILE, line: 41, group: "Correctness · Prevention", summary: "The fine reads a rate table the signature never names.", direction: "take the rate table as a parameter",
});

const abstractionOf = (id, filePath, lines) => ({ id, path: filePath, children: [], slice: { need: "OWN", sections: [{ section: "ownLines", lines }] } });

const writeCodeUnderReviewFiles = folder => {
  fs.mkdirSync(path.join(folder, "code-under-review"), { recursive: true });
  for (const listed of EVERY_CODE_UNDER_REVIEW) fs.writeFileSync(path.join(folder, `code-under-review/${listed.id}-${listed.judgeType}.md`), formatCodeUnderReviewText(listed));
};

const createRunFolder = () => {
  const folder = createTemporaryFolder("laminar-render-decided-");
  fs.mkdirSync(path.join(folder, "returns"), { recursive: true });
  fs.writeFileSync(path.join(folder, "review-abstractions.json"), JSON.stringify({
    mode: "REPOSITORY", modeReason: "the tree holds every path of the change", counts: { files: 2, abstractions: 2 }, excluded: [],
    abstractions: [abstractionOf("A1", SHELF_FILE, SHELF_LINES), abstractionOf("A2", FINE_FILE, FINE_LINES)], abstractionsOfTheChange: [],
  }));
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ mode: "REPOSITORY", target: "/tmp/laminar-review/target", notAnswered: [], counts: { codeUnderReview: EVERY_CODE_UNDER_REVIEW.length }, codeUnderReview: EVERY_CODE_UNDER_REVIEW }));
  fs.writeFileSync(path.join(folder, "returns", "possible-findings.json"), JSON.stringify({ findings: [lateFinding, ownerFinding, hiddenRateFinding], notRun: [] }));
  fs.writeFileSync(path.join(folder, "returns", "verdicts.json"), JSON.stringify({ verifierVerdict: "The change moves the late rule into the shelf ledger.", verdicts: [] }));
  writeCodeUnderReviewFiles(folder);
  new MergeStep(folder, path.join(folder, "returns", "possible-findings.json")).run().writeTo();
  return folder;
};

const decision = fields => ({ formerNames: [], file: "", reason: "question to the author", says: "the user keeps the rate table inside the policy", decidedBy: "user", plan: 2, source: "input run item 3", plannedKind: "modified", ...fields });

const writeDecidedReview = (folder, decided) => {
  const filePath = path.join(folder, "decided-review.json");
  fs.writeFileSync(filePath, JSON.stringify({ plan: 2, baseCommit: "a1", planCommit: "b2", decided, overrides: [{ kind: "override", project: "project java.md §1", codeStyle: "code-style java.md §2", says: "the project keeps rate tables as fields" }] }));
  return filePath;
};

const render = (folder, decidedReviewFile = "") => {
  const written = new RenderStep(folder, path.join(folder, "returns", "verdicts.json"), decidedReviewFile).run().writeTo();
  return {
    written,
    review: fs.readFileSync(path.join(folder, "review.md"), "utf8"),
    evidence: fs.readFileSync(path.join(folder, "review-evidence.md"), "utf8"),
    sarif: JSON.parse(fs.readFileSync(path.join(folder, "review.sarif"), "utf8")),
  };
};

const RATE_DECISION = decision({ check: "CP5", scale: "method", displayName: "FinePolicy#fineFor", file: FINE_FILE });

test("should move a result out of the kept findings when a decision of the design names its check, scale and display name", () => {
  // given
  const folder = createRunFolder();

  // when
  const out = render(folder, writeDecidedReview(folder, [RATE_DECISION]));

  // then
  assert.equal(out.written.counts.kept, 2);
  assert.equal(out.written.counts.decided, 1);
  assert.match(out.written.banner, /, 1 decided by the design, /);
  assert.equal(readNamedReviewItems(out.review).length, 2);
  assert.ok(!readNamedReviewItems(out.review).some(item => item.name === "fineFor"));
});

test("should print the decision beside the summary of the judge under its own heading of review.md when a result is decided", () => {
  // given
  const folder = createRunFolder();

  // when
  const out = render(folder, writeDecidedReview(folder, [RATE_DECISION]));

  // then
  const section = out.review.slice(out.review.indexOf("## Decided by the design"), out.review.indexOf("## Limits"));
  assert.match(section, /^- .* · Method `FinePolicy#fineFor` \(CP5\) · question to the author, decided by user in plan 2: the user keeps the rate table inside the policy$/m);
  assert.match(section, /^ {3}- The fine reads a rate table the signature never names\.$/m);
});

test("should write the decided result last in the SARIF with an accepted external suppression and its own level", () => {
  // given
  const folder = createRunFolder();

  // when
  const out = render(folder, writeDecidedReview(folder, [RATE_DECISION]));

  // then
  const results = out.sarif.runs[0].results;
  assert.equal(results.length, 3);
  assert.equal(results.at(-1).properties.abstraction, "FinePolicy#fineFor");
  assert.equal(results.at(-1).level, "warning");
  assert.deepEqual(results.at(-1).suppressions, [{ kind: "external", status: "accepted", justification: "question to the author: the user keeps the rate table inside the policy", properties: { check: "CP5", displayName: "FinePolicy#fineFor", reason: "question to the author", decidedBy: "user", plan: 2, source: "input run item 3", matchedBy: "displayName" } }]);
  assert.ok(results.slice(0, 2).every(result => !("suppressions" in result)));
});

test("should keep the SARIF valid against the schema when a result carries a suppression", { skip: !fs.existsSync(SARIF_SCHEMA) }, () => {
  // given
  const folder = createRunFolder();
  render(folder, writeDecidedReview(folder, [RATE_DECISION]));

  // when
  const check = spawnSync(process.execPath, [SARIF_CHECK, path.join(folder, "review.sarif")], { encoding: "utf8", cwd: path.resolve(here, "../../scripts/fake-run") });

  // then
  assert.equal(check.status, 0, check.stdout + check.stderr);
});

test("should list each decision that no result met, with its key, in the evidence", () => {
  // given
  const folder = createRunFolder();
  const unmet = decision({ check: "S5", scale: "class", displayName: "ShelfLedger", source: "shape run 4 item 2" });

  // when
  const out = render(folder, writeDecidedReview(folder, [RATE_DECISION, unmet]));

  // then
  assert.match(out.evidence, /^Decided by the design: .*decided-review\.json, 2 decision\(s\), 1 result\(s\) marked$/m);
  assert.match(out.evidence, /^Not met:\n\n- `ShelfLedger`, class, S5: question to the author, plan 2, shape run 4 item 2$/m);
  assert.match(out.evidence, /^- project java\.md §1 over code-style java\.md §2: the project keeps rate tables as fields$/m);
  assert.match(out.evidence, /^ {3}- Decided by the design: question to the author, decided by user: the user keeps the rate table inside the policy · source: plan 2, input run item 3 · matched by its display name$/m);
});

test("should print the rejected section before the decided section of the evidence", () => {
  // given
  const folder = createRunFolder();

  // when
  const out = render(folder, writeDecidedReview(folder, [RATE_DECISION]));

  // then
  assert.ok(out.evidence.indexOf("## Rejected") < out.evidence.indexOf("## Decided by the design"));
  assert.ok(out.evidence.indexOf("## Decided by the design") < out.evidence.indexOf("## Not verified"));
});

test("should print that no result matched when the file holds no decision a result meets", () => {
  // given
  const folder = createRunFolder();

  // when
  const out = render(folder, writeDecidedReview(folder, []));

  // then
  assert.match(out.review, /^## Decided by the design\n\nNo result matched a decision of the design\.$/m);
  assert.match(out.written.banner, /, 0 decided by the design, /);
});

test("should write no decided section, no decided count and no suppression when the render reads no decided review file", () => {
  // given
  const folder = createRunFolder();

  // when
  const out = render(folder);

  // then
  assert.ok(!out.review.includes("Decided by the design"));
  assert.ok(!out.evidence.includes("Decided by the design"));
  assert.ok(!("decided" in out.written.counts));
  assert.ok(out.sarif.runs[0].results.every(result => !("suppressions" in result)));
});

test("should stop the render with the reason when the decided review file holds no list decided", () => {
  // given
  const folder = createRunFolder();
  const filePath = path.join(folder, "decided-review.json");
  fs.writeFileSync(filePath, JSON.stringify({ plan: 1 }));

  // when
  const run = spawnSync(process.execPath, [path.join(scripts, "runReview.mjs"), "render", "--run", folder, "--verdicts", path.join(folder, "returns", "verdicts.json"), "--decided-review", filePath], { encoding: "utf8" });

  // then
  assert.equal(run.status, 2);
  assert.match(run.stderr, /decided review file: .* holds no list decided/);
});

// The match itself, on findings as the render settles them, with the kind of change each one is read at.
const settledFinding = fields => ({ check: fields.check, scale: fields.scale, abstraction: { displayName: fields.displayName }, displayName: fields.displayName, file: fields.file || SHELF_FILE, line: 10, inChange: fields.inChange ?? true, reviewedKind: fields.reviewedKind || "modified", combined: fields.combined });

const CHANGE_KINDS = { readKindOfTheFinding: given => given.reviewedKind };

const createDecidedReview = decisions => ({ filePath: "decided-review.json", decisions: decisions.map(given => decision(given)), overrides: [] });

const matchTheDecisions = (decisions, findings) => new DecidedResults(createDecidedReview(decisions), findings, CHANGE_KINDS);

test("should mark a result by a former name of the decision when the written code kept the old name", () => {
  // given
  const result = settledFinding({ check: "S1", scale: "class", displayName: "LoanCounter" });

  // when
  const matched = matchTheDecisions([{ check: "S1", scale: "class", displayName: "LoanDesk", formerNames: ["LoanCounter"] }], [result]);

  // then
  assert.equal(matched.decided.length, 1);
  assert.equal(matched.decided[0].matchedBy, MATCHED_BY.FORMER_NAME);
});

test("should leave a result a finding when its check, its scale or its whole display name differs from the decision", () => {
  // given
  const otherCheck = settledFinding({ check: "S2", scale: "class", displayName: "LoanDesk" });
  const otherScale = settledFinding({ check: "S1", scale: "method", displayName: "LoanDesk" });
  const nestedType = settledFinding({ check: "S1", scale: "class", displayName: "LoanDesk.Slip" });
  const classInTheFolder = settledFinding({ check: "S1", scale: "class", displayName: "loans/desk" });

  // when
  const matched = matchTheDecisions([{ check: "S1", scale: "class", displayName: "LoanDesk" }, { check: "S1", scale: "module", displayName: "loans" }], [otherCheck, otherScale, nestedType, classInTheFolder]);

  // then
  assert.equal(matched.decided.length, 0);
  assert.equal(matched.notMet.length, 2);
});

test("should mark a combined finding when a decision names each check it combines", () => {
  // given
  const result = settledFinding({ check: "S5", scale: "class", displayName: "LoanDesk", combined: { checks: ["S5", "S1"] } });

  // when
  const matched = matchTheDecisions([{ check: "S1", scale: "class", displayName: "LoanDesk" }, { check: "S5", scale: "class", displayName: "LoanDesk" }], [result]);

  // then
  assert.equal(matched.decided.length, 1);
});

test("should meet a combined finding by any check it combines and leave it a finding while another check holds no decision", () => {
  // given
  const result = settledFinding({ check: "S5", scale: "class", displayName: "LoanDesk", combined: { checks: ["S5", "S1"] } });

  // when
  const matched = matchTheDecisions([{ check: "S1", scale: "class", displayName: "LoanDesk" }], [result]);

  // then
  assert.equal(matched.decided.length, 0);
  assert.equal(matched.notMet.length, 0);
  assert.deepEqual(matched.combinedLeftOpen.map(leftOpen => leftOpen.openChecks), [["S5"]]);
});

test("should write the check of the first decision and every decided check in the suppression when a combined finding is decided by each of its checks", () => {
  // given
  const ventsFinding = finding({
    codeUnderReviewId: "U9", check: "S2", scale: "METHOD", name: "openVents", displayName: "GreenhouseDesk#openVents", enclosing: "GreenhouseDesk",
    file: SHELF_FILE, line: 10, group: "Simplicity", summary: "openVents also sends a frost alert that its name does not say.", direction: "move the alert out of openVents",
  });
  const result = { ...ventsFinding, ...settledFinding({ check: "S2", scale: "method", displayName: "GreenhouseDesk#openVents", combined: { checks: ["S2", "S5"], findings: [ventsFinding, { ...ventsFinding, check: "S5" }] } }) };
  const matched = matchTheDecisions([{ check: "S5", scale: "method", displayName: "GreenhouseDesk#openVents" }, { check: "S2", scale: "method", displayName: "GreenhouseDesk#openVents" }], [result]);

  // when
  const sarif = JSON.parse(buildSarifReport([], "0.0.0", null, null, [], CHANGE_KINDS, matched.decided));

  // then
  const written = sarif.runs[0].results[0];
  assert.equal(written.ruleId, "S2");
  assert.deepEqual(written.properties.rule_ids, ["S2", "S5"]);
  assert.deepEqual(written.suppressions[0].properties, { check: "S5", checks: ["S2", "S5"], displayName: "GreenhouseDesk#openVents", reason: "question to the author", decidedBy: "user", plan: 2, source: "input run item 3", matchedBy: "displayName" });
});

test("should mark both results of 1 finding key when 1 decision decides the key", () => {
  // given
  const first = settledFinding({ check: "P1", scale: "method", displayName: "LoanDesk#lendAll" });
  const second = settledFinding({ check: "P1", scale: "method", displayName: "LoanDesk#lendAll" });

  // when
  const matched = matchTheDecisions([{ check: "P1", scale: "method", displayName: "LoanDesk#lendAll" }], [first, second]);

  // then
  assert.equal(matched.decided.length, 2);
});

test("should mark no result and list the decision as ambiguous when 2 files hold the key and the decision names neither", () => {
  // given
  const first = settledFinding({ check: "S1", scale: "class", displayName: "Slip", file: "loans/Slip.java" });
  const second = settledFinding({ check: "S1", scale: "class", displayName: "Slip", file: "fines/Slip.java" });

  // when
  const matched = matchTheDecisions([{ check: "S1", scale: "class", displayName: "Slip", file: "returns/Slip.java" }], [first, second]);

  // then
  assert.equal(matched.decided.length, 0);
  assert.deepEqual(matched.ambiguous[0].files, ["loans/Slip.java", "fines/Slip.java"]);
});

test("should mark only the result in the file of the decision when 2 files hold the key", () => {
  // given
  const first = settledFinding({ check: "S1", scale: "class", displayName: "Slip", file: "loans/Slip.java" });
  const second = settledFinding({ check: "S1", scale: "class", displayName: "Slip", file: "fines/Slip.java" });

  // when
  const matched = matchTheDecisions([{ check: "S1", scale: "class", displayName: "Slip", file: "fines/Slip.java" }], [first, second]);

  // then
  assert.deepEqual(matched.listDecidedFindings(), [second]);
});

test("should let an outside-the-change decision expire when the change touches the result", () => {
  // given
  const result = settledFinding({ check: "S4", scale: "method", displayName: "LoanDeskTest#shouldLend", inChange: true });

  // when
  const matched = matchTheDecisions([{ check: "S4", scale: "method", displayName: "LoanDeskTest#shouldLend", reason: "outside the change", plannedKind: "outside" }], [result]);

  // then
  assert.equal(matched.decided.length, 0);
  assert.equal(matched.expired[0].expiry, "the change touches it");
});

test("should let a decision on code the plan leaves unchanged expire when the review reads the code as modified", () => {
  // given
  const result = settledFinding({ check: "S1", scale: "class", displayName: "FineTable", reviewedKind: "modified" });

  // when
  const matched = matchTheDecisions([{ check: "S1", scale: "class", displayName: "FineTable", plannedKind: "unchanged" }], [result]);

  // then
  assert.equal(matched.decided.length, 0);
  assert.equal(matched.expired[0].expiry, "the plan leaves it unchanged and the review reads it modified");
});

test("should keep a decision on code the plan modifies when the review reads the code as modified", () => {
  // given
  const result = settledFinding({ check: "S1", scale: "class", displayName: "LoanDesk", reviewedKind: "modified" });

  // when
  const matched = matchTheDecisions([{ check: "S1", scale: "class", displayName: "LoanDesk", plannedKind: "modified" }], [result]);

  // then
  assert.equal(matched.decided.length, 1);
});

test("should let the decision that matches by its display name win over 1 that matches by a former name", () => {
  // given
  const result = settledFinding({ check: "S1", scale: "class", displayName: "LoanDesk" });

  // when
  const matched = matchTheDecisions([
    { check: "S1", scale: "class", displayName: "LoanCounter", formerNames: ["LoanDesk"], plan: 3, source: "shape run 7 item 1" },
    { check: "S1", scale: "class", displayName: "LoanDesk", plan: 1, source: "input run item 2" },
  ], [result]);

  // then
  assert.equal(matched.decided[0].decision.source, "input run item 2");
  assert.equal(matched.decided[0].alsoDecidedBy[0].source, "shape run 7 item 1");
});

test("should keep a real defect a finding when a test method decided outside the change on a generic item comes back raised in the change", () => {
  // given
  const folder = createRunFolder();
  const decidedOnTheGenericItem = decision({ check: "S1", scale: "method", displayName: "ShelfLedger#returnBook", file: SHELF_FILE, reason: "outside the change", says: "the review placed it on code the change did not touch", decidedBy: "designer", source: "findings.json", plannedKind: "outside" });

  // when
  const out = render(folder, writeDecidedReview(folder, [decidedOnTheGenericItem]));

  // then
  assert.equal(out.written.counts.decided, 0);
  assert.ok(readNamedReviewItems(out.review).some(item => item.name === "returnBook"));
  assert.match(out.evidence, /^Not applied, expired:\n\n- `ShelfLedger#returnBook`, method, S1 at `[^`]+ShelfLedger\.java:22`: the change touches it$/m);
  assert.ok(out.sarif.runs[0].results.every(result => !("suppressions" in result)));
});

// A method-scale decision, raised again by the judge of its class: the class the model gives the method, and the evidence lines that name it.
const SLIP_DECISION = { check: "CP7", scale: "method", displayName: "Slip#parseCode", classDisplayName: "LoanDesk.Slip", classFormerNames: ["Slip"], file: SHELF_FILE };

const classResult = (displayName, evidenceTexts, check = "CP7") => ({ ...settledFinding({ check, scale: "class", displayName }), evidence: evidenceTexts.map(text => ({ file: SHELF_FILE, line: 30, text })) });

const PARSE_CODE_LINES = ["public static Slip parseCode(String cell) {", "return \"LOST\".equals(cell) ? LOST : KEPT;"];

test("should mark a class-scale result on the class that holds a decided method when its evidence names the method", () => {
  // given
  const result = classResult("LoanDesk.Slip", PARSE_CODE_LINES);

  // when
  const matched = matchTheDecisions([SLIP_DECISION], [result]);

  // then
  assert.equal(matched.decided.length, 1);
  assert.equal(matched.decided[0].matchedBy, MATCHED_BY.CLASS_OF_THE_METHOD);
});

test("should mark a class-scale result named by the name the review gives the nested class in the method name", () => {
  // given
  const result = classResult("Slip", PARSE_CODE_LINES);

  // when
  const matched = matchTheDecisions([SLIP_DECISION], [result]);

  // then
  assert.equal(matched.decided.length, 1);
});

test("should leave a class-scale result a finding when its evidence does not name the decided method", () => {
  // given
  const noName = classResult("LoanDesk.Slip", ["return \"LOST\".equals(cell) ? LOST : KEPT;"]);
  const longerName = classResult("LoanDesk.Slip", ["public static Slip parseCodeOrKept(String cell) {"]);

  // when
  const matched = matchTheDecisions([SLIP_DECISION], [noName, longerName]);

  // then
  assert.equal(matched.decided.length, 0);
  assert.equal(matched.notMet.length, 1);
});

const VENTS_DECISION = { check: "S5", scale: "method", displayName: "VentPanel#openVents", classDisplayName: "VentPanel", classFormerNames: [], file: SHELF_FILE };

test("should leave a class-scale result a finding when its evidence only calls a same-named method of another class", () => {
  // given
  const calledOnAnotherClass = classResult("VentPanel", ["return climateApi.openVents(zone);", "sensors::openVents", "greenhouse->openVents();"], "S5");

  // when
  const matched = matchTheDecisions([VENTS_DECISION], [calledOnAnotherClass]);

  // then
  assert.equal(matched.decided.length, 0);
  assert.equal(matched.notMet.length, 1);
});

test("should mark a class-scale result by the declaring line of the decided method when another line calls a same-named method of another class", () => {
  // given
  const declaredAndCalled = classResult("VentPanel", ["public VentState openVents(Zone zone) {", "return climateApi.openVents(zone);"], "S5");

  // when
  const matched = matchTheDecisions([VENTS_DECISION], [declaredAndCalled]);

  // then
  assert.equal(matched.decided.length, 1);
  assert.equal(matched.decided[0].matchedBy, MATCHED_BY.CLASS_OF_THE_METHOD);
});

test("should not raise a method decision past its own class to the class around it", () => {
  // given
  const outerClass = classResult("LoanDesk", PARSE_CODE_LINES);

  // when
  const matched = matchTheDecisions([SLIP_DECISION], [outerClass]);

  // then
  assert.equal(matched.decided.length, 0);
});

test("should not raise a method decision to the module of its class", () => {
  // given
  const moduleResult = { ...classResult("LoanDesk.Slip", PARSE_CODE_LINES), scale: "module" };

  // when
  const matched = matchTheDecisions([SLIP_DECISION], [moduleResult]);

  // then
  assert.equal(matched.decided.length, 0);
});

test("should not raise a method decision whose method the model holds in no class", () => {
  // given
  const result = classResult("LoanDesk.Slip", PARSE_CODE_LINES);
  const { classDisplayName, classFormerNames, ...withNoClass } = SLIP_DECISION;

  // when
  const matched = matchTheDecisions([withNoClass], [result]);

  // then
  assert.equal(matched.decided.length, 0);
});

test("should not raise a method decision to a class-scale result of another check", () => {
  // given
  const result = classResult("LoanDesk.Slip", PARSE_CODE_LINES, "CP1");

  // when
  const matched = matchTheDecisions([SLIP_DECISION], [result]);

  // then
  assert.equal(matched.decided.length, 0);
});

test("should not lower a class-scale decision to a method-scale result of that class", () => {
  // given
  const methodResult = { ...settledFinding({ check: "S1", scale: "method", displayName: "LoanDesk#lend" }), evidence: [{ file: SHELF_FILE, line: 30, text: "void lend(Book book) {" }] };

  // when
  const matched = matchTheDecisions([{ check: "S1", scale: "class", displayName: "LoanDesk" }], [methodResult]);

  // then
  assert.equal(matched.decided.length, 0);
});

test("should say on the decided line of review.md that a method decision was raised at class scale", () => {
  // given
  const result = { ...classResult("LoanDesk.Slip", PARSE_CODE_LINES), summary: "A lost slip is read as kept." };
  const [mark] = matchTheDecisions([SLIP_DECISION], [result]).decided;

  // when
  const line = formatDecidedLine(mark);

  // then
  assert.match(line, /· Class `LoanDesk\.Slip` \(CP7\) · .* · decided at method scale, raised at class scale on `Slip#parseCode`\n/);
});

// A plan base and a reviewed range in 1 repository: the release base, the plan base after it, the head after that, and a commit on a branch the head never reaches.
const gitIn = (folder, ...words) => execFileSync("git", ["-c", "user.name=Shelf Keeper", "-c", "user.email=keeper@library.example", ...words], { cwd: folder, stdio: ["ignore", "pipe", "pipe"] }).toString().trim();

const commitALine = (folder, line) => {
  fs.appendFileSync(path.join(folder, "ledger.txt"), `${line}\n`);
  gitIn(folder, "add", "ledger.txt");
  gitIn(folder, "commit", "-q", "-m", line);
  return gitIn(folder, "rev-parse", "HEAD");
};

const createLibraryHistory = () => {
  const folder = createTemporaryFolder("laminar-plan-base-");
  gitIn(folder, "init", "-q", "-b", "main");
  const releaseBase = commitALine(folder, "the shelves of the release");
  const planBase = commitALine(folder, "the base the plan was designed on");
  const head = commitALine(folder, "the code the writers wrote");
  gitIn(folder, "checkout", "-q", "-b", "side", releaseBase);
  const sideCommit = commitALine(folder, "a branch the head never reaches");
  return { folder, releaseBase, planBase, head, sideCommit };
};

const renderWithTheRange = (history, revisions, baseCommit) => {
  const runFolder = createRunFolder();
  const filePath = writeDecidedReview(runFolder, [RATE_DECISION]);
  fs.writeFileSync(filePath, JSON.stringify({ ...JSON.parse(fs.readFileSync(filePath, "utf8")), baseCommit }));
  const written = new RenderStep(runFolder, path.join(runFolder, "returns", "verdicts.json"), filePath, { repository: history.folder, revisions }).run().writeTo();
  return { written, review: fs.readFileSync(path.join(runFolder, "review.md"), "utf8"), evidence: fs.readFileSync(path.join(runFolder, "review-evidence.md"), "utf8") };
};

test("should apply the decisions when a closing review starts at the release base before the plan base", () => {
  // given
  const history = createLibraryHistory();

  // when
  const out = renderWithTheRange(history, `${history.releaseBase}..${history.head}`, history.planBase);

  // then
  assert.equal(out.written.counts.decided, 1);
});

test("should apply the decisions when the review starts at the plan base itself", () => {
  // given
  const history = createLibraryHistory();

  // when
  const out = renderWithTheRange(history, `${history.planBase}..${history.head}`, history.planBase);

  // then
  assert.equal(out.written.counts.decided, 1);
});

test("should apply no decision and say why when the plan base is not an ancestor of the reviewed head", () => {
  // given
  const history = createLibraryHistory();

  // when
  const out = renderWithTheRange(history, `${history.releaseBase}..${history.head}`, history.sideCommit);

  // then
  assert.equal(out.written.counts.decided, 0);
  assert.equal(readNamedReviewItems(out.review).length, 3);
  assert.match(out.review, new RegExp(`^No decision of the design applied: the plan base ${history.sideCommit} is not an ancestor of the reviewed head ${history.head}\\.$`, "m"));
  assert.match(out.evidence, /^Not applied: the plan base .* is not an ancestor of the reviewed head .*, so every result stays where the review put it\.$/m);
});

test("should find the plan base outside the range when it lies before the base of the range", () => {
  // given
  const history = createLibraryHistory();

  // when
  const reason = findWhyThePlanBaseLiesOutsideTheRevisions(history.folder, `${history.planBase}..${history.head}`, history.releaseBase);

  // then
  assert.equal(reason, `the plan base ${history.releaseBase} lies before the base ${history.planBase} of the reviewed range`);
});

test("should find the plan base outside the range when the file names no base commit", () => {
  // given
  const history = createLibraryHistory();

  // when
  const reason = findWhyThePlanBaseLiesOutsideTheRevisions(history.folder, `${history.releaseBase}..${history.head}`, "");

  // then
  assert.equal(reason, "the file names no baseCommit");
});

// A decision with a lines fingerprint holds only while the lines it was made on stand as they were.
const FERRY_FILE = "ferry/src/main/java/com/example/ferry/FerryBooking.java";

const ferryCode = (displayName, name, scale, texts) => ({
  displayName, name, scale, path: FERRY_FILE, lines: { from: 12, to: 12 + texts.length - 1 },
  slice: { need: "OWN", sections: [{ section: "ownLines", lines: texts.map((text, offset) => `${12 + offset}: ${text}`) }] },
});

const CANCEL_TEXTS = ["public void cancel(Booking booking) {", "    berths.release(booking.berth());", "}"];

const CANCEL = ferryCode("FerryBooking#cancel", "cancel", "METHOD", CANCEL_TEXTS);

const CANCEL_AT_THE_DECISION = computeLinesFingerprint(CANCEL);

const CANCEL_WITH_A_REFUND = ferryCode("FerryBooking#cancel", "cancel", "METHOD", [...CANCEL_TEXTS.slice(0, 2), "    refunds.pay(booking);", "}"]);

const BERTH_PLAN = ferryCode("BerthPlan", "BerthPlan", "CLASS", ["public class BerthPlan {", "    private final Berths berths;", "}"]);

const ferryResult = (check, scale, displayName, evidenceTexts = []) => ({ ...settledFinding({ check, scale, displayName, file: FERRY_FILE }), evidence: evidenceTexts.map(text => ({ file: FERRY_FILE, line: 13, text })) });

const matchTheFerryDecisions = (decisions, findings, codeUnderReview) => new DecidedResults(createDecidedReview(decisions), findings, CHANGE_KINDS, { linesFingerprints: new LinesFingerprintsOfTheRun({ codeUnderReview }, null) });

const CANCEL_DECISION = { check: "S2", scale: "method", displayName: "FerryBooking#cancel", file: FERRY_FILE, linesFingerprint: CANCEL_AT_THE_DECISION };

test("should keep a result decided when the lines fingerprint of its decision equals the lines of its abstraction", () => {
  // given
  const result = ferryResult("S2", "method", "FerryBooking#cancel");

  // when
  const matched = matchTheFerryDecisions([CANCEL_DECISION], [result], [CANCEL]);

  // then
  assert.equal(matched.decided.length, 1);
  assert.equal(matched.changedSince.length, 0);
});

test("should set a result apart as decided but changed since when the lines of its abstraction changed since the decision", () => {
  // given
  const result = ferryResult("S2", "method", "FerryBooking#cancel");

  // when
  const matched = matchTheFerryDecisions([CANCEL_DECISION], [result], [CANCEL_WITH_A_REFUND]);

  // then
  assert.equal(matched.decided.length, 0);
  assert.equal(matched.changedSince.length, 1);
  assert.equal(matched.changedSince[0].linesFingerprintNow, computeLinesFingerprint(CANCEL_WITH_A_REFUND));
  assert.deepEqual(matched.listDecidedFindings(), [result]);
});

test("should set a result apart as decided but changed since when the run cannot read the lines of its abstraction", () => {
  // given
  const result = ferryResult("S2", "method", "FerryBooking#cancel");

  // when
  const matched = matchTheFerryDecisions([CANCEL_DECISION], [result], []);

  // then
  assert.equal(matched.changedSince.length, 1);
  assert.equal(matched.changedSince[0].linesFingerprintNow, "");
});

test("should keep a result decided when its decision holds no lines fingerprint, whatever its lines are now", () => {
  // given
  const result = ferryResult("S2", "method", "FerryBooking#cancel");

  // when
  const matched = matchTheFerryDecisions([{ ...CANCEL_DECISION, linesFingerprint: undefined }], [result], [CANCEL_WITH_A_REFUND]);

  // then
  assert.equal(matched.decided.length, 1);
  assert.equal(matched.changedSince.length, 0);
  assert.equal(matched.holdsALinesFingerprint, false);
});

test("should compare the lines of the method when a method decision marks a class-scale result", () => {
  // given
  const methodDecision = { ...CANCEL_DECISION, classDisplayName: "FerryBooking", classFormerNames: [] };
  const result = ferryResult("S2", "class", "FerryBooking", ["public void cancel(Booking booking) {"]);
  const ferryBooking = ferryCode("FerryBooking", "FerryBooking", "CLASS", ["public class FerryBooking {", "    private final Refunds refunds;", "}"]);

  // when
  const matched = matchTheFerryDecisions([methodDecision], [result], [ferryBooking, CANCEL]);

  // then
  assert.equal(matched.decided.length, 1);
  assert.equal(matched.decided[0].matchedBy, MATCHED_BY.CLASS_OF_THE_METHOD);
});

test("should place a result by its primary mark when 2 decisions mark it", () => {
  // given
  const result = ferryResult("S2", "class", "BerthPlan");
  const byTheDisplayName = { check: "S2", scale: "class", displayName: "BerthPlan", file: FERRY_FILE, linesFingerprint: "000000000000" };
  const byAFormerName = { check: "S2", scale: "class", displayName: "BerthLayout", formerNames: ["BerthPlan"], file: FERRY_FILE, linesFingerprint: computeLinesFingerprint(BERTH_PLAN), plan: 3 };

  // when
  const matched = matchTheFerryDecisions([byAFormerName, byTheDisplayName], [result], [BERTH_PLAN]);

  // then
  assert.equal(matched.changedSince.length, 1);
  assert.equal(matched.changedSince[0].decision.displayName, "BerthPlan");
  assert.equal(matched.changedSince[0].alsoDecidedBy[0].displayName, "BerthLayout");
});

// The run folder of the render, with whole own lines for FinePolicy#fineFor.
const FINE_FOR_LINES = { from: 40, to: 42 };

const giveFineForItsOwnLines = folder => {
  const prepared = JSON.parse(fs.readFileSync(path.join(folder, "prepare.json"), "utf8"));
  const fineFor = prepared.codeUnderReview.find(code => code.displayName === "FinePolicy#fineFor");
  Object.assign(fineFor, { lines: FINE_FOR_LINES, slice: { need: "OWN", sections: [{ section: "ownLines", lines: FINE_LINES }] } });
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify(prepared));
  return computeLinesFingerprint(fineFor);
};

test("should print a result apart with its banner word, its RESULT key, its section and an underReview suppression when its lines changed since the decision", () => {
  // given
  const folder = createRunFolder();
  giveFineForItsOwnLines(folder);

  // when
  const out = render(folder, writeDecidedReview(folder, [{ ...RATE_DECISION, linesFingerprint: "0a1b2c3d4e5f" }]));

  // then
  assert.equal(out.written.counts.decided, 0);
  assert.equal(out.written.counts.decidedChangedSince, 1);
  assert.match(out.written.banner, /, 0 decided by the design, 1 decided but changed since, /);
  assert.match(out.review, /^## Decided, but changed since the decision\n\n- .* · Method `FinePolicy#fineFor` \(CP5\) · question to the author, decided by user in plan 2: the user keeps the rate table inside the policy · the method changed since the decision$/m);
  assert.match(out.evidence, /, 0 result\(s\) marked, 1 changed since the decision$/m);
  assert.match(out.evidence, /^ {3}- Lines fingerprint at the decision 0a1b2c3d4e5f, now [0-9a-f]{12}$/m);
  const suppression = out.sarif.runs[0].results.at(-1).suppressions[0];
  assert.equal(suppression.status, "underReview");
  assert.equal(suppression.justification, "question to the author: the user keeps the rate table inside the policy; the method changed since the decision");
  assert.equal(suppression.properties.linesFingerprint, "0a1b2c3d4e5f");
  assert.match(suppression.properties.linesFingerprintNow, /^[0-9a-f]{12}$/);
});

test("should keep a result decided and print no section apart when its lines stand as at the decision", () => {
  // given
  const folder = createRunFolder();
  const linesFingerprint = giveFineForItsOwnLines(folder);

  // when
  const out = render(folder, writeDecidedReview(folder, [{ ...RATE_DECISION, linesFingerprint }]));

  // then
  assert.equal(out.written.counts.decided, 1);
  assert.equal(out.written.counts.decidedChangedSince, 0);
  assert.match(out.written.banner, /, 1 decided by the design, 0 decided but changed since, /);
  assert.ok(!out.review.includes("## Decided, but changed since the decision"));
  assert.equal(out.sarif.runs[0].results.at(-1).suppressions[0].status, "accepted");
});

test("should print no word of the group when the decided review file holds no lines fingerprint", () => {
  // given
  const folder = createRunFolder();
  giveFineForItsOwnLines(folder);

  // when
  const out = render(folder, writeDecidedReview(folder, [RATE_DECISION]));

  // then
  assert.ok(!("decidedChangedSince" in out.written.counts));
  assert.ok(!/changed since/.test(out.review + out.evidence + JSON.stringify(out.sarif)));
});

test("should read no item from the section of the results decided but changed since", () => {
  // given
  const folder = createRunFolder();
  giveFineForItsOwnLines(folder);

  // when
  const out = render(folder, writeDecidedReview(folder, [{ ...RATE_DECISION, linesFingerprint: "0a1b2c3d4e5f" }]));

  // then
  assert.equal(readNamedReviewItems(out.review).length, 2);
  assert.ok(!readNamedReviewItems(out.review).some(item => item.name === "fineFor"));
});

test("should keep the SARIF valid against the schema when a result carries an underReview suppression", { skip: !fs.existsSync(SARIF_SCHEMA) }, () => {
  // given
  const folder = createRunFolder();
  giveFineForItsOwnLines(folder);
  render(folder, writeDecidedReview(folder, [{ ...RATE_DECISION, linesFingerprint: "0a1b2c3d4e5f" }]));

  // when
  const check = spawnSync(process.execPath, [SARIF_CHECK, path.join(folder, "review.sarif")], { encoding: "utf8", cwd: path.resolve(here, "../../scripts/fake-run") });

  // then
  assert.equal(check.status, 0, check.stdout + check.stderr);
});
