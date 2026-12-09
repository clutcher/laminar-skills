import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { MergeStep } = await import(path.join(scripts, "review/merge/MergeStep.mjs"));
const { graphOfFiles } = await import("./scratch-change.mjs");
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));
const { RenderStep } = await import(path.join(scripts, "review/render/RenderStep.mjs"));
const { readJudgeType } = await import(path.join(scripts, "checks/JudgeType.mjs"));
const { BOOK_FIXES } = await import("./book-fixes.mjs");

const LEDGER_FILE = "lending/src/main/java/com/example/lending/LoanLedger.java";
const RATE_FILE = "lending/src/main/java/com/example/lending/RatePolicy.java";

const LEDGER_LINES = [
  "49: void settle(Loan loan) {",
  "50: Money due = loan.due();",
  "51: boolean overdue = payments.isEmpty();",
  "52: if (overdue) ledger.mark(loan);",
  "53: }",
];

const RATE_LINES = ["143: boolean isOverdue() {", "144: return payments.isEmpty();", "145: }"];

const NOTICE_FILE = "lending/src/main/java/com/example/lending/LoanEventNotices.java";

const NOTICE_LINES = [
  "10: import com.example.lending.LoanEvent.OverdueMarked;",
  "11: import com.example.lending.LoanEvent.Settled;",
  "83: boolean overdueMarked = events.stream().anyMatch(OverdueMarked.class::isInstance);",
];

const THE_FOLDER = "lending/src/main/java/com/example/lending";

const LEDGER_TEST_FILE = "lending/src/test/java/com/example/lending/LoanLedgerTest.java";

const LEDGER_TEST_LINES = [
  "31: @Test",
  "32: void shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded() {",
  "33: Loan loan = aLoanOf(\"2026-03-01\", 125_000);",
  "34: ledger.settle(loan);",
  "35: verify(ledger).mark(any());",
  "36: }",
];

const PATH_BY_ABSTRACTION = { A1: LEDGER_FILE, A2: RATE_FILE, A3: THE_FOLDER, A4: NOTICE_FILE, A5: LEDGER_TEST_FILE };

const IN = " in ";

const nameOf = displayName => displayName.includes(IN) ? displayName.slice(0, displayName.indexOf(IN))
  : displayName.includes("#") ? displayName.slice(displayName.indexOf("#") + 1) : displayName;

const enclosingOf = displayName => displayName.includes(IN) ? displayName.slice(displayName.indexOf(IN) + IN.length)
  : displayName.includes("#") ? displayName.slice(0, displayName.indexOf("#")) : "";

const codeUnderReview = (id, abstractionId, displayName, track, scale, checkIds, fields) => ({
  id,
  abstractionId,
  displayName,
  name: nameOf(displayName),
  enclosing: enclosingOf(displayName),
  path: PATH_BY_ABSTRACTION[abstractionId],
  lines: null,
  scale,
  track,
  judgeType: readJudgeType({ track, scale }),
  checks: checkIds.map(check => ({ id: check, name: check, fields: (fields || {})[check] || [] })),
});

const namedLines = (file, ...lines) => ({ file, lines });

const codeUnderReviewWithLines = (baseCodeUnderReview, lines) => ({ ...baseCodeUnderReview, slice: { sections: [{ section: "ownLines", lines }] } });

const codeUnderReviewFileOf = listedCodeUnderReview => `code-under-review/${listedCodeUnderReview.id}-${listedCodeUnderReview.judgeType}.md`;

const writeCodeUnderReviewFiles = (folder, everyCodeUnderReview) => {
  fs.mkdirSync(path.join(folder, "code-under-review"), { recursive: true });
  for (const listedCodeUnderReview of everyCodeUnderReview) fs.writeFileSync(path.join(folder, codeUnderReviewFileOf(listedCodeUnderReview)), formatCodeUnderReviewText(listedCodeUnderReview));
};

const finding = fields => ({
  codeUnderReviewId: fields.codeUnderReviewId || "U1",
  check: fields.check,
  abstraction: { scale: fields.scale, name: fields.name, displayName: fields.displayName, enclosing: fields.enclosing },
  file: fields.file,
  line: fields.line,
  summary: fields.summary,
  sentence: fields.sentence || fields.summary,
  failureScenario: fields.failureScenario || "a reader who trusts the name reads the wrong rule",
  evidence: fields.evidence || [namedLines(LEDGER_FILE, 51)],
  group: fields.group,
  direction: fields.direction || "rename the value for what it holds",
  confidence: fields.confidence || "high",
  whatWouldConfirm: fields.whatWouldConfirm || "",
  prediction: fields.prediction,
  found: fields.found,
  alsoAt: fields.alsoAt,
});

const abstractionOf = (id, filePath, lines) => ({ id, path: filePath, children: [], slice: { need: "OWN", sections: [{ section: "ownLines", lines }] } });

const folderAbstractionOf = (id, folder, listedLines) => ({ id, path: folder, children: [], slice: { need: "THE_FILE_LISTS", sections: [{ section: "fileList", lines: listedLines }] } });

const THE_TARGET = "/tmp/laminar-review/target";

const withPlaceListOf = (abstraction, everyCodeUnderReview) => {
  const matchingCodeUnderReview = everyCodeUnderReview.find(listedCodeUnderReview => listedCodeUnderReview.abstractionId === abstraction.id && listedCodeUnderReview.sameDecisionAt);
  return matchingCodeUnderReview ? { ...abstraction, sameDecisionAt: matchingCodeUnderReview.sameDecisionAt } : abstraction;
};

const runFolderWith = ({ everyCodeUnderReview, findings, notRun, notAnswered, verdicts, verifierVerdict, mode, target, abstractionsOfTheChange }) => {
  const folder = createTemporaryFolder("laminar-merge-test-");
  fs.mkdirSync(path.join(folder, "returns"), { recursive: true });
  fs.writeFileSync(path.join(folder, "review-abstractions.json"), JSON.stringify({
    mode: mode || "REPOSITORY",
    modeReason: "the tree holds every path of the change",
    counts: { files: 2, abstractions: 6 },
    excluded: [],
    abstractions: [abstractionOf("A1", LEDGER_FILE, LEDGER_LINES), abstractionOf("A2", RATE_FILE, RATE_LINES),
      folderAbstractionOf("A3", "lending/src/main/java/com/example/lending", [LEDGER_FILE, RATE_FILE]),
      abstractionOf("A4", NOTICE_FILE, NOTICE_LINES), abstractionOf("A5", LEDGER_TEST_FILE, LEDGER_TEST_LINES)].map(abstraction => withPlaceListOf(abstraction, everyCodeUnderReview)),
    abstractionsOfTheChange: abstractionsOfTheChange || [],
  }));
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ mode: mode || "REPOSITORY", target: target || THE_TARGET, notAnswered: notAnswered || [], counts: { codeUnderReview: everyCodeUnderReview.length }, codeUnderReview: everyCodeUnderReview }));
  fs.writeFileSync(path.join(folder, "returns", "possible-findings.json"), JSON.stringify({ findings, notRun: notRun || [] }));
  fs.writeFileSync(path.join(folder, "returns", "verdicts.json"), JSON.stringify({ verifierVerdict: verifierVerdict || "", verdicts: verdicts || [] }));
  writeCodeUnderReviewFiles(folder, everyCodeUnderReview);
  return folder;
};

const JUDGE_RETURN_FILE = ["returns", "possible-findings.json"];
const READER_FILE = ["returns", "verdicts.json"];

const rendered = folder => {
  const merged = new MergeStep(folder, path.join(folder, ...JUDGE_RETURN_FILE)).run().writeTo();
  const written = new RenderStep(folder, path.join(folder, ...READER_FILE)).run().writeTo();
  return {
    written,
    merged,
    draft: fs.readFileSync(path.join(folder, "draft.md"), "utf8"),
    draftLines: JSON.parse(fs.readFileSync(path.join(folder, "merge.json"), "utf8")).draftLines,
    review: fs.readFileSync(path.join(folder, "review.md"), "utf8"),
    evidence: fs.readFileSync(path.join(folder, "review-evidence.md"), "utf8"),
    sarif: JSON.parse(fs.readFileSync(path.join(folder, "review.sarif"), "utf8")),
  };
};

const overdueFinding = finding({
  check: "S2", scale: "VARIABLE", name: "overdue", displayName: "overdue in LoanLedger#settle", enclosing: "LoanLedger#settle",
  file: LEDGER_FILE, line: 51, group: "Simplicity",
  summary: "The name states that the loan is overdue while the value holds whether any payment was recorded.",
  prediction: "the loan is overdue", found: "whether the payment list is empty",
});

const unnamedPartFinding = finding({
  check: "S5", scale: "VARIABLE", name: "overdue", displayName: "overdue in LoanLedger#settle", enclosing: "LoanLedger#settle",
  file: LEDGER_FILE, line: 52, group: "Simplicity",
  evidence: [namedLines(LEDGER_FILE, 52)],
  summary: "The settlement step names no part for the overdue rule it carries.",
});

const ownerFinding = finding({
  check: "S1", scale: "METHOD", name: "settle", displayName: "LoanLedger#settle",
  file: LEDGER_FILE, line: 51, group: "Simplicity",
  summary: "Whether a loan is overdue is decided in 2 places and the 2 disagree.",
  alsoAt: [{ file: RATE_FILE, line: 144, displayName: "RatePolicy#isOverdue", quote: "return payments.isEmpty();" }],
  direction: "give the fact 1 owner and let the other place ask it",
});

const hiddenDependencyFinding = finding({
  codeUnderReviewId: "U3",
  check: "CP5", scale: "METHOD", name: "isOverdue", displayName: "RatePolicy#isOverdue",
  file: RATE_FILE, line: 144, group: "Correctness · Prevention",
  evidence: [namedLines(RATE_FILE, 144)],
  summary: "The overdue answer reads a payment list the signature never names.",
  direction: "take the payment list as a parameter",
});

const THE_VERDICT_PASSAGE = "The change adds a settlement step to the ledger. It decides the overdue rule a second time.";

const THE_CHANGE_SUMMARY = "The change created, moved and removed no abstraction. It changed no other abstraction, in 2 files.";

test("should write one review item per abstraction when two checks find something on the same abstraction", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2", "S5"])],
    findings: [overdueFinding, unnamedPartFinding],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.counts.items, 1);
  assert.equal(out.written.counts.kept, 2);
  assert.equal((out.review.match(/^\d+\. /gm) || []).length, 1);
  assert.equal(out.sarif.runs[0].results.length, 2);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should print the lead line of each check and then the possible fix of each check in the draft item when two checks find something on the same abstraction", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2", "S5"])],
    findings: [overdueFinding, unnamedPartFinding],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.ok(out.draft.endsWith([
    "1. [G1] Variable `overdue` in `LoanLedger#settle`",
    "   - Prediction Failure: The name states that the loan is overdue while the value holds whether any payment was recorded.",
    "   - Unnamed Part Failure: The settlement step names no part for the overdue rule it carries.",
    "   - Directions:",
    `     - Prediction Failure: ${BOOK_FIXES.S2}`,
    `     - Unnamed Part Failure: ${BOOK_FIXES.S5}`,
    "",
  ].join("\n")));
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should print the book's fix of the check and never the fix a judge of an older version wrote", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"])],
    findings: [{ ...overdueFinding, direction: "rename the value for what it holds" }],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.ok(out.review.split("\n").includes(`   - Direction: ${BOOK_FIXES.S2}`));
  assert.doesNotMatch(out.review, /Rename the value for what it holds/);
  assert.ok(out.evidence.split("\n").includes(`Direction: ${BOOK_FIXES.S2}`));
  assert.equal(out.sarif.runs[0].results[0].properties.direction, BOOK_FIXES.S2);
  assert.equal(out.sarif.runs[0].tool.driver.rules.find(rule => rule.id === "S2").help.text, BOOK_FIXES.S2);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should lower every check of an item of two checks when the verifier returns 1 verdict for the item with no check named", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2", "S5"])],
    findings: [overdueFinding, unnamedPartFinding],
    verdicts: [{ itemId: "G1", decision: "lower", confidence: "moderate", whatWouldConfirm: "whether a loan with no payment is overdue on its first day" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.ok(out.review.includes([
    "1. Variable `overdue` in `LoanLedger#settle`",
    "   - Prediction Failure: The name states that the loan is overdue while the value holds whether any payment was recorded.",
    "   - Unnamed Part Failure: The settlement step names no part for the overdue rule it carries.",
    "   - Directions:",
    `     - Prediction Failure: ${BOOK_FIXES.S2}`,
    `     - Unnamed Part Failure: ${BOOK_FIXES.S5}`,
    "   - Confidence:",
    "     - Prediction Failure: Moderate. To confirm: whether a loan with no payment is overdue on its first day.",
    "     - Unnamed Part Failure: Moderate. To confirm: whether a loan with no payment is overdue on its first day.",
  ].join("\n")));
  assert.equal(out.sarif.runs[0].results.length, 2);
  fs.rmSync(folder, { recursive: true, force: true });
});

const twoChecksWith = verdicts => runFolderWith({
  everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2", "S5"])],
  findings: [overdueFinding, unnamedPartFinding],
  verdicts,
  verifierVerdict: THE_VERDICT_PASSAGE,
});

test("should print High for the kept check and the lowered text for the other when the verifier keeps one check and lowers the other", () => {
  // given
  const folder = twoChecksWith([
    { itemId: "G1", check: "S2", decision: "keep" },
    { itemId: "G1", check: "S5", decision: "lower", confidence: "low", whatWouldConfirm: "whether the overdue rule is used anywhere else" },
  ]);

  // when
  const out = rendered(folder);

  // then
  assert.ok(out.review.includes([
    "   - Confidence:",
    "     - Prediction Failure: High",
    "     - Unnamed Part Failure: Low. To confirm: whether the overdue rule is used anywhere else.",
  ].join("\n")));
  assert.equal(out.written.counts.kept, 2);
  assert.deepEqual(out.sarif.runs[0].results.map(result => [result.ruleId, result.properties.confidence]), [["S2", "high"], ["S5", "low"]]);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should keep the item led by the other check when the verifier rejects the lead check", () => {
  // given
  const folder = twoChecksWith([
    { itemId: "G1", check: "S2", decision: "reject", fact: "line 51 reads the payment list, and the name says so" },
    { itemId: "G1", check: "S5", decision: "keep" },
  ]);

  // when
  const out = rendered(folder);

  // then
  assert.ok(out.review.includes([
    "1. Variable `overdue` in `LoanLedger#settle`",
    "   - Unnamed Part Failure: The settlement step names no part for the overdue rule it carries.",
    `   - Direction: ${BOOK_FIXES.S5}`,
  ].join("\n")));
  assert.doesNotMatch(out.review, /Prediction Failure/);
  assert.equal(out.written.counts.items, 1);
  assert.equal(out.written.counts.rejected, 1);
  assert.deepEqual(out.sarif.runs[0].results.map(result => result.ruleId), ["S5"]);
  assert.match(out.evidence, /## Rejected\n\n1\. Variable `overdue` in `LoanLedger#settle`\n   - Check: Prediction Failure\n   - Rejection reason: Line 51 reads the payment list/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should drop the item when the verifier rejects both of its checks", () => {
  // given
  const folder = twoChecksWith([
    { itemId: "G1", check: "S2", decision: "reject", fact: "line 51 reads the payment list, and the name says so" },
    { itemId: "G1", check: "S5", decision: "reject", fact: "line 52 is the whole overdue rule and needs no part of its own" },
  ]);

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.written.counts.items, 0);
  assert.equal(out.written.counts.kept, 0);
  assert.equal(out.written.counts.rejected, 2);
  assert.equal(out.sarif.runs[0].results.length, 0);
  assert.doesNotMatch(out.review, /^\d+\. /m);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should count only the check with no verdict as not verified when an older verifier ruled on the other check alone", () => {
  // given
  const folder = twoChecksWith([{ itemId: "G1", check: "S2", decision: "keep" }]);

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.written.counts.notVerified, 1);
  assert.equal(out.written.counts.kept, 2);
  assert.match(out.evidence, /## Not verified\n\n- `[^`]+`, S5: no verdict came back/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should count and list a verdict that names no item or a check its item does not hold", () => {
  // given
  const folder = twoChecksWith([
    { itemId: "G1", check: "S2", decision: "keep" },
    { itemId: "G1", check: "S5", decision: "keep" },
    { itemId: "G1", check: "CP5", decision: "reject", fact: "line 51 reads nothing hidden" },
    { itemId: "G7", check: "S2", decision: "keep" },
  ]);

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.written.counts.unmatchedVerdicts, 2);
  assert.equal(out.written.counts.kept, 2);
  assert.match(out.evidence, /## Verdicts with no item\n\n- G1, CP5: the item holds no check with this id\n- G7, S2: no item has this id\n/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should drop the finding whose named line is not in the code and keep the one the code holds", () => {
  // given
  const invented = finding({
    codeUnderReviewId: "U1", check: "S5", scale: "VARIABLE", name: "overdue", displayName: "overdue in LoanLedger#settle", enclosing: "LoanLedger#settle",
    file: LEDGER_FILE, line: 900, group: "Simplicity",
    summary: "The settlement step hides a rule at a line nobody wrote.",
    evidence: [namedLines(LEDGER_FILE, 900)],
  });
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2", "S5"])],
    findings: [overdueFinding, invented],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.counts.dropped, 1);
  assert.equal(out.merged.counts.possibleFindings, 1);
  assert.equal(out.sarif.runs[0].results.length, 1);
  assert.doesNotMatch(out.review, /a line nobody wrote/);
  assert.match(out.evidence, /## Dropped\n\n- `lending[^\n]*:900`, S5: no line it names is in the code/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should keep a finding whose second named line is not in the code and name that line", () => {
  // given
  const halfRight = { ...overdueFinding, evidence: [namedLines(LEDGER_FILE, 51, 77)] };
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"])],
    findings: [halfRight],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.counts.dropped, 0);
  assert.equal(out.merged.counts.items, 1);
  assert.match(out.evidence, /Line not in the code at `lending[^\n]*:77`/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should render the draft in the reader's shape with the id a verdict names on every item", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [
      codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"]),
      codeUnderReview("U2", "A1", "LoanLedger#settle", "DECISION", "METHOD", ["S1"]),
    ],
    findings: [overdueFinding, { ...ownerFinding, codeUnderReviewId: "U2" }],
    verdicts: [{ itemId: "G1", decision: "keep" }, { itemId: "G2", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.match(out.draft, /^2\. \[G2\] Variable `overdue` in `LoanLedger#settle`\n   - Prediction Failure: The name states/m);
  assert.ok(out.draft.split("\n").includes(`   - Direction: ${BOOK_FIXES.S2}`));
  assert.match(out.draft, /^1\. \[G1\] Method `settle` in `LoanLedger`\n   - Incomplete Mental Model: Whether a loan/m);
  assert.doesNotMatch(out.draft, /^\d+\. \[G\d+\][^\n]*\.java/m);
  assert.deepEqual(out.merged.items.map(item => item.id), ["G1", "G2"]);
  assert.equal(out.merged.items[0].quotedLines[0].line, 51);
  assert.ok(out.merged.items[0].quotedLines[0].context.some(line => line.line === 49));
  const draftLines = JSON.parse(fs.readFileSync(path.join(folder, "merge.json"), "utf8")).draftLines;
  assert.deepEqual(draftLines.items[1].checks, ["S2"]);
  assert.equal(draftLines.items[1].judgeType, "judge-simplicity-variable");
  assert.equal(draftLines.items[0].judgeType, "judge-simplicity-decision");
  assert.match(draftLines.rules[draftLines.items[1].judgeType], /^## Naming rules/);
  assert.match(draftLines.rules[draftLines.items[0].judgeType], /^## Ownership rules/);
  assert.deepEqual(Object.keys(draftLines.rules).sort(), ["judge-simplicity-decision", "judge-simplicity-variable"]);
  assert.ok(draftLines.items.every(item => item.checkText === undefined));
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should drop the item the verifier rejected and name the fact in the reasoning file", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"])],
    findings: [overdueFinding],
    verdicts: [{ itemId: "G1", decision: "reject", fact: "line 51 reads the payment list, and the name says so" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.written.counts.kept, 0);
  assert.equal(out.written.counts.rejected, 1);
  assert.equal(out.sarif.runs[0].results.length, 0);
  assert.match(out.evidence, /## Rejected\n\n1\. Variable `overdue` in `LoanLedger#settle`\n   - Check: Prediction Failure\n   - Rejection reason: Line 51 reads the payment list, and the name says so\.\n/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should keep the item when the verifier rejects it with no fact", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"])],
    findings: [overdueFinding],
    verdicts: [{ itemId: "G1", decision: "reject" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.written.counts.kept, 1);
  assert.equal(out.written.counts.rejected, 0);
  assert.match(out.review, /^1\. Variable `overdue`/m);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should lower the confidence and print the level with what would confirm it when the verifier lowers an item", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "LoanLedger#settle", "DECISION", "METHOD", ["S1"])],
    findings: [ownerFinding],
    verdicts: [{ itemId: "G1", decision: "lower", confidence: "moderate", whatWouldConfirm: "that no caller depends on the 2 answers differing" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.sarif.runs[0].results[0].properties.confidence, "moderate");
  assert.equal(out.sarif.runs[0].results[0].rank, 0.6);
  assert.match(out.review, /^   - Confidence: Moderate\. To confirm: that no caller depends on the 2 answers differing\.$/m);
  assert.match(out.evidence, /Confidence: moderate, lowered by the verifier from high/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should let an item stand as its judge wrote it when no verdict came back for it", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"])],
    findings: [overdueFinding],
    verdicts: [],
    verifierVerdict: "",
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.written.counts.kept, 1);
  assert.equal(out.written.counts.notVerified, 1);
  assert.match(out.evidence, /## Not verified\n\n- `lending[^\n]*:51`, S2: no verdict came back/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should count a scheduled check no finding answered as finished by a judge and one no judge reached as failed", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [
      codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"]),
      codeUnderReview("U2", "A2", "RatePolicy#isOverdue", "SIMPLICITY", "METHOD", ["S2", "S5"]),
    ],
    findings: [overdueFinding],
    notRun: [
      { codeUnderReviewId: "U2", check: "S2", reason: "the judge call returned nothing" },
      { codeUnderReviewId: "U2", check: "S5", reason: "the judge call returned nothing" },
    ],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.sweep.selected, 3);
  assert.equal(out.merged.sweep.withAFinding, 1);
  assert.equal(out.merged.sweep.noFindingByAJudge, 0);
  assert.equal(out.merged.sweep.failed, 2);
  assert.match(out.evidence, /## Failed\n\n- RatePolicy#isOverdue, S2: the judge call returned nothing/);
  assert.doesNotMatch(out.review, /## Failed|returned nothing/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should report the check the screen closed as finished with no finding by the screen and never in the reader's file", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "LoanLedger#settle", "DECISION", "METHOD", ["S1", "CP4"], { CP4: ["signalsFailureAsValueOrError"] })],
    findings: [ownerFinding],
    notRun: [{ codeUnderReviewId: "U1", check: "CP4", field: "signalsFailureAsValueOrError" }],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.sweep.noFindingByTheScreen, 1);
  assert.equal(out.merged.sweep.withAFinding, 1);
  assert.match(out.evidence, /## No finding, by the screen\n\n- LoanLedger#settle, CP4: the screen answered signalsFailureAsValueOrError false/);
  assert.doesNotMatch(out.review, /signalsFailureAsValueOrError/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should name the second place as a related location when the finding names one", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "LoanLedger#settle", "DECISION", "METHOD", ["S1"])],
    findings: [ownerFinding],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);
  const result = out.sarif.runs[0].results[0];

  // then
  assert.equal(result.properties.also_abstraction, "RatePolicy#isOverdue");
  assert.equal(result.relatedLocations[0].physicalLocation.artifactLocation.uri, RATE_FILE);
  assert.equal(result.relatedLocations[0].physicalLocation.region.startLine, 144);
  assert.match(out.review, /^   - Also in `RatePolicy#isOverdue`\.$/m);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should head the items with their track and the kind of code and number them on through when more than eight are rendered", () => {
  // given
  const everyCodeUnderReview = [];
  const findings = [];
  const verdicts = [];
  for (let number = 1; number <= 10; number++) {
    const check = number % 2 ? "S2" : "S5";
    everyCodeUnderReview.push(codeUnderReview(`U${number}`, "A1", `value${number} in LoanLedger#settle`, "SIMPLICITY", "VARIABLE", [check]));
    findings.push(finding({
      codeUnderReviewId: `U${number}`, check, scale: "VARIABLE", name: `value${number}`,
      displayName: `value${number} in LoanLedger#settle`, enclosing: "LoanLedger#settle",
      file: LEDGER_FILE, line: 51, group: "Simplicity",
      summary: `The name of value${number} states a fact the code does not hold.`,
    }));
    verdicts.push({ itemId: `G${number}`, decision: "keep" });
  }
  const folder = runFolderWith({ everyCodeUnderReview, findings, verdicts, verifierVerdict: THE_VERDICT_PASSAGE });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.written.counts.items, 10);
  assert.deepEqual(out.review.split("\n").filter(line => line.startsWith("## ") || line.startsWith("### ")),
    ["## Simplicity", "### Production code", "## Limits"]);
  assert.match(out.review, /^1\. Variable `value1` in `LoanLedger#settle`$/m);
  assert.match(out.review, /^10\. Variable `value10` in `LoanLedger#settle`$/m);
  assert.ok(out.review.indexOf("- Prediction Failure:") < out.review.indexOf("- Unnamed Part Failure:"));
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should order the reader's findings by track, then by check, then by scale", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [
      codeUnderReview("U1", "A1", "LoanLedger#settle", "DECISION", "METHOD", ["S1"]),
      codeUnderReview("U2", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"]),
      codeUnderReview("U3", "A2", "RatePolicy#isOverdue", "PREVENTION", "METHOD", ["CP5"]),
    ],
    findings: [hiddenDependencyFinding, { ...overdueFinding, codeUnderReviewId: "U2" }, ownerFinding],
    verdicts: [{ itemId: "G1", decision: "keep" }, { itemId: "G2", decision: "keep" }, { itemId: "G3", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.match(out.review, /^1\. Method `settle`/m);
  assert.match(out.review, /^2\. Variable `overdue`/m);
  assert.match(out.review, /^3\. Method `isOverdue`/m);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should hold the banner, the verdict, the list and the limits and nothing else in the reader's file", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "LoanLedger#settle", "DECISION", "METHOD", ["S1"])],
    findings: [ownerFinding],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.deepEqual(out.review.split("\n").filter(line => line.startsWith("## ")), ["## Simplicity", "## Limits"]);
  assert.deepEqual(out.review.split("\n").filter(line => line.startsWith("### ")), ["### Production code"]);
  assert.equal(out.review.split("\n")[0], out.written.banner);
  assert.equal(out.review.split("\n")[2], THE_CHANGE_SUMMARY);
  assert.match(out.review, /^1\. Method `settle` in `LoanLedger`\n   - Incomplete Mental Model: Whether a loan is overdue is decided in 2 places/m);
  assert.doesNotMatch(out.review, /Not run|Not checked|Nothing was found under|\[object Object\]/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should print a quoted line as text a person reads when a judge writes it as an object", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"])],
    findings: [overdueFinding],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.doesNotMatch(out.evidence, /\[object Object\]/);
  assert.doesNotMatch(out.review, /\[object Object\]/);
  assert.match(out.evidence, /> lending[^\n]*LoanLedger\.java:51: boolean overdue = payments\.isEmpty\(\);/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should name patch mode in the banner when the change came as a patch the tree does not hold", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"])],
    findings: [],
    verdicts: [],
    verifierVerdict: "",
    mode: "PATCH",
  });
  const tree = JSON.parse(fs.readFileSync(path.join(folder, "review-abstractions.json"), "utf8"));
  fs.writeFileSync(path.join(folder, "review-abstractions.json"), JSON.stringify({ ...tree, modeReason: "3 path(s) of the change are not in the tree" }));

  // when
  const out = rendered(folder);

  // then
  assert.match(out.written.banner, /^\*\*Run\*\* · patch mode, 3 path\(s\) of the change are not in the tree/);
  assert.match(out.review, /Nothing was found\./);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should print one line per operation answer when a judge writes the members as a list", () => {
  // given
  const belongingFinding = {
    codeUnderReviewId: "U1",
    check: "S5",
    displayName: "LoanLedger#settle",
    belongingAnswers: ["the due amount is read, which belongs to settling", "the ledger is marked, which is a detail of recording the mark"],
    evidence: [namedLines(LEDGER_FILE, 52)],
    summary: "The settlement step carries a marking detail among its parts.",
    direction: "name the marking part behind a boundary",
    confidence: "high",
  };
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "LoanLedger#settle", "SIMPLICITY", "METHOD", ["S5"])],
    findings: [belongingFinding],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.match(out.evidence, /Belonging answers:\n- the due amount is read, which belongs to settling\n- the ledger is marked, which is a detail of recording the mark/);
  assert.match(out.review, /^\d+\. Method `settle` in `LoanLedger`$/m);
  assert.deepEqual(out.merged.items[0].belongingAnswers, belongingFinding.belongingAnswers);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should keep a module finding whose evidence names a listing entry that carries no line", () => {
  // given
  const fileListFinding = {
    codeUnderReviewId: "U1",
    check: "S5",
    belongingAnswers: ["RatePolicy.java decides a rate, which the folder name does not cover"],
    evidence: [{ file: RATE_FILE }],
    summary: "The lending folder holds a rate policy its name does not cover.",
    direction: "name the pricing part with a folder of its own",
    confidence: "high",
  };
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A3", THE_FOLDER, "SIMPLICITY", "MODULE", ["S5"])],
    findings: [fileListFinding],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.counts.dropped, 0);
  assert.equal(out.written.counts.kept, 1);
  assert.deepEqual(out.merged.items[0].quotedLines.map(quoted => quoted.text), [RATE_FILE]);
  assert.ok(out.evidence.includes(`**\`${THE_FOLDER}\`**`));
  assert.ok(out.evidence.includes(RATE_FILE));
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should keep a module finding whose evidence names a listing entry by its line in the code under review", () => {
  // given
  const moduleCodeUnderReview = { ...codeUnderReview("U1", "A3", THE_FOLDER, "SIMPLICITY", "MODULE", ["S5"]), slice: { sections: [{ section: "fileList", lines: [LEDGER_FILE, RATE_FILE] }] } };
  const codeUnderReviewLines = formatCodeUnderReviewText(moduleCodeUnderReview).split("\n");
  const rateFileLine = codeUnderReviewLines.indexOf(RATE_FILE) + 1;
  const fileListFinding = {
    codeUnderReviewId: "U1",
    check: "S5",
    belongingAnswers: ["RatePolicy.java decides a rate, which the folder name does not cover"],
    evidence: [{ file: THE_FOLDER, lines: [rateFileLine] }],
    summary: "The lending folder holds a rate policy its name does not cover.",
    direction: "name the pricing part with a folder of its own",
    confidence: "high",
  };
  const folder = runFolderWith({
    everyCodeUnderReview: [moduleCodeUnderReview],
    findings: [fileListFinding],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.ok(rateFileLine > 0);
  assert.equal(out.merged.counts.dropped, 0);
  assert.equal(out.written.counts.kept, 1);
  assert.deepEqual(out.merged.items[0].quotedLines.map(quoted => quoted.text), [RATE_FILE]);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should print every place the decision judge answered with the rule it decides", () => {
  // given
  const ownerPlaces = {
    codeUnderReviewId: "U1",
    check: "S1",
    displayName: "LoanLedger#settle",
    places: [{ file: RATE_FILE, lines: [144], sameDecision: true }, { file: LEDGER_FILE, lines: [52], sameDecision: false }],
    fact: "whether a loan is overdue",
    failure: "incomplete mental model",
    evidence: [namedLines(LEDGER_FILE, 51)],
    summary: "Whether a loan is overdue is decided in 2 places.",
    direction: "give the fact 1 owner and let the other place ask it",
    confidence: "high",
  };
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "LoanLedger#settle", "DECISION", "METHOD", ["S1"])],
    findings: [ownerPlaces],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.ok(out.evidence.includes(`Places:\n- ${RATE_FILE}:144: the same decision\n- ${LEDGER_FILE}:52: a different decision`));
  assert.ok(out.evidence.split("\n").includes("S1 Incomplete Mental Model"));
  assert.equal(out.sarif.runs[0].results[0].properties.failure, "incomplete mental model");
  assert.equal("decision" in out.sarif.runs[0].results[0].properties, false);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should write the prevention decision under its own key and no cognitive failure when the prevention judge names the decision", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U3", "A2", "RatePolicy#isOverdue", "PREVENTION", "METHOD", ["CP5"])],
    findings: [{ ...hiddenDependencyFinding, decision: "Remove Hidden Dependencies" }],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.sarif.runs[0].results[0].properties.decision, "Remove Hidden Dependencies");
  assert.equal("failure" in out.sarif.runs[0].results[0].properties, false);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should write neither the cognitive failure nor the decision when the judge names neither", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U3", "A2", "RatePolicy#isOverdue", "PREVENTION", "METHOD", ["CP5"])],
    findings: [hiddenDependencyFinding],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  const properties = out.sarif.runs[0].results[0].properties;
  assert.deepEqual(["failure", "decision", "mechanism"].filter(key => key in properties), []);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should name the abstraction the script named when a judge writes a display name of its own", () => {
  // given
  const judgeWroteProse = {
    codeUnderReviewId: "U1",
    displayName: "local variable declaration at line 51",
    check: "S2",
    evidence: [namedLines(LEDGER_FILE, 51)],
    summary: "The name states that the loan is overdue while the value holds whether any payment was recorded.",
    prediction: "the loan is overdue",
    found: "whether the payment list is empty",
    direction: "rename the value for what it holds",
    confidence: "high",
  };
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"])],
    findings: [judgeWroteProse],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.items[0].displayName, "overdue in LoanLedger#settle");
  assert.equal(out.sarif.runs[0].results[0].properties.abstraction, "overdue in LoanLedger#settle");
  assert.equal(out.sarif.runs[0].results[0].properties.scale, "VARIABLE");
  assert.equal(out.sarif.runs[0].results[0].locations[0].physicalLocation.artifactLocation.uri, LEDGER_FILE);
  assert.match(out.review, /^1\. Variable `overdue` in `LoanLedger#settle`$/m);
  assert.doesNotMatch(out.review, /local variable declaration/);
  assert.doesNotMatch(out.evidence, /local variable declaration/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should read the abstraction of a finding by the id the workflow stamped and never by what the judge wrote", () => {
  // given
  const ownerOnASecondPlace = {
    codeUnderReviewId: "U2",
    check: "S1",
    places: [{ file: RATE_FILE, lines: [144], sameDecision: true }],
    fact: "whether a loan is overdue",
    evidence: [namedLines(LEDGER_FILE, 51)],
    summary: "Whether a loan is overdue is decided in 2 places and the 2 disagree.",
    direction: "give the fact 1 owner and let the other place ask it",
    confidence: "high",
  };
  const folder = runFolderWith({
    everyCodeUnderReview: [
      codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"]),
      codeUnderReview("U2", "A1", "LoanLedger#settle", "DECISION", "METHOD", ["S1"]),
    ],
    findings: [ownerOnASecondPlace],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.items[0].displayName, "LoanLedger#settle");
  assert.equal(out.merged.items[0].scale, "METHOD");
  assert.match(out.review, /^1\. Method `settle` in `LoanLedger`$/m);
  assert.equal(out.sarif.runs[0].results[0].properties.abstraction, "LoanLedger#settle");
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should name a type read by its bare name as used bare in the method that reads it", () => {
  // given
  const bareName = { ...codeUnderReview("U1", "A1", "LoanEvent.OverdueMarked", "SIMPLICITY", "CLASS", ["S2"]), usedIn: "LoanLedger#settle" };
  const bareNameFinding = finding({
    check: "S2", scale: "CLASS", name: "LoanEvent.OverdueMarked", displayName: "LoanEvent.OverdueMarked",
    file: LEDGER_FILE, line: 51, group: "Simplicity",
    summary: "The bare name reads as a past action while the enclosing name says it is one kind of event.",
    prediction: "something was marked overdue", found: "one kind of loan event",
  });
  const folder = runFolderWith({
    everyCodeUnderReview: [bareName],
    findings: [bareNameFinding],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  const usedBare = "LoanEvent.OverdueMarked used bare in LoanLedger#settle";
  assert.match(out.review, /^1\. Class `LoanEvent\.OverdueMarked` used bare in `LoanLedger#settle`$/m);
  assert.match(out.evidence, /class `LoanEvent\.OverdueMarked` used bare in `LoanLedger#settle`/);
  assert.equal(out.sarif.runs[0].results[0].locations[0].logicalLocations[0].fullyQualifiedName, usedBare);
  assert.equal(out.sarif.runs[0].results[0].properties.abstraction, usedBare);
  fs.rmSync(folder, { recursive: true, force: true });
});

const noticeUnderReview = codeUnderReviewWithLines(codeUnderReview("U1", "A4", "LoanEvent.OverdueMarked", "SIMPLICITY", "CLASS", ["S2"]), NOTICE_LINES);

const noticeFinding = evidence => finding({
  check: "S2", scale: "CLASS", name: "LoanEvent.OverdueMarked", displayName: "LoanEvent.OverdueMarked",
  file: NOTICE_FILE, line: 0, group: "Simplicity",
  summary: "The bare name reads as a past action while the type is one kind of loan event.",
  prediction: "something was marked overdue", found: "one kind of loan event",
  evidence: [evidence],
});

const noticeRunWith = evidence => runFolderWith({
  everyCodeUnderReview: [noticeUnderReview],
  findings: [noticeFinding(evidence)],
  verdicts: [{ itemId: "G1", decision: "keep" }],
  verifierVerdict: THE_VERDICT_PASSAGE,
});

test("should name the line of the file when a judge cites the line number its own reading carries", () => {
  // given
  const folder = noticeRunWith(namedLines(NOTICE_FILE, 8, 9));

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.counts.dropped, 0);
  assert.deepEqual(out.merged.groups[0].possibleFindings[0].evidence.map(named => named.line), [10, 11]);
  assert.equal(out.merged.groups[0].possibleFindings[0].file, NOTICE_FILE);
  assert.equal(out.merged.groups[0].possibleFindings[0].line, 10);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should leave the line untouched when the number the judge cites is a line number of the file itself", () => {
  // given
  const folder = noticeRunWith(namedLines(NOTICE_FILE, 10));

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.counts.repaired, 0);
  assert.equal(out.merged.groups[0].possibleFindings[0].evidence[0].line, 10);
  assert.match(out.merged.groups[0].possibleFindings[0].evidence[0].text, /^import com\.example\.lending\.LoanEvent\.OverdueMarked;$/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should drop the finding when the number the judge cites is neither a line of the file nor a line of the reading", () => {
  // given
  const folder = noticeRunWith(namedLines(NOTICE_FILE, 400));

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.counts.dropped, 1);
  assert.equal(out.merged.counts.repaired, 0);
  assert.match(out.evidence, /:400`, S2: no line it names is in the code/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should name the file of the code under review when a judge names the reading itself as the file", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [noticeUnderReview],
    findings: [noticeFinding({ file: "", lines: [9, 10] })],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });
  const codeUnderReviewFile = path.join(folder, codeUnderReviewFileOf(noticeUnderReview));
  const judgeReturn = JSON.parse(fs.readFileSync(path.join(folder, ...JUDGE_RETURN_FILE), "utf8"));
  judgeReturn.findings[0].evidence[0].file = codeUnderReviewFile;
  fs.writeFileSync(path.join(folder, ...JUDGE_RETURN_FILE), JSON.stringify(judgeReturn));

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.counts.dropped, 0);
  assert.deepEqual(out.merged.groups[0].possibleFindings[0].evidence.map(named => named.file), [NOTICE_FILE, NOTICE_FILE]);
  assert.deepEqual(out.merged.groups[0].possibleFindings[0].evidence.map(named => named.line), [11, 83]);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should count every repaired line in the merge and say so in the banner", () => {
  // given
  const folder = noticeRunWith(namedLines(NOTICE_FILE, 8, 9));

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.counts.repaired, 2);
  assert.deepEqual(out.merged.repaired.map(repair => `${repair.from} to ${repair.to}`),
    [`${NOTICE_FILE}:8 to ${NOTICE_FILE}:10`, `${NOTICE_FILE}:9 to ${NOTICE_FILE}:11`]);
  assert.match(out.written.banner, /0 dropped by the line check, 2 repaired from the numbering of the code under review · run folder:/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should print the test behavior of a test method under Correctness · Detection and test code with its lead word", () => {
  // given
  const testMethodCodeUnderReview = codeUnderReviewWithLines({ ...codeUnderReview("U1", "A5", "LoanLedgerTest#shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded", "TEST_METHOD", "METHOD", ["CD2"]), isTest: true }, LEDGER_TEST_LINES);
  const behavior = finding({
    check: "CD2", scale: "METHOD", name: "shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded",
    displayName: "LoanLedgerTest#shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded", enclosing: "LoanLedgerTest", group: "Correctness · Detection",
    file: LEDGER_TEST_FILE, line: 35,
    evidence: [namedLines(LEDGER_TEST_FILE, 35)],
    summary: "The test asserts only that the ledger was called with any loan and never that the loan is marked overdue.",
  });

  // when
  const folder = runFolderWith({
    everyCodeUnderReview: [testMethodCodeUnderReview],
    findings: [behavior],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: "The settlement step is read once more.",
  });
  const out = rendered(folder);

  // then
  assert.ok(out.review.includes("## Correctness · Detection\n\n### Test code\n\n1. Method `shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded` in `LoanLedgerTest`"));
  assert.ok(out.review.includes("   - Test Behavior: The test asserts only that the ledger was called with any loan and never that the loan is marked overdue."));
  assert.ok(out.review.includes(`   - Direction: ${BOOK_FIXES.CD2}`));
  assert.ok(out.evidence.split("\n").includes("CD2 Test Behavior"));
  assert.equal(out.sarif.runs[0].results[0].ruleId, "CD2");
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should state the mode of the run and the path of the target beside the items the verifier rules on", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"])],
    findings: [overdueFinding],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.draftLines.mode, "REPOSITORY");
  assert.equal(out.draftLines.target, THE_TARGET);
  assert.equal(out.draftLines.items.length, 1);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should name the classes the patch created that no test names under the not-scheduled reason", () => {
  // given
  const folder = runFolderWith({
    mode: "PATCH",
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"])],
    findings: [overdueFinding],
    notAnswered: [{
      reason: "CD5 Unit Test Needed was not answered on any class, and the classes below were created by the change",
      classes: [{ name: "LoanLedger", path: LEDGER_FILE }],
    }],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.ok(out.evidence.includes("- CD5 Unit Test Needed was not answered on any class"));
  assert.ok(out.evidence.includes(`  - \`LoanLedger\`, \`${LEDGER_FILE}\``));
  fs.rmSync(folder, { recursive: true, force: true });
});

const OVERDUE_RULE_FILE = "lending/src/main/java/com/example/lending/OverdueRule.java";

const OVERDUE_RULE_SOURCE = [
  "package com.example.lending;",
  "",
  "public final class OverdueRule {",
  "",
  "    private OverdueRule() {",
  "    }",
  "",
  "    public static boolean holdsNoPayment(List<Payment> payments) {",
  "        return payments.isEmpty();",
  "    }",
  "}",
].join("\n");

const targetHolding = (file, source) => {
  const target = createTemporaryFolder("laminar-target-");
  fs.mkdirSync(path.join(target, path.dirname(file)), { recursive: true });
  fs.writeFileSync(path.join(target, file), source);
  return target;
};

const decisionCodeUnderReview = (placeFile, placeLine, placeText) => ({
  ...codeUnderReview("U1", "A1", "LoanLedger#settle", "DECISION", "METHOD", ["S1"]),
  sameDecisionAt: [{ key: "overdue", kind: "NAME_STEMS", places: [{ path: placeFile, line: placeLine, text: placeText }] }],
});

const ownerOutsideTheSlice = (file, ...lines) => ({
  codeUnderReviewId: "U1",
  check: "S1",
  displayName: "LoanLedger#settle",
  places: [{ file, lines, sameDecision: true }],
  fact: "whether a loan has no payment",
  failure: "incomplete mental model",
  evidence: [namedLines(LEDGER_FILE, 51), namedLines(file, ...lines)],
  summary: "Whether a loan has no payment is decided inline here and again in OverdueRule.",
  direction: "have the ledger ask the existing owner",
  confidence: "high",
});

test("should quote the body of an owner the decision judge opened in the repository when only its signature was listed", () => {
  // given
  const target = targetHolding(OVERDUE_RULE_FILE, OVERDUE_RULE_SOURCE);
  const folder = runFolderWith({
    everyCodeUnderReview: [decisionCodeUnderReview(OVERDUE_RULE_FILE, 8, "public static boolean holdsNoPayment(List<Payment> payments) {")],
    findings: [ownerOutsideTheSlice(OVERDUE_RULE_FILE, 8, 9)],
    target,
  });

  // when
  const out = rendered(folder);

  // then
  const quoted = out.draftLines.items[0].quotedLines.filter(quote => quote.file === OVERDUE_RULE_FILE);
  assert.deepEqual(quoted.map(quote => [quote.line, quote.text]), [
    [8, "public static boolean holdsNoPayment(List<Payment> payments) {"],
    [9, "return payments.isEmpty();"],
  ]);
  assert.deepEqual(quoted[1].context.map(around => around.line), [6, 8, 9, 10, 11]);
  assert.equal(out.merged.counts.linesNotInTheCode, 0);
  fs.rmSync(folder, { recursive: true, force: true });
  fs.rmSync(target, { recursive: true, force: true });
});

test("should count a line the decision judge names past the end of a listed file as not in the code", () => {
  // given
  const target = targetHolding(OVERDUE_RULE_FILE, OVERDUE_RULE_SOURCE);
  const folder = runFolderWith({
    everyCodeUnderReview: [decisionCodeUnderReview(OVERDUE_RULE_FILE, 8, "public static boolean holdsNoPayment(List<Payment> payments) {")],
    findings: [ownerOutsideTheSlice(OVERDUE_RULE_FILE, 8, 400)],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
    target,
  });

  // when
  const out = rendered(folder);

  // then
  assert.deepEqual(out.draftLines.items[0].quotedLines.filter(quote => quote.file === OVERDUE_RULE_FILE).map(quote => quote.line), [8]);
  assert.equal(out.merged.counts.linesNotInTheCode, 1);
  assert.match(out.written.banner, /0 dropped by the line check, 1 named line\(s\) not in the code · run folder:/);
  fs.rmSync(folder, { recursive: true, force: true });
  fs.rmSync(target, { recursive: true, force: true });
});

test("should never quote a repository file the place list of the judge call did not name", () => {
  // given
  const target = targetHolding(OVERDUE_RULE_FILE, OVERDUE_RULE_SOURCE);
  const folder = runFolderWith({
    everyCodeUnderReview: [decisionCodeUnderReview(RATE_FILE, 144, "return payments.isEmpty();")],
    findings: [ownerOutsideTheSlice(OVERDUE_RULE_FILE, 8, 9)],
    target,
  });

  // when
  const out = rendered(folder);

  // then
  assert.deepEqual(out.draftLines.items[0].quotedLines.map(quote => quote.file), [LEDGER_FILE]);
  assert.equal(out.merged.counts.linesNotInTheCode, 2);
  fs.rmSync(folder, { recursive: true, force: true });
  fs.rmSync(target, { recursive: true, force: true });
});

test("should quote only the listed line of a place when the change came as a patch", () => {
  // given
  const target = targetHolding(OVERDUE_RULE_FILE, OVERDUE_RULE_SOURCE);
  const folder = runFolderWith({
    everyCodeUnderReview: [decisionCodeUnderReview(OVERDUE_RULE_FILE, 8, "public static boolean holdsNoPayment(List<Payment> payments) {")],
    findings: [ownerOutsideTheSlice(OVERDUE_RULE_FILE, 8, 9)],
    mode: "PATCH",
    target,
  });

  // when
  const out = rendered(folder);

  // then
  assert.deepEqual(out.draftLines.items[0].quotedLines.filter(quote => quote.file === OVERDUE_RULE_FILE).map(quote => quote.line), [8]);
  assert.equal(out.merged.counts.linesNotInTheCode, 1);
  fs.rmSync(folder, { recursive: true, force: true });
  fs.rmSync(target, { recursive: true, force: true });
});

test("should name a place the decision judge confirmed by the declaration of the code graph that holds it when its file sits outside the change", () => {
  // given
  const target = targetHolding(OVERDUE_RULE_FILE, OVERDUE_RULE_SOURCE);
  const folder = runFolderWith({
    everyCodeUnderReview: [decisionCodeUnderReview(OVERDUE_RULE_FILE, 8, "public static boolean holdsNoPayment(List<Payment> payments) {")],
    findings: [ownerOutsideTheSlice(OVERDUE_RULE_FILE, 9)],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
    target,
  });
  fs.writeFileSync(path.join(folder, "code-graph.json"), JSON.stringify(graphOfFiles({ [OVERDUE_RULE_FILE]: OVERDUE_RULE_SOURCE.split("\n") }).toJSON()));

  // when
  const out = rendered(folder);

  // then
  const result = out.sarif.runs[0].results[0];
  assert.match(out.review, /^   - Also in `OverdueRule#holdsNoPayment`\.$/m);
  assert.equal(result.properties.also_abstraction, "OverdueRule#holdsNoPayment");
  assert.deepEqual(result.relatedLocations, [{ physicalLocation: { artifactLocation: { uri: OVERDUE_RULE_FILE }, region: { startLine: 9 } }, properties: { changeKind: "unchanged" } }]);
  fs.rmSync(folder, { recursive: true, force: true });
  fs.rmSync(target, { recursive: true, force: true });
});

test("should name a place the decision judge confirmed by the declaration the patch holds when the change came as a patch", () => {
  // given
  const target = targetHolding(OVERDUE_RULE_FILE, OVERDUE_RULE_SOURCE);
  const folder = runFolderWith({
    everyCodeUnderReview: [decisionCodeUnderReview(OVERDUE_RULE_FILE, 8, "public static boolean holdsNoPayment(List<Payment> payments) {")],
    findings: [ownerOutsideTheSlice(OVERDUE_RULE_FILE, 8)],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
    mode: "PATCH",
    target,
    abstractionsOfTheChange: [{ path: OVERDUE_RULE_FILE, from: 8, to: 10, displayName: "OverdueRule#holdsNoPayment" }],
  });

  // when
  const out = rendered(folder);

  // then
  assert.match(out.review, /^   - Also in `OverdueRule#holdsNoPayment`\.$/m);
  fs.rmSync(folder, { recursive: true, force: true });
  fs.rmSync(target, { recursive: true, force: true });
});

test("should name a confirmed place by its file and line when the change came as a patch that declares no holder of it", () => {
  // given
  const target = targetHolding(OVERDUE_RULE_FILE, OVERDUE_RULE_SOURCE);
  const folder = runFolderWith({
    everyCodeUnderReview: [decisionCodeUnderReview(OVERDUE_RULE_FILE, 8, "public static boolean holdsNoPayment(List<Payment> payments) {")],
    findings: [ownerOutsideTheSlice(OVERDUE_RULE_FILE, 8)],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
    mode: "PATCH",
    target,
  });

  // when
  const out = rendered(folder);

  // then
  assert.ok(out.review.includes(`Also in \`${OVERDUE_RULE_FILE}:8\`.`));
  assert.ok(!out.review.includes("OverdueRule#holdsNoPayment"));
  fs.rmSync(folder, { recursive: true, force: true });
  fs.rmSync(target, { recursive: true, force: true });
});

test("should name each field of a field item on its own finding, by the field the judge named or by the line it quoted", () => {
  // given
  const fieldItem = {
    ...codeUnderReview("U1", "A1", "LoanLedger#due, overdue", "SIMPLICITY", "VARIABLE", ["S2"]),
    fields: [
      { name: "due", displayName: "LoanLedger#due", lines: { from: 50, to: 50 } },
      { name: "overdue", displayName: "LoanLedger#overdue", lines: { from: 51, to: 51 } },
    ],
  };
  const namedByTheJudge = { ...overdueFinding, field: "due", evidence: [namedLines(LEDGER_FILE, 50)], summary: "The name states a date while the value holds an amount." };
  const namedByItsLine = { ...overdueFinding, evidence: [namedLines(LEDGER_FILE, 51)] };
  const folder = runFolderWith({
    everyCodeUnderReview: [fieldItem],
    findings: [namedByTheJudge, namedByItsLine],
    verdicts: [{ itemId: "G1", decision: "keep" }, { itemId: "G2", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.counts.items, 2);
  assert.match(out.review, /^\d\. Variable `due` in `LoanLedger`$/m);
  assert.match(out.review, /^\d\. Variable `overdue` in `LoanLedger`$/m);
  assert.deepEqual(out.sarif.runs[0].results.map(result => result.properties.abstraction).sort(), ["LoanLedger#due", "LoanLedger#overdue"]);
  assert.deepEqual(out.sarif.runs[0].results.map(result => result.locations[0].physicalLocation.region.startLine).sort(), [50, 51]);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should read the check id alone and count the check as answered when a judge returns the check with its name", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"])],
    findings: [{ ...overdueFinding, check: "S2 Prediction Failure" }],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.sweep.selected, 1);
  assert.equal(out.merged.sweep.withAFinding, 1);
  assert.deepEqual(out.draftLines.items[0].checks, ["S2"]);
  assert.match(out.draft, /^   - Prediction Failure: The name states/m);
  assert.doesNotMatch(out.draft, /S2 Prediction Failure/);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should keep the check as the judge returned it when the judge returns the id alone", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"])],
    findings: [overdueFinding],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.sweep.withAFinding, 1);
  assert.deepEqual(out.draftLines.items[0].checks, ["S2"]);
  assert.match(out.draft, /^   - Prediction Failure: The name states/m);
  fs.rmSync(folder, { recursive: true, force: true });
});

test("should leave the check as the judge returned it when its first word is no check id", () => {
  // given
  const folder = runFolderWith({
    everyCodeUnderReview: [codeUnderReview("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", ["S2"])],
    findings: [{ ...overdueFinding, check: "Overdue naming" }],
    verdicts: [{ itemId: "G1", decision: "keep" }],
    verifierVerdict: THE_VERDICT_PASSAGE,
  });

  // when
  const out = rendered(folder);

  // then
  assert.equal(out.merged.sweep.withAFinding, 0);
  assert.deepEqual(out.draftLines.items[0].checks, ["Overdue naming"]);
  fs.rmSync(folder, { recursive: true, force: true });
});
