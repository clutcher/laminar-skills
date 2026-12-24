import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { findRepositoryRoot, readMaintainerSettings } from "../settings/MaintainerSettings.mjs";
import { ruledSentencesOf } from "../checks/ruledSentences.mjs";
import { listMissingRequiredManifestPaths, readManifestVersions } from "../files/ManifestVersions.mjs";

const REPO = findRepositoryRoot(path.dirname(fileURLToPath(import.meta.url)));
const MAINTAINER_CONFIG = readMaintainerSettings({ repositoryRoot: REPO });
const RULED_SENTENCES = ruledSentencesOf(fs.readFileSync(path.join(REPO, MAINTAINER_CONFIG.bodyForm.ruledSentences), "utf8"));
const readRuledSentence = name => {
  const ruled = RULED_SENTENCES.find(row => row.name === name);
  if (!ruled) throw new Error(`${MAINTAINER_CONFIG.bodyForm.ruledSentences} holds no ruled sentence named ${name}`);
  return ruled.text;
};
const WORKFLOWS = `${REPO}/plugins/laminar/workflows`;
const JUDGE_WORKFLOW = `${WORKFLOWS}/review-judge.js`;
const VERIFY_WORKFLOW = `${WORKFLOWS}/review-verify.js`;
const SKILL = `${REPO}/plugins/laminar/skills/review`;
const AGENTS = `${REPO}/plugins/laminar/agents`;
const SARIF_CHECK = path.join(path.dirname(fileURLToPath(import.meta.url)), "sarif-check.mjs");
const PLUGIN_MANIFEST = `${REPO}/${MAINTAINER_CONFIG.scopes.manifests.plugin}`;
const SCRATCH = fs.mkdtempSync(path.join(os.tmpdir(), "laminar-fake-run-"));
process.on("exit", () => fs.rmSync(SCRATCH, { recursive: true, force: true }));

const { DRAFT_PAGE_LINES } = await import(`${SKILL}/scripts/review/merge/draft/DraftLinesText.mjs`);
const { formatCodeUnderReviewText } = await import(`${SKILL}/scripts/review/prepare/formats/CodeUnderReviewText.mjs`);
const { fitsOnOnePage, formatPlaceListLines, formatPlaceListText, readAtListTextOf, LIST_PAGE_LINES } = await import(`${SKILL}/scripts/review/prepare/formats/ListFileText.mjs`);
const { selectSectionsReadByTheChecks } = await import(`${SKILL}/scripts/review/prepare/selection/SectionsByCheck.mjs`);
const { formatChangedTestListLines, formatChangedTestListText, formatTestListLines, formatTestListText, formatTestNameListLines, formatTestNameListText, formatTestPlanText, holdsTheChangedTestsInline, holdsTheTestNamesInline } = await import(`${SKILL}/scripts/review/prepare/relations/TestPlanText.mjs`);
const { formatIoPathsText, formatIoSummaryText, formatIoUnknownText } = await import(`${SKILL}/scripts/review/prepare/io/IoReachText.mjs`);
const { buildIoPaths } = await import(`${SKILL}/scripts/review/prepare/io/IoPaths.mjs`);
const { buildIoSummary } = await import(`${SKILL}/scripts/review/prepare/io/IoSummary.mjs`);
const { MIN_LITERAL_PREFIX, collectRuleAnswers, parseRules } = await import(`${SKILL}/scripts/review/prepare/io/IoRules.mjs`);
const { READ_AT_LINES_BELOW } = await import(`${SKILL}/scripts/review/prepare/abstractions/walks/declarations/ProductionReadings.mjs`);
const { MAX_CALLED_BODY_LINES, MAX_CALLING_METHODS } = await import(`${SKILL}/scripts/review/prepare/abstractions/slices/CodeSlice.mjs`);
const { FIRST_PAGE_BEST, FIRST_PAGE_ENTRY_BOUNDARY_TESTS: FIRST_PAGE_ENTRY_NAMED } = await import(`${SKILL}/scripts/review/prepare/abstractions/walks/testing/TestReachWalk.mjs`);
const { MAX_MINIFIED_LINE } = await import(`${SKILL}/scripts/code/inputs/repository/RepositoryFileKinds.mjs`);
const { findDriver } = await import(`${SKILL}/scripts/code/inputs/source/drivers/LanguageRegistry.mjs`);
const { WINDOW_LINES } = await import(`${SKILL}/scripts/code/extract/abstractions/method/generic/measures/CodeWindows.mjs`);
const { MIN_SHARED_STEMS } = await import(`${SKILL}/scripts/review/prepare/abstractions/walks/decisions/SameDecisionWalk.mjs`);
const { compactCodeUnderReview, compactIoPaths, compactScreenBatches, PrepareStep } = await import(`${SKILL}/scripts/review/prepare/PrepareStep.mjs`);
const { CHECK_NAMES } = await import(`${SKILL}/scripts/checks/CheckCatalog.mjs`);
const { computePrepareFingerprint } = await import(`${SKILL}/scripts/review/prepare/PrepareFingerprint.mjs`);
const { DIRECTION_BY_CHECK_MAP } = await import(`${SKILL}/scripts/checks/CheckWords.mjs`);
const { formatDirectionText } = await import(`${SKILL}/scripts/review/render/sections/ItemText.mjs`);
const { IoRuleCache } = await import(`${SKILL}/scripts/review/prepare/io/IoRuleCache.mjs`);
const { formatCostPlanLine, THRESHOLD } = await import(`${SKILL}/scripts/review/prepare/agents/CostPlan.mjs`);
const { ChangedLinesText } = await import(`${SKILL}/scripts/review/prepare/formats/ChangedLinesText.mjs`);
const { formatDesignRelationText } = await import(`${SKILL}/scripts/review/prepare/relations/DesignRelationText.mjs`);
const { formatEntryBoundaryText } = await import(`${SKILL}/scripts/review/prepare/relations/EntryBoundaryText.mjs`);
const { formatBoundaryPathText } = await import(`${SKILL}/scripts/review/prepare/relations/BoundaryPathText.mjs`);
const { MAX_ENTRY_METHODS: MAX_ENTRIES, MAX_CALLS_BELOW_AN_ENTRY_METHOD: MAX_CALLS_BELOW_AN_ENTRY, MAX_PASSED_TO_LINES, MAX_SINKS, MAX_SINK_DEPTH } = await import(`${SKILL}/scripts/review/prepare/abstractions/walks/BoundaryPathsWalk.mjs`);
const { CHAIN_DEPTH } = await import(`${SKILL}/scripts/review/prepare/abstractions/walks/CallChainsWalk.mjs`);
const { buildJudgeWaves, MAX_AGENT_CALLS_PER_WAVE } = await import(`${SKILL}/scripts/review/prepare/agents/JudgeWaves.mjs`);
const { writeWorkflowReturnFile } = await import(`${SKILL}/scripts/files/workflowReturnFile.mjs`);

const A_META_BLOCK = /^export const meta = \{[\s\S]*?\n\}\n/;

const partsOf = file => {
  const source = fs.readFileSync(file, "utf8");
  const meta = A_META_BLOCK.exec(source);
  return { file, source, meta: meta ? meta[0] : "", body: source.replace(A_META_BLOCK, "") };
};

const THE_JUDGE = partsOf(JUDGE_WORKFLOW);
const THE_VERIFY = partsOf(VERIFY_WORKFLOW);

const BANNED_RETURN_WORDS = ["report", "summary", "findings", "analysis"];
const STALL_BAR = 180000;
const READING_AGENTS = ["review-judge-simplicity-variable", "review-judge-simplicity-method", "review-judge-simplicity-class", "review-judge-simplicity-class-inner-abstractions",
  "review-judge-simplicity-module", "review-judge-simplicity-module-inner-abstractions", "review-judge-design-over-extraction", "review-judge-design-scoped-parameters",
  "review-judge-design-leaked-details", "review-judge-correctness-prevention",
  "review-judge-correctness-simplicity-test-method", "review-judge-correctness-test-plan",
  "review-judge-performance-abstraction", "review-judge-performance-io-paths", "review-judge-simplicity-decision",
  "review-judge-simplicity-comment", "review-judge-design-entry-boundary", "review-judge-design-missing-boundary", "review-judge-design-type-per-variant", "review-judge-correctness-validate-at-the-boundary", "review-refuter", "review-verifier"];
const AN_ITEM_FIELD = [".quotedLines", ".summary", ".direction", ".confidence", ".belongingAnswers", "itemTextOf"];

const screenFieldsOfTheScreenBody = () => bodyOfAgent("review-screen-presence")
  .split(/\r?\n/)
  .filter(line => /^- `[a-zA-Z]+` — /.test(line))
  .map(line => /^- `([a-zA-Z]+)`/.exec(line)[1]);

const agentFilesByName = () => new Map(fs.readdirSync(AGENTS, { recursive: true })
  .filter(file => file.endsWith(".md"))
  .map(file => path.join(AGENTS, file))
  .map(file => [/^name: (\S+)$/m.exec(fs.readFileSync(file, "utf8"))?.[1] || file, file]));

const agentFileNames = () => [...agentFilesByName().keys()];

// --bodies <agent name>=<file>,... runs the fake run with these bodies in place of the agent files, such as the arm of an A/B.
const BODY_FILES_GIVEN = new Map(parseArgs({ options: { bodies: { type: "string", default: "" } } }).values.bodies.split(",").filter(Boolean).map(pair => pair.split("=")));

const bodyOfAgent = name => fs.readFileSync(BODY_FILES_GIVEN.get(name) || agentFilesByName().get(name) || `${AGENTS}/${name}.md`, "utf8");

const toolsOfAgent = name => {
  const found = /^tools: \[(.*)\]$/m.exec(bodyOfAgent(name));
  return found ? found[1].split(",").map(word => word.trim()).filter(Boolean) : ["(no tools line)"];
};

const LEDGER = "lending/src/main/java/com/example/lending/LoanLedger.java";
const RATE = "lending/src/main/java/com/example/lending/RatePolicy.java";
const LEDGER_TEST = "lending/src/test/java/com/example/lending/LoanLedgerTest.java";
const LOAN_CONTROLLER = "lending/src/main/java/com/example/lending/web/LoanController.java";
const LOAN_CONTROLLER_TEST = "lending/src/test/java/com/example/lending/web/LoanControllerTest.java";

const checkOf = (id, name, ...fields) => ({ id, name, fields });

const sliceOf = (section, lines) => ({ need: "THE_MEMBER_AND_ITS_TYPE_HEADS", sections: [{ section, lines }], bytes: lines.join("\n").length });

const THE_WHAT_COMMENT = {
  from: 61, to: 61,
  text: "work out the fee for the tier and add the late part",
  aboveADeclaration: false,
  isPhaseComment: false,
  codeBelow: { line: 62, text: "return tariff.rateFor(loan).plus(latePart(loan));" },
};

const THE_LEDGER_HEAD = "8: public class LoanLedger implements Ledger {";

const THE_SETTLE_LINES = ["49: void settle(Loan loan) {", "50: // settle the loan", "51: boolean overdue = payments.isEmpty();", "52: if (overdue) return null;", "53: }"];

const THE_CONTROLLER_LINES = [
  "31: Loan lend(LoanRequest request) {",
  "32: return ledger.lend(request.member(), request.amountCents());",
  "33: }",
  "40: void repay(RepaymentRequest request) {",
  "41: ledger.settle(ledger.loanOf(request.loanId()));",
  "42: }",
];

const THE_CONTROLLER_TEST_LINES = [
  "28: void shouldLendTheAmountToAMemberInGoodStanding() {",
  "29: LoanRequest request = new LoanRequest(\"Maria Keller\", 250000);",
  "30: mockMvc.perform(post(\"/loans\").content(json(request)));",
  "31: assertThat(loans.byMember(\"Maria Keller\")).extracting(Loan::amountCents).containsExactly(250000);",
  "32: }",
];

const FEES = "lending/src/main/java/com/example/lending/FeeBook.java";
const GRACE = "lending/src/main/java/com/example/lending/GracePeriod.java";
const AGREEMENT = "lending/src/main/java/com/example/lending/LoanAgreement.java";
const FEE_STORE = "lending/src/main/java/com/example/lending/FeeStore.java";

const FEE_STORE_TEXT = "feeStore.insert(loan.id(), amountFor(loan));";

const reachedOf = (hops, end, endCalls) => ({ hops, end, endCalls });

const THE_IO_REACH = {
  walk: "repository",
  down: [{
    direction: "down",
    loop: { path: LEDGER, line: 88, form: "for", text: "for (Loan loan : loans) { fees.charge(loan); }" },
    ends: [
      reachedOf([
        { path: LEDGER, line: 88, method: "LoanLedger#chargeFees", call: "fees.charge", text: "for (Loan loan : loans) { fees.charge(loan); }" },
      ], { path: FEES, from: 30, to: 35, method: "FeeBook#charge" }, [
        { line: 31, col: 8, call: "feeStore.insert", callee: "insert", on: ["com.example.storage.SqlStore", "lending/src/main/java/com/example/lending.FeeStore"], text: FEE_STORE_TEXT },
        { line: 34, col: 8, call: "notices.format", callee: "format", on: [], text: "notices.format(loan.member());" },
      ]),
      reachedOf([
        { path: LEDGER, line: 88, method: "LoanLedger#chargeFees", call: "fees.charge", text: "for (Loan loan : loans) { fees.charge(loan); }" },
        { path: FEES, line: 32, method: "FeeBook#charge", call: "rounding.round", text: "rounding.round(amountFor(loan));" },
      ], { path: FEE_STORE, from: 10, to: 12, method: "Rounding#round" }, [
        { line: 11, col: 15, call: "Math.round", callee: "round", on: ["Math"], text: "return Math.round(amount);" },
      ]),
    ],
  }],
  up: [],
};

const THE_IO_PATHS = buildIoPaths([{ abstraction: { displayName: "LoanLedger#chargeFees", path: LEDGER, ioReach: THE_IO_REACH } }]);

const THE_DEPENDENCIES = { identity: "/repo/.git", files: [
  { path: "lending/pom.xml", sha256: "a1", lineCount: 80, dependencyLines: 2, lines: ["com.example:storage", "com.example:notices"] },
  { path: "notices/pom.xml", sha256: "b2", lineCount: 40, dependencyLines: 2, lines: ["com.example:notices", "com.example:mail"] },
] };

const THE_IO_SUMMARY = buildIoSummary(THE_IO_PATHS.ends, THE_DEPENDENCIES);

const IO_RULES = [
  { on: "com.example.storage.*", callee: ["insert*", "update*"], answer: "io" },
  { on: "Math", callee: ["*"], answer: "not_io" },
];

const NODES = [
  { id: "A1", path: LEDGER, slice: sliceOf("ownLines", ["51: boolean overdue = payments.isEmpty();"]) },
  { id: "A2", path: LEDGER, slice: sliceOf("ownLines", THE_SETTLE_LINES) },
  { id: "A3", path: LEDGER, displayName: "LoanLedger#chargeFees", slice: sliceOf("ownLines", ["87: void chargeFees(List<Loan> loans) {", "88: for (Loan loan : loans) { fees.charge(loan); }", "89: }"]) },
  { id: "A4", path: LEDGER_TEST, slice: sliceOf("ownLines", ["20: void shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded() {", "21: ledger.settle(loan);", "22: assertThat(ledger.isOverdue()).isTrue();", "23: }"]) },
  { id: "A5", path: LEDGER, slice: sliceOf("ownLines", ["96: String name() { return name; }"]) },
  { id: "A6", path: RATE, slice: sliceOf("ownLines", ["144: return payments.isEmpty();"]) },
  { id: "A7", path: LEDGER, slice: sliceOf("ownLines", ["88: for (Loan loan : loans) { fees.charge(loan); }"]) },
  { id: "A8", path: LEDGER, slice: sliceOf("ownLines", ["12: import com.example.lending.LoanEvent.OverdueMarked;", "13: record OverdueMarked(Loan loan) implements LoanEvent {}"]) },
  { id: "A9", path: LEDGER, slice: sliceOf("ownLines", ["60: Money feeFor(Loan loan) {", "61: // work out the fee for the tier and add the late part", "62: return tariff.rateFor(loan).plus(latePart(loan));", "63: }"]), comments: [THE_WHAT_COMMENT] },
  { id: "A10", path: LOAN_CONTROLLER, slice: sliceOf("ownLines", THE_CONTROLLER_LINES) },
  { id: "A11", path: LOAN_CONTROLLER_TEST, slice: sliceOf("ownLines", THE_CONTROLLER_TEST_LINES) },
  { id: "A13", path: LEDGER_TEST, slice: sliceOf("typeHeads", ["8: class LoanLedgerTest {"]) },
];

const THE_CHANGED_LINES = {
  [GRACE]: { lines: [[10, 21]], removedAfter: [] },
  [LEDGER]: { lines: [[51, 52], [60, 62], [87, 89]], removedAfter: [50] },
  [LEDGER_TEST]: { lines: [[20, 23]], removedAfter: [] },
};

const CHANGED_LINES = new ChangedLinesText(THE_CHANGED_LINES);

const DECLARATIONS = [
  { path: GRACE, from: 8, to: 22, displayName: "GracePeriod" },
  { path: GRACE, from: 10, to: 13, displayName: "GracePeriod#resolve" },
  { path: GRACE, from: 15, to: 17, displayName: "GracePeriod#fromAgreement" },
  { path: GRACE, from: 19, to: 21, displayName: "GracePeriod#standard" },
  { path: RATE, from: 143, to: 146, displayName: "RatePolicy#isOverdue" },
  { path: RATE, from: 150, to: 154, displayName: "RatePolicy#lateFeeDue" },
  { path: LEDGER, from: 8, to: 120, displayName: "LoanLedger" },
  { path: LEDGER, from: 70, to: 75, displayName: "LoanLedger#remind" },
  { path: LEDGER, from: 87, to: 89, displayName: "LoanLedger#chargeFees" },
  { path: LEDGER_TEST, from: 8, to: 60, displayName: "LoanLedgerTest" },
  { path: LEDGER_TEST, from: 20, to: 23, displayName: "LoanLedgerTest#shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded" },
  { path: LOAN_CONTROLLER, from: 10, to: 60, displayName: "LoanController" },
  { path: LOAN_CONTROLLER, from: 31, to: 33, displayName: "LoanController#lend" },
  { path: LOAN_CONTROLLER, from: 40, to: 42, displayName: "LoanController#repay" },
  { path: LOAN_CONTROLLER_TEST, from: 12, to: 80, displayName: "LoanControllerTest" },
  { path: LOAN_CONTROLLER_TEST, from: 28, to: 32, displayName: "LoanControllerTest#shouldLendTheAmountToAMemberInGoodStanding" },
];

const IN = " in ";

const nameOf = displayName => displayName.includes(IN) ? displayName.slice(0, displayName.indexOf(IN))
  : displayName.includes("#") ? displayName.slice(displayName.indexOf("#") + 1) : displayName;

const enclosingOf = displayName => displayName.includes(IN) ? displayName.slice(displayName.indexOf(IN) + IN.length)
  : displayName.includes("#") ? displayName.slice(0, displayName.indexOf("#")) : "";

const codeUnderReviewOf = (id, abstractionId, displayName, track, scale, judgeType, checks, given) => ({
  id, abstractionId, displayName, scale, track, judgeType,
  name: nameOf(displayName),
  enclosing: enclosingOf(displayName),
  usedIn: (given || {}).usedIn || "",
  lines: (given || {}).lines || null,
  path: (NODES.find(node => node.id === abstractionId) || {}).path,
  changeKind: "CREATED",
  boundaryRank: "DOMAIN_MODEL",
  isTest: String(displayName).includes("Test"),
  checks,
  measures: { stepCount: 3 },
  facts: { hiddenDependency: false, interactionAssertion: false, trivialHunk: false },
  testFriction: [],
  sameDecisionAt: (given || {}).sameDecisionAt || [],
  homeModule: (given || {}).homeModule || null,
  comments: (given || {}).comments || [],
  slice: (NODES.find(node => node.id === abstractionId) || {}).slice,
});

const THE_LENDING_MODULE = "lending/src/main/java/com/example/lending";

const THE_HOME_MODULE = { root: THE_LENDING_MODULE, rootForm: "the folder 1 segment below the folder that holds the application class", reason: "" };

const THE_SAME_RULE = [{
  key: "payments.isEmpty()",
  kind: "LITERAL",
  places: [{ path: RATE, line: 144, text: "return payments.isEmpty();", displayName: "RatePolicy#isOverdue", moduleRoot: THE_LENDING_MODULE }],
}];

const TEST_PLAN_CHECKS = [checkOf("CD4", "Integration Test Needed"), checkOf("CD5", "Unit Test Needed"), checkOf("CD6", "Unit Test to Remove"), checkOf("CD7", "Partial Path Test")];

const THE_LEDGER_BOUNDARY = {
  mark: "B1", abstractionId: "A2", displayName: "LoanLedger", changeKind: "INTERNALS_CHANGED", path: LEDGER, lines: { from: 8, to: 120 },
  changedBranches: { counted: 1, onChangedLines: 1, lines: [52] },
  methods: [{ name: "settle", changeKind: "CREATED" }],
  reach: {
    known: true, reason: "", testedTypeName: "LoanLedger", supertypes: ["Ledger"], implementations: [],
    topClasses: [{ name: "LoanController", path: LOAN_CONTROLLER, line: 10, chain: ["LoanController", "LoanLedger"], steps: 1 }],
  },
  testMarks: ["T1", "W1"],
  sliceLines: [THE_LEDGER_HEAD, ...THE_SETTLE_LINES],
};

const THE_TESTS_OF_THE_PLAN = [
  { mark: "T1", path: LEDGER_TEST, kind: "NAME", chain: ["LoanLedgerTest", "LoanLedger"], changedInTheChange: true, exactFileName: true, sharedStems: 2, fileNameStems: 2, hops: 1,
    methods: ["shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded"], boundaries: ["B1"] },
  { mark: "W1", path: LOAN_CONTROLLER_TEST, kind: "FILE_NAME", chain: ["LoanControllerTest", "LoanController", "LoanLedger"], changedInTheChange: false, exactFileName: false, sharedStems: 1, fileNameStems: 1, hops: 2,
    methods: ["shouldLendTheAmountToAMemberInGoodStanding"], boundaries: ["B1"] },
];

const THE_TEST_PLAN = {
  id: "U10", abstractionId: "application:lending", displayName: "lending", name: "lending",
  scale: "APPLICATION", track: "TEST_PLAN", judgeType: "judge-correctness-test-plan",
  checks: TEST_PLAN_CHECKS,
  isTest: false, path: "lending", lines: null, slice: null,
  application: { key: "lending", root: "lending", family: "jvm", boundaryGroup: 1, boundaryGroups: 1, modules: [THE_LENDING_MODULE], foundByBuildFile: true },
  boundaries: [THE_LEDGER_BOUNDARY],
  tests: THE_TESTS_OF_THE_PLAN,
  stops: [],
  minifiedSkipped: 0,
  onlyThePatch: false,
};

const ioPathsCallOf = (id, held) => ({
  id, abstractionId: `io-paths:${held.end.path}:${held.end.from}`, displayName: held.end.method, name: held.end.method,
  scale: "METHOD", track: "IO_PATHS", judgeType: "judge-performance-io-paths",
  checks: [checkOf("P1", "Looped I/O"), checkOf("P2", "Repeated Retrieval")],
  isTest: false, path: held.end.path, lines: { from: held.end.from, to: held.end.to }, slice: null,
  ...held,
});

const THE_IO_PATHS_CALL = ioPathsCallOf("U12", THE_IO_PATHS.judgeCalls[0]);

const THE_NOT_IO_PATHS_CALL = ioPathsCallOf("U13", THE_IO_PATHS.judgeCalls[1]);

const numberedOf = (from, texts) => texts.map((text, offset) => ({ line: from + offset, text }));

const THE_CHAIN_GROUP = {
  id: "U14", abstractionId: `chain:${GRACE}:10`, displayName: "GracePeriod#resolve", name: "GracePeriod#resolve",
  scale: "METHOD", track: "DESIGN", judgeType: "judge-design-over-extraction",
  checks: [checkOf("D1", "Over-Extraction")],
  isTest: false, path: GRACE, lines: { from: 10, to: 13 }, slice: null,
  relation: "chain group", abstractionIds: ["A20"],
  methods: [
    { displayName: "GracePeriod#resolve", path: GRACE, from: 10, to: 13, start: true, calledAt: [], callersOutside: 2, stopped: false,
      lines: numberedOf(10, ["public static GracePeriod resolve(LoanAgreement agreement) {", "return fromAgreement(agreement)", ".orElseGet(GracePeriod::standard);", "}"]) },
    { displayName: "GracePeriod#fromAgreement", path: GRACE, from: 15, to: 17, start: true, calledAt: [{ displayName: "GracePeriod#resolve", path: GRACE, line: 11 }], callersOutside: 0, stopped: false,
      lines: numberedOf(15, ["static Optional<GracePeriod> fromAgreement(LoanAgreement agreement) {", "return agreement.termOf(\"graceDays\").map(GracePeriod::new);", "}"]) },
    { displayName: "GracePeriod#standard", path: GRACE, from: 19, to: 21, start: true, calledAt: [{ displayName: "GracePeriod#resolve", path: GRACE, line: 12 }], callersOutside: 0, stopped: false,
      lines: numberedOf(19, ["public static GracePeriod standard() {", "return new GracePeriod(14);", "}"]) },
  ],
  stops: [
    { displayName: "LoanAgreement#termOf", path: AGREEMENT, from: 30, to: 32, calledAt: [{ displayName: "GracePeriod#fromAgreement", path: GRACE, line: 16 }], callersOutside: 3, stopped: false,
      lines: numberedOf(30, ["public Optional<Integer> termOf(String key) {"]) },
  ],
};

const operationOf = (displayName, from, reads, given) => ({
  displayName, path: "lending/src/main/java/com/example/lending/web/LoanDesk.java", from, to: from + 2, parameter: "request", hasBody: true, reads, readsKnown: true, passedOn: [],
  lines: numberedOf(from, [`public Loan ${displayName.split("#")[1]}(LoanRequest request) {`, "return ledger.lend(request.member(), request.amountCents());", "}"]), ...given,
});

const THE_PARAMETER_TYPE = {
  id: "U15", abstractionId: "parameter:lending/src/main/java/com/example/lending/LoanRequest.java:3", displayName: "LoanRequest", name: "LoanRequest",
  scale: "CLASS", track: "DESIGN", judgeType: "judge-design-scoped-parameters", checks: [checkOf("D2", "Scoped Parameters")],
  isTest: false, path: "lending/src/main/java/com/example/lending/LoanRequest.java", from: 3, to: 4, lines: { from: 3, to: 4 }, slice: null,
  relation: "parameter type", abstractionIds: ["A21"],
  members: ["member", "amountCents", "branch"], added: ["branch"],
  typeLines: numberedOf(3, ["public record LoanRequest(String member, int amountCents, String branch) {", "}"]),
  operations: [
    operationOf("LoanDesk#lend", 20, ["member", "amountCents"], { passedOn: [{ line: 21, to: "LoanLedger#lend" }] }),
    operationOf("LoanDesk#quote", 30, ["amountCents"], { passedOn: [{ line: 31, to: "" }], readsKnown: false }),
    { ...operationOf("Mutation.lend", 4, [], { hasBody: false }), path: "lending/src/main/resources/schema.graphqls", lines: numberedOf(4, ["lend(request: LoanRequest!): Loan"]) },
  ],
  twins: [{
    name: "BranchLoanRequest", path: "lending/src/main/java/com/example/lending/BranchLoanRequest.java", from: 3, to: 4, members: ["member", "amountCents", "branch"],
    lines: numberedOf(3, ["public record BranchLoanRequest(String member, int amountCents, String branch) {", "}"]),
    operations: [operationOf("BranchDesk#lend", 12, ["member", "amountCents", "branch"])],
  }],
  filledTogether: [{
    displayName: "LoanFlow#open", path: "lending/src/main/java/com/example/lending/LoanFlow.java", from: 40, to: 44,
    names: [{ name: "LoanRequest", lines: [41] }, { name: "BranchLoanRequest", lines: [42] }],
    lines: numberedOf(40, ["public void open(String member, int amountCents, String branch) {", "LoanRequest loan = new LoanRequest(member, amountCents, branch);", "BranchLoanRequest atBranch = new BranchLoanRequest(member, amountCents, branch);", "desk.lend(loan);", "}"]),
  }],
};

const LOAN_PORT = "lending/src/main/java/com/example/lending/app/api/LoanTotals.java";
const LOAN_TOTALS = "lending/src/main/java/com/example/lending/app/services/LoanTotalsService.java";
const LOAN_QUOTES_PORT = "lending/src/main/java/com/example/lending/app/api/LoanQuotes.java";
const LOAN_QUOTES = "lending/src/main/java/com/example/lending/app/services/LoanQuotesService.java";

const THE_CORE_OPERATION = {
  id: "U16", abstractionId: `core:${LOAN_PORT}:5`, displayName: "LoanTotals", name: "LoanTotals",
  scale: "CLASS", track: "DESIGN", judgeType: "judge-design-leaked-details", checks: [checkOf("D3", "Leaked Details")],
  isTest: false, path: LOAN_PORT, from: 5, to: 8, lines: { from: 5, to: 8 }, slice: null,
  relation: "core operation", abstractionIds: ["A22"], changeKind: "CREATED",
  core: { level: "lending/src/main/java/com/example/lending", folders: ["lending/src/main/java/com/example/lending/app"],
    importedBy: [["lending/src/main/java/com/example/lending/in"], ["lending/src/main/java/com/example/lending/out"]] },
  implementation: { name: "LoanTotalsService", path: LOAN_TOTALS, from: 9, to: 20 },
  operations: [{ displayName: "LoanTotals#totalOf", path: LOAN_PORT, from: 7, to: 7 }],
  ownOutput: [{ operation: "LoanTotals#totalOf", parameterType: "List<LoanQuote>", resultOf: "LoanQuotes#quoteOf" }],
  interfaceLines: numberedOf(5, ["public interface LoanTotals {", "", "    long totalOf(List<LoanQuote> quotes);", "}"]),
  implementationLines: [...numberedOf(9, ["public class LoanTotalsService implements LoanTotals {"]),
    ...numberedOf(14, ["    public long totalOf(List<LoanQuote> quotes) {", "        return quotes.stream().filter(Objects::nonNull).mapToLong(LoanQuote::cents).sum();", "    }"])],
  neighbourCount: 1,
  neighbours: [{
    name: "LoanQuotes", path: LOAN_QUOTES_PORT, from: 5, to: 8, implementation: { name: "LoanQuotesService", path: LOAN_QUOTES, from: 10, to: 30 },
    interfaceLines: numberedOf(5, ["public interface LoanQuotes {", "", "    LoanQuote quoteOf(LoanRequest request);", "}"]),
    implementationLines: [...numberedOf(10, ["public class LoanQuotesService implements LoanQuotes {"]), ...numberedOf(16, ["    public LoanQuote quoteOf(LoanRequest request) {"])],
  }],
};

const FLEET_SCHEMA = "fleet-api/src/main/resources/graphql/fleet.graphqls";
const BIKE_FIELDS = "fleet-api/src/main/java/org/bikes/fleet/web/BikeFields.java";
const BIKE_QUERY = "rider-web/src/bike/bikeQuery.graphql";
const BIKE_CARD = "rider-web/src/bike/BikeCard.tsx";
const DOCK_CONTROLLER = "fleet-api/src/main/java/org/bikes/fleet/web/DockController.java";
const DOCK_CLIENT = "rider-web/src/dock/dockClient.ts";

const THE_BIKE_QUERY_LINES = numberedOf(3, ["    model", "    frameClass", "    accessories { label }", "    station { regionCode }", "  }"]);
const THE_BIKE_CARD_TOP = numberedOf(2, ["const CARGO_FRAME = \"C\";", "", "export function BikeCard({ bike }) {", "  const isCargo = bike.frameClass === CARGO_FRAME;", "  return ("]);
const THE_BIKE_CARD_LIST = numberedOf(8, ["      <h2>{bike.model}</h2>", "      {isCargo && <span>Cargo</span>}", "      {bike.station.regionCode === ALPINE_REGION && <ul>{bike.accessories.map(item => <li>{item.label}</li>)}</ul>}", "    </div>", "  );"]);

const aCallerPlace = (filePath, line, displayName, decision, lines) => ({ path: filePath, line, text: lines.find(held => held.line === line).text, displayName, decision, lines });

const aBikeField = (name, line, text, given) => ({
  kind: "GraphQL field", application: "fleet-api", displayName: `fleet-api:Bike#${name}`, name,
  enclosingType: { displayName: "fleet-api:Bike", name: "Bike", path: FLEET_SCHEMA, line: 5 },
  path: FLEET_SCHEMA, line, to: line, changeKind: "CREATED", lines: numberedOf(line, [text]),
  sameNameOnOtherTypes: [], fills: [], callers: [], notSearched: "", stopped: [], abstractionIds: ["A30"], ...given,
});

const THE_ENTRY_BOUNDARIES = [
  aBikeField("accessories", 9, "  accessories: [Accessory!]!", {
    fills: [{ displayName: "BikeFields#accessories", path: BIKE_FIELDS, from: 12, to: 17, lines: numberedOf(12, [
      "    public List<Accessory> accessories(Bike bike) {", "        if (!\"ALP\".equals(bike.station().regionCode())) {", "            return List.of();", "        }",
      "        return catalogue.accessoriesFor(bike.id());", "    }"]),
      conditionCalls: [{ displayName: "BikeFields#isAlpine", path: BIKE_FIELDS, from: 30, to: 32, lines: numberedOf(30, ["    static boolean isAlpine(Station station) {", "        return ALPINE_REGION.equals(station.regionCode());", "    }"]),
        declaredInTheFile: numberedOf(8, ["    static final String ALPINE_REGION = \"ALP\";"]) }] }],
    callers: [{ application: "rider-web", reached: [aCallerPlace(BIKE_QUERY, 5, "", false, THE_BIKE_QUERY_LINES)],
      readPlaces: [{ ...aCallerPlace(BIKE_CARD, 10, "BikeCard", true, THE_BIKE_CARD_LIST), declaredAbove: numberedOf(1, ["const ALPINE_REGION = \"ALP\";"]) }] }],
  }),
  aBikeField("frameClass", 10, "  frameClass: String", {
    sameNameOnOtherTypes: ["Frame"],
    fills: [{ displayName: "BikeFields#frameClass", path: BIKE_FIELDS, from: 20, to: 22, lines: numberedOf(20, ["    public String frameClass(Bike bike) {", "        return bike.supplierRow().frameCode();", "    }"]) }],
    callers: [{ application: "rider-web", reached: [aCallerPlace(BIKE_QUERY, 4, "", false, THE_BIKE_QUERY_LINES)], readPlaces: [aCallerPlace(BIKE_CARD, 5, "BikeCard", true, THE_BIKE_CARD_TOP)] }],
    stopped: ["query place limit in rider-web", "read place limit in rider-web"],
  }),
  aBikeField("station", 11, "  station: Station", {
    changeKind: "BOUNDARY_CHANGED",
    callers: [{ application: "rider-web", reached: [aCallerPlace(BIKE_QUERY, 6, "", false, THE_BIKE_QUERY_LINES)], readPlaces: [aCallerPlace(BIKE_CARD, 10, "BikeCard", true, THE_BIKE_CARD_LIST)] }],
  }),
];

const THE_ENTRY_BOUNDARY_CALL = {
  id: "U41", abstractionId: `entry:${FLEET_SCHEMA}:5`, displayName: "fleet-api:Bike", name: "Bike",
  scale: "CLASS", track: "ENTRY_BOUNDARY", judgeType: "judge-design-entry-boundary",
  checks: [checkOf("S1", "Incomplete Mental Model"), checkOf("CP1", "Exclude Illegal States")],
  isTest: false, path: FLEET_SCHEMA, lines: { from: 5, to: 5 }, slice: null,
  kind: "GraphQL field", application: "fleet-api", callerApplications: ["rider-web"], abstractionIds: ["A30"],
  boundaries: THE_ENTRY_BOUNDARIES,
};

const THE_DOCK_CALL = {
  ...THE_ENTRY_BOUNDARY_CALL, id: "U43", abstractionId: `entry:${DOCK_CONTROLLER}:5`, displayName: "DockController", name: "DockController", path: DOCK_CONTROLLER, kind: "REST endpoint",
  boundaries: [{
    kind: "REST endpoint", application: "fleet-api", displayName: "DockController#dockOf", name: "dockOf",
    enclosingType: { displayName: "DockController", name: "DockController", path: DOCK_CONTROLLER, line: 5 },
    path: DOCK_CONTROLLER, line: 7, to: 8, changeKind: "INTERNALS_CHANGED", verb: "GET", route: "/api/fleet/bikes/{id}/dock",
    lines: numberedOf(7, ["    @GetMapping(\"/bikes/{id}/dock\")", "    public DockView dockOf(@PathVariable String id) {"]), sameNameOnOtherTypes: [],
    fills: [{ displayName: "DockController#dockOf", path: DOCK_CONTROLLER, from: 7, to: 9, lines: numberedOf(7, ["    @GetMapping(\"/bikes/{id}/dock\")", "    public DockView dockOf(@PathVariable String id) {", "        return docks.dockOf(id);"]) }],
    callers: [{ application: "rider-web", reached: [aCallerPlace(DOCK_CLIENT, 2, "dockOf", false, numberedOf(1, ["export async function dockOf(bikeId) {", "  const response = await fetch(`/api/fleet/bikes/${bikeId}/dock`);", "  if (!response.ok) return null;"]))],
      readPlaces: [aCallerPlace(DOCK_CLIENT, 3, "dockOf", true, numberedOf(1, ["export async function dockOf(bikeId) {", "  const response = await fetch(`/api/fleet/bikes/${bikeId}/dock`);", "  if (!response.ok) return null;"]))] }],
    notSearched: "", stopped: ["call place limit in rider-web"], abstractionIds: ["A31"],
  }],
};

const THE_BIKE_SCHEMA_LINES = ["5: type Bike {", "6:   id: ID!", "9:   accessories: [Accessory!]!", "10:   frameClass: String", "11:   station: Station", "12: }"];

const THE_BIKE_PREVENTION_CALL = {
  ...codeUnderReviewOf("U42", "A30", "fleet-api:Bike", "PREVENTION", "CLASS", "judge-correctness-prevention", [checkOf("CP1", "Exclude Illegal States", "encodesCaseAsPrimitiveOrFallback")], { lines: { from: 5, to: 12 } }),
  path: FLEET_SCHEMA,
  slice: sliceOf("ownLines", THE_BIKE_SCHEMA_LINES),
};

const THE_ENTRY_DECLARATIONS = [
  { path: FLEET_SCHEMA, from: 5, to: 12, scale: "CLASS", displayName: "fleet-api:Bike" },
  { path: FLEET_SCHEMA, from: 9, to: 9, scale: "VARIABLE", displayName: "fleet-api:Bike#accessories" },
  { path: FLEET_SCHEMA, from: 10, to: 10, scale: "VARIABLE", displayName: "fleet-api:Bike#frameClass" },
  { path: FLEET_SCHEMA, from: 11, to: 11, scale: "VARIABLE", displayName: "fleet-api:Bike#station" },
];

const THE_ENTRY_BOUNDARY_COUNTS = { boundaries: 4, applications: 2, judged: 3, noCaller: 1, notJudged: 0 };

const TEST_METHOD_CHECKS = [checkOf("S2", "Prediction Failure"), checkOf("S4", "Compression Failure"), checkOf("S5", "Unnamed Part Failure"), checkOf("CD2", "Test Behavior")];

const CODE_UNDER_REVIEW = [
  codeUnderReviewOf("U1", "A1", "overdue in LoanLedger#settle", "SIMPLICITY", "VARIABLE", "judge-simplicity-variable", [checkOf("S2", "Prediction Failure")]),
  codeUnderReviewOf("U2", "A2", "LoanLedger#settle", "PREVENTION", "METHOD", "judge-correctness-prevention", [checkOf("CP5", "Remove Hidden Dependencies"), checkOf("CP4", "Remove Edge Cases", "signalsFailureAsValueOrError")], { sameDecisionAt: THE_SAME_RULE }),
  codeUnderReviewOf("U3", "A3", "LoanLedger#chargeFees", "PERFORMANCE", "METHOD", "judge-performance-abstraction", [checkOf("P2", "Repeated Retrieval", "repeatsWork", "callsOutsideProcess"), checkOf("P4", "Resource Recreation", "createsReusableResource")]),
  codeUnderReviewOf("U4", "A4", "LoanLedgerTest#shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded", "TEST_METHOD", "METHOD", "judge-correctness-simplicity-test-method", TEST_METHOD_CHECKS),
  codeUnderReviewOf("U5", "A5", "LoanLedger#name", "SIMPLICITY", "METHOD", "judge-simplicity-method", [checkOf("S2", "Prediction Failure")]),
  codeUnderReviewOf("U6", "A5", "LoanLedger#name", "PERFORMANCE", "METHOD", "judge-performance-abstraction", [checkOf("P3", "Excess Retrieval", "callsOutsideProcess"), checkOf("P4", "Resource Recreation", "createsReusableResource")]),
  codeUnderReviewOf("U7", "A7", "loan in LoanLedger#chargeFees", "SIMPLICITY", "VARIABLE", "judge-simplicity-variable", [checkOf("S2", "Prediction Failure")]),
  codeUnderReviewOf("U8", "A8", "LoanEvent.OverdueMarked", "SIMPLICITY", "CLASS", "judge-simplicity-class", [checkOf("S2", "Prediction Failure")], { usedIn: "LoanLedger#settle" }),
  codeUnderReviewOf("U9", "A2", "LoanLedger#settle", "DECISION", "METHOD", "judge-simplicity-decision", [checkOf("S1", "Incomplete Mental Model")], { sameDecisionAt: THE_SAME_RULE, homeModule: THE_HOME_MODULE, lines: { from: 49, to: 53 } }),
  THE_TEST_PLAN,
  codeUnderReviewOf("U11", "A9", "LoanLedger#feeFor", "COMMENT", "METHOD", "judge-simplicity-comment", [checkOf("S2", "Prediction Failure"), checkOf("S5", "Unnamed Part Failure")], { comments: [THE_WHAT_COMMENT] }),
  THE_IO_PATHS_CALL,
  THE_NOT_IO_PATHS_CALL,
  THE_CHAIN_GROUP,
];

const screenAnswerOf = (abstractionId, given) => ({
  abstractionId,
  repeatsWork: false, callsOutsideProcess: false, createsReusableResource: false, changesStateBeyondTheCall: false,
  encodesCaseAsPrimitiveOrFallback: false, signalsFailureAsValueOrError: false, recoversFromFailureInPlace: false,
  ...given,
});

const SCREEN_ANSWERS = [
  screenAnswerOf("A2", {}),
  screenAnswerOf("A3", { repeatsWork: true, callsOutsideProcess: true }),
  screenAnswerOf("A5", {}),
];

const GATE = {
  CP1: ["encodesCaseAsPrimitiveOrFallback"], CP3: ["changesStateBeyondTheCall"], CP4: ["signalsFailureAsValueOrError"],
  CP6: ["receivesExternalInput"], CP7: ["recoversFromFailureInPlace"],
  P2: ["repeatsWork", "callsOutsideProcess"],
  P3: ["callsOutsideProcess"], P4: ["createsReusableResource"],
};

const FILE_FORM = "code-under-review/{id}-{judgeType}.md";

const fileOf = held => FILE_FORM.replace("{id}", held.id).replace("{judgeType}", held.judgeType);

const namedLinesOf = (file, ...lines) => ({ file, lines });

const placeAt = (file, line) => ({ file, line });

const THE_ESTABLISHED_CONVENTION = "the repository names its other booleans for the fact they hold, as RatePolicy line 144 does";

const ANSWERS_BESIDE_THE_FINDINGS_BY_JUDGE = {
  "judge-simplicity-variable": { predictions: [{ field: "overdue", prediction: "the loan is overdue", found: "whether the payment list is empty" }] },
  "judge-simplicity-class": { belongingAnswers: ["OverdueMarked: yes, it holds the loan whose due date passed"] },
};

const FINDINGS_BY_JUDGE = {
  "judge-simplicity-variable": [{
    codeUnderReviewId: "U1", check: "S2", field: "overdue",
    displayName: "overdue in LoanLedger#settle",
    prediction: "the loan is overdue", found: "whether the payment list is empty",
    established: THE_ESTABLISHED_CONVENTION,
    evidence: [namedLinesOf(LEDGER, 51)],
    summary: "The name states that the loan is overdue while the value holds whether any payment was recorded.",
    confidence: "high",
  }, {
    codeUnderReviewId: "U7", check: "S2",
    displayName: "loan in LoanLedger#chargeFees",
    prediction: "the whole loan", found: "the loan whose fee the loop charges",
    evidence: [namedLinesOf(LEDGER, 88)],
    summary: "The name loan reads as a loan in general while the loop hands each loan to the fee charge.",
    confidence: "high",
  }],
  "judge-correctness-prevention": [{
    codeUnderReviewId: "U2", check: "CP5",
    displayName: "LoanLedger#settle",
    decision: "Remove Hidden Dependencies",
    evidence: [namedLinesOf(LEDGER, 49)],
    summary: "The settle method reads the payment list that other code changes while its signature names only the loan.",
    confidence: "moderate",
    whatWouldConfirm: "the writers of the payment list outside this class",
    inChange: false,
  }],
  "judge-simplicity-decision": [{
    codeUnderReviewId: "U9", check: "S1",
    displayName: "LoanLedger#settle",
    evidence: [namedLinesOf(LEDGER, 51)],
    places: [
      { file: LEDGER, lines: [51], sameDecision: true },
      { file: RATE, lines: [144], sameDecision: true },
      { file: RATE, lines: [151, 152], sameDecision: true },
      { file: LEDGER, lines: [72], sameDecision: true },
      { file: LEDGER, lines: [88], sameDecision: false },
    ],
    placesLeftUnopened: true,
    fact: "whether a loan is overdue",
    failure: "incomplete mental model",
    summary: "Whether a loan is overdue is decided in 2 places and the 2 disagree.",
    confidence: "high",
  }],
  "judge-performance-io-paths": [{
    codeUnderReviewId: "U12", check: "P1",
    abstractionPlace: placeAt(LEDGER, 88),
    evidence: [namedLinesOf(LEDGER, 88), namedLinesOf(FEES, 31)],
    summary: "Fifty calls to the fee service are issued where one batch call would charge every fee.",
    alternative: "fees.chargeAll(loans), not in the codebase",
    confidence: "moderate",
    whatWouldConfirm: "the fee store call at line 31 of the fee book",
  }],
  "judge-performance-abstraction": [{
    codeUnderReviewId: "U3", check: "P2",
    displayName: "LoanLedger#chargeFees",
    evidence: [namedLinesOf(LEDGER, 141)],
    summary: "The rate is loaded twice in one operation.",
    alternative: "one load held in a local, not in the codebase",
    confidence: "high",
  }],
  "judge-simplicity-module": [],
  "judge-design-over-extraction": [{
    codeUnderReviewId: "U14", check: "D1",
    abstractionPlace: placeAt(GRACE, 10),
    alsoAt: [{ file: GRACE, line: 15, displayName: "GracePeriod#fromAgreement" }, { file: GRACE, line: 19, displayName: "GracePeriod#standard" }],
    evidence: [namedLinesOf(GRACE, 11, 12), namedLinesOf(GRACE, 16)],
    summary: "The grace period rule is cut into 2 fragments whose results mean nothing until resolve finishes them.",
    confidence: "moderate",
    whatWouldConfirm: "whether a framework outside the repository also calls the fallback standard",
  }],
  "judge-simplicity-method": [],
  "judge-simplicity-class": [{
    codeUnderReviewId: "U8", check: "S2",
    displayName: "LoanEvent.OverdueMarked",
    evidence: [namedLinesOf(LEDGER, 12, 13)],
    summary: "The bare nested name reads as a past action while the enclosing name says it is an event.",
    prediction: "something was marked overdue", found: "one kind of loan event",
    confidence: "high",
  }],
  "judge-simplicity-comment": [{
    codeUnderReviewId: "U11", check: "S5",
    displayName: "LoanLedger#feeFor",
    evidence: [namedLinesOf(LEDGER, 61)],
    summary: "The comment names the two parts of the fee that the body never names.",
    confidence: "moderate",
  }],
  "judge-correctness-simplicity-test-method": [{
    codeUnderReviewId: "U4", check: "S2",
    displayName: "LoanLedgerTest#shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded",
    prediction: "no payment was recorded", found: "the settle call runs with the loan the setup built",
    evidence: [namedLinesOf(LEDGER_TEST, 21)],
    summary: "The name states a condition of no payment while the body records one.",
    confidence: "high",
  }, {
    codeUnderReviewId: "U4", check: "S5",
    displayName: "LoanLedgerTest#shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded",
    belongingAnswers: [
      "the given builds the loan, which belongs to the scenario the name states",
      "the when settles the loan, which belongs to the action the name states",
      "the then asserts an outcome the name does not state, so it is a detail of another scenario",
    ],
    evidence: [namedLinesOf(LEDGER_TEST, 22)],
    summary: "The then block asserts an outcome the name does not state.",
    confidence: "high",
  }, {
    codeUnderReviewId: "U4", check: "CD2",
    displayName: "LoanLedgerTest#shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded",
    evidence: [namedLinesOf(LEDGER_TEST, 22)],
    summary: "The assertion reads a flag of the ledger and never the settlement the member gets.",
    confidence: "moderate",
    whatWouldConfirm: "the requirement for a loan settled with no payment",
  }],
  "judge-correctness-test-plan": [{
    codeUnderReviewId: "U10", check: "CD5",
    abstractionPlace: placeAt(LEDGER, 8),
    evidence: [namedLinesOf(LEDGER, 52)],
    branches: [{ file: LEDGER, line: 52, outcome: "a loan with no payment is settled with nothing" }],
    input: "a loan with 1 payment of 12000 cents",
    summary: "No test takes the outcome of the new branch where a loan with a payment is settled.",
    confidence: "moderate",
    whatWouldConfirm: "1 test read of 2 the lists hold, and the requirement for a settled loan",
  }, {
    codeUnderReviewId: "U10", check: "CD7",
    abstractionPlace: placeAt(LEDGER_TEST, 8),
    evidence: [namedLinesOf(LEDGER_TEST, 21)],
    entry: placeAt(LEDGER_TEST, 21),
    exit: placeAt(LEDGER, 52),
    unverified: "the repayment request the controller reads before it settles the loan",
    summary: "The ledger test enters at the settle call and leaves the repayment path above it unverified.",
    confidence: "moderate",
    whatWouldConfirm: "a test of the repayment endpoint",
  }],
};

const COVERED_BY_JUDGE = {
  "judge-correctness-test-plan": [{
    codeUnderReviewId: "U10",
    abstractionPlace: placeAt(LOAN_CONTROLLER, 31),
    test: placeAt(LOAN_CONTROLLER_TEST, 30),
    outcome: "the member gets the loan amount they asked for",
  }, {
    codeUnderReviewId: "U10",
    abstractionPlace: placeAt(LOAN_CONTROLLER, 40),
    test: placeAt(LEDGER_TEST, 21),
    outcome: "the repaid loan is settled",
  }],
};

const THE_ENTRY_RUN = {
  codeUnderReview: [THE_ENTRY_BOUNDARY_CALL, THE_BIKE_PREVENTION_CALL],
  extras: { entryBoundaries: THE_ENTRY_BOUNDARIES, abstractionsOfTheChange: THE_ENTRY_DECLARATIONS, entryBoundaryCounts: THE_ENTRY_BOUNDARY_COUNTS },
  extraFindings: {
    "judge-design-entry-boundary": [{
      codeUnderReviewId: "U41", check: "S1",
      abstractionPlace: placeAt(FLEET_SCHEMA, 9),
      alsoAt: [{ file: BIKE_FIELDS, line: 13, displayName: "BikeFields#accessories" }, { file: BIKE_CARD, line: 10, displayName: "BikeCard" }],
      evidence: [namedLinesOf(BIKE_FIELDS, 13), namedLinesOf(BIKE_CARD, 10)],
      summary: "The fleet fills accessories only for the alpine region and the rider card checks that region again.",
      confidence: "high",
    }],
    "judge-correctness-prevention": [{
      codeUnderReviewId: "U42", check: "CP1",
      decision: "Exclude Illegal States",
      evidence: [namedLinesOf(FLEET_SCHEMA, 10)],
      summary: "The frame class is free text although its name predicts a fixed set of classes.",
      confidence: "low",
      whatWouldConfirm: "the lines that read frameClass",
    }],
  },
};

const THE_BOUNDARY_CALL = {
  id: "U51", abstractionId: "A2", displayName: "LoanLedger#settle", name: "settle", enclosing: "LoanLedger", usedIn: "",
  scale: "METHOD", changeKind: "CREATED", boundaryRank: "DOMAIN_MODEL", path: LEDGER, from: 49, to: 53,
  kind: "inner", track: "BOUNDARY", judgeType: "judge-correctness-validate-at-the-boundary", checks: [checkOf("CP6", "Validate at the Boundary")],
  isTest: false, lines: { from: 49, to: 53 }, slice: null,
  ownLines: numberedOf(49, ["void settle(Loan loan) {", "// settle the loan", "boolean overdue = payments.isEmpty();", "if (overdue) return null;", "}"]),
  entryMethods: [{ displayName: "LoanController#repay", path: LOAN_CONTROLLER, from: 40, to: 42, shown: "lines to the call",
    lines: numberedOf(40, ["void repay(RepaymentRequest request) {", "ledger.settle(ledger.loanOf(request.loanId()));"]), calls: [] }],
  sinks: [],
};

const THE_BOUNDARY_ENTRY_CALL = {
  ...THE_BOUNDARY_CALL, id: "U52", abstractionId: "A10", displayName: "LoanController#lend", name: "lend", enclosing: "LoanController",
  path: LOAN_CONTROLLER, from: 31, to: 70, lines: { from: 31, to: 70 }, kind: "entry", entryMethods: [],
  ownLines: numberedOf(31, ["Loan lend(LoanRequest request) {", "return ledger.lend(request.member(), request.amountCents());"]),
  passedTo: [{ displayName: "LoanLedger#lend", path: LEDGER, from: 10, to: 14, calledAt: 32, lines: numberedOf(10, ["Loan lend(String member, int amountCents) {", "return loans.insert(member, amountCents);"]) }],
  sinks: [{ displayName: "LoanLedger#lend", path: LEDGER, line: 11, call: "loans.insert", on: ["java.sql.Connection"], text: "return loans.insert(member, amountCents);" }],
};

const THE_BOUNDARY_RUN = {
  codeUnderReview: [THE_BOUNDARY_CALL],
  extraFindings: {
    "judge-correctness-validate-at-the-boundary": [{
      codeUnderReviewId: "U51", check: "CP6",
      alsoAt: [{ file: LOAN_CONTROLLER, line: 40, displayName: "LoanController#repay" }],
      evidence: [namedLinesOf(LEDGER, 52), namedLinesOf(LOAN_CONTROLLER, 41)],
      summary: "The ledger checks the repaid loan for payments inside the settlement and not where the repayment comes in.",
      confidence: "high",
    }],
  },
};

const THE_FIELDS_NO_JUDGE_WRITES = ["codeUnderReviewId", "displayName"];

const asAJudgeReturnsIt = finding => Object.fromEntries(
  Object.entries({ inChange: true, ...finding }).filter(([field]) => !THE_FIELDS_NO_JUDGE_WRITES.includes(field)));

const THE_REJECTED_ITEM = "loan in LoanLedger#chargeFees";

const THE_REJECTION_FACT = "line 88 names each loan of the loans list loan, which is the loan the charge takes";

const DECISION_BY_CHECK = {
  S1: { decision: "lower", confidence: "moderate", whatWouldConfirm: "that no caller depends on the 2 answers differing", fact: "line 144 of RatePolicy reads the same payment list, and no caller shows the 2 answers differ" },
};

const THE_REJECTION_WITH_NO_FACT = "LoanLedgerTest#";

const THE_EXISTING_CODE_ITEM = "LoanLedger#feeFor";

const THE_EXISTING_CODE_FACT = "line 62 adds the tier rate and the late part while the method name and line 61 name neither part, and the change touched neither line";

const verdictFor = (group, check) => {
  const reference = String(group.displayName);
  if (reference.includes(THE_REJECTION_WITH_NO_FACT)) return { decision: "reject", fact: "" };
  if (reference === THE_REJECTED_ITEM) return { decision: "reject", fact: THE_REJECTION_FACT };
  if (reference.includes(THE_EXISTING_CODE_ITEM)) return { decision: "keep", fact: THE_EXISTING_CODE_FACT, inChange: false };
  return DECISION_BY_CHECK[check] || null;
};

const mergedOf = runFolder => JSON.parse(fs.readFileSync(path.join(runFolder, "merge.json"), "utf8"));

const coveredPathsByNumberOf = runFolder => (mergedOf(runFolder).coveredPaths || [])
  .filter(covered => Number.isInteger(covered.number))
  .map(covered => [covered.number, { possibleFinding: { check: covered.check, file: covered.test.file, line: covered.test.line }, group: {}, covered }]);

const possibleFindingsByNumberOf = runFolder => new Map([...mergedOf(runFolder).groups
  .flatMap(group => group.possibleFindings.filter(possibleFinding => Number.isInteger(possibleFinding.number))
    .map(possibleFinding => [possibleFinding.number, { possibleFinding, group }])), ...coveredPathsByNumberOf(runFolder)]);

const THE_UNIT_TEST_OF_THE_LEDGER = "LoanLedgerTest#shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded";

const THE_COVERED_PATH_REJECTION_FACT = "Line 21 calls the ledger directly, so the test enters below the repayment endpoint at line 40.";

const coveredVerdictFor = covered => (covered.test.displayName === THE_UNIT_TEST_OF_THE_LEDGER ? { decision: "reject", fact: THE_COVERED_PATH_REJECTION_FACT } : null);

const verdictOfTheNumbered = (numbered, verdictOf) => (numbered.covered ? coveredVerdictFor(numbered.covered) : verdictOf(numbered.group, numbered.possibleFinding.check));

const checkOfTheNumber = (runFolder, number) => (possibleFindingsByNumberOf(runFolder).get(Number(number)) || { possibleFinding: {} }).possibleFinding.check;

const THE_REFUTED_REASON = "The line the claim names does not show what the claim says.";

const THE_NOT_REFUTED_REASON = "The line shows what the claim says and no rule limits it.";

const REFUTE_FILE_PROMPT = /\/refute\/(\d+)\.md$/;

const refutationAnswerOf = (byNumber, verdictOf, prompt) => {
  const numbered = byNumber.get(Number((REFUTE_FILE_PROMPT.exec(prompt.trim()) || [])[1]));
  const { possibleFinding } = numbered;
  const refuted = verdictOfTheNumbered(numbered, verdictOf) !== null;
  return {
    answer: refuted ? "refuted" : "not refuted",
    line: `${possibleFinding.file}:${possibleFinding.line}`,
    rule: "",
    reason: refuted ? THE_REFUTED_REASON : THE_NOT_REFUTED_REASON,
  };
};

const numbersNeededIn = prompt => ((/^Verdicts needed: (.+)$/m.exec(prompt) || [])[1] || "").split(", ").filter(Boolean).map(Number);

const verifierAnswerOf = (byNumber, verdictOf, strayVerdicts, prompt) => ({
  verdicts: [
    ...numbersNeededIn(prompt).map(number => ({ possibleFinding: number, ...verdictOfTheNumbered(byNumber.get(number), verdictOf) })),
    ...(strayVerdicts || []),
  ],
});

const verifyAnswer = (runFolder, verdictOf = verdictFor, strayVerdicts = []) => {
  const byNumber = possibleFindingsByNumberOf(runFolder);
  return (prompt, given) => given.label.startsWith("refute ")
    ? refutationAnswerOf(byNumber, verdictOf, prompt)
    : verifierAnswerOf(byNumber, verdictOf, strayVerdicts, prompt);
};

const isATestPlan = held => held.track === "TEST_PLAN";

const isAnIoPathsCall = held => held.track === "IO_PATHS";

const isADesignCall = held => held.track === "DESIGN";

const isAnEntryBoundaryCall = held => held.track === "ENTRY_BOUNDARY";

const isABoundaryPathCall = held => held.track === "BOUNDARY";

const listFileOf = (runFolder, held, ending) => path.join(runFolder, fileOf(held).replace(/\.md$/, ending));

function writeTestPlan(runFolder, plan) {
  const files = {
    repositoryRoot: "/repo",
    changedTestListFile: listFileOf(runFolder, plan, "-tests-in-change.md"),
    testListFile: listFileOf(runFolder, plan, "-tests.md"),
    testNameListFile: listFileOf(runFolder, plan, "-test-names.md"),
  };
  if (formatChangedTestListLines(plan).length && !holdsTheChangedTestsInline(plan)) fs.writeFileSync(files.changedTestListFile, formatChangedTestListText(plan));
  if (formatTestListLines(plan).length) fs.writeFileSync(files.testListFile, formatTestListText(plan));
  if (formatTestNameListLines(plan).length && !holdsTheTestNamesInline(plan)) fs.writeFileSync(files.testNameListFile, formatTestNameListText(plan));
  fs.writeFileSync(path.join(runFolder, fileOf(plan)), formatTestPlanText(plan, { ...files, changedLines: CHANGED_LINES }));
}

function writeAbstraction(runFolder, held) {
  const placeListFile = listFileOf(runFolder, held, "-places.md");
  const placeListLines = formatPlaceListLines(held);
  if (placeListLines.length && !fitsOnOnePage(placeListLines)) fs.writeFileSync(placeListFile, formatPlaceListText(held));
  fs.writeFileSync(path.join(runFolder, fileOf(held)), formatCodeUnderReviewText(held, { placeListFile, changedLines: CHANGED_LINES }));
}

function writePrepareReturn(runFolder, returned) {
  fs.writeFileSync(path.join(runFolder, "prepare-return.json"), JSON.stringify(returned, null, 1));
  writeWorkflowReturnFile(path.join(runFolder, "prepare-return.workflow.js"), { name: "prepare-return", description: "The prepare return of 1 run" }, returned);
}

function writeRunFolder(runFolder, everyCodeUnderReview, { entryBoundaries = [], abstractionsOfTheChange = [], entryBoundaryCounts = null } = {}) {
  fs.mkdirSync(path.join(runFolder, "screen-batches"), { recursive: true });
  fs.mkdirSync(path.join(runFolder, "returns"), { recursive: true });
  fs.writeFileSync(path.join(runFolder, "review-abstractions.json"), JSON.stringify({
    mode: "REPOSITORY", modeReason: "the tree holds every path of the change",
    counts: { files: 5, hunks: 7, abstractions: NODES.length }, excluded: [],
    abstractions: NODES.map(node => ({ ...node, children: [] })),
    abstractionsOfTheChange: [...DECLARATIONS, ...abstractionsOfTheChange],
    entryBoundaries,
    changedLines: THE_CHANGED_LINES,
  }, null, 1));
  fs.mkdirSync(path.join(runFolder, "code-under-review"), { recursive: true });
  for (const held of everyCodeUnderReview) {
    if (isATestPlan(held)) writeTestPlan(runFolder, held);
    else if (isAnIoPathsCall(held)) fs.writeFileSync(path.join(runFolder, fileOf(held)), formatIoPathsText(held, { repositoryRoot: "/repo", changedLines: CHANGED_LINES }));
    else if (isADesignCall(held)) fs.writeFileSync(path.join(runFolder, fileOf(held)), formatDesignRelationText(held, { repositoryRoot: "/repo", changedLines: CHANGED_LINES }));
    else if (isAnEntryBoundaryCall(held)) fs.writeFileSync(path.join(runFolder, fileOf(held)), formatEntryBoundaryText(held, { repositoryRoot: "/repo", changedLines: CHANGED_LINES }));
    else if (isABoundaryPathCall(held)) fs.writeFileSync(path.join(runFolder, fileOf(held)), formatBoundaryPathText(held, { repositoryRoot: "/repo", changedLines: CHANGED_LINES }));
    else writeAbstraction(runFolder, held);
  }
  const ioPathsCalls = everyCodeUnderReview.filter(isAnIoPathsCall);
  const ioRuleScreenCall = ioPathsCalls.length && THE_IO_PATHS.needsAnIoRuleScreenCall ? { file: "io-summary.md", groups: THE_IO_SUMMARY.groupCount, endCalls: THE_IO_SUMMARY.endCalls } : null;
  if (ioRuleScreenCall) fs.writeFileSync(path.join(runFolder, "io-summary.md"), formatIoSummaryText(THE_IO_SUMMARY, { repositoryRoot: "/repo" }));
  const screened = everyCodeUnderReview.filter(held => held.track === "PREVENTION" || held.track === "PERFORMANCE");
  const writtenBatches = screened.length ? [{ id: "B1", abstractions: screened.map(held => ({ abstractionId: held.abstractionId, displayName: held.displayName, slice: held.slice })) }] : [];
  const screenBatches = writtenBatches.map((batch, index) => ({ id: batch.id, file: `screen-batches/${index + 1}.json`, abstractions: batch.abstractions.length }));
  writtenBatches.forEach((batch, index) => fs.writeFileSync(path.join(runFolder, "screen-batches", `${index + 1}.json`), JSON.stringify(batch, null, 1)));
  fs.writeFileSync(path.join(runFolder, "prepare.json"), JSON.stringify({
    mode: "REPOSITORY",
    counts: { codeUnderReview: everyCodeUnderReview.length, checks: everyCodeUnderReview.reduce((total, held) => total + held.checks.length, 0) },
    codeUnderReview: everyCodeUnderReview,
    screenBatches,
    ioEnds: ioPathsCalls.length ? THE_IO_PATHS.ends : [],
    ioRuleKey: "",
    ...(entryBoundaryCounts ? { entryBoundaries: entryBoundaryCounts } : {}),
  }, null, 1));
  const returned = {
    step: "prepare", runFolder, mode: "REPOSITORY",
    counts: { codeUnderReview: everyCodeUnderReview.length, screenBatches: screenBatches.length },
    prepareFingerprint: computePrepareFingerprint(everyCodeUnderReview),
    screenBatches: compactScreenBatches(writtenBatches),
    fileForm: FILE_FORM,
    codeUnderReview: compactCodeUnderReview(everyCodeUnderReview, writtenBatches),
    gate: GATE,
    checkNames: CHECK_NAMES,
    ioRuleScreenCall,
    ioCachedRules: null,
    ioGroups: ioPathsCalls.length ? THE_IO_PATHS.groups : [],
    ioPaths: compactIoPaths(ioPathsCalls),
  };
  writePrepareReturn(runFolder, returned);
  return returned;
}

const runCommand = command => {
  try {
    const printed = execFileSync("bash", ["-c", command], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    const result = printed.split("\n").filter(line => line.startsWith("RESULT ")).pop() || "";
    return { output: printed, result: result ? JSON.parse(result.slice("RESULT ".length)) : null };
  } catch (error) {
    return { output: `${error.stdout || ""}${error.stderr || error.message}`, result: null };
  }
};

const reviewCommand = (step, runFolder, flag, file) =>
  `node "${SKILL}/scripts/runReview.mjs" ${step} --run "${runFolder}" ${flag} "${runFolder}/returns/${file}"`;

const writeReturn = (runFolder, name, held) =>
  fs.writeFileSync(path.join(runFolder, "returns", name), JSON.stringify(held, null, 1));

const SCREEN_ANSWERS_AFTER_MS = 20;

const theScreenAnswers = label => label.startsWith("screen")
  ? new Promise(resolve => setTimeout(resolve, SCREEN_ANSWERS_AFTER_MS)) : Promise.resolve();

const runChildWorkflow = async scriptPath => {
  const child = partsOf(scriptPath);
  if (!child.meta) throw new Error(`${scriptPath} does not begin with a meta block`);
  return new Function(`return (async () => { ${child.body} })()`)();
};

const withTheSelfCheckTurnedOffWhereNoReviewScriptsStand = (parts, args) => {
  const isAWriterWorkflow = parts.meta.includes("laminar-design-writers");
  if (!isAWriterWorkflow || (args.planned && args.planned.reviewScripts) || args.selfCheck !== undefined) return args;
  return { ...args, selfCheck: false };
};

async function evaluate(parts, given, answer, silentLabels, throwingLabels, answerNamedWorkflow) {
  const args = withTheSelfCheckTurnedOffWhereNoReviewScriptsStand(parts, given);
  const calls = [];
  const events = [];
  const prompts = {};
  const options = {};
  const notes = [];
  const phases = [];
  const silent = new Set(silentLabels || []);
  const throwing = new Set(throwingLabels || []);

  const agent = async (prompt, given) => {
    const label = given.label;
    calls.push(label);
    prompts[label] = prompt;
    options[label] = given;
    events.push(`start ${label}`);
    await theScreenAnswers(label);
    if (throwing.has(label)) {
      events.push(`threw ${label}`);
      throw new Error(`the ${label} call failed`);
    }
    const returned = silent.has(label) ? null : answer(prompt, given);
    events.push(`done ${label}`);
    return returned;
  };

  const parallel = async thunks => Promise.all(thunks.map(thunk => thunk().catch(error => { notes.push(`thunk error: ${error.message}`); return null; })));
  const pipeline = async (items, ...stages) => Promise.all(items.map(async (item, index) => {
    let carried = item;
    for (const stage of stages) carried = await stage(carried, item, index);
    return carried;
  }));
  const phase = title => phases.push(title);
  const log = message => notes.push(message);
  const childWorkflows = [];
  const namedWorkflowCalls = [];
  const workflow = async (reference, given) => {
    if (typeof reference === "string") {
      namedWorkflowCalls.push({ name: reference, args: given });
      events.push(`workflow ${reference}`);
      return answerNamedWorkflow(reference, given);
    }
    childWorkflows.push(reference.scriptPath);
    return runChildWorkflow(reference.scriptPath);
  };
  const made = new Function("args", "agent", "parallel", "pipeline", "phase", "log", "workflow", `return (async () => { ${parts.body} })()`);
  const out = await made(args, agent, parallel, pipeline, phase, log, workflow);
  return { out, calls, prompts, options, notes, events, phases, childWorkflows, namedWorkflowCalls };
}

const judgeAnswer = (noFindings, unusableLabels, flakyLabels, ioRules, ioCompletionRules, extraFindings) => {
  const attemptsSoFar = new Map();
  return (prompt, given) => {
    const label = given.label;
    if (label.startsWith("screen-presence ")) return { answers: SCREEN_ANSWERS };
    if (label === "screen-io rules") return { rules: ioRules || IO_RULES };
    if (label === "screen-io completion") return { rules: ioCompletionRules || [] };
    if ((unusableLabels || []).includes(label)) return {};
    const attempt = (attemptsSoFar.get(label) || 0) + 1;
    attemptsSoFar.set(label, attempt);
    if (attempt <= ((flakyLabels || {})[label] || 0)) return {};
    const judgeType = `judge-${label.split(" ")[1]}`;
    const answered = [...prompt.matchAll(/code-under-review\/(U\d+)-judge-[a-z-]+\.md$/gm)].map(found => found[1]);
    const answeredHere = entries => noFindings ? [] : (entries || []).filter(entry => answered.includes(entry.codeUnderReviewId)).map(asAJudgeReturnsIt);
    const covered = COVERED_BY_JUDGE[judgeType] ? { covered: answeredHere(COVERED_BY_JUDGE[judgeType]) } : {};
    return { findings: answeredHere([...(FINDINGS_BY_JUDGE[judgeType] || []), ...((extraFindings || {})[judgeType] || [])]), ...covered, ...(ANSWERS_BESIDE_THE_FINDINGS_BY_JUDGE[judgeType] || {}) };
  };
};

const EMPTY_VERIFY_RETURN = { verdicts: [], refutations: [], notVerified: [] };

const NO_VERIFY_CALL = { out: EMPTY_VERIFY_RETURN, calls: [], prompts: {}, options: {}, notes: [], events: [], phases: [] };

const refutesNothing = merged => !merged.result || merged.result.counts.refuterCalls === 0;

async function review({ name, judgeArgs, verifyArgs, silentLabels, throwingLabels, unusableLabels, flakyLabels, noFindings, heldBack, ioRules, ioCompletionRules, ioCachedRules, extraFindings, verdictOf, strayVerdicts, verdictsBesideTheReturn, codeUnderReview = CODE_UNDER_REVIEW, extras = {} }) {
  const runFolder = `${SCRATCH}/${name}`;
  const written = writeRunFolder(runFolder, codeUnderReview.filter(held => !(heldBack || []).includes(held.id)), extras);
  const prepared = ioCachedRules ? { ...written, ioCachedRules, ioRuleScreenCall: null } : written;
  if (ioCachedRules) {
    const preparedFile = path.join(runFolder, "prepare.json");
    fs.writeFileSync(preparedFile, JSON.stringify({ ...JSON.parse(fs.readFileSync(preparedFile, "utf8")), ioCachedRules }, null, 1));
  }
  const judge = await evaluate(THE_JUDGE, { runFolder, prepared, ...(judgeArgs || {}) }, judgeAnswer(noFindings, unusableLabels, flakyLabels, ioRules, ioCompletionRules, extraFindings), silentLabels, throwingLabels);
  writeReturn(runFolder, "possible-findings.json", judge.out);
  const merged = runCommand(reviewCommand("merge", runFolder, "--findings", "possible-findings.json"));
  const verify = refutesNothing(merged)
    ? NO_VERIFY_CALL
    : await evaluate(THE_VERIFY, { runFolder, merged: merged.result, ...(verifyArgs || {}) }, verifyAnswer(runFolder, verdictOf, strayVerdicts), silentLabels, throwingLabels);
  writeReturn(runFolder, "verdicts.json", { ...verify.out, verdicts: [...verify.out.verdicts, ...(verdictsBesideTheReturn || [])] });
  const rendered = runCommand(reviewCommand("render", runFolder, "--verdicts", "verdicts.json"));
  return { runFolder, prepared, judge, verify, merged, rendered };
}

function check(name, ok, detail) {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
  if (!ok) process.exitCode = 1;
}

const run = await review({ name: "run" });
console.log(`=== agents ===\n  judge workflow: ${run.judge.calls.join(", ")}\n  verify workflow: ${run.verify.calls.join(", ")}`);
console.log("=== notes ===");
for (const note of [...run.judge.notes, ...run.verify.notes]) console.log(`  ${note}`);

const shortJudge = await evaluate(THE_JUDGE, { runFolder: run.runFolder }, judgeAnswer(), []);
const shortVerify = refutesNothing(run.merged) ? NO_VERIFY_CALL : await evaluate(THE_VERIFY, { runFolder: run.runFolder }, verifyAnswer(run.runFolder), []);
const sameCalls = (left, right) => left.calls.slice().sort().join("|") === right.calls.slice().sort().join("|");
check("a judge call and a verify call given only the run folder load the prepare return and the merge return through the 2 workflow return files, and make the same agent calls with the same return as a call given the objects",
  shortJudge.childWorkflows.length === 1 && shortJudge.childWorkflows[0] === `${run.runFolder}/prepare-return.workflow.js`
  && sameCalls(shortJudge, run.judge) && JSON.stringify(shortJudge.out) === JSON.stringify(run.judge.out)
  && run.judge.childWorkflows.length === 0
  && shortVerify.childWorkflows.length === 1 && shortVerify.childWorkflows[0] === `${run.runFolder}/merge-return.workflow.js`
  && sameCalls(shortVerify, run.verify) && JSON.stringify(shortVerify.out) === JSON.stringify(run.verify.out)
  && run.verify.childWorkflows.length === 0,
  `judge ${shortJudge.calls.length} call(s) from ${shortJudge.childWorkflows.join(", ")}, verify ${shortVerify.calls.length} call(s) from ${shortVerify.childWorkflows.join(", ")}`);

const defaultsOf = (parts, name) => Object.fromEntries([...new RegExp(`const ${name} = \\{([^}]*)\\}`).exec(parts.source)[1]
  .matchAll(/'?([\w-]+)'?: '(\w+)'/g)].map(found => [found[1], found[2]]));
const phaseTitlesOf = parts => [...parts.meta.matchAll(/title: '([^']+)'/g)].map(found => found[1]);
const phasesUsedIn = parts => [...parts.body.matchAll(/\bphase\(/g)].length;

check("the judge workflow names laminar-review-judge and the verify workflow names laminar-review-verify",
  /name: 'laminar-review-judge'/.test(THE_JUDGE.meta) && /name: 'laminar-review-verify'/.test(THE_VERIFY.meta),
  `${THE_JUDGE.meta.split("\n")[1].trim()} / ${THE_VERIFY.meta.split("\n")[1].trim()}`);
check("the 2 workflows name 4 phases between them and every phase title is declared and used",
  phaseTitlesOf(THE_JUDGE).join(",") === "Screen,Judge" && phaseTitlesOf(THE_VERIFY).join(",") === "Refute,Verify"
  && phasesUsedIn(THE_JUDGE) === 2 && phasesUsedIn(THE_VERIFY) === 2
  && run.judge.phases.join(",") === "Screen,Judge" && run.verify.phases.join(",") === "Refute,Verify",
  [...phaseTitlesOf(THE_JUDGE), ...phaseTitlesOf(THE_VERIFY)].join(" | "));
check("neither workflow reads a file and neither imports anything",
  ![THE_JUDGE, THE_VERIFY].some(parts => /\brequire\(|from ['"]node:|import\(/.test(parts.body)), "no filesystem and no import");
check("neither workflow uses a clock or a random source",
  ![THE_JUDGE, THE_VERIFY].some(parts => /Date\.now|Math\.random|new Date/.test(parts.body)));
check("the fold is gone from both workflows",
  ![THE_JUDGE, THE_VERIFY].some(parts => /\bfolds?\b/i.test(parts.source)), "no fold word in either script");
check("no workflow spawns a runner, and the session runs every command",
  ![THE_JUDGE, THE_VERIFY].some(parts => /runner/i.test(parts.source)) && !agentFileNames().includes("review-runner"),
  "the runner is gone from the workflows and from the agent files");

const screenFields = screenFieldsOfTheScreenBody();
const schemaFields = /const SCREEN_FIELDS = \[([\s\S]*?)\]/.exec(THE_JUDGE.source)[1].match(/'([a-zA-Z]+)'/g).map(found => found.replace(/'/g, ""));
const answerProperties = /const SCREEN_ANSWER_SCHEMA = \{[\s\S]*?properties: \{([\s\S]*?)\n  \},/.exec(THE_JUDGE.source)[1]
  .split("\n").map(line => /^\s{4}([a-zA-Z]+):/.exec(line)).filter(Boolean).map(found => found[1]);
const RETIRED_SCREEN_FIELDS = ["declaresBehavior", "keepsStateAcrossCalls", "encodesStateAsPrimitive", "returnsFailureValue", "receivesExternalInput"];
check("the screen schema fields are exactly the 9 of the screen body, and no retired field name is left in either workflow or the screen body", screenFields.length === 9
  && RETIRED_SCREEN_FIELDS.every(field => !THE_JUDGE.source.includes(field) && !THE_VERIFY.source.includes(field) && !bodyOfAgent("review-screen-presence").includes(field))
  && screenFields.join(",") === schemaFields.join(",")
  && answerProperties.filter(name => name !== "abstractionId").join(",") === screenFields.join(","),
  `${screenFields.length} in the screen body: ${screenFields.join(", ")}`);

check("the prepare return carries the code under review and the gate and stays under 4 KB",
  JSON.stringify(run.prepared).length < 4096 && run.prepared.codeUnderReview.list.length === 14 && !!run.prepared.gate.P2 && !run.prepared.gate.P1
  && !Object.keys(run.prepared.gate).some(check => check.startsWith("CD")),
  `${JSON.stringify(run.prepared).length} byte(s) against 4096`);
check("the merge and the render commands read the file the session wrote and name it as an argument",
  !!run.merged.result && !!run.rendered.result
  && reviewCommand("merge", run.runFolder, "--findings", "possible-findings.json").includes("--findings")
  && reviewCommand("render", run.runFolder, "--verdicts", "verdicts.json").includes("--verdicts"),
  `${run.merged.output.trim().split("\n").pop().slice(0, 60)}`);

const judgeCalls = run.judge.calls.filter(label => label.startsWith("judge "));
const answeredByJudge = type => run.judge.calls.filter(label => label.startsWith(`judge ${type} `))
  .flatMap(label => [...run.judge.prompts[label].matchAll(/code-under-review\/(U\d+)-/g)].map(found => found[1]));
check("one judge call per abstraction and judge type, and all of them in one wave",
  judgeCalls.length === 12 && new Set(judgeCalls).size === 12, judgeCalls.join(" / "));
check("an abstraction the screen emptied spawns no judge",
  !answeredByJudge("performance-abstraction").includes("U6") && run.judge.notes.some(note => note.includes("1 abstraction(s) the screen emptied")),
  judgeCalls.filter(label => label.startsWith("judge performance")).join(", "));
check("every judge label names the type and the id the file of the code under review is named by",
  judgeCalls.every(label => /^judge (simplicity-(variable|method|class|module|decision|comment)|design-(over-extraction|scoped-parameters|leaked-details|missing-boundary|type-per-variant)|correctness-prevention|correctness-(test-plan|simplicity-test-method)|performance-(abstraction|io-paths)) U\d+/.test(label)),
  judgeCalls.join(" / "));
const testMethodLabel = judgeCalls.find(label => label.startsWith("judge correctness-simplicity-test-method "));
const testPlanLabel = judgeCalls.find(label => label.startsWith("judge correctness-test-plan "));
check("a test method reaches 1 judge that answers S2, S4, S5 and CD2 in 1 call, and the method judge gets only production methods",
  answeredByJudge("correctness-simplicity-test-method").join(" ") === "U4"
  && run.judge.prompts[testMethodLabel].endsWith("\nChecks to answer: S2 Prediction Failure, S4 Compression Failure, S5 Unnamed Part Failure, CD2 Test Behavior")
  && answeredByJudge("simplicity-method").join(" ") === "U5"
  && !answeredByJudge("simplicity-method").some(id => CODE_UNDER_REVIEW.find(held => held.id === id).isTest),
  `correctness-simplicity-test-method ${answeredByJudge("correctness-simplicity-test-method").join(" ")} / simplicity-method ${answeredByJudge("simplicity-method").join(" ")}`);
check("the change makes 1 test plan call that answers CD4, CD5, CD6 and CD7 and starts in the same wave as the screen",
  answeredByJudge("correctness-test-plan").join(" ") === "U10"
  && run.judge.prompts[testPlanLabel] === `${run.runFolder}/code-under-review/U10-judge-correctness-test-plan.md\nChecks to answer: CD4 Integration Test Needed, CD5 Unit Test Needed, CD6 Unit Test to Remove, CD7 Partial Path Test`
  && run.judge.events.indexOf(`start ${testPlanLabel}`) < run.judge.events.indexOf("done screen-presence B1"),
  run.judge.prompts[testPlanLabel].replace(/\n/g, " | "));

const compactCalls = run.prepared.codeUnderReview.list;
const carriesTheScreenGateAsItsFifthField = fields => fields.length === 4 || (fields.length === 5 && fields[4] !== null && typeof fields[4] === "object");
check("the transport carries 4 numbers or ids per code under review and the screen gate as a fifth only on a code the screen reads, each judge type, check set and path form once, and every judge reaches the file the form names",
  run.prepared.fileForm === FILE_FORM
  && compactCalls.every(fields => Array.isArray(fields) && carriesTheScreenGateAsItsFifthField(fields) && typeof fields[0] === "number" && typeof fields[2] === "number" && typeof fields[3] === "number")
  && compactCalls.some(fields => fields.length === 5)
  && new Set(run.prepared.codeUnderReview.judgeTypes).size === run.prepared.codeUnderReview.judgeTypes.length
  && new Set(run.prepared.codeUnderReview.checkSets.map(checks => checks.join(" "))).size === run.prepared.codeUnderReview.checkSets.length
  && run.prepared.screenBatches.every(count => typeof count === "number")
  && run.prepared.ioPaths.every(fields => fields.length === 3 && fields.every(field => typeof field === "number"))
  && judgeCalls.every(label => run.judge.prompts[label].split("\n")[0]
    === `${run.runFolder}/code-under-review/${label.split(" ")[2]}-judge-${label.split(" ")[1]}.md`),
  `${run.prepared.fileForm} over ${compactCalls.length} entries of ${JSON.stringify(compactCalls[0])}, ${run.prepared.codeUnderReview.judgeTypes.length} judge type(s), ${run.prepared.codeUnderReview.checkSets.length} check set(s)`);

const everyCall = [...run.judge.calls, ...run.verify.calls];
const optionsOf = label => ({ ...run.judge.options, ...run.verify.options })[label];
const requiredOfTheSchemaOf = prefix => {
  const label = judgeCalls.find(held => held.startsWith(`${prefix} `));
  return label ? optionsOf(label).schema.properties.findings.items.required || [] : [];
};
check("every agent names a scoped agent type the plugin registers",
  everyCall.every(label => /^laminar:review-/.test(optionsOf(label).agentType))
  && everyCall.every(label => agentFileNames().includes(optionsOf(label).agentType.replace("laminar:", ""))),
  [...new Set(everyCall.map(label => optionsOf(label).agentType))].join(", "));
const PLUGIN_ROOT = path.dirname(path.dirname(PLUGIN_MANIFEST));
const listedAgentFiles = (JSON.parse(fs.readFileSync(PLUGIN_MANIFEST, "utf8")).agents || []).map(listed => path.resolve(PLUGIN_ROOT, listed)).sort();
const agentFilesOnDisk = [...agentFilesByName().values()].sort();
const listedAgentNames = new Set([...agentFilesByName().entries()].filter(([, file]) => listedAgentFiles.includes(file)).map(([name]) => name));
const rolesOf = parts => Object.keys(defaultsOf(parts, "DEFAULT_MODELS"));
const typeOfIn = parts => new Function("PLUGIN", `return role => \`\${PLUGIN}:review-\${role}\``)("laminar");
const rolesTypeOfMisses = [[THE_JUDGE, rolesOf(THE_JUDGE)], [THE_VERIFY, rolesOf(THE_VERIFY)]]
  .flatMap(([parts, roles]) => roles.filter(role => !/typeOf\(role\) \{ return `\$\{PLUGIN\}:review-\$\{role\}` \}/.test(parts.source) || !listedAgentNames.has(typeOfIn(parts)(role).replace("laminar:", ""))));
const DESIGN_AGENT_NAMES = ["design-answer-check", "design-build", "design-forecaster", "design-writer", "design-self-check"];
const agentsNoRoleNames = [...listedAgentNames].filter(name => !DESIGN_AGENT_NAMES.includes(name) && ![...rolesOf(THE_JUDGE), ...rolesOf(THE_VERIFY)].includes(name.replace(/^review-/, "")));
check("the manifest's agents list names every agent file and no other, 29 in all, with the 20 judges, the 2 screens, the refuter, the verifier, the design writer, the design forecaster, the answer check, the self-check helper and the build helper, and typeOf resolves every role of both workflows to a listed file's name",
  listedAgentFiles.length === 29 && JSON.stringify(listedAgentFiles) === JSON.stringify(agentFilesOnDisk)
  && listedAgentFiles.every(file => fs.existsSync(file))
  && agentFileNames().filter(name => name.startsWith("review-judge-")).length === 20
  && ["review-screen-presence", "review-screen-io", "review-refuter", "review-verifier", ...DESIGN_AGENT_NAMES].every(name => listedAgentNames.has(name))
  && rolesOf(THE_VERIFY).sort().join(",") === "refuter,verifier"
  && rolesTypeOfMisses.length === 0 && agentsNoRoleNames.length === 0,
  [...rolesTypeOfMisses.map(role => `role ${role} resolves to no listed file`), ...agentsNoRoleNames.map(name => `${name} is no role`), ...agentFilesOnDisk.filter(file => !listedAgentFiles.includes(file)).map(file => `${path.relative(PLUGIN_ROOT, file)} is not listed`)].join(", ") || `${listedAgentFiles.length} listed, ${agentFilesOnDisk.length} on disk, ${rolesOf(THE_JUDGE).length + rolesOf(THE_VERIFY).length} role(s)`);
check("every judge type, the refuter and the verifier carry exactly the Read tool",
  READING_AGENTS.every(name => toolsOfAgent(name).join(",") === "Read"),
  READING_AGENTS.map(name => `${name} [${toolsOfAgent(name).join(" ")}]`).join(", "));
const THE_JUDGE_BODIES = agentFileNames().filter(name => name.startsWith("review-judge-"));
const THE_READ_STEP = readRuledSentence("The Read step");
const THE_CONFIDENCE_RULE = readRuledSentence("The confidence rule");
const THE_RETIRED_DIRECTION_RESTRAINT = "Never propose a split, an interface or a case for a change the code and the repository do not show.";
const sectionOfBody = (name, heading) => {
  const held = [];
  let inside = false;
  for (const line of bodyOfAgent(name).split("\n")) {
    if (line.startsWith("## ")) {
      if (inside) break;
      inside = line.trim() === heading;
      if (inside) held.push(line);
      continue;
    }
    if (inside) held.push(line);
  }
  return held.join("\n").trim();
};
const THE_ONLY_SOURCE = readRuledSentence("The code under review is your only source");
const bodiesMissing = () => THE_JUDGE_BODIES.filter(name => !bodyOfAgent(name).includes(THE_READ_STEP)
  || !sectionOfBody(name, "## When to report").includes(THE_CONFIDENCE_RULE)
  || bodyOfAgent(name).includes(THE_RETIRED_DIRECTION_RESTRAINT)
  || sectionOfBody(name, "## The code under review is your only source") !== THE_ONLY_SOURCE);
check("the 3 shared blocks are word for word the same in every judge body, and no judge body holds the retired direction restraint",
  THE_JUDGE_BODIES.length === 20 && bodiesMissing().length === 0,
  bodiesMissing().join(", ") || `${THE_JUDGE_BODIES.length} judge bodies carry the Read step, the confidence rule under When to report and the only-source block, and none the direction restraint`);

const THE_BOOK_EXAMPLES_OUTSIDE_A_QUOTE = [
  "in/", "app/", "out/", "domain/", "app/api/", "app/spi/", "app/domain/",
  "LoyaltyDiscount", "BulkDiscount", "ProductService", "ProductRecommendationService", "Helper", "Mapper", "Builder", "Repository",
  "orderMapper.map(request)", "OrderServiceCancelOrderTest", "shippingStreet", "shippingCity",
  "execute", "process", "map", "get", "should", "current",
  "validateOrder", "toCustomer", "validateCart", "chargePayment", "loopItemsCheckStockAndReserve",
];
const THE_LABELS_A_STANDARDS_ENTRY_NAMES = [
  "Test friction", "partial substitute", "substitute returns substitute", "setup grew", "private method reached",
  "createdSubfolders", "subfolder:", "(extended)", "no prediction possible",
  "moduleShape", "boundaryCrossings", "exposedDomainTypes", "appImportsInOut", "spiImplementedInsideApp", "childCount", "children",
  "Shared by every method", "member group none",
];
const THE_INVENTED_EXAMPLES_AWAITING_THE_AUTHOR = [];
const codeSpansOutsideABookQuote = line => {
  const spans = [];
  let inQuote = false;
  let inCode = false;
  let held = "";
  for (const character of line) {
    if (inCode) {
      if (character === "`") { inCode = false; if (!inQuote) spans.push(held); held = ""; } else held += character;
      continue;
    }
    if (character === "`") inCode = true;
    else if (character === '"') inQuote = !inQuote;
  }
  return spans;
};
const rulesHeadingOf = name => bodyOfAgent(name).split("\n").find(line => /^## .+ rules$/.test(line.trim()))?.trim();
const THE_FORM_BODIES = [...THE_JUDGE_BODIES, "review-verifier"];
const codeSpansOfRules = () => THE_FORM_BODIES.flatMap(name => sectionOfBody(name, rulesHeadingOf(name) || "")
  .split("\n").filter(line => !line.startsWith("#"))
  .flatMap(line => codeSpansOutsideABookQuote(line).map(span => ({ name, span }))));
const allowedOutsideAQuote = new Set([...THE_BOOK_EXAMPLES_OUTSIDE_A_QUOTE, ...THE_LABELS_A_STANDARDS_ENTRY_NAMES]);
const spansNotAllowed = codeSpansOfRules().filter(({ span }) => !allowedOutsideAQuote.has(span));
const spansNewlyInvented = spansNotAllowed.filter(({ span }) => !THE_INVENTED_EXAMPLES_AWAITING_THE_AUTHOR.includes(span));
check("no rules entry of a judge body or of the verifier holds a code span outside a book quote, except a book example or a label of the code under review",
  THE_FORM_BODIES.every(name => rulesHeadingOf(name)) && spansNewlyInvented.length === 0,
  spansNewlyInvented.map(({ name, span }) => `${name}: \`${span}\``).join(", ")
    || `${codeSpansOfRules().length} span(s) read; awaiting the author: ${spansNotAllowed.map(({ name, span }) => `${name.replace("review-judge-", "")} \`${span}\``).join(", ") || "none"}`);

const THE_REWRITTEN_BODIES = ["review-judge-simplicity-method"];
const THE_REWRITTEN_BODIES_AWAITING_THEIR_A_B = ["review-judge-simplicity-method"].filter(name => !BODY_FILES_GIVEN.has(name));
const isRewrittenAndApplied = name => THE_REWRITTEN_BODIES.includes(name) && !THE_REWRITTEN_BODIES_AWAITING_THEIR_A_B.includes(name);
const codeSpansOfALine = line => [...line.matchAll(/`([^`]*)`/g)].map(found => found[1]);
const codeSpansOfRewrittenRules = THE_REWRITTEN_BODIES.flatMap(name => sectionOfBody(name, rulesHeadingOf(name) || "")
  .split("\n").filter(line => !line.startsWith("#"))
  .flatMap(codeSpansOfALine)
  .filter(span => !THE_LABELS_A_STANDARDS_ENTRY_NAMES.includes(span))
  .map(span => ({ name, span })));
const codeInAppliedRewrites = codeSpansOfRewrittenRules.filter(({ name }) => isRewrittenAndApplied(name));
const codeCountOf = name => codeSpansOfRewrittenRules.filter(held => held.name === name).length;
check("no rules entry of a rewritten judge body holds a code span, not even inside a book quote, except a label of the code under review",
  THE_REWRITTEN_BODIES.every(name => rulesHeadingOf(name)) && codeInAppliedRewrites.length === 0,
  codeInAppliedRewrites.map(({ name, span }) => `${name}: \`${span}\``).join(", ")
    || `${THE_REWRITTEN_BODIES.filter(isRewrittenAndApplied).length} rewritten body(ies) applied and clean; awaiting their A/B: ${THE_REWRITTEN_BODIES_AWAITING_THEIR_A_B.map(name => `${name.replace("review-judge-", "")} (${codeCountOf(name)} code span(s) in the body read now)`).join(", ") || "none"}`);

const WORDS_HEADING = "### Words";
const subsectionsOfRules = name => sectionOfBody(name, rulesHeadingOf(name) || "").split("\n").filter(line => line.startsWith("### "));
const wordEntriesOf = name => {
  const lines = sectionOfBody(name, rulesHeadingOf(name) || "").split("\n");
  const from = lines.indexOf(WORDS_HEADING);
  if (from < 0) return [];
  const rest = lines.slice(from + 1);
  const to = rest.findIndex(line => line.startsWith("### "));
  return (to < 0 ? rest : rest.slice(0, to)).filter(line => line.startsWith("- "));
};
const wordOfEntry = entry => entry.slice(2, entry.indexOf(":"));
const readsOnlyBookQuotes = entry => /^"[^"]+"\.?( "[^"]+"\.?)*$/.test(entry.slice(entry.indexOf(":") + 1).trim());
const wordEntries = THE_FORM_BODIES.flatMap(name => wordEntriesOf(name).map(entry => ({ name, entry, word: wordOfEntry(entry) })));
const wordGroupOf = ({ name, word }) => `${word} in the ${isRewrittenAndApplied(name) ? "rewritten" : "other"} bodies`;
const wordsReadDifferently = [...new Set(wordEntries.map(wordGroupOf))]
  .filter(group => new Set(wordEntries.filter(held => wordGroupOf(held) === group).map(held => held.entry)).size > 1);
const bodiesWithWordsNotFirst = THE_FORM_BODIES.filter(name => subsectionsOfRules(name).includes(WORDS_HEADING) && subsectionsOfRules(name)[0] !== WORDS_HEADING);
const wordEntriesNotQuotes = wordEntries.filter(({ entry }) => !readsOnlyBookQuotes(entry));
check("a word defined in more than 1 body reads the same in each, every Words entry holds only book sentences, and Words is the first subsection of its rules",
  wordsReadDifferently.length === 0 && bodiesWithWordsNotFirst.length === 0 && wordEntriesNotQuotes.length === 0,
  [...wordsReadDifferently.map(word => `read differently: ${word}`), ...bodiesWithWordsNotFirst.map(name => `Words not first: ${name}`), ...wordEntriesNotQuotes.map(({ name, word }) => `not only quotes: ${name} ${word}`)].join(", ")
    || `${wordEntries.length} word entries in ${new Set(wordEntries.map(({ name }) => name)).size} body(ies)`);

check("no agent of the review runs a command, and the screen reads",
  agentFileNames().filter(name => name.startsWith("review-")).every(name => toolsOfAgent(name).join(",") === "Read"),
  agentFileNames().filter(name => name.startsWith("review-")).map(name => `${name} [${toolsOfAgent(name).join(" ")}]`).join(", "));

const MEDIUM_JUDGE_PREFIXES = ["judge simplicity-variable ", "judge correctness-test-plan "];
const HIGH_JUDGE_PREFIXES = ["judge simplicity-class "];
const isMediumJudge = label => MEDIUM_JUDGE_PREFIXES.some(prefix => label.startsWith(prefix));
const isHighJudge = label => HIGH_JUDGE_PREFIXES.some(prefix => label.startsWith(prefix));
const defaultEffortOf = label => isHighJudge(label) ? "high" : isMediumJudge(label) ? "medium" : "low";

check("every role carries the model and the effort of its default",
  judgeCalls.every(label => optionsOf(label).model === "sonnet" && optionsOf(label).effort === defaultEffortOf(label))
  && judgeCalls.some(label => label.startsWith("judge simplicity-variable "))
  && judgeCalls.some(label => label.startsWith("judge simplicity-class "))
  && judgeCalls.some(label => label.startsWith("judge correctness-test-plan "))
  && judgeCalls.some(label => defaultEffortOf(label) === "low")
  && run.judge.calls.filter(label => label.startsWith("screen")).length === 2
  && run.judge.calls.filter(label => label.startsWith("screen")).every(label => optionsOf(label).model === "sonnet" && optionsOf(label).effort === "low")
  && run.verify.calls.filter(label => label.startsWith("refute ")).length > 0
  && run.verify.calls.filter(label => label.startsWith("refute ")).every(label => optionsOf(label).model === "sonnet" && optionsOf(label).effort === "medium" && optionsOf(label).agentType === "laminar:review-refuter")
  && run.verify.calls.filter(label => label.startsWith("verify ")).length > 0
  && run.verify.calls.filter(label => label.startsWith("verify ")).every(label => optionsOf(label).model === "opus" && optionsOf(label).effort === "medium" && optionsOf(label).agentType === "laminar:review-verifier"),
  judgeCalls.map(label => `${label} ${optionsOf(label).model} ${optionsOf(label).effort}`).join(" / "));
check("every judge and the verifier waits longer than the harness stall default",
  judgeCalls.every(label => optionsOf(label).stallMs > STALL_BAR)
  && run.verify.calls.every(label => optionsOf(label).stallMs > STALL_BAR),
  `stallMs ${optionsOf(judgeCalls[0]).stallMs} against ${STALL_BAR}`);

const defaultsIn = (parts, name) => Object.fromEntries([...new RegExp(`const ${name} = \\{([^}]*)\\}`).exec(parts.source)[1]
  .matchAll(/'?([\w-]+)'?: '(\w+)'/g)].map(found => [found[1], found[2]]));
const frontmatterOf = (agent, field) => (new RegExp(`^${field}: (\\S+)$`, "m").exec(bodyOfAgent(agent)) || [])[1];
const settingsAstray = [[THE_JUDGE, "DEFAULT_MODELS", "model"], [THE_JUDGE, "DEFAULT_EFFORT", "effort"], [THE_VERIFY, "DEFAULT_MODELS", "model"], [THE_VERIFY, "DEFAULT_EFFORT", "effort"]]
  .flatMap(([parts, name, field]) => Object.entries(defaultsIn(parts, name))
    .filter(([role, value]) => frontmatterOf(`review-${role}`, field) !== value)
    .map(([role, value]) => `${role} ${field} ${value} against ${frontmatterOf(`review-${role}`, field)}`));
check("every default model and effort of a workflow is the model and the effort of that agent's file, and the test plan judge runs at medium",
  settingsAstray.length === 0 && Object.keys(defaultsIn(THE_JUDGE, "DEFAULT_EFFORT")).length === 22
  && defaultsIn(THE_JUDGE, "DEFAULT_EFFORT")["judge-correctness-test-plan"] === "medium"
  && defaultsIn(THE_JUDGE, "DEFAULT_EFFORT")["judge-correctness-simplicity-test-method"] === "low",
  settingsAstray.join(", ") || `${Object.keys(defaultsIn(THE_JUDGE, "DEFAULT_EFFORT")).length} role(s) in the judge workflow and 1 in the verify workflow`);

const everyPrompt = { ...run.judge.prompts, ...run.verify.prompts };
const overSized = Object.entries(everyPrompt).filter(([, prompt]) => prompt.length > 20000).map(([label]) => label);
check("no judge prompt exceeds the size the workflow fixes as a constant",
  !overSized.some(label => label.startsWith("judge ")),
  `largest ${Math.max(...Object.values(everyPrompt).map(prompt => prompt.length))} bytes against 20000`);

const GATED_IDS = CODE_UNDER_REVIEW.filter(held => !isAnIoPathsCall(held) && held.checks.some(checked => GATE[checked.id])).map(held => held.id);
const IO_PATHS_IDS = CODE_UNDER_REVIEW.filter(isAnIoPathsCall).map(held => held.id);
const isIoPathsLabel = label => IO_PATHS_IDS.includes(label.split(" ")[2]);
const isGatedLabel = label => GATED_IDS.includes(label.split(" ")[2]);
const isUngatedLabel = label => !isGatedLabel(label) && !isIoPathsLabel(label);
const eventIndex = (held, event) => held.judge.events.indexOf(event);
const screenDoneAt = held => eventIndex(held, "done screen-presence B1");
check("every judge call that holds no check the screen gates starts before the screen answers",
  judgeCalls.filter(isUngatedLabel).length === 9
  && judgeCalls.filter(isUngatedLabel).every(label => eventIndex(run, `start ${label}`) < screenDoneAt(run))
  && judgeCalls.filter(isUngatedLabel).some(label => eventIndex(run, `done ${label}`) < screenDoneAt(run)),
  run.judge.events.join(" / "));
check("every judge call that holds a check the screen gates starts only after the screen answers, and the screen still narrows and empties it",
  judgeCalls.filter(isGatedLabel).length === 2
  && judgeCalls.filter(isGatedLabel).every(label => eventIndex(run, `start ${label}`) > screenDoneAt(run))
  && run.judge.prompts[judgeCalls.find(label => label.startsWith("judge correctness-prevention U2"))].includes("Checks to answer: CP5 Remove Hidden Dependencies\n")
  && !run.judge.calls.some(label => label.includes(" U6"))
  && run.judge.out.counts.emptied === 1,
  judgeCalls.filter(isGatedLabel).join(", "));
const SCREENED_ABSTRACTIONS = SCREEN_ANSWERS.map(answer => answer.abstractionId);
const isScreenedLabel = label => SCREENED_ABSTRACTIONS.includes((CODE_UNDER_REVIEW.find(held => held.id === label.split(" ")[2]) || {}).abstractionId);
check("a judge call that holds no gated check gets no screen answers, and a gated call on a screened abstraction keeps them",
  judgeCalls.filter(label => !isGatedLabel(label)).every(label => !run.judge.prompts[label].includes("Screen answers"))
  && judgeCalls.filter(isGatedLabel).filter(isScreenedLabel).length === 2
  && judgeCalls.filter(isGatedLabel).filter(isScreenedLabel).every(label => run.judge.prompts[label].includes("Screen answers")),
  "screen answers only where the screen gates a check");
check("the judge workflow returns the same counts on the fixture as when every judge waited for the screen",
  JSON.stringify(run.judge.out.counts) === JSON.stringify({ judgeCalls: 12, emptied: 1, findings: 14, notRun: 6 })
  && Object.keys(run.judge.out).join(",") === "findings,covered,notRun,counts,ioScreen,prepareFingerprint",
  JSON.stringify(run.judge.out.counts));

const codeOf = label => fs.readFileSync(path.join(run.runFolder, "code-under-review", `${label.split(" ")[2]}-judge-${label.split(" ")[1]}.md`), "utf8");
const preventionLabel = judgeCalls.find(label => label.startsWith("judge correctness-prevention"));
const preventionPrompt = run.judge.prompts[preventionLabel];
check("the judge message holds its file of the code under review, the live checks and the screen answers and nothing else",
  preventionPrompt.split("\n")[0] === `${run.runFolder}/code-under-review/${preventionLabel.split(" ")[2]}-judge-correctness-prevention.md`
  && preventionPrompt.includes("Checks to answer: CP5 Remove Hidden Dependencies")
  && !preventionPrompt.includes("CP4")
  && preventionPrompt.includes("Screen answers: repeatsWork false")
  && preventionPrompt.split("\n").length === 3,
  preventionPrompt.replace(/\n/g, " | "));
check("the file of the code under review carries the slice and never a screen answer, because the script writes it before the screen runs",
  /^Slice:$/m.test(codeOf(preventionLabel))
  && codeOf(preventionLabel).includes("51: boolean overdue = payments.isEmpty();")
  && !codeOf(preventionLabel).includes("Screen answers")
  && !codeOf(preventionLabel).includes("Checks to answer"),
  (/### [^\n]*/.exec(codeOf(preventionLabel)) || ["missing"])[0]);
const decisionLabel = judgeCalls.find(label => label.startsWith("judge simplicity-decision"));
check("an abstraction whose searches found another place gets its own file and a decision judge call, and no other judge is given S1",
  !!decisionLabel
  && fs.existsSync(path.join(run.runFolder, "code-under-review", "U9-judge-simplicity-decision.md"))
  && run.judge.prompts[decisionLabel].includes("Checks to answer: S1 Incomplete Mental Model")
  && codeOf(decisionLabel).includes("\nPlace list:\n")
  && judgeCalls.filter(label => label !== decisionLabel).every(label => !/Checks to answer:[^\n]*S1/.test(run.judge.prompts[label])),
  decisionLabel || "no decision judge ran");
const placeListOf = label => {
  const text = codeOf(label);
  const from = text.indexOf("\nPlace list:\n");
  return from < 0 ? "" : text.slice(from + 1, text.indexOf("\n\n", from + 1) + 1);
};
check("the decision judge gets its places of 1 page as 1 line each, with module, path, line and line text and no declaration name, inside its code under review beside the module of the changed code and with no list file, and no other judge gets the list",
  placeListOf(decisionLabel).includes(`- same module · ${RATE}:144: return payments.isEmpty();`)
  && !placeListOf(decisionLabel).includes("RatePolicy#isOverdue")
  && codeOf(decisionLabel).includes(`Module: \`${THE_LENDING_MODULE}\``)
  && !fs.existsSync(path.join(run.runFolder, "code-under-review", "U9-judge-simplicity-decision-places.md"))
  && !codeOf(decisionLabel).includes("RatePolicy#isOverdue")
  && !placeListOf(decisionLabel).includes("143: boolean isOverdue()")
  && !codeOf(preventionLabel).includes("Place list")
  && !fs.existsSync(path.join(run.runFolder, "code-under-review", `${preventionLabel.split(" ")[2]}-judge-correctness-prevention-places.md`)),
  placeListOf(decisionLabel).split("\n")[0] || "missing");
const rowsHandedOver = JSON.parse(fs.readFileSync(path.join(run.runFolder, "returns", "possible-findings.json"), "utf8"));
check("no screen answer closes a check of the code under review on the owner track, so the owner judge always runs",
  !rowsHandedOver.notRun.some(entry => entry.codeUnderReviewId === "U9")
  && rowsHandedOver.notRun.some(entry => entry.codeUnderReviewId === "U2" && entry.check === "CP4" && entry.field === "signalsFailureAsValueOrError"),
  rowsHandedOver.notRun.map(entry => `${entry.codeUnderReviewId} ${entry.check} ${entry.field}`).join(", "));
check("the screen gates no check of a test method and no check of the test plan, so the screen closes none of them",
  !["CD2", "CD4", "CD5", "CD6", "CD7"].some(check => run.prepared.gate[check])
  && !rowsHandedOver.notRun.some(entry => ["U4", "U10"].includes(entry.codeUnderReviewId))
  && !isGatedLabel(testMethodLabel) && !isGatedLabel(testPlanLabel),
  `gate holds ${Object.keys(run.prepared.gate).join(", ")}`);
const judgeSchemaSource = THE_JUDGE.source.slice(THE_JUDGE.source.indexOf("const THE_FIELDS_EVERY_JUDGE_WRITES"), THE_JUDGE.source.indexOf("const sized"));
check("no judge schema asks a judge for the display name or for the id of the code under review it answered",
  THE_FIELDS_NO_JUDGE_WRITES.every(field => !judgeSchemaSource.includes(field))
  && !THE_JUDGE.source.includes("codeUnderReviewAnswered"),
  THE_FIELDS_NO_JUDGE_WRITES.filter(field => judgeSchemaSource.includes(field)).join(", ") || "neither field is in a judge schema");
const referenceById = new Map(JSON.parse(fs.readFileSync(path.join(run.runFolder, "prepare.json"), "utf8"))
  .codeUnderReview.map(held => [held.id, held.displayName]));
const merged = JSON.parse(fs.readFileSync(path.join(run.runFolder, "merge.json"), "utf8"));
const everyRow = [...merged.groups.flatMap(group => group.possibleFindings), ...merged.dropped];
const isOnTheTestPlanCall = row => row.codeUnderReviewId === THE_TEST_PLAN.id;
const isPlacedByTheSubject = row => isOnTheTestPlanCall(row) || row.codeUnderReviewId === THE_IO_PATHS_CALL.id;
const declaredAt = place => DECLARATIONS.filter(declaration => declaration.path === place.file && declaration.from <= place.line && place.line <= declaration.to)
  .sort((left, right) => right.from - left.from)[0].displayName;
check("the workflow stamps the id of its call on every finding and the merge fills the display name from the prepare file, or from the abstraction place on the test plan and on the I/O paths",
  rowsHandedOver.findings.length > 0
  && rowsHandedOver.findings.every(finding => referenceById.has(finding.codeUnderReviewId) && finding.displayName === undefined)
  && everyRow.length === rowsHandedOver.findings.length
  && everyRow.filter(row => !isPlacedByTheSubject(row)).every(row => row.displayName === referenceById.get(row.codeUnderReviewId))
  && everyRow.filter(isOnTheTestPlanCall).length === 2
  && everyRow.filter(row => row.codeUnderReviewId === THE_IO_PATHS_CALL.id).length === 1
  && everyRow.filter(isPlacedByTheSubject).every(row => row.displayName === declaredAt(row.abstractionPlace)),
  everyRow.map(row => `${row.codeUnderReviewId} ${row.displayName}`).join(", "));

check("every instruction a judge follows lives in its body and never in its message",
  bodyOfAgent("review-judge-correctness-prevention").includes("Answer only the checks your message lists, exactly once each")
  && judgeCalls.every(label => !run.judge.prompts[label].includes("Answer only the checks")),
  "the judge rule is in the agent body");
check("neither workflow reads a field of a draft item",
  ![THE_JUDGE, THE_VERIFY].some(parts => AN_ITEM_FIELD.some(field => parts.body.includes(field))),
  "no item field is read");

const returnNames = fs.readdirSync(path.join(run.runFolder, "returns"));
check("no return file name starts with report, summary, findings or analysis",
  returnNames.every(name => !BANNED_RETURN_WORDS.some(word => name.toLowerCase().startsWith(word))), returnNames.join(", "));

const draftLines = JSON.parse(fs.readFileSync(path.join(run.runFolder, "merge.json"), "utf8")).draftLines;
const refuterLabels = run.verify.calls.filter(label => label.startsWith("refute "));
const verifierLabels = run.verify.calls.filter(label => label.startsWith("verify "));
const verifyList = run.merged.result.verify.list;
const numbersOfTheList = verifyList.flatMap(([, numbers]) => numbers);
const refuteFileOfNumber = number => `${run.runFolder}/refute/${number}.md`;
const verifyFileOfItem = itemNumber => `${run.runFolder}/verify/${itemNumber}.md`;
const refutationOfNumber = number => run.verify.out.refutations.find(refutation => refutation.possibleFinding === number);
const refutedNumbers = run.verify.out.refutations.filter(refutation => refutation.answer === "refuted").map(refutation => refutation.possibleFinding);
const expectedVerifierMessageOf = ([itemNumber, numbers]) => [
  verifyFileOfItem(itemNumber),
  ...numbers.map(refutationOfNumber).map(refutation => `Refutation: ${[refutation.possibleFinding, refutation.answer, refutation.line, refutation.rule || "none", refutation.reason].join(" · ")}`),
  `Verdicts needed: ${numbers.filter(number => refutedNumbers.includes(number)).join(", ")}`,
].join("\n");
const itemsWithARefutedNumber = verifyList.filter(([, numbers]) => numbers.some(number => refutedNumbers.includes(number)));
check("the merge hands the verify workflow its file forms and 1 tuple per item, and every refuter message is the path of its refute file alone, 1 call per listed possible finding",
  JSON.stringify(run.merged.result.verify.fileForms) === JSON.stringify({ refute: "refute/{number}.md", verifier: "verify/{item}.md" })
  && fs.existsSync(path.join(run.runFolder, "merge-return.json"))
  && JSON.stringify(JSON.parse(fs.readFileSync(path.join(run.runFolder, "merge-return.json"), "utf8")).verify) === JSON.stringify(run.merged.result.verify)
  && refuterLabels.length === numbersOfTheList.length && run.merged.result.counts.refuterCalls === numbersOfTheList.length
  && numbersOfTheList.every(number => refuterLabels.some(label => run.verify.prompts[label] === refuteFileOfNumber(number)) && fs.existsSync(refuteFileOfNumber(number))),
  refuterLabels.map(label => `${label}: ${path.relative(run.runFolder, run.verify.prompts[label])}`).join(" / "));
check("the verifier runs only on an item with a refuted possible finding, and its message is the path of the item's verify file, 1 Refutation line per possible finding of the item and the Verdicts needed line",
  verifierLabels.length === itemsWithARefutedNumber.length && verifierLabels.length > 0 && verifierLabels.length < verifyList.length
  && itemsWithARefutedNumber.every(tuple => verifierLabels.some(label => run.verify.prompts[label] === expectedVerifierMessageOf(tuple)))
  && itemsWithARefutedNumber.every(([itemNumber]) => fs.existsSync(verifyFileOfItem(itemNumber))),
  verifierLabels.map(label => run.verify.prompts[label].replaceAll(run.runFolder, "<run>").replace(/\n/g, " | ")).join(" // "));
const theFirstVerifyFile = fs.readFileSync(verifyFileOfItem(1), "utf8");
check("the quoted lines and their context reach the verifier through the verify file of the item",
  draftLines.items[0].id === "G1" && draftLines.items[0].quotedLines[0].line === 51
  && draftLines.items[0].quotedLines[0].context.some(line => line.line === 49)
  && /^Item: G1 · [^\n]+\n(?:[^\n]+\n)*?File: [^\n]+\n(?:[ >] \d+: [^\n]*\n)*?  49: [^\n]*\n(?:[ >] \d+: [^\n]*\n)*?> 51: /m.test(theFirstVerifyFile)
  && theFirstVerifyFile.includes("\n\nPossible finding: 1 · S1 · LoanLedger#settle\nFinding: LoanLedger#settle · METHOD\nCheck: S1 · Incomplete Mental Model\n"),
  theFirstVerifyFile.split("\n").slice(0, 2).join(" | "));
const rulesBlocksOf = text => [...text.matchAll(/(?:^|\n\n)Rules: ([a-z-]+)\n\n([\s\S]*?)(?=\n\nRules: |\n\nCode under review: |$)/g)].map(found => ({ judgeType: found[1], rules: found[2] }));
const rulesInTheVerifyFilesOf = (runFolder, judgeType) => {
  const folder = path.join(runFolder, "verify");
  const texts = fs.existsSync(folder) ? fs.readdirSync(folder).map(name => fs.readFileSync(path.join(folder, name), "utf8")) : [];
  return (texts.flatMap(rulesBlocksOf).find(block => block.judgeType === judgeType) || { rules: "" }).rules;
};
const refuteFilesWithOneRulesBlock = numbersOfTheList.filter(number => {
  const text = fs.readFileSync(refuteFileOfNumber(number), "utf8");
  const blocks = rulesBlocksOf(text);
  const [judgeBlock, ...verifierBlocks] = blocks;
  return Boolean(judgeBlock) && judgeBlock.judgeType !== "verifier" && / rules$/m.test(judgeBlock.rules.split("\n")[0])
    && verifierBlocks.length <= 1 && verifierBlocks.every(block => block.judgeType === "verifier" && block.rules.startsWith("### Review conventions\n- "))
    && text.includes(`\n\nCode under review: ${run.runFolder}/code-under-review/`);
});
check("every refute file holds 1 Rules line that names the judge type above its cut rules, at most 1 Rules line of the verifier with its Review conventions for the check, and the code under review it rests on",
  refuteFilesWithOneRulesBlock.length === numbersOfTheList.length
  && rulesInTheVerifyFilesOf(run.runFolder, "judge-simplicity-variable").startsWith("## Naming rules"),
  `${refuteFilesWithOneRulesBlock.length} of ${numbersOfTheList.length} refute file(s)`);
check("the verifier is told that a refutation alone is never the fact of a rejection, and that a rejection names a fact",
  bodyOfAgent("review-verifier").includes("A refutation alone is never that fact: reject only on a line you read yourself.")
  && bodyOfAgent("review-verifier").includes("A rejection with no fact is not a rejection")
  && /fact: \{ type: 'string' \}/.test(THE_VERIFY.source),
  "the verifier schema carries a fact field");
check("the verifier is told never to raise, and its schema has no raise",
  bodyOfAgent("review-verifier").includes("Never raise: a confidence you write is never above the one its judge wrote.")
  && /const DECISIONS = \['keep', 'lower', 'combine', 'reject'\]/.test(THE_VERIFY.source),
  "keep, lower, combine and reject");

check("the render command returns the 3 report paths and the banner",
  run.rendered.result.review.endsWith("/review.md") && run.rendered.result.reviewEvidence.endsWith("/review-evidence.md")
  && run.rendered.result.reviewSarif.endsWith("/review.sarif") && run.rendered.result.banner.startsWith("**Run** ·"),
  run.rendered.result.banner);

const readerFile = fs.readFileSync(run.rendered.result.review, "utf8");
const SWEEP_WORDS = /(\d+) check\(s\), (\d+) finished with a finding, (\d+) finished with no finding \((\d+) by a judge, (\d+) by the screen\), (\d+) failed/;
const sweepPartOf = banner => banner.split(" · ").find(part => SWEEP_WORDS.test(part)) || "missing";
const evidenceFile = fs.readFileSync(run.rendered.result.reviewEvidence, "utf8");
const draftFile = fs.readFileSync(path.join(run.runFolder, "draft.md"), "utf8");
check("the merge renders the draft in the reader's shape with an id on every item",
  draftFile.includes("## Findings") && /^\d+\. \[G\d+\] Variable `overdue` in `LoanLedger#settle`$/m.test(draftFile)
  && /^1\. \[G1\] /m.test(draftFile),
  (/^1\.[^\n]*/m.exec(draftFile) || ["missing"])[0]);
const itemLines = readerFile.split("\n").filter(line => /^\d+\. /.test(line));
check("the numbered line holds the construct alone and the summary stands under it beside its lead word",
  /^\d+\. Variable `overdue` in `LoanLedger#settle`\n   - Prediction Failure: The name states/m.test(readerFile)
  && itemLines.every(line => /^\d+\. (System|Module|Class|Method|Variable) `[^`]+`( (used bare )?in `[^`]+`)?( · existing code)?$/.test(line)),
  (/^\d+\. Variable[^\n]*\n[^\n]*/m.exec(readerFile) || ["missing"])[0]);
check("no item of the reader file carries a file or a line",
  itemLines.length > 0 && !itemLines.some(line => /\.java|:\d+/.test(line)),
  itemLines[0] || "no item");
const decisionAlsoIn = (/^\d+\. Method `settle` in `LoanLedger`\n   - Incomplete Mental Model:[^\n]*\n(?:   - [^\n]*\n)*?(   - Also in [^\n]*)/m.exec(readerFile) || [])[1] || "missing";
check("a decision finding with 3 same-rule places names all 3 by reference in its Also in line, and never its own code or a place marked different",
  decisionAlsoIn === "   - Also in `RatePolicy#isOverdue`; `RatePolicy#lateFeeDue`; `LoanLedger#remind`.",
  decisionAlsoIn.trim());
const unopenedClause = "Other places the review did not open may hold the same decision.";
check("a decision finding whose judge left listed places unopened says so in 1 plain sub-point below its Also in line, in both report files, and no other finding does",
  readerFile.includes(`${decisionAlsoIn}\n   - ${unopenedClause}`)
  && readerFile.split(unopenedClause).length === 2
  && evidenceFile.includes(unopenedClause),
  (readerFile.split("\n").find(line => line.includes(unopenedClause)) || "missing").trim());
const nestedItem = itemLines.find(line => line.includes("OverdueMarked")) || "";
check("a type read by its bare name prints its whole reference and the method that reads it",
  /^\d+\. Class `LoanEvent\.OverdueMarked` used bare in `LoanLedger#settle`$/.test(nestedItem)
  && evidenceFile.includes("class `LoanEvent.OverdueMarked` used bare in `LoanLedger#settle`")
  && !readerFile.includes("- Also in `LoanEvent.OverdueMarked`"),
  nestedItem || "the nested class item is missing");
check("the line check drops the finding whose named line is not in the code",
  !readerFile.includes("The rate is loaded twice") && evidenceFile.includes("no line it names is in the code"),
  (/- `[^`]*`, P2[^\n]*/.exec(evidenceFile) || ["missing"])[0]);
const rejectedSection = (/## Rejected\n\n[\s\S]*?\n\n## /.exec(evidenceFile) || ["missing"])[0];
const theRejectedNumber = (mergedOf(run.runFolder).groups.find(group => group.displayName === THE_REJECTED_ITEM) || { possibleFindings: [{}] }).possibleFindings[0].number;
check("a refuted possible finding the verifier rejects drops out of review.md, and its refutation and its fact reach the reasoning file",
  !readerFile.includes("The name loan reads as a loan in general")
  && rejectedSection.includes("Line 88 names each loan of the loans list loan")
  && refutedNumbers.includes(theRejectedNumber) && run.verify.out.verdicts.some(verdict => verdict.possibleFinding === theRejectedNumber && verdict.decision === "reject"),
  rejectedSection.split("\n").slice(0, 4).join(" | "));
check("a rejected item is listed in the shape of a finding, with its construct, its refutation and its rejection reason",
  /^1\. Variable `loan` in `LoanLedger#chargeFees`\n   - Check: Prediction Failure\n   - Refutation: refuted · [^\n]+\n   - Rejection reason: Line 88 names each loan of the loans list loan, which is the loan the charge takes\.$/m.test(rejectedSection),
  rejectedSection.split("\n").slice(2, 6).join(" | "));
check("a possible finding the refuter did not refute gets no verifier verdict and prints as its judge wrote it, with no mark",
  refutationOfNumber(2).answer === "not refuted" && !run.verify.out.verdicts.some(verdict => verdict.possibleFinding === 2)
  && /^\d+\. Variable `overdue` in `LoanLedger#settle`\n   - Prediction Failure: The name states that the loan is overdue while the value holds whether any payment was recorded\.\n   - Direction: [^\n]*\n\n/m.test(readerFile)
  && !readerFile.includes("Not verified") && run.verify.out.notVerified.length === 0,
  (/^\d+\. Variable `overdue`[^\n]*\n[^\n]*\n[^\n]*/m.exec(readerFile) || ["missing"])[0].replace(/\n/g, " | "));
check("a rejection with no fact keeps the item",
  readerFile.includes("names a condition the body never sets up") || readerFile.includes("The name states a condition of no payment"),
  "the test method was rejected with no fact and stands");
const commentEntry = (/— method `LoanLedger#feeFor`[\s\S]*?Direction:[^\n]*/.exec(evidenceFile) || ["missing"])[0];
const commentItemBlock = (/^\d+\. Method `feeFor` in `LoanLedger`( · existing code)?\n(?:   [^\n]*\n)*/m.exec(readerFile) || ["missing"])[0];
check("an item the verifier keeps and marks as existing code goes to To consider with its question and no confidence, in review.md, the evidence file and SARIF",
  commentEntry.includes("Cause: existing code, set by the verifier") && commentEntry.includes("To consider: The change did not touch this code.")
  && !commentEntry.includes("Confidence:") && !commentEntry.includes("lowered by the verifier")
  && commentItemBlock !== "missing" && !commentItemBlock.includes("Confidence") && commentItemBlock.includes("   - Found: The comment names")
  && JSON.parse(fs.readFileSync(run.rendered.result.reviewSarif, "utf8")).runs[0].results
    .some(result => result.locations[0].logicalLocations?.[0]?.fullyQualifiedName === THE_EXISTING_CODE_ITEM && result.level === "note" && result.rank === undefined && result.properties.to_consider === true && result.properties.confidence === undefined),
  (/To consider:[^\n]*/.exec(commentEntry) || ["missing"])[0]);
check("the operation answers of a belonging finding reach the reasoning file and the reader's own file",
  evidenceFile.includes("Belonging answers:\n- the given builds the loan")
  && draftLines.items.some(item => (item.belongingAnswers || []).length === 3),
  (/Belonging answers:\n[^\n]*/.exec(evidenceFile) || ["missing"])[0]);
check("the verifier's lowering reaches the item and the reasoning file",
  readerFile.includes("Confidence: Moderate. To confirm: that no caller depends on the 2 answers differing")
  && evidenceFile.includes("lowered by the verifier from high"),
  (/- Confidence: Moderate[^\n]*/.exec(readerFile) || ["missing"])[0]);
check("the reader file holds the banner, the verdict, the list, the items to consider and the limits and nothing else",
  readerFile.split("\n").filter(line => line.startsWith("## ")).join(", ") === "## Simplicity, ## Design, ## Correctness · Detection, ## Performance, ## To consider, ## Limits"
  && !/\[object Object\]/.test(readerFile),
  readerFile.split("\n").filter(line => line.startsWith("## ")).join(", "));
const readerHeaders = readerFile.split("\n").filter(line => /^#{2,3} /.test(line)).join(", ");
check("a track that holds findings on both kinds of code prints both sub-headers and the numbering runs on",
  /## Simplicity\n\n### Production code\n\n1\. Method `settle` in `LoanLedger`/.test(readerFile)
  && /### Test code\n\n4\. Method `shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded` in `LoanLedgerTest`/.test(readerFile)
  && readerHeaders === "## Simplicity, ### Production code, ### Test code, ## Design, ### Production code, ## Correctness · Detection, ### Production code, ### Test code, ### Already covered, ## Performance, ### Production code, ## To consider, ## Limits",
  readerHeaders);
check("the check the screen closed reaches the reasoning file under its own section and the reader file never",
  evidenceFile.includes("LoanLedger#settle, CP4: the screen answered signalsFailureAsValueOrError false")
  && !readerFile.includes("signalsFailureAsValueOrError"),
  (/- LoanLedger#settle, CP4[^\n]*/.exec(evidenceFile) || ["missing"])[0]);
check("a check no finding answered is reported as finished with no finding by a judge",
  evidenceFile.includes("## No finding, by a judge") && evidenceFile.includes("- lending: CD6")
  && evidenceFile.includes("- LoanLedgerTest#shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded: S4")
  && SWEEP_WORDS.test(evidenceFile),
  (/[^\n]*check\(s\), [^\n]*failed\./.exec(evidenceFile) || ["missing"])[0]);
check("the evidence file holds a section per state and the screen keeps its reason",
  evidenceFile.includes("## No finding, by the screen") && evidenceFile.includes("## Failed")
  && !evidenceFile.includes("## Passed") && !evidenceFile.includes("## Not run")
  && evidenceFile.includes("LoanLedger#settle, CP4: the screen answered signalsFailureAsValueOrError false"),
  evidenceFile.split("\n").filter(line => line.startsWith("## ")).join(", "));

const commentItem = /^\d+\. Method `feeFor` in `LoanLedger`( · existing code)?\n   - Unnamed Part Failure: [^\n]*\n   - Found: The comment names the two parts of the fee that the body never names\.$/m;
check("a comment judge finding reaches the reader file under its own check and the verifier gets the comment rules",
  commentItem.test(readerFile)
  && evidenceFile.includes("Unnamed Part Failure")
  && rulesInTheVerifyFilesOf(run.runFolder, "judge-simplicity-comment").startsWith("## Comment rules"),
  (/^\d+\. Method `feeFor`[^\n]*/m.exec(readerFile) || ["the comment item is missing"])[0]);

const noComments = await review({ name: "no-comments", heldBack: ["U11"] });
check("a change whose abstractions hold no comment spawns no comment judge",
  noComments.judge.calls.every(label => !label.startsWith("judge simplicity-comment"))
  && noComments.judge.calls.filter(label => label.startsWith("judge ")).length === 11,
  noComments.judge.calls.filter(label => label.startsWith("judge ")).join(" / "));

const silent = await review({ name: "silent", silentLabels: ["judge simplicity-decision U9", "screen-presence B1"] });
check("an agent that returns null never throws and the run still renders",
  !!silent.rendered.result && silent.rendered.result.review.endsWith("/review.md"), silent.rendered.result.banner);
check("the log names every agent that returned nothing",
  silent.judge.notes.some(note => note.includes("screen batch(es) returned nothing"))
  && silent.judge.notes.some(note => note.includes("returned nothing usable")), silent.judge.notes.join(" / "));
check("a screen that returned nothing leaves every check of its abstractions open",
  silent.judge.calls.filter(label => label.startsWith("judge performance-abstraction ")).length === 2,
  silent.judge.calls.filter(label => label.startsWith("judge ")).join(" / "));
const silentRows = JSON.parse(fs.readFileSync(path.join(silent.runFolder, "returns", "possible-findings.json"), "utf8"));
check("the checks of a judge call that returned nothing are handed over as failed",
  silentRows.notRun.some(entry => entry.codeUnderReviewId === "U9" && entry.check === "S1" && entry.reason),
  silentRows.notRun.filter(entry => entry.reason).map(entry => `${entry.codeUnderReviewId} ${entry.check}`).join(", "));

const JUDGE_ATTEMPTS_OF_THE_WORKFLOW = Number(/const JUDGE_ATTEMPTS = (\d+)/.exec(THE_JUDGE.source)[1]);
const throwing = await review({ name: "throwing", throwingLabels: ["judge simplicity-decision U9", "screen-presence B1", "screen-io rules"] });
const throwingRows = JSON.parse(fs.readFileSync(path.join(throwing.runFolder, "returns", "possible-findings.json"), "utf8"));
check("an agent call that throws loses no other result: a judge call is tried again and its checks are handed over as failed, a screen batch runs its checks, and the I/O rule screen leaves every end method unknown",
  !throwing.judge.notes.some(note => note.startsWith("thunk error"))
  && throwing.judge.calls.filter(label => label === "judge simplicity-decision U9").length === JUDGE_ATTEMPTS_OF_THE_WORKFLOW
  && throwingRows.notRun.some(entry => entry.codeUnderReviewId === "U9" && entry.check === "S1" && entry.reason)
  && throwing.judge.calls.filter(label => label.startsWith("judge performance-abstraction ")).length === 2
  && throwing.judge.notes.some(note => note.includes("screen batch(es) returned nothing"))
  && throwing.judge.notes.some(note => note.includes("the I/O rule screen call returned nothing"))
  && !!throwing.rendered.result && throwing.rendered.result.review.endsWith("/review.md"),
  throwing.judge.notes.join(" / "));

check("the banner counts the checks the screen closed apart from the checks that failed",
  run.rendered.result.banner.includes("by a judge, 6 by the screen), 0 failed")
  && silent.rendered.result.banner.includes("by a judge, 2 by the screen), 1 failed"),
  [run, silent].map(held => sweepPartOf(held.rendered.result.banner)).join(" / "));

const quiet = await review({ name: "quiet", noFindings: true });
check("a run with no finding still renders, and the session spawns no refuter and no verifier where the merge counts no refuter call",
  quiet.rendered.result.review.endsWith("/review.md") && quiet.verify.calls.length === 0
  && quiet.merged.result.counts.items === 0 && quiet.merged.result.counts.refuterCalls === 0
  && fs.readFileSync(quiet.rendered.result.review, "utf8").includes("Nothing was found."),
  `${quiet.verify.calls.length} refuter or verifier call(s) on a run with no finding`);
const SKILL_FILE_TEXT = fs.readFileSync(`${SKILL}/SKILL.md`, "utf8");
check("SKILL.md tells the session to skip the verify workflow where the merge counts no refuter call and to write the empty verify return the fake session writes",
  SKILL_FILE_TEXT.includes(`write \`${JSON.stringify(EMPTY_VERIFY_RETURN)}\` to \`<run>/returns/verdicts.json\``)
  && SKILL_FILE_TEXT.includes("`refuterCalls`"),
  JSON.stringify(EMPTY_VERIFY_RETURN));
const quietRows = JSON.parse(fs.readFileSync(path.join(quiet.runFolder, "returns", "possible-findings.json"), "utf8"));
check("a judge call that returns no finding leaves its checks finished with no finding by a judge",
  quietRows.notRun.every(entry => entry.field || !entry.reason) && quietRows.findings.length === 0
  && quiet.rendered.result.banner.includes("26 check(s), 0 finished with a finding, 26 finished with no finding (20 by a judge, 6 by the screen), 0 failed"),
  sweepPartOf(quiet.rendered.result.banner));
const sweepNumbersOf = banner => (SWEEP_WORDS.exec(banner) || []).slice(1).map(Number);
check("the 4 states of every rendered run sum to the checks the schedule holds",
  [run, silent, quiet].every(held => {
    const [scheduled, withAFinding, noFinding, byAJudge, byTheScreen, failed] = sweepNumbersOf(held.rendered.result.banner);
    return withAFinding + byAJudge + byTheScreen + failed === scheduled && byAJudge + byTheScreen === noFinding;
  }),
  [run, silent, quiet].map(held => sweepNumbersOf(held.rendered.result.banner).join("/")).join(" · "));
check("the banner writes who decided a check inside the parentheses of the no-finding count and nowhere else",
  [run, silent, quiet].every(held => {
    const rest = held.rendered.result.banner.replace(SWEEP_WORDS, "");
    return !rest.includes("by a judge") && !rest.includes("by the screen");
  }),
  sweepPartOf(run.rendered.result.banner));

const unusable = await review({ name: "unusable", unusableLabels: ["judge simplicity-class U8", "judge simplicity-variable U1"] });
const unusableRows = JSON.parse(fs.readFileSync(path.join(unusable.runFolder, "returns", "possible-findings.json"), "utf8"));
check("a judge call that returns no findings field has its checks reported as failed",
  ["U8", "U1"].every(id => unusableRows.notRun.some(entry => entry.codeUnderReviewId === id && entry.check === "S2" && entry.reason))
  && !unusableRows.findings.some(finding => ["U8", "U1"].includes(finding.codeUnderReviewId)),
  unusableRows.notRun.filter(entry => entry.reason).map(entry => `${entry.codeUnderReviewId} ${entry.check}`).join(", "));
check("the log names every judge call that returned nothing usable",
  unusable.judge.notes.filter(note => note.includes("returned nothing usable")).length === 2,
  unusable.judge.notes.filter(note => note.includes("returned nothing usable")).join(" / "));
check("a judge call that returns nothing usable is tried 3 times and never more",
  unusable.judge.calls.filter(label => label === "judge simplicity-class U8").length === 3
  && unusable.judge.notes.some(note => note.includes("in 3 attempt(s)")),
  unusable.judge.notes.filter(note => note.includes("attempt")).join(" / "));

const flaky = await review({ name: "flaky", flakyLabels: { "judge simplicity-class U8": 2 } });
const flakyRows = JSON.parse(fs.readFileSync(path.join(flaky.runFolder, "returns", "possible-findings.json"), "utf8"));
check("a judge call that returns nothing usable twice and answers on the third keeps its finding and reports no check as failed",
  flakyRows.findings.some(finding => finding.codeUnderReviewId === "U8")
  && !flakyRows.notRun.some(entry => entry.codeUnderReviewId === "U8")
  && flaky.judge.calls.filter(label => label === "judge simplicity-class U8").length === 3,
  flaky.judge.notes.filter(note => note.includes("attempt")).join(" / "));
check("a judge call that answered on a later attempt is named in the log apart from a first-pass call",
  flaky.judge.notes.some(note => note.includes("answered on attempt 3 of 3"))
  && !flaky.judge.notes.some(note => note.includes("returned nothing usable")),
  flaky.judge.notes.filter(note => note.includes("attempt")).join(" / "));

const stopped = await evaluate(THE_JUDGE, { runFolder: "", prepared: {} }, judgeAnswer(false));
check("a judge call with no run folder stops and says why",
  stopped.calls.length === 0 && stopped.out.stopped.includes("run folder"), stopped.out.stopped);
const empty = await evaluate(THE_JUDGE, { runFolder: `${SCRATCH}/run`, prepared: {} }, judgeAnswer(false));
check("a judge call whose prepared names no code under review stops and says why",
  empty.calls.length === 0 && empty.out.stopped.includes("no code under review"), empty.out.stopped);
const unread = await evaluate(THE_VERIFY, { runFolder: "", merged: { ...run.merged.result, runFolder: "" } }, verifyAnswer(run.runFolder));
const unmergedFolder = `${SCRATCH}/unmerged`;
fs.mkdirSync(unmergedFolder, { recursive: true });
const unmerged = await evaluate(THE_VERIFY, { runFolder: unmergedFolder }, verifyAnswer(run.runFolder));
check("a verify call with no run folder, or with no merged object and no merge return in its run folder, stops, says why and returns the empty lists",
  unread.calls.length === 0 && unread.out.stopped.includes("run folder")
  && unmerged.calls.length === 0 && unmerged.out.stopped.includes("merge-return.workflow.js")
  && unmerged.notes.some(note => note.includes("the run folder gave no merge return"))
  && ["verdicts", "refutations", "notVerified"].every(field => Array.isArray(unmerged.out[field]) && unmerged.out[field].length === 0),
  `${unread.out.stopped} / ${unmerged.out.stopped}`);

const batched = await review({ name: "batched", judgeArgs: { batch: 4 } });
const batchedJudges = batched.judge.calls.filter(label => label.startsWith("judge "));
check("the batch argument puts the code under review of one scale, one type and one side of the screen gate into one call",
  batchedJudges.length === 11 && batchedJudges.some(label => label.includes("and 1 more")),
  batchedJudges.join(" / "));

const overridden = await review({
  name: "over",
  judgeArgs: { models: { judge: "opus", screen: "haiku" }, effort: { "judge-correctness-prevention": "low", judge: "high" } },
  verifyArgs: { models: { refuter: "haiku" }, effort: { reader: "high", refuter: "low", judge: "high" } },
});
const settingOf = (held, type, field) => held.judge.calls.filter(label => label.startsWith(`judge ${type} `)).map(label => held.judge.options[label][field]);
check("the models and the effort arguments override the defaults, the word judge moves all 13 judges, the word screen moves both screens, the word reader moves the verifier and only the word refuter moves the refuter",
  settingOf(overridden, "correctness-prevention", "model").every(model => model === "opus")
  && settingOf(overridden, "correctness-test-plan", "effort").join(",") === "high"
  && settingOf(overridden, "correctness-simplicity-test-method", "effort").join(",") === "high"
  && settingOf(overridden, "simplicity-variable", "model").every(model => model === "opus")
  && settingOf(overridden, "correctness-prevention", "effort").every(effort => effort === "low")
  && settingOf(overridden, "simplicity-variable", "effort").every(effort => effort === "high")
  && settingOf(overridden, "performance-io-paths", "effort").join(",") === "high"
  && overridden.judge.calls.filter(label => label.startsWith("screen")).length === 2
  && overridden.judge.calls.filter(label => label.startsWith("screen")).every(label => overridden.judge.options[label].model === "haiku")
  && overridden.verify.calls.filter(label => label.startsWith("verify ")).every(label => overridden.verify.options[label].effort === "high" && overridden.verify.options[label].model === "opus")
  && overridden.verify.calls.filter(label => label.startsWith("refute ")).every(label => overridden.verify.options[label].effort === "low" && overridden.verify.options[label].model === "haiku"),
  `judge correctness-prevention ${settingOf(overridden, "correctness-prevention", "model").join(" ")} ${settingOf(overridden, "correctness-prevention", "effort").join(" ")}`);

let sarifOutput = "";
let sarifFailed = false;
try { sarifOutput = execFileSync("node", [SARIF_CHECK, run.rendered.result.reviewSarif], { encoding: "utf8" }).trim(); }
catch (error) { sarifFailed = true; sarifOutput = `${error.stdout || ""}${error.stderr || ""}`.trim(); }
const sarif = JSON.parse(fs.readFileSync(run.rendered.result.reviewSarif, "utf8"));
const sarifRuleIds = sarif.runs[0].tool.driver.rules.map(rule => rule.id);
const sarifResultOf = ruleId => sarif.runs[0].results.find(result => result.ruleId === ruleId) || {};
check("the rendered review.sarif validates against the official SARIF 2.1.0 schema, lists CD4 to CD7 and neither CD1 nor CD3, holds the CD5 and CD7 results, and places the path of a test plan result",
  !sarifFailed && sarifOutput.startsWith("PASS")
  && ["CD4", "CD5", "CD6", "CD7"].every(id => sarifRuleIds.includes(id)) && !sarifRuleIds.includes("CD1") && !sarifRuleIds.includes("CD3")
  && ["CD5", "CD7"].every(id => sarifResultOf(id).ruleId === id)
  && (sarifResultOf("CD7").relatedLocations || []).length >= 2,
  `${sarifOutput.split("\n")[0]} · rules ${sarifRuleIds.filter(id => id.startsWith("CD")).join(", ")}`);

const DESIGN_BODY = bodyOfAgent("review-judge-design-over-extraction");
const designLabel = judgeCalls.find(label => label.startsWith("judge design-over-extraction ")) || "";
const designSection = (/## Design\n[\s\S]*?(?=\n## )/.exec(readerFile) || ["missing"])[0];
check("a chain group reaches the over-extraction judge as 1 call on its own file with D1, and its finding prints under Design on the method whose rule it is, with every fragment in its Also in line and in the evidence file",
  run.judge.prompts[designLabel] === `${run.runFolder}/code-under-review/U14-judge-design-over-extraction.md\nChecks to answer: D1 Over-Extraction`
  && /^\d+\. Method `resolve` in `GracePeriod`\n   - Working Memory Overload \(Over-Extraction\): [^\n]*\n   - Direction: [^\n]*\n   - Also in `GracePeriod#fromAgreement`; `GracePeriod#standard`\.$/m.test(designSection)
  && evidenceFile.includes(`Also at: \`${GRACE}:15\`, \`GracePeriod#fromAgreement\``),
  designSection.split("\n").filter(line => /^\d+\. |^   - /.test(line)).join(" | "));
const designRules = rulesInTheVerifyFilesOf(run.runFolder, "judge-design-over-extraction");
check("the design rules the verifier gets for an over-extraction item are the rules of the over-extraction judge and hold no entry of another design check",
  designRules.startsWith("## Over-Extraction rules")
  && designRules.split("\n").some(line => line.startsWith("- Over-Extraction: "))
  && !designRules.split("\n").some(line => line.startsWith("- Scoped Parameters") || line.startsWith("- Leaked Details"))
  && DESIGN_BODY.split("\n").some(line => line.startsWith("- Over-Extraction: "))
  && bodyOfAgent("review-judge-design-scoped-parameters").split("\n").some(line => line.startsWith("- Scoped Parameters: ")),
  `${designRules.split("\n").filter(line => line.startsWith("- ")).length} entries reach the verifier`);
check("review.sarif lists D1 and D2 as rules and places the D1 result with 1 related location for each other member of the relation",
  ["D1", "D2"].every(id => sarifRuleIds.includes(id)) && (sarifResultOf("D1").relatedLocations || []).length === 2,
  `rules ${sarifRuleIds.filter(id => id.startsWith("D")).join(", ")} · D1 related ${(sarifResultOf("D1").relatedLocations || []).length}`);
const COGNITIVE_FAILURES = ["Incomplete Mental Model", "Prediction Failure", "Working Memory Overload", "Compression Failure", "Unnamed Part Failure", "Open Construct Overload"];
const { CHECK_WORDS: ALL_RULES } = await import(`${SKILL}/scripts/checks/CheckWords.mjs`);
const DESIGN_RULES = ALL_RULES.filter(rule => rule.track === "Design");
const failuresOfTheLead = rule => rule.lead.slice(0, rule.lead.length - ` (${rule.check})`.length).split(" / ");
const leadsWithAFailure = rule => rule.lead.endsWith(` (${rule.check})`) && failuresOfTheLead(rule).every(failure => COGNITIVE_FAILURES.includes(failure));
const designEvidenceLine = evidenceFile.split("\n").find(line => line.startsWith("D1 ")) || "";
check("every finding of the Design track leads with the cognitive failure and then the book's name of its check in brackets, in review.md, in the evidence file and in the SARIF message, while SARIF keeps the check id",
  DESIGN_RULES.length === 5 && DESIGN_RULES.every(leadsWithAFailure)
  && designSection.includes("\n   - Working Memory Overload (Over-Extraction): ")
  && designEvidenceLine.startsWith("D1 Working Memory Overload (Over-Extraction)") && !designEvidenceLine.includes(": Over-Extraction")
  && sarifResultOf("D1").ruleId === "D1" && String((sarifResultOf("D1").message || {}).text).startsWith("Working Memory Overload (Over-Extraction): ")
  && !ALL_RULES.some(rule => /Caller Work/i.test(`${rule.lead} ${rule.check}`)),
  `${DESIGN_RULES.map(rule => `${rule.id} ${rule.lead}`).join(" | ")} · evidence ${designEvidenceLine.slice(0, 60)}`);
check("the verifier is told that a design possible finding is written on a design relation and that its To confirm question, with the forms it names, is never the fact of a rejection",
  bodyOfAgent("review-verifier").includes("A design possible finding, `D1`, `D2`, `D3`, `D4` or `D5`, is written on a design relation of 2 or more abstractions")
  && bodyOfAgent("review-verifier").includes("The `To confirm:` question of a design possible finding, with the forms it names, is its form, never the fact of a rejection or a lowering"),
  "the verifier body carries both sentences");

const entryRun = await review({ name: "entry", codeUnderReview: THE_ENTRY_RUN.codeUnderReview, extras: THE_ENTRY_RUN.extras, extraFindings: THE_ENTRY_RUN.extraFindings });
const entryOverridden = await review({ name: "entry-over", codeUnderReview: THE_ENTRY_RUN.codeUnderReview, extras: THE_ENTRY_RUN.extras, extraFindings: THE_ENTRY_RUN.extraFindings,
  judgeArgs: { models: { judge: "opus" }, effort: { judge: "high" } } });
const entryLabel = entryRun.judge.calls.find(label => label.startsWith("judge design-entry-boundary ")) || "";
const entryOptions = entryRun.judge.options[entryLabel] || { schema: { properties: { findings: { items: { required: [], properties: {} } } } } };
check("an entry boundary call reaches its own judge as 1 call on its own file with S1 and CP1, at Sonnet and low effort by default, with a schema that takes a subject the merge sets where the call holds 1 boundary, and the word judge moves it",
  entryRun.judge.prompts[entryLabel] === `${entryRun.runFolder}/code-under-review/U41-judge-design-entry-boundary.md\nChecks to answer: S1 Incomplete Mental Model, CP1 Exclude Illegal States`
  && entryOptions.model === "sonnet" && entryOptions.effort === "low"
  && Boolean(entryOptions.schema.properties.findings.items.properties.abstractionPlace) && !entryOptions.schema.properties.findings.items.required.includes("abstractionPlace")
  && Boolean(entryOptions.schema.properties.findings.items.properties.alsoAt)
  && settingOf(entryOverridden, "design-entry-boundary", "model").join(",") === "opus"
  && settingOf(entryOverridden, "design-entry-boundary", "effort").join(",") === "high",
  `${entryLabel} ${entryOptions.model} ${entryOptions.effort} · overridden ${settingOf(entryOverridden, "design-entry-boundary", "model").join(",")} ${settingOf(entryOverridden, "design-entry-boundary", "effort").join(",")}`);
const entryReader = fs.readFileSync(entryRun.rendered.result.review, "utf8");
const entryEvidence = fs.readFileSync(entryRun.rendered.result.reviewEvidence, "utf8");
const entryDraftFile = fs.readFileSync(path.join(entryRun.runFolder, "draft.md"), "utf8");
const entryDraftLines = JSON.parse(fs.readFileSync(path.join(entryRun.runFolder, "merge.json"), "utf8")).draftLines;
const THE_ACROSS_APPLICATIONS_LINE = "**Across applications** · 4 entry boundaries in 2 applications · 3 judged, 1 with no caller found · callers are searched in this repository only, and callers in other repositories are not seen";
const THE_CALLER_FILE_TO_CONFIRM = `Read ${BIKE_CARD}, in rider-web.`;
const preventionItemLines = entryDraftLines.items.find(item => item.checks.includes("CP1")) || {};
check("an entry boundary finding prints on the field under its own track with the Across applications point, and the CP1 item of the prevention judge gets the caller lines and names the caller file to confirm",
  /^\d+\. Variable `accessories` in `fleet-api:Bike`\n(   - .*\n)*   - Across applications: entry boundary of `fleet-api`, called by `rider-web`\.$/m.test(entryReader)
  && (preventionItemLines.callers || []).some(caller => caller.application === "rider-web" && caller.file === BIKE_CARD && caller.line === 5 && caller.context.length > 0)
  && entryDraftFile.includes(THE_CALLER_FILE_TO_CONFIRM) && entryReader.includes(THE_CALLER_FILE_TO_CONFIRM)
  && entryEvidence.includes(`Caller in rider-web: \`${BIKE_CARD}:5\``),
  entryReader.split("\n").filter(line => /^\d+\. |Across applications: |To confirm/.test(line)).join(" | "));
let entrySarifOutput = "";
try { entrySarifOutput = execFileSync("node", [SARIF_CHECK, entryRun.rendered.result.reviewSarif], { encoding: "utf8" }).trim(); }
catch (error) { entrySarifOutput = `${error.stdout || ""}${error.stderr || ""}`.trim(); }
const entrySarif = JSON.parse(fs.readFileSync(entryRun.rendered.result.reviewSarif, "utf8"));
const entryResult = entrySarif.runs[0].results.find(result => result.ruleId === "S1") || { properties: {}, relatedLocations: [] };
check("a run with entry boundaries prints the Across applications line under the banner of both markdown reports, and the SARIF run records the counts and each caller and fill",
  entryReader.split("\n\n")[1] === THE_ACROSS_APPLICATIONS_LINE && entryEvidence.split("\n\n")[1] === THE_ACROSS_APPLICATIONS_LINE
  && !readerFile.includes("**Across applications**")
  && entrySarifOutput.startsWith("PASS")
  && JSON.stringify(entrySarif.runs[0].properties.entryBoundaries) === JSON.stringify(THE_ENTRY_BOUNDARY_COUNTS)
  && entryResult.properties.entry_boundary_of === "fleet-api" && JSON.stringify(entryResult.properties.called_by) === JSON.stringify(["rider-web"])
  && (entryResult.relatedLocations || []).some(place => place.message && place.message.text === "caller in rider-web")
  && (entryResult.relatedLocations || []).some(place => place.message && place.message.text === "fill in fleet-api"),
  `${entrySarifOutput.split("\n")[0]} · ${JSON.stringify(entrySarif.runs[0].properties)}`);
const entryRules = rulesInTheVerifyFilesOf(entryRun.runFolder, "judge-design-entry-boundary");
check("the entry boundary rules the verifier gets hold the entries of the raised check and leave out the entries that name only the other check",
  entryRules.startsWith("## Entry boundary rules")
  && entryRules.split("\n").some(line => line.startsWith("- Incomplete Mental Model: "))
  && !entryRules.split("\n").some(line => line.startsWith("- Exclude Illegal States: ")),
  `${entryRules.split("\n").filter(line => line.startsWith("- ")).length} entries reach the verifier`);

const boundaryRun = await review({ name: "boundary", codeUnderReview: THE_BOUNDARY_RUN.codeUnderReview, extraFindings: THE_BOUNDARY_RUN.extraFindings });
const boundaryOverridden = await review({ name: "boundary-over", codeUnderReview: THE_BOUNDARY_RUN.codeUnderReview, extraFindings: THE_BOUNDARY_RUN.extraFindings,
  judgeArgs: { models: { judge: "opus" }, effort: { judge: "high" } } });
const boundaryLabel = boundaryRun.judge.calls.find(label => label.startsWith("judge correctness-validate-at-the-boundary ")) || "";
const boundaryOptions = boundaryRun.judge.options[boundaryLabel] || { schema: { properties: { findings: { items: { required: [], properties: {} } } } } };
check("a boundary path reaches the boundary judge as 1 call on its own file with CP6 alone and no screen answers, starts beside the screen, runs at Sonnet and low effort by default with a schema that needs the entry in alsoAt, and the word judge moves it",
  boundaryRun.judge.prompts[boundaryLabel] === `${boundaryRun.runFolder}/code-under-review/U51-judge-correctness-validate-at-the-boundary.md\nChecks to answer: CP6 Validate at the Boundary`
  && boundaryRun.judge.calls.every(label => !label.startsWith("screen-presence"))
  && boundaryOptions.model === "sonnet" && boundaryOptions.effort === "low"
  && boundaryOptions.schema.properties.findings.items.required.includes("alsoAt")
  && JSON.stringify(boundaryOptions.schema.properties.findings.items.properties.check.enum) === JSON.stringify(["CP6"])
  && settingOf(boundaryOverridden, "correctness-validate-at-the-boundary", "model").join(",") === "opus"
  && settingOf(boundaryOverridden, "correctness-validate-at-the-boundary", "effort").join(",") === "high",
  `${boundaryLabel} ${boundaryOptions.model} ${boundaryOptions.effort} · calls ${boundaryRun.judge.calls.join(", ")}`);
const boundaryReader = fs.readFileSync(boundaryRun.rendered.result.review, "utf8");
const boundarySection = (boundaryReader.split("## Correctness · Prevention\n\n")[1] || "").split("\n## ")[0];
const boundaryDraftLines = JSON.parse(fs.readFileSync(path.join(boundaryRun.runFolder, "merge.json"), "utf8")).draftLines;
const boundaryRules = rulesInTheVerifyFilesOf(boundaryRun.runFolder, "judge-correctness-validate-at-the-boundary");
const boundarySarif = JSON.parse(fs.readFileSync(boundaryRun.rendered.result.reviewSarif, "utf8"));
check("a boundary finding lands on the inner method under Correctness · Prevention with the name Validate at the Boundary, names the entry it was read against, keeps CP6 in SARIF, and the verifier gets the boundary rules",
  /^\d+\. Method `settle` in `LoanLedger`\n   - Validate at the Boundary: /m.test(boundarySection)
  && boundarySection.includes("`LoanController#repay`")
  && boundarySarif.runs[0].results.some(result => result.ruleId === "CP6")
  && boundaryRules.startsWith("## Boundary rules")
  && boundaryRules.split("\n").filter(line => line.startsWith("- ")).every(line => line.startsWith("- Validate at the Boundary: "))
  && !rulesInTheVerifyFilesOf(run.runFolder, "judge-correctness-prevention").includes("Validate at the Boundary:"),
  boundarySection.split("\n").filter(line => /^\d+\. |^   - /.test(line)).join(" | "));
const BOUNDARY_BODY = bodyOfAgent("review-judge-correctness-validate-at-the-boundary");
check("the boundary body states the limits the script uses: the entries, the calls above, the lines of a method passed to, the sinks and the calls below",
  BOUNDARY_BODY.includes(`at most ${MAX_ENTRIES}, each at most ${MAX_CALLS_BELOW_AN_ENTRY} calls above it`)
  && BOUNDARY_BODY.includes(`the fence holds its first ${MAX_PASSED_TO_LINES} lines`)
  && BOUNDARY_BODY.includes(`lists up to ${MAX_SINKS} calls`)
  && BOUNDARY_BODY.includes(`within ${MAX_SINK_DEPTH} calls below`),
  `${MAX_ENTRIES} entries, ${MAX_CALLS_BELOW_AN_ENTRY} calls, ${MAX_PASSED_TO_LINES} lines, ${MAX_SINKS} sinks, ${MAX_SINK_DEPTH} calls below`);

const filteredFolder = `${SCRATCH}/run-filtered`;
fs.rmSync(filteredFolder, { recursive: true, force: true });
fs.cpSync(run.runFolder, filteredFolder, { recursive: true });
const filteredPrepared = JSON.parse(fs.readFileSync(path.join(filteredFolder, "prepare.json"), "utf8"));
fs.writeFileSync(path.join(filteredFolder, "prepare.json"), JSON.stringify({ ...filteredPrepared, filter: { judges: ["judge-correctness-prevention", "judge-simplicity-method"], paths: ["lending/src/main/java/com/example/lending"], scales: ["APPLICATION", "MODULE", "CLASS"] } }, null, 1));
fs.writeFileSync(path.join(filteredFolder, "cost-plan.json"), JSON.stringify({ filter: {}, upTo: { judgeCalls: 262 } }));
fs.writeFileSync(path.join(filteredFolder, "cost-plan-full.json"), JSON.stringify({ filter: null, passesThreshold: true, upTo: { judgeCalls: 1029 } }));
const filteredRendered = runCommand(reviewCommand("render", filteredFolder, "--verdicts", "verdicts.json"));
const countResultsAtScale = scale => sarif.runs[0].results.filter(result => result.properties.scale === scale).length;
const THE_LEFT_OUT_COUNTS = { METHOD: countResultsAtScale("METHOD"), VARIABLE: countResultsAtScale("VARIABLE") };
const THE_SCOPE_LINE = `**Scope** · filtered at the cost check · scales: application, module, class · left out: method ${THE_LEFT_OUT_COUNTS.METHOD}, variable ${THE_LEFT_OUT_COUNTS.VARIABLE} · judges: correctness-prevention, simplicity-method · paths: lending/src/main/java/com/example/lending · 1,029 judge calls planned, 262 in this run`;
const filteredReport = name => fs.readFileSync(path.join(filteredFolder, name), "utf8");
const filteredSarif = JSON.parse(filteredReport("review.sarif"));
let filteredSarifOutput = "";
try { filteredSarifOutput = execFileSync("node", [SARIF_CHECK, path.join(filteredFolder, "review.sarif")], { encoding: "utf8" }).trim(); }
catch (error) { filteredSarifOutput = `${error.stdout || ""}${error.stderr || ""}`.trim(); }
check("a filtered run prints its scope line under the banner of both markdown reports and records it in the SARIF run, and an unfiltered run prints none and records every judged scale",
  !!filteredRendered.result
  && filteredReport("review.md").split("\n\n")[1] === THE_SCOPE_LINE
  && filteredReport("review-evidence.md").split("\n\n")[1] === THE_SCOPE_LINE
  && filteredSarifOutput.startsWith("PASS")
  && filteredSarif.runs[0].properties.scope.judgeCallsPlanned === 1029
  && !readerFile.includes("**Scope**") && !evidenceFile.includes("**Scope**")
  && JSON.stringify(sarif.runs[0].properties) === JSON.stringify({ scope: { scales: ["APPLICATION", "MODULE", "CLASS", "METHOD", "VARIABLE"] } }),
  `${filteredReport("review.md").split("\n\n")[1]} · ${JSON.stringify(sarif.runs[0].properties)}`);
check("a run of the application, module and class scales leaves out every finding at method and variable scale and counts each one in the SARIF scope",
  THE_LEFT_OUT_COUNTS.METHOD > 0
  && filteredSarif.runs[0].results.every(result => !["METHOD", "VARIABLE"].includes(result.properties.scale))
  && filteredSarif.runs[0].results.length === sarif.runs[0].results.length - THE_LEFT_OUT_COUNTS.METHOD - THE_LEFT_OUT_COUNTS.VARIABLE
  && JSON.stringify(filteredSarif.runs[0].properties.scope.leftOut) === JSON.stringify(THE_LEFT_OUT_COUNTS),
  JSON.stringify(filteredSarif.runs[0].properties.scope.leftOut));

const correctnessSection = (/## Correctness · Detection\n[\s\S]*?(?=\n## )/.exec(readerFile) || ["missing"])[0];
const correctnessPart = heading => (new RegExp(`${heading}\\n\\n([\\s\\S]*?)(?=\\n### |$)`).exec(correctnessSection) || ["", ""])[1];
check("a test plan return renders its CD5 item under Production code, its CD7 item under Test code and the covered path the refuter did not refute under Already covered, all under Correctness · Detection",
  /^\d+\. Class `LoanLedger`\n   - Unit Test Needed: [^\n]*\n   - Branches: [^\n]*\n   - Input: /m.test(correctnessPart("### Production code"))
  && /^\d+\. Class `LoanLedgerTest`\n   - Partial Path Test: [^\n]*\n   - Path: enters at [^\n]*, stops at [^\n]*\n   - Unverified: /m.test(correctnessPart("### Test code"))
  && correctnessPart("### Already covered").trim() === "- `LoanController#lend` by `LoanControllerTest#shouldLendTheAmountToAMemberInGoodStanding`",
  correctnessSection.split("\n").filter(line => /^(### |\d+\. |- )/.test(line)).join(" | "));
const judgedWithNoFindingIn = evidence => (/## No finding, by a judge\n\n([\s\S]*?)\n\n## /.exec(evidence) || ["", ""])[1].split("\n");
const rejectedSectionOf = evidence => (/## Rejected\n\n([\s\S]*?)\n\n## /.exec(evidence) || ["", ""])[1];
check("a covered path the refuter refutes and the verifier rejects prints nowhere as covered and raises an Integration Test Needed finding on its entry with its outcome, the rejection's fact and the test plan's confidence, the evidence file names it under Rejected with its refutation and its fact, and its check counts as finished with a finding, 1 more in the banner than in the merge",
  !/LoanController#repay` by/.test(readerFile)
  && /^\d+\. Method `repay` in `LoanController`\n   - Integration Test Needed: [^\n]*Line 21 calls the ledger directly[^\n]*\n   - Path: enters at `LoanController#repay`, checks the repaid loan is settled\.\n(?:   - [^\n]*\n)*?   - Confidence: Moderate\./m.test(correctnessPart("### Production code"))
  && !/Covered paths:\n(?:[^\n]+\n)*?- [^\n]*LoanController#repay/.test(evidenceFile)
  && rejectedSectionOf(evidenceFile).includes(`Covered paths the verifier rejected, so each prints as an Integration Test Needed finding and nowhere as covered:\n- \`lending/src/main/java/com/example/lending/web/LoanController.java:40\`, \`LoanController#repay\` by \`lending/src/test/java/com/example/lending/LoanLedgerTest.java:21\`, \`LoanLedgerTest#shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded\`, checks the repaid loan is settled\n  Refutation: refuted · lending/src/test/java/com/example/lending/LoanLedgerTest.java:21 · ${THE_REFUTED_REASON}\n  Rejection reason: ${THE_COVERED_PATH_REJECTION_FACT}`)
  && sweepNumbersOf(run.rendered.result.banner).join("/") === sweepNumbersOf(evidenceFile.split("## Sweep")[1] || "").join("/")
  && sweepNumbersOf(run.rendered.result.banner)[1] === mergedOf(run.runFolder).sweep.withAFinding + 1
  && !judgedWithNoFindingIn(evidenceFile).includes("- lending: CD4") && judgedWithNoFindingIn(evidenceFile).includes("- lending: CD6"),
  `${sweepPartOf(run.rendered.result.banner)} · merge counted ${mergedOf(run.runFolder).sweep.withAFinding} with a finding · no finding by a judge on the plan: ${judgedWithNoFindingIn(evidenceFile).filter(line => line.startsWith("- lending:")).join(", ")} · ${correctnessPart("### Production code").split("\n").filter(line => /repay|Confidence/.test(line)).join(" | ")}`);
const theUnitTestNeeded = mergedOf(run.runFolder).groups.flatMap(group => group.possibleFindings).find(member => member.check === "CD5") || {};
check("a Unit Test Needed subject on the declaration line of an existing class is read back from the test plan slice as held",
  (theUnitTestNeeded.abstractionPlace || {}).line === 8 && (theUnitTestNeeded.linesNotInTheCode || []).length === 0
  && (theUnitTestNeeded.quotes || []).some(quoted => quoted.line === 8 && quoted.text === "public class LoanLedger implements Ledger {")
  && !(fs.readdirSync(run.runFolder).includes("review-abstractions.json") && fs.readFileSync(path.join(run.runFolder, "review-abstractions.json"), "utf8").includes("implements Ledger"))
  && !/Line not in the code at `lending\/src\/main\/java\/com\/example\/lending\/LoanLedger\.java:8`/.test(evidenceFile),
  `${theUnitTestNeeded.displayName} · ${(theUnitTestNeeded.quotes || []).map(quoted => `${quoted.line}: ${quoted.text}`).join(" / ")}`);
check("a test method's Test Behavior finding prints under Correctness · Detection apart from its Simplicity findings on the same method",
  /^\d+\. Method `shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded` in `LoanLedgerTest`\n   - Test Behavior: The assertion reads a flag/m.test(correctnessPart("### Test code"))
  && /^\d+\. Method `shouldMarkTheLoanOverdueWhenNoPaymentWasRecorded` in `LoanLedgerTest`\n   - Prediction Failure: /m.test(readerFile),
  correctnessPart("### Test code").split("\n").filter(line => /^\d+\. /.test(line)).join(" | "));
const verifierReturn = JSON.parse(fs.readFileSync(path.join(run.runFolder, "returns", "verdicts.json"), "utf8"));
const theNumbersLeftUnrefuted = mergedOf(run.runFolder).groups.flatMap(group => group.possibleFindings)
  .filter(possibleFinding => ["judge-correctness-test-plan", "judge-performance-io-paths"].includes(possibleFinding.judgeType)).map(possibleFinding => possibleFinding.number);
const theLastPossibleFindingNumber = Math.max(...mergedOf(run.runFolder).groups.flatMap(group => group.possibleFindings).map(possibleFinding => possibleFinding.number).filter(Number.isInteger));
const theCoveredPathNumbers = [theLastPossibleFindingNumber + 1, theLastPossibleFindingNumber + 2];
check("the merge lists every covered path in draft.md with a P id and a number after the possible findings, sends each to the refuter and, refuted, to the verifier under that number, and no test plan or I/O path possible finding reaches a refuter or the verifier",
  /^## Covered paths$/m.test(draftFile) && new RegExp(`^${theCoveredPathNumbers[0]}\\. \\[P1\\] \`LoanController#lend\` by \`LoanControllerTest#`, "m").test(draftFile) && new RegExp(`^${theCoveredPathNumbers[1]}\\. \\[P2\\] `, "m").test(draftFile)
  && run.merged.result.counts.coveredPaths === 2 && run.merged.result.counts.excludedFromRefutation === 3
  && theCoveredPathNumbers.every(number => verifyList.some(([itemNumber, numbers]) => itemNumber === number && numbers.join(",") === String(number)) && fs.existsSync(refuteFileOfNumber(number)))
  && fs.readFileSync(refuteFileOfNumber(theCoveredPathNumbers[0]), "utf8").startsWith(`Covered path: ${theCoveredPathNumbers[0]} · CD4 · LoanController#lend\nCheck: CD4 · Integration Test Needed\nEntry: lending/src/main/java/com/example/lending/web/LoanController.java:31 · LoanController#lend\nTest: `)
  && refutationOfNumber(theCoveredPathNumbers[0]).answer === "not refuted" && refutationOfNumber(theCoveredPathNumbers[1]).answer === "refuted"
  && run.verify.out.verdicts.some(verdict => verdict.possibleFinding === theCoveredPathNumbers[1] && verdict.decision === "reject")
  && !run.verify.out.verdicts.some(verdict => verdict.possibleFinding === theCoveredPathNumbers[0])
  && theNumbersLeftUnrefuted.length === 3
  && theNumbersLeftUnrefuted.every(number => !numbersOfTheList.includes(number) && !fs.existsSync(refuteFileOfNumber(number)))
  && verifierReturn.coveredVerdicts === undefined && verifierReturn.verifierVerdict === undefined
  && !/coveredVerdicts|pathId/.test(THE_VERIFY.source) && !bodyOfAgent("review-verifier").includes("`coveredVerdicts`"),
  `${run.merged.result.counts.excludedFromRefutation} excluded from refutation, ${run.merged.result.counts.coveredPaths} covered path(s)`);
check("the evidence file lists the kept covered path with the test line it rests on",
  /Covered paths:\n- `lending\/src\/main\/java\/com\/example\/lending\/web\/LoanController\.java:31`, `LoanController#lend` by [^\n]*\n  > lending\/src\/test\/java\/com\/example\/lending\/web\/LoanControllerTest\.java:30: mockMvc\.perform/.test(evidenceFile),
  (/Covered paths:\n[^\n]*\n[^\n]*/.exec(evidenceFile) || ["missing"])[0].replace(/\n/g, " | "));
check("a variable finding's established places reach the evidence file and the variable schema asks for them",
  evidenceFile.includes(`Established: ${THE_ESTABLISHED_CONVENTION}`)
  && /'judge-simplicity-variable': judgeSchemaOf\(findingOf\(\{ \.\.\.THE_PREDICTION, established: A_TEXT[^}]*\}/.test(THE_JUDGE.source)
  && bodyOfAgent("review-judge-simplicity-variable").includes("`established`"),
  (/Established:[^\n]*/.exec(evidenceFile) || ["missing"])[0]);
check("the variable schema asks for the field a finding is on, and the variable body names that field for an item of several fields",
  /'judge-simplicity-variable': judgeSchemaOf\(findingOf\(\{[^}]*field: A_TEXT[^}]*\}/.test(THE_JUDGE.source)
  && bodyOfAgent("review-judge-simplicity-variable").includes("`field` names the field of the finding where the item holds several fields"),
  "the variable schema or body does not name `field`");
const answersBesideTheFindingsOf = prefix => {
  const label = judgeCalls.find(held => held.startsWith(`${prefix} `));
  const schema = label ? optionsOf(label).schema : { properties: {}, required: [] };
  return { schema, fields: Object.keys(schema.properties).filter(field => field !== "findings") };
};
const variableAnswers = answersBesideTheFindingsOf("judge simplicity-variable");
const classAnswers = answersBesideTheFindingsOf("judge simplicity-class");
check("the variable judge and the class judge return their findings and no answer beside them that no script reads, and the workflow returns neither",
  variableAnswers.fields.length === 0 && classAnswers.fields.length === 0
  && !bodyOfAgent("review-judge-simplicity-variable").includes("`predictions`")
  && !bodyOfAgent("review-judge-simplicity-class").includes("Beside `findings`")
  && !("predictions" in run.judge.out) && !("members" in run.judge.out)
  && run.judge.out.findings.every(finding => !("predictions" in finding)),
  `variable ${variableAnswers.fields.join(",") || "none"}, class ${classAnswers.fields.join(",") || "none"}, workflow return ${Object.keys(run.judge.out).join(",")}`);

const { CHECK_WORDS: RULES } = await import(`${SKILL}/scripts/checks/CheckWords.mjs`);
const PREVENTION_DECISIONS = RULES.filter(rule => rule.id.startsWith("CP")).map(rule => rule.check);
const preventionRules = rulesInTheVerifyFilesOf(run.runFolder, "judge-correctness-prevention");
const preventionEntries = preventionRules.split("\n").filter(line => line.startsWith("- "));
const decisionOfEntry = line => PREVENTION_DECISIONS.find(decision => line.startsWith(`- ${decision}:`) || line.startsWith(`- ${decision},`)) || "";
check("the prevention rules the verifier gets hold only the entries of the raised decision and the entries that name no decision",
  preventionEntries.some(line => decisionOfEntry(line) === "Remove Hidden Dependencies")
  && preventionEntries.some(line => decisionOfEntry(line) === "")
  && preventionEntries.every(line => ["", "Remove Hidden Dependencies"].includes(decisionOfEntry(line)))
  && bodyOfAgent("review-judge-correctness-prevention").split("\n").some(line => decisionOfEntry(line) === "Fail Fast"),
  `${preventionEntries.length} entries: ${[...new Set(preventionEntries.map(line => decisionOfEntry(line) || "no decision"))].join(", ")}`);

const testsOnly = await review({ name: "tests-only", heldBack: ["U2", "U3", "U6", "U12", "U13"] });
check("a change whose code under review holds no check the screen gates and lists no end call spawns no screen agent and opens on the Judge phase",
  !testsOnly.judge.calls.some(label => label.startsWith("screen"))
  && testsOnly.judge.phases.join(",") === "Judge"
  && testsOnly.judge.notes.some(note => note.includes("no code under review holds a check the screen gates"))
  && testsOnly.judge.notes.some(note => note.includes("the script listed no end call, or the cache holds the I/O rules, so no I/O screen runs"))
  && testsOnly.judge.calls.includes("judge correctness-test-plan U10")
  && !!testsOnly.rendered.result,
  `${testsOnly.judge.calls.join(", ")} · phases ${testsOnly.judge.phases.join(", ")}`);

const { buildScreenBatches } = await import(`${SKILL}/scripts/review/prepare/agents/ScreenBatch.mjs`);
const DECISION_BODY = bodyOfAgent("review-judge-simplicity-decision");
const TEST_PLAN_BODY = bodyOfAgent("review-judge-correctness-test-plan");
const TEST_METHOD_BODY = bodyOfAgent("review-judge-correctness-simplicity-test-method");
const pagingWords = lines => `A page is ${lines} lines: Read with \`offset\` 1 and \`limit\` ${lines}, then \`offset\` ${lines + 1} and \`limit\` ${lines}`;
const STATED_CONSTANTS = [
  ["the page size in the decision body", DECISION_BODY.includes(pagingWords(LIST_PAGE_LINES))],
  ["the page size in the test plan body", TEST_PLAN_BODY.includes(pagingWords(LIST_PAGE_LINES)) && TEST_PLAN_BODY.includes(`in the same pages of ${LIST_PAGE_LINES} lines`)],
  ["the first page mix", TEST_PLAN_BODY.includes(`the best ${FIRST_PAGE_BEST} tests, then the best ${FIRST_PAGE_ENTRY_NAMED} of the tests left`)],
  ["the longest line of a minified file", [DECISION_BODY, TEST_PLAN_BODY].every(body => body.includes(`longest line is longer than ${MAX_MINIFIED_LINE} characters`))],
  ["the page size in the test method body", TEST_METHOD_BODY.includes(pagingWords(LIST_PAGE_LINES))],
  ["the page size in the verifier body", bodyOfAgent("review-verifier").includes(`a page is ${DRAFT_PAGE_LINES} lines, so Read with offset 1 and limit ${DRAFT_PAGE_LINES}, then offset ${DRAFT_PAGE_LINES + 1} and limit ${DRAFT_PAGE_LINES}`)],
  ["the lines below a reading line", TEST_METHOD_BODY.includes(`the next ${READ_AT_LINES_BELOW} lines of the same file`)],
  ["the methods and lines of a called body", TEST_METHOD_BODY.includes(`up to ${MAX_CALLING_METHODS} methods of that class that the test method calls, at most ${MAX_CALLED_BODY_LINES} lines a method`) && TEST_METHOD_BODY.includes(`where they fit in the same ${MAX_CALLED_BODY_LINES} lines`)],
  ["the shared word stems", DECISION_BODY.includes(`at least ${MIN_SHARED_STEMS} word stems`)],
  ["the lines of a window", DECISION_BODY.includes(`whose ${WINDOW_LINES} lines have the same shape`)],
  ["the depth of a chain walk", bodyOfAgent("review-judge-design-over-extraction").includes(`${CHAIN_DEPTH} steps at most`)],
  ["the literal start of a rule", bodyOfAgent("review-screen-io").includes(`It starts with at least ${MIN_LITERAL_PREFIX} characters of that name before any \`*\` or \`?\``)],
];
check("every constant a body states is the constant the script uses",
  STATED_CONSTANTS.every(([, holds]) => holds),
  STATED_CONSTANTS.filter(([, holds]) => !holds).map(([name]) => name).join(", ")
    || `page ${LIST_PAGE_LINES} lines, draft page ${DRAFT_PAGE_LINES} lines, first page ${FIRST_PAGE_BEST} and ${FIRST_PAGE_ENTRY_NAMED}, minified past ${MAX_MINIFIED_LINE} characters, ${MIN_SHARED_STEMS} stems, ${WINDOW_LINES} lines a window, ${READ_AT_LINES_BELOW} lines below a reading line`);

const heldOf = (track, judgeType, given) => ({
  id: "U90", abstractionId: "A90", displayName: "LoanLedger", scale: "CLASS", track, judgeType, changeKind: "INTERNALS_CHANGED",
  path: LEDGER, isTest: false, boundaryRank: "DOMAIN_MODEL", checks: [], slice: sliceOf("ownLines", ["51: boolean overdue = payments.isEmpty();"]), ...given,
});
const PLAN_FILES = { repositoryRoot: "/repo", changedTestListFile: "/run/c.md", testListFile: "/run/t.md", testNameListFile: "/run/n.md" };
const A_WIDER_PLAN = {
  ...THE_TEST_PLAN,
  application: { ...THE_TEST_PLAN.application, key: "jvm", foundByBuildFile: false, boundaryGroup: 2, boundaryGroups: 3, modules: [THE_LENDING_MODULE, "lending/src/main/java/com/example/billing"] },
  stops: ["time limit: step 3, not searched: `Loan`", "names under 4 characters: `Fee`"],
  minifiedSkipped: 2,
  boundaries: [
    { ...THE_LEDGER_BOUNDARY, reach: { ...THE_LEDGER_BOUNDARY.reach, implementations: ["FastLedger"], topClasses: [] }, testMarks: [], methods: [] },
    { ...THE_LEDGER_BOUNDARY, mark: "B2", displayName: "RatePolicy", path: RATE, changedBranches: null, reach: { known: false, reason: "no declaration of `RatePolicy`" } },
  ],
  tests: [
    ...THE_TESTS_OF_THE_PLAN,
    { mark: "T2", path: "lending/src/test/java/com/example/lending/LoanFlowTest.java", kind: "ONLY_IN_THE_CHANGE", chain: [], changedInTheChange: true, exactFileName: false, sharedStems: 0, fileNameStems: 1, hops: null, methods: [], boundaries: [] },
    { mark: "W2", path: "lending/src/test/java/com/example/lending/LedgerTest.java", kind: "SUPERTYPE", chain: ["LedgerTest", "Ledger"], changedInTheChange: false, exactFileName: false, sharedStems: 1, fileNameStems: 0, hops: 1, methods: ["shouldBook"], boundaries: ["B1"] },
    { mark: "W3", path: "lending/src/test/java/com/example/lending/FastLedgerTest.java", kind: "IMPLEMENTATION", chain: ["FastLedgerTest", "FastLedger"], changedInTheChange: false, exactFileName: false, sharedStems: 1, fileNameStems: 0, hops: 1, methods: ["shouldBookFast"], boundaries: ["B1"] },
  ],
};
const A_PLAN_WITH_NO_TEST = { ...THE_TEST_PLAN, tests: [], boundaries: [{ ...THE_LEDGER_BOUNDARY, testMarks: [] }] };
const TEST_REACH_SOURCE = fs.readFileSync(`${SKILL}/scripts/review/prepare/abstractions/walks/testing/TestReachWalk.mjs`, "utf8");
const testPlanTexts = [
  formatTestPlanText(THE_TEST_PLAN, PLAN_FILES),
  formatTestPlanText(A_WIDER_PLAN, { ...PLAN_FILES, repositoryRoot: "" }),
  formatTestPlanText(A_PLAN_WITH_NO_TEST, PLAN_FILES),
  formatChangedTestListText(A_WIDER_PLAN), formatTestListText(A_WIDER_PLAN), formatTestNameListText(A_WIDER_PLAN),
  formatTestPlanText({ ...A_WIDER_PLAN, tests: A_WIDER_PLAN.tests.map(linked => ({ ...linked, methods: Array.from({ length: LIST_PAGE_LINES }, (_, at) => `shouldSettleLoan${at + 1}`) })) }, PLAN_FILES),
].join("\n");
const place = (line, moduleRoot) => ({ path: RATE, line, text: "return payments.isEmpty();", moduleRoot });
const PLACES = heldOf("DECISION", "judge-simplicity-decision", {
  homeModule: { root: "" }, searchScope: { family: "jvm", minifiedSkipped: 2 },
  sameDecisionAt: [
    { kind: "NAME_STEMS", key: "settle", places: [place(144, "")] },
    { kind: "LITERAL", key: "OVERDUE", places: [place(144, "")], stopped: true },
    { kind: "WINDOW", key: "settle", places: [place(150, THE_LENDING_MODULE)] },
    { kind: "LITERAL", key: "LATE", places: [place(160, "billing")] },
    { kind: "READ_IDENTIFIER", key: "overdueSince", places: [place(170, "billing")], stopped: true },
  ],
});
const decisionTexts = [
  formatCodeUnderReviewText(PLACES, { repositoryRoot: "/repo", placeListFile: "/run/p.md" }),
  formatCodeUnderReviewText({ ...PLACES, homeModule: { root: THE_LENDING_MODULE } }, { placeListFile: "/run/p.md" }),
  formatPlaceListText(PLACES), formatPlaceListText({ ...PLACES, homeModule: { root: THE_LENDING_MODULE } }),
  formatPlaceListText({ track: "DECISION", path: "depot/src/main/java/org/harbour/depot/PortFees.java", homeModule: { root: "" }, sameDecisionAt: [{ kind: "NAME_STEMS", key: "lateFee", places: [
    { path: "depot/src/main/java/org/harbour/depot/RatePolicy.java", line: 12, text: "return LATE_FEE;", moduleRoot: "" },
    { path: "courier/src/main/java/org/harbour/courier/RatePolicy.java", line: 14, text: "return LATE_FEE;", moduleRoot: "" },
  ] }] }, { applicationRoots: ["depot/pom.xml", "courier/pom.xml"] }),
].join("\n");
const A_TEST_METHOD = { track: "TEST_METHOD", scale: "METHOD", displayName: "LoanLedgerTest#shouldSettleTheLoan", path: LEDGER_TEST, isTest: true, facts: { interactionAssertion: true } };
const DECLARED = heldOf("TEST_METHOD", "judge-correctness-simplicity-test-method", { ...A_TEST_METHOD, namedDeclarations: { declarations: [{ name: "LATE_FEE", path: RATE, line: 12, text: "static final int LATE_FEE = 5;" }], stopped: true } });
const READ_AT = heldOf("TEST_METHOD", "judge-correctness-simplicity-test-method", { ...A_TEST_METHOD, namedDeclarations: { homeRoot: THE_LENDING_MODULE, stopped: false, declarations: [
  { name: "OVERDUE", kind: "VALUE", path: RATE, line: 14, text: "OVERDUE,", readAt: [
    { path: RATE, line: 40, text: "if (state == LoanState.OVERDUE) {", moduleRoot: THE_LENDING_MODULE, below: [{ line: 41, text: "return LATE_FEE;" }] },
    { path: RATE, line: 60, text: "case OVERDUE:", moduleRoot: "billing", below: [] },
    { path: RATE, line: 70, text: "case OVERDUE:", moduleRoot: "", below: [] },
  ] },
  { name: "SETTLED", kind: "VALUE", path: RATE, line: 15, text: "SETTLED,", readAt: [] },
] } });
const testMethodTexts = [
  formatCodeUnderReviewText(DECLARED, { repositoryRoot: "/repo" }),
  formatCodeUnderReviewText(DECLARED),
  formatCodeUnderReviewText({ ...DECLARED, namedDeclarations: { declarations: [], stopped: false } }),
  formatCodeUnderReviewText(READ_AT, { repositoryRoot: "/repo", readAtListFile: "/run/r.md" }),
  readAtListTextOf(READ_AT),
  formatCodeUnderReviewText({ ...DECLARED, checks: [{ id: "CD2" }], slice: { ...DECLARED.slice, sections: [...DECLARED.slice.sections, { section: "calledBodies", lines: [`${RATE}:12: static final int LATE_FEE = 5;`] }] } }),
].join("\n");
const frictionOf = (kind, line, text) => ({ kind, path: LEDGER_TEST, line, text });
const THE_FRICTION = [
  frictionOf("SETUP_GREW", 14, "when(rates.surchargeFor(any())).thenReturn(40);"),
  frictionOf("PARTIAL_SUBSTITUTE", 12, "LoanLedger ledger = spy(new LoanLedger(payments));"),
  frictionOf("SUBSTITUTE_RETURNS_SUBSTITUTE", 18, "when(members.find(MEMBER_ID).standing()).thenReturn(standing);"),
  frictionOf("PRIVATE_METHOD_REACHED", 30, "Method fee = LoanLedger.class.getDeclaredMethod(\"latePart\", Loan.class);"),
];
const methodTexts = formatCodeUnderReviewText(heldOf("SIMPLICITY", "judge-simplicity-method", { scale: "METHOD", displayName: "LoanLedger#settle", checks: [checkOf("S5", "Unnamed Part Failure")], testFriction: THE_FRICTION.filter(friction => ["PARTIAL_SUBSTITUTE", "SUBSTITUTE_RETURNS_SUBSTITUTE"].includes(friction.kind)),
  callArgumentFunctions: [{ line: 12, text: "loans.forEach(loan -> fees.computeIfAbsent(", depth: 1, outerLine: null }, { line: 14, text: "unused -> Fee.builder().waived(true).build()));", depth: 2, outerLine: 12 }] }));
const NESTED_USE = heldOf("SIMPLICITY", "judge-simplicity-class", { displayName: "Ledger.Entry", changeKind: "REFERENCE", facts: { nestedUsedBare: "Ledger" }, outsideDeclaration: { lines: [
  { path: RATE, line: 20, text: "record Entry(int amount)" },
  { path: RATE, line: 8, text: "public sealed interface Ledger {" },
] } });
const classTexts = [
  formatCodeUnderReviewText(NESTED_USE),
  formatCodeUnderReviewText({ ...NESTED_USE, outsideDeclaration: { lines: [] } }),
  formatCodeUnderReviewText(heldOf("SIMPLICITY", "judge-simplicity-class", { checks: [checkOf("S5", "Unnamed Part Failure")], testFriction: THE_FRICTION })),
  formatCodeUnderReviewText(heldOf("SIMPLICITY", "judge-simplicity-class", { kind: "FILE" })),
  formatCodeUnderReviewText(heldOf("SIMPLICITY", "judge-simplicity-class", { displayName: findDriver("ticketing/schema.graphqls").findTypeDisplayName("extend type Sailing {", "Sailing", "ticketing"), changeKind: "BOUNDARY_CHANGED" })),
].join("\n");
const commentText = formatCodeUnderReviewText(heldOf("COMMENT", "judge-simplicity-comment", { comments: [THE_WHAT_COMMENT] }));
const screenText = JSON.stringify(buildScreenBatches([
  heldOf("SIMPLICITY", "judge-simplicity-class", { checks: [{ id: "CP6", name: "Validate at the Boundary", fields: ["receivesExternalInput"] }] }),
  heldOf("DESIGN", "judge-design-leaked-details", { abstractionId: THE_CORE_OPERATION.abstractionId, relation: "core operation", checks: [{ id: "D3", name: "Leaked Details", fields: ["namesMechanism"] }] }),
  heldOf("DESIGN", "judge-design-leaked-details", { abstractionId: "in-out:shop/order/in/rest/OrderController.java:12", relation: "in or out operation", checks: [{ id: "D3", name: "Leaked Details", fields: ["decidesBusinessRule"] }] }),
]));
const FRICTION_LABELS = ["Test friction", "setup grew", "partial substitute", "substitute returns substitute", "private method reached"];
const A_METHOD_REACHING_IO = {
  id: "A3", displayName: "LoanLedger#chargeFees", name: "chargeFees", enclosingTypeName: "LoanLedger", scale: "METHOD", changeKind: "INTERNALS_CHANGED",
  path: LEDGER, lines: { from: 87, to: 89 }, isTest: false, boundaryRank: "DOMAIN_MODEL", visibility: "PUBLIC",
  measures: { stepCount: 1 },
  facts: { hiddenDependency: false, interactionAssertion: false, trivialHunk: false },
  sameDecisionAt: [], comments: [], testFriction: [], children: [],
  slice: sliceOf("ownLines", ["87: void chargeFees(List<Loan> loans) {", "88: for (Loan loan : loans) { fees.charge(loan); }", "89: }"]),
  ioReach: THE_IO_REACH,
};
const preparedWithAChain = new PrepareStep({ mode: "REPOSITORY", target: "/repo", abstractions: [A_METHOD_REACHING_IO] }, { ruleCache: new IoRuleCache(path.join(SCRATCH, "io-rules")) }).run();
const ioPathsHeld = preparedWithAChain.codeUnderReview.filter(held => held.judgeType === "judge-performance-io-paths");
const otherHeld = preparedWithAChain.codeUnderReview.filter(held => held.judgeType !== "judge-performance-io-paths");
const ioPathsText = formatIoPathsText(ioPathsHeld[0], { repositoryRoot: "/repo", changedLines: CHANGED_LINES });
const ioPathsPatchText = formatIoPathsText(ioPathsHeld[1]);
const UP_IO_REACH = { walk: "repository", down: [], up: THE_IO_REACH.down.map(held => ({ ...held, direction: "up" })) };
const ioPathsUpHeld = buildIoPaths([{ abstraction: { displayName: "LoanLedger#chargeFees", path: LEDGER, ioReach: UP_IO_REACH } }]).judgeCalls[0];
const ioPathsUpText = formatIoPathsText({ ...ioPathsUpHeld, id: "U14", displayName: ioPathsUpHeld.end.method }, { repositoryRoot: "/repo" });
const ioSummaryText = formatIoSummaryText(buildIoSummary(preparedWithAChain.io.ends, THE_DEPENDENCIES), { repositoryRoot: "/repo" });
const A_BARE_END = { id: "E9", path: "lending/fees.py", calls: [{ id: "E9.1", callee: "open", on: ["bare:python"], call: "open", line: 4, col: 4, text: "open(path)" }] };
const ioSummaryPatchText = formatIoSummaryText(buildIoSummary([...preparedWithAChain.io.ends, A_BARE_END], { files: [] }));
check("the I/O paths file of 1 end method lists its end calls, each entry with 1 line per loop and 1 example path, and no other judge gets a chain",
  ioPathsHeld.length === 2
  && ioPathsText === [
    ["### " + ioPathsHeld[0].id + " · end method `FeeBook#charge`", "Repository root: /repo"].join("\n"),
    [`End method: E1 · ${FEES}:30-35 · \`FeeBook#charge\``, "Reaching calls: 1 · Loops: 1 · End calls: 2"].join("\n"),
    ["End calls:", `- E1.1 · line 31 · \`feeStore.insert\` · code: ${FEE_STORE_TEXT}`, "- E1.2 · line 34 · `notices.format` · code: notices.format(loan.member());"].join("\n"),
    [
      "Reaching calls:",
      `- ${LEDGER}:88 · \`LoanLedger#chargeFees\` · \`fees.charge\` · code: for (Loan loan : loans) { fees.charge(loan); }`,
      "  - Loops: 1",
      `    - down · ${LEDGER}:88 · loop \`for\` · first hop: line 88 \`fees.charge\` · depth: 1 · changed method \`LoanLedger#chargeFees\``,
      "  - Example path:",
      `    - ${LEDGER}:88 · loop \`for\` · code: for (Loan loan : loans) { fees.charge(loan); }`,
      `    - ${LEDGER}:88 · \`LoanLedger#chargeFees\` · \`fees.charge\` · code: for (Loan loan : loans) { fees.charge(loan); }`,
    ].join("\n"),
    ioPathsText.split("\n").filter(line => line.startsWith("Changed lines")).join(""),
  ].join("\n\n") + "\n"
  && ioPathsUpText.includes(`changed method \`LoanLedger#chargeFees\` · changed call: ${LEDGER}:88 \`fees.charge\``)
  && !ioPathsText.includes("Stops")
  && ioPathsHeld[0].checks.map(check => check.id).join(",") === "P1,P2"
  && otherHeld.length > 0 && otherHeld.every(held => !formatCodeUnderReviewText(selectSectionsReadByTheChecks(held), { repositoryRoot: "/repo" }).includes("I/O"))
  && otherHeld.filter(held => held.judgeType === "judge-performance-abstraction").every(held => !held.checks.some(check => check.id === "P1")),
  ioPathsText.split("\n").filter(line => /^(- |  - |    - )/.test(line)).join(" | "));
check("the prepare step hands the workflow the groups by type or module with the id of each group in the summary and the end calls of each end method, 1 I/O paths call per end method, and writes no batch of end calls",
  JSON.stringify(preparedWithAChain.io.groups) === JSON.stringify([[["com.example.storage.SqlStore", "lending/src/main/java/com/example/lending.FeeStore"], [["insert", ["E1.1"]]], "G2"], [["Math"], [["round", ["E2.1"]]], "G1"]])
  && JSON.stringify(preparedWithAChain.buildIoRuleScreenCall()) === JSON.stringify({ file: "io-summary.md", groups: 2, endCalls: 2 })
  && JSON.stringify(preparedWithAChain.listIoPathsJudgeCalls()) === JSON.stringify([
    { id: ioPathsHeld[0].id, endMethod: "E1", endCalls: ["E1.1", "E1.2"] },
    { id: ioPathsHeld[1].id, endMethod: "E2", endCalls: ["E2.1"] },
  ])
  && !("batches" in preparedWithAChain.io) && preparedWithAChain.ioScreenBatchesOf === undefined,
  JSON.stringify(preparedWithAChain.listIoPathsJudgeCalls()));
check("the summary groups the end calls by their type or module, with the callees and their counts, and lists the dependency lines of the dependency files",
  ioSummaryText.includes("I/O summary: 2 groups · End calls: 2 · left over: 1")
  && ioSummaryText.includes("Groups:\n- G1 · `Math` · jvm · end calls: 1\n  - `round` · 1\n- G2 · `com.example.storage.SqlStore` · jvm · end calls: 1\n  - also on: `lending/src/main/java/com/example/lending.FeeStore`\n  - `insert` · 1")
  && ioSummaryText.includes("Dependency files: 2\n- `lending/pom.xml` · lines: 80 · dependency lines: 2\n  - com.example:storage\n  - com.example:notices\n- `notices/pom.xml` · lines: 40 · dependency lines: 2 · repeated: 1\n  - com.example:mail")
  && !ioSummaryText.includes("Stops")
  && ioSummaryPatchText.includes("· `bare:python` · python · unresolved · end calls: 1\n  - `open` · 1"),
  ioSummaryText.replace(/\n/g, " | "));

const LIMIT_WORDS = /\bMAX_(?!DECLARATION_DISTANCE\b|BUFFER\b)|BUDGET|budgetMs|Stops|notScreened|stopOf/;
const UNLIMITED_IO_SCRIPTS = ["review/prepare/abstractions/walks/ExitBoundaryReachWalk.mjs", "code/extract/abstractions/application/generic/GenericApplicationFinder.mjs", "code/extract/abstractions/application/generic/dependencies/DependencyLines.mjs", "review/prepare/io/IoSummary.mjs", "review/prepare/io/IoPaths.mjs", "review/prepare/io/IoReachText.mjs", "review/render/sections/IoEndsSection.mjs"];
const limitedIoScripts = UNLIMITED_IO_SCRIPTS.filter(file => LIMIT_WORDS.test(fs.readFileSync(`${SKILL}/scripts/${file}`, "utf8")));
check("the I/O walk, the summary and the I/O paths files carry no limit and write no stop, and the bodies and reference.md name none",
  !limitedIoScripts.length
  && !bodyOfAgent("review-screen-io").includes("Stops")
  && !bodyOfAgent("review-judge-performance-io-paths").includes("Stops")
  && fs.readFileSync(`${SKILL}/reference.md`, "utf8").includes("A walk has no depth limit, no chain limit, no method limit and no time limit."),
  limitedIoScripts.join(", ") || "no limit in the I/O scripts");

const SCREEN_IO_BODY = bodyOfAgent("review-screen-io");
const SCREEN_IO_POLICIES = [
  ["every group, the bare groups too", SCREEN_IO_BODY.includes("Answer every group of the summary, the bare groups too. Skip no group")],
  ["a step on something already open is not io", SCREEN_IO_BODY.includes("**A step on something already open is `not_io`.** Something already open is a cursor, an iterator, an enumerator, a reader, a writer, a stream or a result set")],
  ["opening, connecting, sending and a whole read or write are io", SCREEN_IO_BODY.includes("**Opening, connecting, sending and a whole read or write are `io`.**")],
  ["no stream is io on its type alone", !SCREEN_IO_BODY.includes("**A stream is `io`.**")],
  ["a function the caller passed is not io", SCREEN_IO_BODY.includes("**A function the caller passed is `not_io`.**")],
  ["no type name of 1 language in the 3 answers", !/Predicate|Supplier|Consumer|Runnable|BiConsumer|InputStreamReader|PrintWriter|BufferedReader|InputStream|ResultSet|Iterator|Enumerator|TermsEnum|DocValues|Cursor/.test(SCREEN_IO_BODY)],
];
check("the I/O rule body answers every group of the summary, the bare groups too, and states the step answer, the open-or-whole answer and the passed-function answer with no type name of 1 language",
  SCREEN_IO_POLICIES.every(([, holds]) => holds),
  SCREEN_IO_POLICIES.filter(([, holds]) => !holds).map(([name]) => name).join(", ") || "all stated");

const ioPathsLabel = judgeCalls.find(label => label.startsWith("judge performance-io-paths ")) || "";
check("the I/O rule call starts at the very start beside the presence screen and the judges no screen gates, it is the only I/O screen call, and the I/O paths judge starts only after it answers",
  run.judge.calls.filter(label => label.startsWith("screen-io")).join(",") === "screen-io rules"
  && eventIndex(run, "start screen-io rules") < screenDoneAt(run)
  && judgeCalls.filter(isUngatedLabel).every(label => eventIndex(run, `start ${label}`) < eventIndex(run, "done screen-io rules"))
  && Boolean(ioPathsLabel) && eventIndex(run, `start ${ioPathsLabel}`) > eventIndex(run, "done screen-io rules"),
  run.judge.events.filter(event => event.includes("screen") || event.includes("io-paths")).join(" / "));
check("the I/O rule call names the summary file with its count of groups, the label the body quotes, and the prepare step writes no batch of end calls",
  run.judge.prompts["screen-io rules"] === `${run.runFolder}/io-summary.md\nI/O summary: 2 groups`
  && fs.existsSync(path.join(run.runFolder, "io-summary.md")) && !fs.existsSync(path.join(run.runFolder, "io-ends"))
  && bodyOfAgent("review-screen-io").includes("`I/O summary`")
  && !["`I/O screen batch`", "`End calls to answer`", "## The batch call"].some(label => bodyOfAgent("review-screen-io").includes(label)),
  (run.judge.prompts["screen-io rules"] || "missing").replace(/\n/g, " | "));
const ioPathsLabels = judgeCalls.filter(label => label.startsWith("judge performance-io-paths "));
check("the workflow runs 1 I/O paths call for each end method that holds an end call a rule marks io, names only its io end calls, and runs none for an end method the rules mark not io",
  ioPathsLabels.length === 1
  && run.judge.prompts[ioPathsLabel] === `${run.runFolder}/code-under-review/U12-judge-performance-io-paths.md\nChecks to answer: P1 Looped I/O, P2 Repeated Retrieval\nI/O ends: E1.1`
  && bodyOfAgent("review-judge-performance-io-paths").includes("`I/O ends:`")
  && !bodyOfAgent("review-judge-performance-io-paths").includes("`I/O end methods:`")
  && JSON.parse(fs.readFileSync(path.join(run.runFolder, "returns", "possible-findings.json"), "utf8")).notRun
    .filter(entry => entry.codeUnderReviewId === "U13").map(entry => `${entry.check} ${entry.reason}`).join(", ")
    === "P1 the I/O rules marked no end call of this end method io, P2 the I/O rules marked no end call of this end method io",
  ioPathsLabels.map(label => run.judge.prompts[label].replace(/\n/g, " | ")).join(" / "));
check("the judge workflow hands back the rules it was given this run and the unknown end methods under ioScreen, for the evidence file, the unknown file and the cache",
  JSON.stringify(run.judge.out.ioScreen) === JSON.stringify({ rules: IO_RULES, unknown: [] }),
  JSON.stringify(run.judge.out.ioScreen));
const ioRuleSchema = /const AN_IO_RULE = \{([\s\S]*?)\n\}/.exec(THE_JUDGE.source)?.[1] || "";
const ioRulesSchema = /const IO_RULES_SCHEMA = \{([\s\S]*?)\n\}/.exec(THE_JUDGE.source)?.[1] || "";
check("the I/O rule call answers through a schema of rules, each with on, callee and an answer of io or not_io, the fields its body names, no schema for a batch of end calls is left, and the I/O paths judge names a subject only where the merge cannot set it",
  /required: \['on', 'callee', 'answer'\]/.test(ioRuleSchema) && /enum: \[RULE_ANSWERS\.IO, RULE_ANSWERS\.NOT_IO\]/.test(ioRuleSchema)
  && /required: \['rules'\]/.test(ioRulesSchema)
  && !/IO_SCREEN_SCHEMA|End calls to answer|I\/O screen batch/.test(THE_JUDGE.source)
  && ["`rules`", "`on`", "`callee`", "`answer`", "`io`", "`not_io`"].every(label => bodyOfAgent("review-screen-io").includes(label))
  && !requiredOfTheSchemaOf("judge performance-io-paths").includes("abstractionPlace") && requiredOfTheSchemaOf("judge performance-io-paths").includes("alternative")
  && bodyOfAgent("review-judge-performance-io-paths").includes("`abstractionPlace`"),
  ioRuleSchema.replace(/\s+/g, " ").slice(0, 160));

const allNotIo = await review({ name: "all-not-io", ioRules: [{ on: "com.example.storage.*", callee: ["*"], answer: "not_io" }, IO_RULES[1]] });
const allNotIoRows = JSON.parse(fs.readFileSync(path.join(allNotIo.runFolder, "returns", "possible-findings.json"), "utf8"));
const allNotIoEvidence = fs.readFileSync(allNotIo.rendered.result.reviewEvidence, "utf8");
const allNotIoUnknownFile = path.join(allNotIo.runFolder, "io-unknown.md");
const allNotIoUnknown = fs.existsSync(allNotIoUnknownFile) ? fs.readFileSync(allNotIoUnknownFile, "utf8") : "";
check("no I/O paths call runs where no end method is io, its checks count as closed by the screen with the reason, and the end method with an end call no rule answers is written to the unknown file and counted in the evidence file",
  !allNotIo.judge.calls.some(label => label.startsWith("judge performance-io-paths "))
  && ["P1", "P2"].every(check => allNotIoRows.notRun.some(entry => entry.codeUnderReviewId === "U12" && entry.check === check && entry.field === "callsOutsideProcess"))
  && JSON.stringify(allNotIo.judge.out.ioScreen.unknown) === JSON.stringify([{ endMethod: "E1", endCalls: ["E1.2"] }])
  && allNotIoEvidence.includes("- FeeBook#charge, P1: no rule answered an end call of this end method and no end call of it is io, so it is listed as unknown")
  && allNotIoEvidence.includes("- Rounding#round, P1: the I/O rules marked no end call of this end method io")
  && allNotIoEvidence.includes(`Unknown end methods: 1, written to \`${allNotIoUnknownFile}\``)
  && allNotIoUnknown === formatIoUnknownText([{ ioPaths: THE_IO_PATHS_CALL, calls: [THE_IO_PATHS_CALL.calls[1]] }])
  && allNotIoUnknown.startsWith("I/O unknown end methods: 1 · End calls: 1\nMode: patch\n\n### E1 · end method `FeeBook#charge`"),
  allNotIoRows.notRun.filter(entry => entry.codeUnderReviewId === "U12").map(entry => `${entry.check} ${entry.reason}`).join(", "));
const completed = await review({ name: "completed-rules", ioRules: [IO_RULES[1]], ioCompletionRules: [IO_RULES[0]] });
const completedEvidence = fs.readFileSync(completed.rendered.result.reviewEvidence, "utf8");
check("where a group of the summary holds an end call no rule of the first rule call covers, 1 more rule call names the summary and those groups under the label the body quotes, and its rules join the first ones in the return, the I/O paths decision and the evidence file",
  completed.judge.calls.filter(label => label.startsWith("screen-io")).join(",") === "screen-io rules,screen-io completion"
  && completed.judge.prompts["screen-io completion"] === `${completed.runFolder}/io-summary.md\nI/O summary: 2 groups\nGroups to answer: G2`
  && eventIndex(completed, "start screen-io completion") > eventIndex(completed, "done screen-io rules")
  && completed.judge.options["screen-io completion"].agentType === "laminar:review-screen-io"
  && bodyOfAgent("review-screen-io").includes("`Groups to answer`")
  && JSON.stringify(completed.judge.out.ioScreen) === JSON.stringify({ rules: [IO_RULES[1], IO_RULES[0]], unknown: [] })
  && completed.judge.calls.some(label => label.startsWith("judge performance-io-paths ") && completed.judge.prompts[label].endsWith("\nI/O ends: E1.1"))
  && completedEvidence.includes("Rules: 2, written by the I/O screen in this run\n- R1 · on `Math` · callee `*` · not io · end calls: 1\n- R2 · on `com.example.storage.*` · callee `insert*`, `update*` · io · end calls: 1")
  && !run.judge.calls.includes("screen-io completion"),
  (completed.judge.prompts["screen-io completion"] || "no second rule call").replace(/\n/g, " | "));
const silentRules = await review({ name: "silent-rules", silentLabels: ["screen-io rules"] });
check("where the rule call returns nothing, no I/O paths judge runs, no batch of end calls is sent, and every end method is unknown",
  !silentRules.judge.calls.some(label => label.startsWith("judge performance-io-paths "))
  && silentRules.judge.calls.filter(label => label.startsWith("screen-io")).join(",") === "screen-io rules"
  && JSON.stringify(silentRules.judge.out.ioScreen) === JSON.stringify({ rules: [], unknown: [{ endMethod: "E1", endCalls: ["E1.1", "E1.2"] }, { endMethod: "E2", endCalls: ["E2.1"] }] })
  && silentRules.judge.notes.some(note => note.includes("the I/O rule screen call returned nothing")),
  JSON.stringify(silentRules.judge.out.ioScreen));
const withCachedRules = await review({ name: "cached-rules", ioCachedRules: IO_RULES });
const cachedRulesLabel = withCachedRules.judge.calls.find(label => label.startsWith("judge performance-io-paths ")) || "";
check("rules kept from an earlier run with the same dependency files answer with no rule call, and the workflow hands back no rule of its own",
  !withCachedRules.judge.calls.includes("screen-io rules")
  && Boolean(cachedRulesLabel) && withCachedRules.judge.prompts[cachedRulesLabel].endsWith("\nI/O ends: E1.1")
  && JSON.stringify(withCachedRules.judge.out.ioScreen.rules) === "[]"
  && fs.readFileSync(withCachedRules.rendered.result.reviewEvidence, "utf8").includes("Rules: 2, from the cache of an earlier run with the same dependency files"),
  withCachedRules.judge.calls.filter(label => label.startsWith("screen-io") || label.includes("io-paths")).join(", "));
const workflowRuleParts = /(function globMatches[\s\S]*?)\nfunction judgeCallsOf/.exec(THE_JUDGE.body)?.[1] || "";
const workflowRules = new Function("RULE_ANSWERS", "MIN_LITERAL_PREFIX", `${workflowRuleParts}\nreturn { usableRulesOf, ruleAnswersOfGroups }`)({ IO: "io", NOT_IO: "not_io" }, MIN_LITERAL_PREFIX);
const RULE_SAMPLE_RULES = [
  { on: "*", callee: ["query"], answer: "io" },
  { on: "?b.store", callee: ["*"], answer: "io" },
  { on: "org.example.store.*", callee: ["find*", "save"], answer: "io" },
  { on: "org.example.store.Cache", callee: ["find*"], answer: "not_io" },
  { on: "org.example.store.Cache", callee: ["get?"], answer: "not_io" },
  { on: "text", callee: ["*"], answer: "not_io" },
  { on: "lo", callee: ["debug", "info"], answer: "maybe" },
  { on: "bare:python", callee: ["len", "max"], answer: "not_io" },
  { on: "bare:python", callee: ["open"], answer: "io" },
];
const RULE_SAMPLE_ENDS = [{ id: "E1", calls: [
  { id: "E1.1", callee: "findAll", on: ["org.example.store.Repo"] },
  { id: "E1.2", callee: "findOne", on: ["org.example.store.Cache", "app.CacheView"] },
  { id: "E1.3", callee: "getX", on: ["org.example.store.Cache"] },
  { id: "E1.4", callee: "query", on: [] },
  { id: "E1.5", callee: "join", on: ["text"] },
  { id: "E1.6", callee: "update", on: ["org.example.store.Repo"] },
  { id: "E1.7", callee: "debug", on: ["log"] },
  { id: "E1.8", callee: "len", on: ["bare:python"] },
  { id: "E1.9", callee: "open", on: ["bare:python"] },
  { id: "E1.10", callee: "open", on: ["bare:golang"] },
] }];
const scriptRuleAnswers = [...collectRuleAnswers(parseRules(RULE_SAMPLE_RULES).rules, RULE_SAMPLE_ENDS)].map(([id, held]) => `${id} ${held.answer}`).sort().join(", ");
const workflowRuleAnswers = [...workflowRules.ruleAnswersOfGroups(workflowRules.usableRulesOf(RULE_SAMPLE_RULES), RULE_SAMPLE_ENDS[0].calls.map(call => [call.on, [[call.callee, [call.id]]]])).answered].map(([id, answer]) => `${id} ${answer}`).sort().join(", ");
check("the workflow applies the rules exactly as the script does: a glob on the type or module and on the callee, a bare group like any type or module, io over not_io, and never a rule that does not rest on a type or a module",
  scriptRuleAnswers === workflowRuleAnswers
  && scriptRuleAnswers === "E1.1 io, E1.2 io, E1.3 not_io, E1.5 not_io, E1.8 not_io, E1.9 io"
  && workflowRules.usableRulesOf(RULE_SAMPLE_RULES).length === 6,
  `script ${scriptRuleAnswers} / workflow ${workflowRuleAnswers}`);

const ioEndsSection = (evidenceFile.split("## I/O ends\n\n")[1] || "").split("\n## ")[0];
check("the evidence file names the rules the run used, the count of unknown end methods and every end call under the I/O ends heading with the rule that gave its answer, and no limit block and no unresolved leads heading is left",
  ioEndsSection.includes("Rules: 2, written by the I/O screen in this run\n- R1 · on `com.example.storage.*` · callee `insert*`, `update*` · io · end calls: 1\n- R2 · on `Math` · callee `*` · not io · end calls: 1")
  && ioEndsSection.includes(`- E1.1 · \`${FEES}:31\` · \`feeStore.insert\` in \`FeeBook#charge\` · io, by rule R1`)
  && ioEndsSection.includes(`- E1.2 · \`${FEES}:34\` · \`notices.format\` in \`FeeBook#charge\` · no rule answered it`)
  && ioEndsSection.includes("\n\nUnknown end methods: 0\n\n")
  && ioEndsSection.includes(`- E2.1 · \`${FEE_STORE}:11\` · \`Math.round\` in \`Rounding#round\` · not io, by rule R2`)
  && !ioEndsSection.includes("limit")
  && !evidenceFile.includes("Unresolved I/O leads"),
  ioEndsSection.split("\n").filter(line => line.startsWith("- E")).join(" | ") || "no I/O ends section");

const chainGroupText = formatDesignRelationText(THE_CHAIN_GROUP, { repositoryRoot: "/repo", changedLines: CHANGED_LINES });
const parameterTypeText = formatDesignRelationText(THE_PARAMETER_TYPE, { repositoryRoot: "/repo", changedLines: CHANGED_LINES });
const coreOperationText = [
  formatDesignRelationText(THE_CORE_OPERATION, { repositoryRoot: "/repo", changedLines: CHANGED_LINES }),
  formatDesignRelationText({ ...THE_CORE_OPERATION, ownOutput: [] }, { repositoryRoot: "/repo", changedLines: CHANGED_LINES }),
].join("\n");
const boundaryPathTexts = [THE_BOUNDARY_CALL, THE_BOUNDARY_ENTRY_CALL, { ...THE_BOUNDARY_CALL, entryMethods: [{ ...THE_BOUNDARY_CALL.entryMethods[0], shown: "signature and call lines", calls: [{ displayName: "LoanDesk#repay", path: LOAN_CONTROLLER, line: 41, text: "ledger.settle(ledger.loanOf(request.loanId()));" }] }] }]
  .map(held => formatBoundaryPathText(held, { repositoryRoot: "/repo", changedLines: CHANGED_LINES })).join("\n") + formatBoundaryPathText(THE_BOUNDARY_CALL, { changedLines: CHANGED_LINES });
const entryBoundaryTexts = [THE_ENTRY_BOUNDARY_CALL, THE_DOCK_CALL].map(held => formatEntryBoundaryText(held, { repositoryRoot: "/repo", changedLines: CHANGED_LINES })).join("\n");
const THE_CARRIER = {
  name: "LoanLedgerEntry", path: "lending/src/main/java/com/example/lending/LoanLedgerEntry.java", from: 3, to: 4,
  carried: [{ member: "branch", as: "branchCode", path: "lending/src/main/java/com/example/lending/web/LoanDesk.java", line: 21 }],
  readAfterCarrying: [],
  lines: numberedOf(3, ["public record LoanLedgerEntry(String member, int amountCents, String branchCode) {", "}"]),
  operations: [operationOf("LoanLedger#lend", 10, ["member", "amountCents"])],
};
const carriedParameterTypeText = formatDesignRelationText({ ...THE_PARAMETER_TYPE, carriers: [THE_CARRIER] }, { repositoryRoot: "/repo", changedLines: CHANGED_LINES });
const inOutOperationText = formatDesignRelationText({
  id: "U15", relation: "in or out operation", displayName: "OrderController#place", path: "shop/order/in/rest/OrderController.java", from: 12, to: 15,
  changeKind: "CREATED", side: "in", shape: "the hexagonal shape at shop/order: api and spi, in and out", decisionLines: [13],
  methodLines: numberedOf(12, ["public String place(Order order) {", "if (order.total() > 500) return \"needs approval\";", "return placing.place(order);", "}"]),
}, { repositoryRoot: "/repo", changedLines: CHANGED_LINES });
const REBUILT_VALUE = {
  id: "U16", relation: "rebuilt value", displayName: "FeeQuoteService#completeWithMissingTariffLines", path: "harbour/src/main/java/com/example/harbour/fees/FeeQuoteService.java", from: 18, to: 22,
  changeKind: "CREATED", parameterType: "FeeQuote",
  value: { name: "FeeQuote", path: "harbour/src/main/java/com/example/harbour/fees/FeeQuote.java", from: 5, to: 24, lines: numberedOf(5, ["public record FeeQuote(String port, Map<String, Line> lines) {"]) },
  callsOutside: [],
  methodLines: numberedOf(18, ["private static FeeQuote completeWithMissingTariffLines(FeeRequest request, FeeQuote pricedQuote) {", "return pricedQuote.toBuilder().lines(lines).build();", "}"]),
  callers: [{ displayName: "FeeQuoteService#quote", path: "harbour/src/main/java/com/example/harbour/fees/FeeQuoteService.java", line: 15, text: "return completeWithMissingTariffLines(request, tariffBook.price(request));" }],
  siblings: [{ displayName: "FeeQuoteService#addPortFee", path: "harbour/src/main/java/com/example/harbour/fees/FeeQuoteService.java", from: 24, to: 26, callsOutside: [{ callee: "portFees.feeCentsFor", line: 25 }],
    lines: numberedOf(24, ["private FeeQuote addPortFee(FeeQuote quote) {", "return quote.toBuilder().portFeeCents(portFees.feeCentsFor(quote.port())).build();", "}"]) }],
};
const rebuiltValueText = [REBUILT_VALUE, { ...REBUILT_VALUE, callers: [], siblings: [] }]
  .map(held => formatDesignRelationText(held, { repositoryRoot: "/repo", changedLines: CHANGED_LINES })).join("\n");
const BERTH_SERVICE = "harbour/src/main/java/com/example/harbour/berths/BerthWindowService.java";
const methodOfTheClass = (name, from, to, exposed, uses, group) => ({ displayName: `BerthWindowService#${name}`, name, from, to, exposed, reads: uses.reads || [], writes: [], takes: uses.takes || [], returns: uses.returns || [], callsTypes: uses.callsTypes || [], calls: uses.calls || [], calledBy: uses.calledBy || [], group });
const THE_MEMBER_GROUPS = {
  id: "U17", relation: "member groups", displayName: "BerthWindowService", name: "BerthWindowService", path: BERTH_SERVICE, from: 8, to: 60, changeKind: "CREATED",
  fields: [{ name: "executor", line: 10, text: "private final Executor executor;", typeText: "Executor" }, { name: "terminalPlanner", line: 11, text: "private final TerminalPlanner terminalPlanner;", typeText: "" }],
  methods: [
    methodOfTheClass("estimate", 14, 20, true, { takes: ["List<VesselCall>"], returns: ["List<BerthWindow>"], calls: ["startRequests", "askPlanner"] }, 0),
    methodOfTheClass("startRequests", 22, 30, false, { reads: ["executor"], calledBy: ["estimate"] }, 1),
    methodOfTheClass("askPlanner", 32, 40, false, { reads: ["terminalPlanner"], callsTypes: ["TerminalPlanner"], calledBy: ["estimate"] }, 2),
    methodOfTheClass("withoutPilotBoats", 42, 44, false, { returns: [] }, 0),
  ],
  sharedFields: [],
  memberGroups: [
    { number: 1, methods: ["startRequests"], fields: ["executor"], types: [], callsInto: [{ from: "estimate", callee: "startRequests", line: 16 }] },
    { number: 2, methods: ["askPlanner"], fields: ["terminalPlanner"], types: ["TerminalPlanner"], callsInto: [] },
  ],
  testFriction: [{ kind: "PRIVATE_METHOD_REACHED", path: "harbour/src/test/java/com/example/harbour/berths/BerthWindowServiceTest.java", line: 21, text: "service.startRequests(batches);" }],
  slice: { sections: [{ section: "ownLines", lines: ["8: public class BerthWindowService {", "10:     private final Executor executor;"] }] },
};
const memberGroupsText = formatDesignRelationText(THE_MEMBER_GROUPS, { repositoryRoot: "/repo", changedLines: CHANGED_LINES });
const HIRE_FOLDER = "marina/src/main/kotlin/com/example/marina/hire";
const variantTypeOf = (name, variantWord, changeKind, idName) => ({
  name, displayName: name, path: `${HIRE_FOLDER}/${name}.kt`, from: 3, to: 3, changeKind, variantWord,
  members: [{ name: idName, line: 3 }, { name: "startsAt", line: 3 }, { name: "hours", line: 3 }],
  lines: [{ line: 3, text: `data class ${name}(val ${idName}: String, val startsAt: String, val hours: Int)` }],
});
const THE_VARIANT_TYPES = {
  id: "U18", relation: "variant types", displayName: "PaddleboardHireRequest", name: "PaddleboardHireRequest", path: `${HIRE_FOLDER}/PaddleboardHireRequest.kt`, from: 3, to: 3, changeKind: "CREATED",
  namePattern: "*HireRequest",
  types: [variantTypeOf("PaddleboardHireRequest", "paddleboard", "CREATED", "paddleboardId"), variantTypeOf("KayakHireRequest", "kayak", "UNCHANGED", "kayakId"),
    { ...variantTypeOf("CanoeHireRequest", "canoe", "BOUNDARY_CHANGED", "canoeId"), members: [] }],
  namedTogether: [{ path: `${HIRE_FOLDER}/HireRequests.kt`, line: 3, text: "typealias HireRequests = Pair<KayakHireRequest, PaddleboardHireRequest>" }],
};
const variantTypesText = [THE_VARIANT_TYPES, { ...THE_VARIANT_TYPES, namedTogether: [] }]
  .map(held => formatDesignRelationText(held, { repositoryRoot: "/repo", changedLines: CHANGED_LINES })).join("\n");
const filesUnder = folder => (fs.existsSync(folder) ? fs.readdirSync(folder).map(name => fs.readFileSync(path.join(folder, name), "utf8")) : []);
const RUNS_WITH_A_REFUTE_STAGE = [run, entryRun, boundaryRun];
const writtenForTheRefuter = RUNS_WITH_A_REFUTE_STAGE.flatMap(held => filesUnder(path.join(held.runFolder, "refute"))).join("\n");
const writtenForTheVerifier = [
  ...RUNS_WITH_A_REFUTE_STAGE.flatMap(held => filesUnder(path.join(held.runFolder, "verify"))),
  ...RUNS_WITH_A_REFUTE_STAGE.flatMap(held => Object.entries(held.verify.prompts).filter(([label]) => label.startsWith("verify ")).map(([, prompt]) => prompt)),
].join("\n");
const labelsQuotedBy = agent => [...new Set([...bodyOfAgent(agent).matchAll(/`([^`]+)`/g)].map(found => found[1]).filter(span => /^[A-Z][A-Za-z ]*:$/.test(span) || span.startsWith("· ")))];
const LABELS_BY_AGENT = [
  ["review-judge-design-scoped-parameters", carriedParameterTypeText, ["Carried into", "Carried", "Read after carrying", "Operations of", "called by the operations above"]],
  ["review-judge-design-over-extraction", chainGroupText, ["chain group", "Repository root", "Methods", "Stops", "Method", "start",
    "callers outside the group", "Called at", "Called at: none", "Stop", "Changed lines"]],
  ["review-judge-design-scoped-parameters", parameterTypeText, ["parameter type", "Type", "Members", "Added by the change", "none",
    "Operations of", "Operation", "parameter", "reads", "passed on", "not followed", "no body", "Same members", "Filled together", "Place", "Changed lines"]],
  ["review-judge-design-leaked-details", coreOperationText, ["core operation", "Repository root", "Path", "Core", "imported by", "imports none of them",
    "no calls outside the process", "Operation", "implemented by", "Own output taken back", "Own output taken back: none", "Neighbors", "Neighbor", "Changed lines"]],
  ["review-judge-design-entry-boundary", entryBoundaryTexts, ["entry boundary", "Repository root", "Kind", "GraphQL field", "REST endpoint", "Application", "Fields", "Endpoints",
    "Entry boundary", "created", "boundary changed", "internals changed", "Same name on other types", "none", "Fill", "Fill: none found", "Served by", "Caller application",
    "query places", "call places", "read places", "Query", "Call", "Read", "decision", "Stopped", "query place limit", "call place limit", "read place limit", "Changed lines",
    "Condition call", "Declared above", "Declared in the file"]],
  ["review-judge-correctness-validate-at-the-boundary", boundaryPathTexts, ["Repository root", "Mode: patch", "Kind", "inner", "entry", "Entry methods", "Sinks", "Sinks: none", "Under review",
    "first", "Entry", "lines to the call", "signature and call lines", "Calls below the entry", "Calls below the entry: none", "Passed to", "called at line", "call", "on", "code", "Changed lines"]],
  ["review-judge-performance-io-paths", `${ioPathsText}\n${ioPathsPatchText}\n${ioPathsUpText}`, ["Repository root", "Mode: patch", "End method", "Reaching calls", "Loops", "End calls", "End calls:", "Reaching calls:",
    "line", "code", "down", "up", "loop", "first hop", "depth", "changed method", "changed call", "Example path", "Changed lines"]],
  ["review-screen-io", `${ioSummaryText}\n${ioSummaryPatchText}`, ["Repository root", "Mode: patch", "End calls",
    "I/O summary", "left over", "Groups:", "end calls", "also on", "Dependency files", "lines", "dependency lines", "repeated", "unresolved"]],
  ["review-judge-correctness-test-plan", `${testPlanTexts}\n${TEST_REACH_SOURCE}`, ["Application", "Application: none found", "Language family", "Boundary group", "modules",
    "Repository root", "Mode: patch", "Change file", "Change file: none", "Tests file", "Tests file: none", "Names file",
    "Stops", "Stops: none", "minified skipped", "time limit", "step", "not searched", "names under",
    "path", "Branches on changed lines", "lines", "Methods", "Walked up from", "Supertypes", "Implementations", "Top classes", "Top classes: none",
    "Tests", "Tests: none", "Tests: unknown", "Slice", "Tests in the change", "Reaching tests outside the change",
    "Names from the change file", "Names from the tests file", "names: none", "exact file name", "stems", "steps", "for",
    "by name", "by supertype", "by implementation", "by file name", "no chain"]],
  ["review-judge-simplicity-decision", decisionTexts, ["Place list", "Language family", "minified skipped", "Name stems of", "Literal", "Window of", "Identifier", "listed above",
    "Stopped: line limit", "same module", "no module found", "Repository root", "Mode: patch", "Module", "also"]],
  ["review-judge-correctness-simplicity-test-method", testMethodTexts, ["Declarations", "Declarations: none", "Stopped: limit", "Repository root", "Mode: patch",
    "Read at", "Read at: none", "Value", "Lines: none", "same module", "no module found", "interactionAssertion", "calledBodies"]],
  ["review-judge-simplicity-method", methodTexts, ["Test friction", "partial substitute", "substitute returns substitute", "Functions inside call arguments", "Functions inside a function", "depth", "inner", "outer"]],
  ["review-judge-simplicity-class", classTexts, ["Declaration:", "Declaration: none", "nestedUsedBare", "(extended)", "file", ...FRICTION_LABELS]],
  ["review-judge-simplicity-module", [`${SKILL}/scripts/review/prepare/abstractions/slices/CodeSlice.mjs`, `${SKILL}/scripts/review/prepare/formats/SliceFormat.mjs`].map(file => fs.readFileSync(file, "utf8")).join("\n"), ["Path from the source root", "moduleRoot", "root", "found as", "this folder", "the root", "inside the root", "root: none", "createdSubfolders", "subfolder: ", "fileList", "siblings", "file list: from the change only", "imported by:", "Stopped: limit", "childCount", "children", "files", "folders"]],
  ["review-judge-simplicity-module", [`${SKILL}/scripts/review/prepare/abstractions/slices/CodeSlice.mjs`, `${SKILL}/scripts/code/extract/abstractions/module/generic/shapes/ShapeFacts.mjs`, `${SKILL}/scripts/code/extract/abstractions/module/generic/shapes/ShapeFolderKinds.mjs`].map(file => fs.readFileSync(file, "utf8")).join("\n"), ["moduleShape", "this folder", "the shape root", "the app", "an api folder", "an spi folder", "the api and spi folders", "an in folder", "an out folder", "the in and out folders", "hidden behind the boundary", "outside the shape",
    "boundaryCrossings", "reaches", "hidden in", "published by", "exposedDomainTypes", "named in", "used by", "used by no other module",
    "appImportsInOut", "imports", "from the in folder", "from the out folder", "from in or out code", "spiImplementedInsideApp", "implemented by", "inside the app"]],
  ["review-judge-design-leaked-details", inOutOperationText, ["in or out operation", "Repository root", "Path", "Side", "Operation", "Decision lines", "in", "Changed lines"]],
  ["review-judge-design-leaked-details", rebuiltValueText, ["rebuilt value", "Repository root", "Path", "Value type", "Rebuilt by", "takes", "Calls outside the value", "Calls outside the value: none",
    "Called at", "Called at: none", "Siblings", "Sibling", "Changed lines"]],
  ["review-judge-simplicity-comment", commentText, ["Comments", "below", "size"]],
  ["review-judge-design-missing-boundary", memberGroupsText, ["member groups", "Repository root", "Path", "Class", "created", "Field", "line", "type", "not read", "Method", "exposed", "private",
    "reads", "writes", "takes", "returns", "calls types", "calls", "called by", "none", "member group", "member group none", "Shared by every method", "Member group", "methods", "fields", "types",
    "calls into", "at", "Test friction", "private method reached", "Slice", "---", "Changed lines"]],
  ["review-judge-design-type-per-variant", variantTypesText, ["variant types", "Repository root", "Path", "Name pattern", "Type", "created", "boundary changed", "unchanged",
    "variant word", "Members", "at", "none", "Named together", "Named together: none", "Changed lines"]],
  ["review-refuter", writtenForTheRefuter, labelsQuotedBy("review-refuter")],
  ["review-verifier", writtenForTheVerifier, labelsQuotedBy("review-verifier")],
  ["review-screen-presence", screenText, ["abstractionId", "changedLines", "slice", "coreOperation", "inOutOperation"].map(key => `"${key}":`)],
];
const unquotedKey = label => label.replace(/^"(.*)":$/, "$1");
const labelsAstray = LABELS_BY_AGENT.flatMap(([agent, written, labels]) => labels
  .filter(label => !bodyOfAgent(agent).includes(`\`${unquotedKey(label)}\``) || !written.includes(label))
  .map(label => `${agent} ${unquotedKey(label)}`));
check("every label a body quotes stands word for word in what the script writes for that agent",
  labelsAstray.length === 0,
  labelsAstray.join(", ") || `${LABELS_BY_AGENT.reduce((total, [, , labels]) => total + labels.length, 0)} label(s) over ${LABELS_BY_AGENT.length} agent(s)`);

const codeUnderReviewFilesOf = runFolder => fs.readdirSync(path.join(runFolder, "code-under-review"))
  .filter(name => /^U\d+-judge-[a-z-]+\.md$/.test(name) && !/-(places|tests|tests-in-change|test-names|read-at)\.md$/.test(name))
  .map(name => fs.readFileSync(path.join(runFolder, "code-under-review", name), "utf8"));
const CHANGED_LINE_LABELS = ["Changed lines", "Changed lines: none", "removed after"];
const everyCodeUnderReviewText = codeUnderReviewFilesOf(run.runFolder).join("\n");
const judgeBodiesWithoutTheLabels = THE_JUDGE_BODIES.filter(name => [...CHANGED_LINE_LABELS, "inChange"].some(label => !bodyOfAgent(name).includes(`\`${label}\``)));
check("every file of the code under review names the changed lines below the code, and every judge body explains each word of that label",
  codeUnderReviewFilesOf(run.runFolder).length === 14
  && codeUnderReviewFilesOf(run.runFolder).every(text => /\nChanged lines: [^\n]+\n$/.test(text))
  && CHANGED_LINE_LABELS.every(label => everyCodeUnderReviewText.includes(label))
  && everyCodeUnderReviewText.includes("Changed lines: 51-52 · removed after 50")
  && judgeBodiesWithoutTheLabels.length === 0,
  judgeBodiesWithoutTheLabels.join(", ") || (everyCodeUnderReviewText.match(/^Changed lines: [^\n]+/gm) || []).join(" | "));

const judgeSchemas = judgeCalls.map(label => optionsOf(label).schema);
const requiredOfAFinding = schema => schema.properties.findings.items.required || [];
const verifierVerdictSchema = run.verify.options[verifierLabels[0]].schema.properties.verdicts.items;
const refutationSchema = run.verify.options[refuterLabels[0]].schema;
const numbersWithAVerdict = run.verify.out.verdicts.map(verdict => verdict.possibleFinding);
check("every refuted possible finding gets exactly 1 verdict under its number and no other gets one, every listed possible finding gets 1 refutation, and both schemas ask for what the bodies say",
  numbersWithAVerdict.slice().sort((left, right) => left - right).join(",") === refutedNumbers.slice().sort((left, right) => left - right).join(",")
  && new Set(numbersWithAVerdict).size === numbersWithAVerdict.length
  && run.verify.out.refutations.map(refutation => refutation.possibleFinding).sort((left, right) => left - right).join(",") === numbersOfTheList.slice().sort((left, right) => left - right).join(",")
  && ["possibleFinding", "decision", "fact"].every(field => verifierVerdictSchema.required.includes(field))
  && verifierVerdictSchema.properties.possibleFinding.type === "integer"
  && JSON.stringify(verifierVerdictSchema.properties.decision.enum) === JSON.stringify(["keep", "lower", "combine", "reject"])
  && JSON.stringify(refutationSchema.required) === JSON.stringify(["answer", "line", "rule", "reason"])
  && JSON.stringify(refutationSchema.properties.answer.enum) === JSON.stringify(["refuted", "not refuted"])
  && ["`answer`", "`line`", "`rule`", "`reason`"].every(field => bodyOfAgent("review-refuter").includes(field))
  && ["`possibleFinding`", "`decision`", "`fact`", "`verdicts`"].every(field => bodyOfAgent("review-verifier").includes(field)),
  `${refutedNumbers.length} refuted of ${numbersOfTheList.length}, ${numbersWithAVerdict.length} verdict(s) on ${numbersWithAVerdict.join(", ")}`);
check("every judge may mark a finding in the change and never has to, because the merge marks it from the changed lines of its evidence, and the verifier may set the mark and never has to",
  judgeSchemas.length === 12 && judgeSchemas.every(schema => !requiredOfAFinding(schema).includes("inChange")
    && schema.properties.findings.items.properties.inChange.type === "boolean")
  && verifierVerdictSchema.properties.inChange.type === "boolean" && !verifierVerdictSchema.required.includes("inChange"),
  `${judgeSchemas.length} judge schema(s), verifier required ${verifierVerdictSchema.required.join(", ")}`);

const { listChecks, listTracks, TEST_PLAN_CHECKS: SCHEDULED_TEST_PLAN_CHECKS, IO_PATHS_CHECKS, CHAIN_GROUP_CHECKS, PARAMETER_RELATION_CHECKS, CORE_OPERATION_CHECKS, MEMBER_GROUP_CHECKS, VARIANT_TYPE_CHECKS, ENTRY_BOUNDARY_CHECKS, BOUNDARY_PATH_CHECKS } = await import(`${SKILL}/scripts/review/prepare/selection/TrackSelection.mjs`);
const { TRACKS } = await import(`${SKILL}/scripts/checks/CheckCatalog.mjs`);
const { INNER_ABSTRACTIONS_JUDGE_TYPE_BY_SCALE_MAP, readJudgeType } = await import(`${SKILL}/scripts/checks/JudgeType.mjs`);
const THE_UNNAMED_PART_FAILURE_ID = "S5";
const EVERY_SHAPE_OF_A_NODE = ["VARIABLE", "METHOD", "CLASS", "MODULE"].flatMap(scale => [false, true].flatMap(isTest => ["CREATED", "REFERENCE"].map(changeKind => ({
  scale, isTest, changeKind, path: LEDGER, measures: { nestingDepth: 99, phaseMarks: 99 }, facts: { hiddenDependency: true }, sameDecisionAt: [RATE], comments: [{ text: "why the fee rounds down" }],
}))));
const scheduledIdsByJudgeType = new Map([
  [readJudgeType({ track: TRACKS.TEST_PLAN }), new Set(SCHEDULED_TEST_PLAN_CHECKS.map(held => held.id))],
  [readJudgeType({ track: TRACKS.IO_PATHS }), new Set(IO_PATHS_CHECKS.map(held => held.id))],
  ...[CHAIN_GROUP_CHECKS, PARAMETER_RELATION_CHECKS, CORE_OPERATION_CHECKS, MEMBER_GROUP_CHECKS, VARIANT_TYPE_CHECKS].map(checks => [readJudgeType({ track: TRACKS.DESIGN, checks }), new Set(checks.map(held => held.id))]),
  [readJudgeType({ track: TRACKS.ENTRY_BOUNDARY }), new Set(ENTRY_BOUNDARY_CHECKS.map(held => held.id))],
  [readJudgeType({ track: TRACKS.BOUNDARY }), new Set(BOUNDARY_PATH_CHECKS.map(held => held.id))],
  ...Object.values(INNER_ABSTRACTIONS_JUDGE_TYPE_BY_SCALE_MAP).map(judgeType => [judgeType, new Set([THE_UNNAMED_PART_FAILURE_ID])]),
]);
for (const node of EVERY_SHAPE_OF_A_NODE) {
  for (const track of listTracks(node)) {
    const judgeType = readJudgeType({ track, scale: node.scale });
    if (!scheduledIdsByJudgeType.has(judgeType)) scheduledIdsByJudgeType.set(judgeType, new Set());
    for (const held of listChecks(node, track)) scheduledIdsByJudgeType.get(judgeType).add(held.id);
  }
}
const sortedIds = ids => [...ids].sort().join(",");
const workflowSchemas = new Function(`${THE_JUDGE.body.slice(0, THE_JUDGE.body.indexOf("const sized"))}\nreturn SCHEMA_BY_JUDGE_TYPE`)();
const checkEnumOf = schema => schema.properties.findings.items.properties.check.enum || [];
const checkEnumByJudgeType = new Map(Object.entries(workflowSchemas).map(([judgeType, schema]) => [judgeType, checkEnumOf(schema)]));
const judgeCallsAskingTheirTypesEnum = judgeCalls.every(label => sortedIds(checkEnumOf(optionsOf(label).schema)) === sortedIds(checkEnumByJudgeType.get(`judge-${label.split(" ")[1]}`) || []));
const checkEnumsOffSchedule = [...scheduledIdsByJudgeType].filter(([judgeType, ids]) => sortedIds(ids) !== sortedIds(checkEnumByJudgeType.get(judgeType) || []))
  .map(([judgeType, ids]) => `${judgeType}: schema ${sortedIds(checkEnumByJudgeType.get(judgeType) || []) || "none"}, schedule ${sortedIds(ids)}`);
check("every judge schema lets the check of a finding be only a bare id, and the ids of each judge type are the ids the schedule gives that type",
  scheduledIdsByJudgeType.size === 20 && checkEnumByJudgeType.size === 20 && checkEnumsOffSchedule.length === 0 && judgeCallsAskingTheirTypesEnum,
  checkEnumsOffSchedule.join(" | ") || [...checkEnumByJudgeType].map(([judgeType, ids]) => `${judgeType.replace("judge-", "")} ${ids.join(",")}`).join(" · "));

const JUDGE_TYPES_WHOSE_BODY_ASKS_A_QUESTION = ["judge-correctness-prevention", "judge-design-entry-boundary", "judge-simplicity-decision", "judge-simplicity-method"];
const judgeTypesOfferedAQuestion = Object.entries(workflowSchemas).filter(([, schema]) => (schema.properties.findings.items.properties.consider || {}).type === "string").map(([judgeType]) => judgeType).sort();
check("only the judge schemas whose body asks a question to the author let a finding carry the question to consider, and none requires it",
  judgeTypesOfferedAQuestion.join(",") === JUDGE_TYPES_WHOSE_BODY_ASKS_A_QUESTION.join(",") && Object.values(workflowSchemas).every(schema => !(schema.properties.findings.items.required || []).includes("consider")),
  judgeTypesOfferedAQuestion.join(", ") || "no judge schema offers it");

const simplicityProduction = (readerFile.split("## Simplicity\n\n### Production code\n\n")[1] || "").split("\n### ")[0];
const itemHeadsOf = text => text.split("\n").filter(line => /^\d+\. /.test(line));
const toConsiderSection = (readerFile.split("## To consider\n\n")[1] || "").split("\n## ")[0];
check("a finding in existing code prints under To consider after every finding, as a question with the mark on its first line only",
  itemHeadsOf(simplicityProduction).length === 3
  && itemHeadsOf(simplicityProduction).every(line => !line.includes("existing code"))
  && itemHeadsOf(toConsiderSection).join(" | ") === "11. Method `feeFor` in `LoanLedger` · existing code | 12. Method `settle` in `LoanLedger` · existing code"
  && /^12\. Method `settle` in `LoanLedger` · existing code\n   - Remove Hidden Dependencies: The change did not touch this code\. Should it change now, in a later change, or stay as it is\?\n   - Found: The settle method reads/m.test(readerFile)
  && readerFile.split("\n")[0].includes("11 kept (4 high, 7 moderate, 0 low), 2 to consider (2 in existing code)"),
  itemHeadsOf(toConsiderSection).join(" | "));
check("the judge's mark and the verifier's mark reach the reader's files, the evidence file and the SARIF baseline state",
  draftLines.items.every(item => typeof item.inChange === "boolean" && typeof item.changedLines === "string")
  && draftLines.items.filter(item => item.inChange === false).length === 1
  && /^\d+\. \[G\d+\] Method `settle` in `LoanLedger` · existing code$/m.test(draftFile)
  && commentEntry.includes("Cause: existing code, set by the verifier")
  && evidenceFile.includes("Cause: existing code\n") && evidenceFile.includes("Cause: in the change\n")
  && sarif.runs[0].results.filter(result => result.baselineState === "unchanged").length === 2
  && sarif.runs[0].results.filter(result => result.baselineState === "new").length === 11,
  draftLines.items.map(item => `${item.id} ${item.inChange}`).join(", "));

const ROSTERING_FOLDER = "crew-rostering/src/main/java/org/harbour/rostering";
const FARES = `${ROSTERING_FOLDER}/fares`;
const A_JOINED_FOLDER = {
  scale: "MODULE", displayName: ROSTERING_FOLDER, path: ROSTERING_FOLDER, changeKind: "BOUNDARY_CHANGED", boundaryRank: "MODULE_BOUNDARY",
  slice: { need: "THE_FILE_LISTS", bytes: 0, sections: [
    { section: "createdSubfolders", lines: [`subfolder: ${FARES}/`, `${FARES}/FareTable.java`] },
    { section: "fileList", lines: [FARES, `${ROSTERING_FOLDER}/shift`] },
  ] },
};
const createdFolderTextFor = (track, judgeType, checks) => formatCodeUnderReviewText(selectSectionsReadByTheChecks(heldOf(track, judgeType, { ...A_JOINED_FOLDER, checks })));
const moduleJudgeText = createdFolderTextFor("SIMPLICITY", "judge-simplicity-module", [checkOf("S2", "Prediction Failure"), checkOf("S5", "Unnamed Part Failure")]);
const preventionJudgeText = createdFolderTextFor("PREVENTION", "judge-correctness-prevention", [checkOf("CP5", "Remove Hidden Dependencies")]);
check("the folder a created folder joins reaches the module judge with the created entry, and the prevention judge of the same folder never gets that entry",
  moduleJudgeText.includes(`--- createdSubfolders\nsubfolder: ${FARES}/\n${FARES}/FareTable.java\n`)
  && !preventionJudgeText.includes("createdSubfolders") && preventionJudgeText.includes(`${ROSTERING_FOLDER}/shift`),
  moduleJudgeText.split("\n").filter(line => line.startsWith("--- ")).join(" "));

const INSTRUCTION_WORDS = /\bRead (it|with|the)\b|\byou\b|\bmust\b|\bpage by page\b|\bbecause\b|\bopen it\b/i;
const withoutFences = text => text.replace(/```[\s\S]*?```/g, "");
const writtenForAgents = [chainGroupText, parameterTypeText, coreOperationText, testPlanTexts, testMethodTexts, decisionTexts, methodTexts, classTexts, commentText, screenText, moduleJudgeText, ioPathsText, ioPathsPatchText, ioPathsUpText, ioSummaryText, ioSummaryPatchText,
  fs.readFileSync(path.join(run.runFolder, "io-summary.md"), "utf8"),
  allNotIoUnknown,
  ...fs.readdirSync(path.join(run.runFolder, "code-under-review")).map(name => fs.readFileSync(path.join(run.runFolder, "code-under-review", name), "utf8"))].map(withoutFences);
const instructed = writtenForAgents.flatMap(text => text.split("\n")).filter(line => INSTRUCTION_WORDS.test(line));
const testPlanFiles = fs.readdirSync(path.join(run.runFolder, "code-under-review")).filter(name => name.startsWith("U10-judge-correctness-test-plan"));
check("no file the script writes for an agent holds an instruction, outside the code it quotes, the test plan call and its tests file among them",
  instructed.length === 0 && testPlanFiles.length === 2,
  instructed.slice(0, 3).join(" | ") || `${writtenForAgents.length} text(s) read, test plan files ${testPlanFiles.join(", ")}`);

const THE_THRESHOLD_WORDS = `${THRESHOLD.judgeCalls} calls or ${(THRESHOLD.newTokens / 1_000_000).toFixed(1)}M new tokens`;
const THE_PLAN_ABOVE = { upTo: { judgeCalls: 600, newTokens: 3_000_000, dollars: 18.4, wallSeconds: 600 }, afterScreen: { judgeCalls: 500, newTokens: 2_500_000, dollars: 15.2 }, thresholdDollars: 12.27, passesThreshold: true, filter: null };
const SKILL_TEXT = fs.readFileSync(`${SKILL}/SKILL.md`, "utf8");
const COST_CHECK_TEXT = fs.readFileSync(`${SKILL}/cost-check.md`, "utf8");
const REFERENCE_TEXT = fs.readFileSync(`${SKILL}/reference.md`, "utf8");
const THE_COST_CHECK_PARTS = [
  ["the opening sentence", SKILL_TEXT, "**You run 5 fixed steps in order, with 1 cost check between step 1 and step 2, and decide nothing else.** At the cost check the user decides and you pass the answer on."],
  ["the heading between step 1 and step 2", SKILL_TEXT, "## Step 1, Prepare"],
  ["the threshold words the prepare line prints", SKILL_TEXT, `above the threshold of ${THE_THRESHOLD_WORDS}`],
  ["the pointer to the cost check file on yes", SKILL_TEXT, "Where it ends in `yes`, dispatch nothing yet: read `<skill>/cost-check.md`"],
  ["the question", COST_CHECK_TEXT, "ask the user with 1 `AskUserQuestion` call, header `Scope`, 1 question"],
  ["the 4 options", COST_CHECK_TEXT, "| `Run all` | `upTo` and `afterScreen` |"],
  ["the scales run option", COST_CHECK_TEXT, "| `Application, module and class only` | `upTo` and `afterScreen` of `scalesRun`;"],
  ["the scales run prepare", COST_CHECK_TEXT, 'node "<skill>/scripts/runReview.mjs" prepare --run "<run>" --scales application,module,class'],
  ["the filtered prepare", COST_CHECK_TEXT, 'node "<skill>/scripts/runReview.mjs" prepare --run "<run>" --judges "<judgeType,...>" --paths "<folder,...>"'],
  ["no second question", COST_CHECK_TEXT, "and do not ask again, even where its `costPlan` line still ends in `yes`."],
  ["the prepare row", REFERENCE_TEXT, "and `cost-plan.json`: the judge calls per judge type, per scale and per folder, their new tokens up to and after the screen, the cost of a run of the application, module and class scales only, and whether the plan is above the threshold |"],
];
const costCheckAt = SKILL_TEXT.indexOf("## The cost check, between step 1 and step 2");
check("SKILL.md holds the cost check between step 1 and step 2 with the threshold words the prepare line prints and the pointer to cost-check.md, which holds the question, the options and the filtered prepare, and reference.md holds the prepare row",
  costCheckAt > SKILL_TEXT.indexOf("## Step 1, Prepare") && costCheckAt < SKILL_TEXT.indexOf("## Step 2, Screen and Judge")
  && THE_COST_CHECK_PARTS.every(([, text, words]) => text.includes(words))
  && formatCostPlanLine(THE_PLAN_ABOVE).endsWith(`${THE_THRESHOLD_WORDS}: yes`),
  THE_COST_CHECK_PARTS.filter(([, text, words]) => !text.includes(words)).map(([name]) => name).join(", ") || "all present");
check("reference.md describes the I/O flow as built: the rule call, only io judged, the unknown file and 1 call per io end method, and no batch of end calls",
  ["`review-screen-io` reads that summary in 1 screen call and writes I/O rules",
    "An end method that holds an end call an I/O rule marks io goes to the judge.",
    "the merge writes it to `io-unknown.md` in the run folder",
    "`review-judge-performance-io-paths` then runs once for each end method that holds an io end call"].every(words => REFERENCE_TEXT.includes(words))
  && ![SKILL_TEXT, REFERENCE_TEXT].some(text => /io-ends|batch of the end calls|batch calls/.test(text)),
  "the I/O paragraph of reference.md");

const THE_SECOND_CHECK_ON_THE_FEE = {
  codeUnderReviewId: "U11", check: "S2",
  displayName: "LoanLedger#feeFor",
  prediction: "a stored fee is read", found: "the fee is worked out from the tariff and the late part",
  evidence: [namedLinesOf(LEDGER, 60, 62)],
  summary: "The name reads as a stored fee while the body works the fee out.",
  confidence: "high",
};
const THE_SAME_NAME_SEEN_FROM_THE_METHOD = {
  codeUnderReviewId: "U5", check: "S2",
  displayName: "LoanLedger#name",
  alsoAt: [{ file: LEDGER, line: 51, displayName: "overdue in LoanLedger#settle" }],
  prediction: "the loan is overdue", found: "whether the payment list is empty",
  evidence: [namedLinesOf(LEDGER, 51)],
  summary: "The overdue value the ledger names holds whether any payment was recorded.",
  confidence: "moderate",
  whatWouldConfirm: "whether the name method reads the overdue value",
};
const THE_REJECTED_FEE_NAME = "the tariff call on line 62 reads a stored rate, so the name predicts the body";
const resultsVerdictOf = (group, check) => String(group.displayName).includes(THE_EXISTING_CODE_ITEM) && check === "S2"
  ? { decision: "reject", fact: THE_REJECTED_FEE_NAME }
  : verdictFor(group, check);
const results = await review({
  name: "results",
  extraFindings: { "judge-simplicity-comment": [THE_SECOND_CHECK_ON_THE_FEE], "judge-simplicity-method": [THE_SAME_NAME_SEEN_FROM_THE_METHOD] },
  verdictOf: resultsVerdictOf,
  strayVerdicts: [{ possibleFinding: 999, decision: "reject", fact: "a number no item holds" }],
  verdictsBesideTheReturn: [{ itemId: "G1", check: "CD6", decision: "reject", fact: "no such check" }, { itemId: "G99", check: "S2", decision: "keep" }, { possibleFinding: 998, decision: "keep", fact: "a number no item holds" }],
});
const resultsMerged = mergedOf(results.runFolder);
const resultsReview = fs.readFileSync(path.join(results.runFolder, "review.md"), "utf8");
const resultsEvidence = fs.readFileSync(path.join(results.runFolder, "review-evidence.md"), "utf8");
const resultsSarif = JSON.parse(fs.readFileSync(path.join(results.runFolder, "review.sarif"), "utf8")).runs[0].results;
const resultsReader = JSON.parse(fs.readFileSync(path.join(results.runFolder, "returns", "verdicts.json"), "utf8"));
const theFeeItem = resultsMerged.groups.find(group => group.displayName === "LoanLedger#feeFor") || { possibleFindings: [] };
const sarifOf = (check, reference) => resultsSarif.filter(result => result.ruleId === check && result.locations[0].logicalLocations?.[0]?.fullyQualifiedName === reference);
check("an item of 2 checks on 1 construct keeps the check the verifier kept and drops the check it rejected, in review.md, in the evidence file and in SARIF",
  theFeeItem.possibleFindings.map(member => member.check).join(",") === "S2,S5"
  && resultsReader.verdicts.filter(verdict => theFeeItem.possibleFindings.some(possibleFinding => possibleFinding.number === verdict.possibleFinding))
    .map(verdict => `${checkOfTheNumber(results.runFolder, verdict.possibleFinding)} ${verdict.decision}`).join(",") === "S2 reject,S5 keep"
  && /^\d+\. Method `feeFor` in `LoanLedger` · existing code\n   - Unnamed Part Failure: [^\n]*\n   - Found: The comment names/m.test(resultsReview)
  && !resultsReview.includes("The name reads as a stored fee")
  && /## Rejected\n\n[^]*Method `feeFor` in `LoanLedger`\n   - Check: Prediction Failure\n   - Refutation: refuted · [^\n]+\n   - Rejection reason: The tariff call on line 62 reads a stored rate/.test(resultsEvidence)
  && sarifOf("S5", "LoanLedger#feeFor").length === 1 && sarifOf("S2", "LoanLedger#feeFor").length === 0,
  `${theFeeItem.id} ${theFeeItem.possibleFindings.map(member => member.check).join(",")} · SARIF on feeFor: ${resultsSarif.filter(result => result.locations[0].logicalLocations?.[0]?.fullyQualifiedName === "LoanLedger#feeFor").map(result => result.ruleId).join(",")}`);
const theOverdueItem = resultsMerged.groups.find(group => group.displayName === "overdue in LoanLedger#settle") || { possibleFindings: [] };
check("the same check raised in 2 places prints once, on the place that ranks first, with the other place in its Also in line, in review.md, in the evidence file and in SARIF",
  !resultsMerged.groups.some(group => group.displayName === "LoanLedger#name")
  && theOverdueItem.possibleFindings.map(member => member.possibleFindingId).join(",") === "U1|S2,U5|S2"
  && (theOverdueItem.possibleFindings[0].alsoAt || []).map(place => place.displayName).join(",") === "LoanLedger#name"
  && /^\d+\. Variable `overdue` in `LoanLedger#settle`\n   - Prediction Failure: The name states[^\n]*\n   - Direction: [^\n]*\n   - Also in `LoanLedger#name`\.$/m.test(resultsReview)
  && (resultsReview.match(/The overdue value the ledger names/g) || []).length === 0
  && resultsEvidence.includes("The overdue value the ledger names holds whether any payment was recorded")
  && sarifOf("S2", "overdue in LoanLedger#settle").length === 1 && sarifOf("S2", "overdue in LoanLedger#settle")[0].properties.also_abstraction === "LoanLedger#name",
  `${theOverdueItem.id} ${theOverdueItem.possibleFindings.map(member => member.possibleFindingId).join(",")} · also in ${(theOverdueItem.possibleFindings[0] || {}).alsoAt?.map(place => place.displayName).join(",")}`);
check("a verdict the verifier returns on a number it was not asked for is dropped by the workflow and logged, and a verdict in the verdicts file that names no possible finding, no item or a check its item does not hold is counted in the render result and listed in the evidence file",
  !resultsReader.verdicts.some(verdict => verdict.possibleFinding === 999)
  && results.verify.notes.some(note => note.includes("ruled on possible finding 999, which is not refuted in this item, so the verdict is dropped"))
  && resultsEvidence.includes("## Verdicts with no item\n\n- G1, CD6: the item holds no check with this id\n- G99, S2: no item has this id\n- 998: no possible finding has this number\n")
  && results.rendered.result.counts.unmatchedVerdicts === 3
  && /## Verdicts with no item\n\nEvery verdict names an item and a check it holds\./.test(fs.readFileSync(path.join(run.runFolder, "review-evidence.md"), "utf8"))
  && run.rendered.result.counts.unmatchedVerdicts === 0,
  `unmatched ${results.rendered.result.counts.unmatchedVerdicts} · ${(/## Verdicts with no item\n\n([^#]*)/.exec(resultsEvidence) || ["", "missing"])[1].trim().replace(/\n/g, " | ")}`);

const THE_COMBINED_SUMMARY = "The settle method reads the overdue state with no explicit check, so a missing payment list has no decided behavior.";
const THE_CAST_LINE_CHECKS = [checkOf("CP5", "Remove Hidden Dependencies"), checkOf("CP4", "Remove Edge Cases"), checkOf("CP7", "Fail Fast")];
const aMissingDecisionOn = (check, summary) => ({
  codeUnderReviewId: "U2", check, displayName: "LoanLedger#settle",
  decision: check === "CP4" ? "Remove Edge Cases" : "Fail Fast",
  evidence: [namedLinesOf(LEDGER, 51)],
  summary, confidence: "moderate",
  whatWouldConfirm: "whether a loan can reach settle with no payment list",
});
const combinedVerdictOf = (group, check) => {
  if (group.displayName !== "LoanLedger#settle" || !String(group.possibleFindings[0].track).includes("PREVENTION")) return verdictFor(group, check);
  if (check === "CP5") return { decision: "reject", fact: "line 51 reads the payments the loan itself holds, so nothing outside the signature changes them" };
  return { decision: "combine", checks: ["CP4", "CP7"], summary: THE_COMBINED_SUMMARY, confidence: "high" };
};
const combined = await review({
  name: "combined",
  codeUnderReview: CODE_UNDER_REVIEW.map(held => held.id === "U2" ? { ...held, checks: THE_CAST_LINE_CHECKS } : held),
  extraFindings: { "judge-correctness-prevention": [
    aMissingDecisionOn("CP4", "The settle method treats a missing payment list as no payment."),
    aMissingDecisionOn("CP7", "The settle method returns in silence when the payment list is missing."),
  ] },
  verdictOf: combinedVerdictOf,
});
const combinedReview = fs.readFileSync(combined.rendered.result.review, "utf8");
const combinedEvidence = fs.readFileSync(combined.rendered.result.reviewEvidence, "utf8");
const combinedSarif = JSON.parse(fs.readFileSync(combined.rendered.result.reviewSarif, "utf8")).runs[0].results;
const combinedSettle = combinedSarif.filter(result => result.locations[0].logicalLocations?.[0]?.fullyQualifiedName === "LoanLedger#settle" && ["CP4", "CP5", "CP7"].includes(result.ruleId));
let combinedSarifOutput = "";
try { combinedSarifOutput = execFileSync("node", [SARIF_CHECK, combined.rendered.result.reviewSarif], { encoding: "utf8" }).trim(); }
catch (error) { combinedSarifOutput = `FAIL ${error.stdout || ""}${error.stderr || ""}`.trim(); }
const combinedItem = (/^\d+\. Method `settle` in `LoanLedger`( · existing code)?\n   - Remove Edge Cases[^\n]*\n(?:   [^\n]*\n)*/m.exec(combinedReview) || ["missing"])[0];
check("the verifier combines 2 checks of 1 item that name 1 missing decision into 1 finding: 1 lead line joined by a slash and the fixed possible fix of each check in review.md, 1 entry in the evidence file and 1 SARIF result that names both rule ids and validates",
  combinedItem.includes(`   - Remove Edge Cases / Fail Fast: ${THE_COMBINED_SUMMARY}\n   - Directions:\n     - Remove Edge Cases: ${formatDirectionText("CP4")}\n     - Fail Fast: ${formatDirectionText("CP7")}\n`)
  && !combinedItem.includes("\n   - Fail Fast:") && !combinedItem.includes("\n   - Remove Edge Cases:")
  && !combinedReview.includes("returns in silence when the payment list is missing")
  && combinedEvidence.includes("Combined by the verifier: CP4 Remove Edge Cases / CP7 Fail Fast")
  && combinedEvidence.includes("The settle method returns in silence when the payment list is missing.")
  && combinedSettle.length === 1 && combinedSettle[0].ruleId === "CP4"
  && (combinedSettle[0].properties.rule_ids || []).join(",") === "CP4,CP7"
  && combinedSettle[0].message.text === `Remove Edge Cases / Fail Fast: ${THE_COMBINED_SUMMARY}`
  && combinedSarifOutput.startsWith("PASS"),
  `${combinedItem.split("\n").slice(0, 6).join(" | ")} · SARIF ${combinedSettle.map(result => `${result.ruleId} ${(result.properties.rule_ids || []).join("+")}`).join(", ")} · ${combinedSarifOutput.split("\n")[0]}`);
const CHECKS_WITH_NO_FIXED_DIRECTION = [];
const checksWithNoFixedDirection = Object.keys(CHECK_NAMES).filter(id => !(DIRECTION_BY_CHECK_MAP[id] || { passages: [] }).passages.length);
check("every check id of the catalog has a fixed direction in the map, or is listed as printing none, and no judge or verifier schema holds a field for a fix",
  checksWithNoFixedDirection.join(",") === CHECKS_WITH_NO_FIXED_DIRECTION.join(",")
  && judgeCalls.every(label => !Object.keys(optionsOf(label).schema.properties.findings?.items?.properties || {}).includes("direction"))
  && !/\bfix: \{/.test(THE_VERIFY.source) && !/\bdirection: A_TEXT/.test(THE_JUDGE.source),
  `${Object.keys(CHECK_NAMES).length - checksWithNoFixedDirection.length} of ${Object.keys(CHECK_NAMES).length} check(s) with a fixed direction; with none: ${checksWithNoFixedDirection.join(", ") || "none"}`);
check("a combine never raises above the judges' confidence: a combine verdict that says high on 2 moderate possible findings prints at moderate, in review.md and in SARIF",
  combinedItem.includes("   - Confidence: Moderate. To confirm: ")
  && combinedSettle.length === 1 && combinedSettle[0].properties.confidence === "moderate" && combinedSettle[0].rank < 0.9
  && combined.verify.out.verdicts.some(verdict => verdict.decision === "combine" && verdict.confidence === "high"),
  `${(/   - Confidence: [^\n]*/.exec(combinedItem) || ["no confidence line"])[0].trim()} · SARIF ${combinedSettle.map(result => `${result.properties.confidence} ${result.rank}`).join(", ")}`);
check("the verify workflow spawns review-refuter at medium for every refuter call and review-verifier for every verifier call, and takes the older word reader for the verifier's effort",
  refuterLabels.every(label => run.verify.options[label].agentType === "laminar:review-refuter")
  && verifierLabels.every(label => run.verify.options[label].agentType === "laminar:review-verifier")
  && /DEFAULT_MODELS = \{ refuter: 'sonnet', verifier: 'opus' \}/.test(THE_VERIFY.source) && /DEFAULT_EFFORT = \{ refuter: 'medium', verifier: 'medium' \}/.test(THE_VERIFY.source)
  && /ROLE_ALIASES = \{ reader: ROLES\.VERIFIER \}/.test(THE_VERIFY.source)
  && overridden.verify.calls.filter(label => label.startsWith("verify ")).every(label => overridden.verify.options[label].effort === "high"),
  [...new Set(run.verify.calls.map(label => run.verify.options[label].agentType))].join(", "));

const unverified = await review({ name: "unverified", silentLabels: ["refute 2 of item 2", "verify item 1"] });
const unverifiedReader = fs.readFileSync(unverified.rendered.result.review, "utf8");
const unverifiedEvidence = fs.readFileSync(unverified.rendered.result.reviewEvidence, "utf8");
const notVerifiedSection = (/## Not verified\n\n([\s\S]*?)\n\n## /.exec(unverifiedEvidence) || ["", "missing"])[1];
check("a possible finding no refuter attempt answered, and a refuted one no verifier attempt answered, are each tried 2 times, listed as not verified, and render as the judge wrote them, marked",
  unverified.verify.out.notVerified.some(entry => entry.possibleFinding === 2 && entry.stage === "refuter")
  && unverified.verify.out.notVerified.some(entry => entry.possibleFinding === 1 && entry.stage === "verifier")
  && unverified.verify.out.notVerified.length === 2
  && unverified.verify.calls.filter(label => label === "refute 2 of item 2").length === 2
  && unverified.verify.calls.filter(label => label === "verify item 1").length === 2
  && !unverified.verify.out.verdicts.some(verdict => verdict.possibleFinding === 1)
  && /^1\. Method `settle` in `LoanLedger`\n   - Incomplete Mental Model: [^\n]*\n(?:   - [^\n]*\n)*?   - Not verified: the second read did not finish, so this is as its judge wrote it\.\n/m.test(unverifiedReader)
  && !/^1\. Method `settle` in `LoanLedger`\n(?:   - [^\n]*\n)*?   - Confidence: /m.test(unverifiedReader)
  && /^\d+\. Variable `overdue` in `LoanLedger#settle`\n   - Prediction Failure: The name states that the loan is overdue while the value holds whether any payment was recorded\.\n   - Direction: [^\n]*\n   - Not verified: /m.test(unverifiedReader)
  && notVerifiedSection.includes("S1: the refuter refuted it and no verifier call answered, so it stands as its judge wrote it")
  && notVerifiedSection.includes("S2: no refuter call answered, so it stands as its judge wrote it")
  && unverified.rendered.result.banner.includes("2 not verified"),
  notVerifiedSection.split("\n").filter(line => line.startsWith("- ")).join(" | "));

const verifyWavesFolder = `${SCRATCH}/verify-waves`;
fs.rmSync(verifyWavesFolder, { recursive: true, force: true });
fs.cpSync(run.runFolder, verifyWavesFolder, { recursive: true });
const itemNumbersOfTheList = run.merged.result.verify.list.map(([itemNumber]) => itemNumber);
const middleItem = itemNumbersOfTheList[Math.floor(itemNumbersOfTheList.length / 2)];
const mergedInTwoVerifyWaves = { ...run.merged.result, runFolder: verifyWavesFolder, verify: { ...run.merged.result.verify, waves: [
  { number: 1, items: [[itemNumbersOfTheList[0], middleItem - 1]] },
  { number: 2, items: [[middleItem, itemNumbersOfTheList[itemNumbersOfTheList.length - 1]]] },
] } };
writeWorkflowReturnFile(path.join(verifyWavesFolder, "merge-return.workflow.js"), { name: "merge-return", description: "The merge return of 1 run" }, mergedInTwoVerifyWaves);
const verifyWithoutAWave = await evaluate(THE_VERIFY, { runFolder: verifyWavesFolder, merged: mergedInTwoVerifyWaves }, verifyAnswer(verifyWavesFolder), []);
const verifyWaves = [];
for (const wave of mergedInTwoVerifyWaves.verify.waves) {
  const verifiedWave = await evaluate(THE_VERIFY, { runFolder: verifyWavesFolder, wave: wave.number }, verifyAnswer(verifyWavesFolder), []);
  writeReturn(verifyWavesFolder, `verdicts-${wave.number}.json`, verifiedWave.out);
  verifyWaves.push(verifiedWave);
}
fs.rmSync(path.join(verifyWavesFolder, "returns", "verdicts.json"), { force: true });
const renderedInTwoWaves = runCommand(`node "${SKILL}/scripts/runReview.mjs" render --run "${verifyWavesFolder}" --verdicts "${verifyWavesFolder}/returns/verdicts-1.json,${verifyWavesFolder}/returns/verdicts-2.json"`);
const asTheMainRun = text => text.replaceAll(verifyWavesFolder, run.runFolder);
check("a verify planned in 2 waves stops a call that names no wave, runs each refuter and verifier call once across the waves, and renders the 2 verdicts files the same as 1",
  verifyWithoutAWave.calls.length === 0 && verifyWithoutAWave.out.stopped.includes("2 verify waves")
  && verifyWaves.map(verifiedWave => verifiedWave.out.wave).join(",") === "1,2"
  && verifyWaves.every(verifiedWave => verifiedWave.childWorkflows.join(",") === `${verifyWavesFolder}/merge-return.workflow.js`)
  && verifyWaves.flatMap(verifiedWave => verifiedWave.calls).sort().join("|") === run.verify.calls.slice().sort().join("|")
  && !!renderedInTwoWaves.result
  && asTheMainRun(fs.readFileSync(path.join(verifyWavesFolder, "review.md"), "utf8")) === readerFile
  && asTheMainRun(fs.readFileSync(path.join(verifyWavesFolder, "review-evidence.md"), "utf8")) === evidenceFile,
  verifyWaves.map(verifiedWave => `wave ${verifiedWave.out.wave}: ${verifiedWave.calls.length} call(s)`).join(" · ") + ` · ${(verifyWithoutAWave.out.stopped || "").slice(0, 60)}`);
check("SKILL.md calls the judge workflow and the verify workflow with the run folder alone or with the wave, and passes neither return object as an argument",
  SKILL_TEXT.includes('Workflow({ name: "laminar:laminar-review-judge", args: {\n  runFolder: "<run>"\n} })')
  && SKILL_TEXT.includes('Workflow({ name: "laminar:laminar-review-judge", args: {\n  runFolder: "<run>",\n  wave: <N>\n} })')
  && SKILL_TEXT.includes('Workflow({ name: "laminar:laminar-review-verify", args: {\n  runFolder: "<run>"\n} })')
  && SKILL_TEXT.includes('Workflow({ name: "laminar:laminar-review-verify", args: {\n  runFolder: "<run>",\n  wave: <N>\n} })')
  && SKILL_TEXT.includes("`<run>/prepare-return.workflow.js`") && SKILL_TEXT.includes("`<run>/merge-return.workflow.js`")
  && !/prepared:|merged:/.test(SKILL_TEXT),
  "the 4 Workflow calls of step 2 and step 4");
check("SKILL.md calls the verify workflow once per verify wave, and renders every verdicts file joined by commas",
  SKILL_TEXT.includes("<run>/returns/verdicts-<N>.json")
  && SKILL_TEXT.includes('--verdicts "<run>/returns/verdicts-1.json,<run>/returns/verdicts-2.json"')
  && SKILL_TEXT.includes('node "<skill>/scripts/runReview.mjs" render --run "<run>" --verdicts "<run>/returns/verdicts.json"'),
  "the verify waves of step 4 and step 5");

const writtenScreenBatchesOf = runFolder => fs.readdirSync(path.join(runFolder, "screen-batches"))
  .sort((left, right) => parseInt(left, 10) - parseInt(right, 10))
  .map(name => JSON.parse(fs.readFileSync(path.join(runFolder, "screen-batches", name), "utf8")));

async function reviewInWaves({ name, cap }) {
  const runFolder = `${SCRATCH}/${name}`;
  const written = writeRunFolder(runFolder, CODE_UNDER_REVIEW);
  const planned = buildJudgeWaves(CODE_UNDER_REVIEW, writtenScreenBatchesOf(runFolder), { ioRuleScreenCall: Boolean(written.ioRuleScreenCall), cap });
  const prepared = { ...written, waves: planned };
  writePrepareReturn(runFolder, prepared);
  const withoutAWave = await evaluate(THE_JUDGE, { runFolder, prepared }, judgeAnswer(), []);
  const judged = [];
  for (const wave of planned) {
    const judgedWave = await evaluate(THE_JUDGE, { runFolder, wave: wave.number }, judgeAnswer(), []);
    writeReturn(runFolder, `possible-findings-${wave.number}.json`, judgedWave.out);
    judged.push(judgedWave);
  }
  const possibleFindingsFiles = planned.map(wave => `${runFolder}/returns/possible-findings-${wave.number}.json`).join(",");
  const merged = runCommand(`node "${SKILL}/scripts/runReview.mjs" merge --run "${runFolder}" --findings "${possibleFindingsFiles}"`);
  return { runFolder, planned, withoutAWave, judged, merged };
}

const callsOfTheMainRun = run.judge.calls.length;
const inTwoWaves = await reviewInWaves({ name: "two-waves", cap: Math.ceil(callsOfTheMainRun / 2) + 2 });
const callsOfEveryWave = inTwoWaves.judged.flatMap(judgedWave => judgedWave.calls);
const sharedCallsOfEveryWave = callsOfEveryWave.filter(label => label.startsWith("screen"));
const mergedJson = folder => JSON.parse(fs.readFileSync(path.join(folder, "merge.json"), "utf8"));
const possibleFindingsOf = folder => mergedJson(folder).items.flatMap(item => item.checks.map(check => `${item.displayName} ${check}`)).sort().join("|");
check("a judge call given only the run folder and the wave loads the prepare return of its run folder for every wave",
  inTwoWaves.judged.every(judgedWave => judgedWave.childWorkflows.join(",") === `${inTwoWaves.runFolder}/prepare-return.workflow.js`),
  inTwoWaves.judged.map(judgedWave => `${judgedWave.childWorkflows.length} load(s)`).join(" · "));
check("a review planned in 2 waves runs each judge call once, each screen call and each I/O rule screen call once in the wave that needs it, keeps every wave under its planned agent calls, and stops a call that names no wave",
  inTwoWaves.planned.length === 2
  && inTwoWaves.withoutAWave.calls.length === 0 && inTwoWaves.withoutAWave.out.stopped.includes("2 waves")
  && callsOfEveryWave.slice().sort().join("|") === run.judge.calls.slice().sort().join("|")
  && new Set(sharedCallsOfEveryWave).size === sharedCallsOfEveryWave.length
  && inTwoWaves.judged.every((judgedWave, index) => judgedWave.calls.length <= inTwoWaves.planned[index].agentCalls && judgedWave.out.wave === inTwoWaves.planned[index].number)
  && inTwoWaves.planned.every(wave => wave.agentCalls <= Math.ceil(callsOfTheMainRun / 2) + 2),
  inTwoWaves.planned.map(wave => `wave ${wave.number}: ${wave.agentCalls} planned, ${inTwoWaves.judged[wave.number - 1].calls.length} made, ${wave.screenBatches.length} screen batch(es), I/O rules ${wave.ioRules}`).join(" · "));
check("the merge joins the possible findings files of 2 waves into the same draft as the possible findings file of 1 run",
  !!inTwoWaves.merged.result
  && JSON.stringify(inTwoWaves.merged.result.counts) === JSON.stringify(run.merged.result.counts)
  && possibleFindingsOf(inTwoWaves.runFolder) === possibleFindingsOf(run.runFolder)
  && JSON.stringify(mergedJson(inTwoWaves.runFolder).sweep) === JSON.stringify(mergedJson(run.runFolder).sweep),
  `${inTwoWaves.merged.output.trim().split("\n").pop().slice(0, 80)}`);
check("the judge workflow carries the prepare fingerprint of its prepare return into its result, in 1 run and in every wave",
  run.judge.out.prepareFingerprint === computePrepareFingerprint(CODE_UNDER_REVIEW)
  && inTwoWaves.judged.every(judgedWave => judgedWave.out.prepareFingerprint === computePrepareFingerprint(CODE_UNDER_REVIEW))
  && !/taken unchecked/.test(inTwoWaves.merged.output),
  `${run.judge.out.prepareFingerprint} · ${inTwoWaves.judged.map(judgedWave => judgedWave.out.prepareFingerprint).join(" · ")}`);
const inOneWave = await evaluate(THE_JUDGE, { runFolder: run.runFolder, prepared: { ...run.prepared, waves: buildJudgeWaves(CODE_UNDER_REVIEW, writtenScreenBatchesOf(run.runFolder), { ioRuleScreenCall: Boolean(run.prepared.ioRuleScreenCall) }) } }, judgeAnswer(), []);
check("a review planned in 1 wave makes the same agent calls with no wave argument as a review that plans no wave, and returns no wave number",
  inOneWave.calls.slice().sort().join("|") === run.judge.calls.slice().sort().join("|") && inOneWave.out.wave === undefined
  && MAX_AGENT_CALLS_PER_WAVE < 1000,
  `${inOneWave.calls.length} agent call(s), cap ${MAX_AGENT_CALLS_PER_WAVE}`);
check("SKILL.md calls the judge workflow once per wave with wave and writes each wave to its own possible findings file, which the merge reads joined by commas",
  SKILL_TEXT.includes("  wave: <N>\n} })") && SKILL_TEXT.includes("write its `.result` with the Write tool to its own file, `<run>/returns/possible-findings-<N>.json`")
  && SKILL_TEXT.includes('node "<skill>/scripts/runReview.mjs" merge --run "<run>" --findings "<run>/returns/possible-findings-1.json,<run>/returns/possible-findings-2.json"')
  && SKILL_TEXT.includes('node "<skill>/scripts/runReview.mjs" merge --run "<run>" --findings "<run>/returns/possible-findings.json"')
  && SKILL_TEXT.includes("`judge workflow waves`"));

const readRepositoryTextOrNull = relativePath => fs.existsSync(path.join(REPO, relativePath)) ? fs.readFileSync(path.join(REPO, relativePath), "utf8") : null;
const manifestVersions = readManifestVersions(MAINTAINER_CONFIG.scopes.manifests, readRepositoryTextOrNull);
const missingRequiredManifestPaths = listMissingRequiredManifestPaths(MAINTAINER_CONFIG.scopes.manifests, readRepositoryTextOrNull);
check("the Claude Code manifest, the laminar entry of marketplace.json and the Copilot manifest, where it exists, name the same version",
  Boolean(manifestVersions[0].version) && manifestVersions.every(manifestVersion => manifestVersion.version === manifestVersions[0].version)
  && missingRequiredManifestPaths.length === 0,
  [...manifestVersions.map(manifestVersion => `${manifestVersion.label} ${manifestVersion.version || "(none)"}`), ...missingRequiredManifestPaths.map(missingPath => `${missingPath} missing and required`)].join(", "));


const WRITER_WORKFLOW = partsOf(`${WORKFLOWS}/design-writers.js`);
const DESIGN_SKILL = `${REPO}/plugins/laminar/skills/design`;
const WRITER_BRIEF_TEXT = fs.readFileSync(`${DESIGN_SKILL}/references/writer.md`, "utf8");
const DESIGN_SKILL_TEXT = fs.readFileSync(`${DESIGN_SKILL}/SKILL.md`, "utf8");
const WRITER_LABEL_PREFIX = "writer group ";
const { STOP_REASONS: STOP_REASONS_OF_THE_MODEL } = await import(`${DESIGN_SKILL}/scripts/model/DesignModelForm.mjs`);
const groupNumberOfTheLabel = label => Number(label.slice(WRITER_LABEL_PREFIX.length));

const plannedGroupOf = (group, dependsOn) => ({ group, steps: [group], dependsOn });
const writerResultsFolder = `${SCRATCH}/writer-results`;
const PLANNED_MIGRATION = {
  design: `${writerResultsFolder}/design.md`,
  migration: `${writerResultsFolder}/migration.md`,
  repository: "/repo",
  openQuestions: ["one-transaction"],
  defects: 0,
  groups: [plannedGroupOf(1, []), plannedGroupOf(2, [1]), plannedGroupOf(3, []), plannedGroupOf(4, [2, 3])],
};
fs.mkdirSync(writerResultsFolder, { recursive: true });
writeWorkflowReturnFile(`${writerResultsFolder}/migration.workflow.js`, { name: "migration-return", description: "The migration groups of 1 design, for the writer workflow" }, PLANNED_MIGRATION);

const writerAnswer = stoppedGroups => (prompt, given) => {
  const group = groupNumberOfTheLabel(given.label);
  if ((stoppedGroups || []).includes(group)) {
    return { outcome: "stopped", files: [`src/Group${group}.java`], steps: [], build: { command: "mvn -q compile", result: "not run" }, tests: [], stop: { reason: "behavior-the-design-did-not-decide", at: `Group${group}#write`, says: "the order of 2 effects is not decided" } };
  }
  return { outcome: "finished", files: [`src/Group${group}.java`], commitMessage: `feat: write migration group ${group}`, steps: [group], filled: [], build: { command: "mvn -q compile", result: "passed" }, tests: [{ command: "mvn -q test", result: "passed" }] };
};

const eventAt = (events, event) => events.indexOf(event);
const startsAfterTheEndOf = (events, group, earlierGroup) => eventAt(events, `start ${WRITER_LABEL_PREFIX}${group}`) > eventAt(events, `done ${WRITER_LABEL_PREFIX}${earlierGroup}`);

const written = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder }, writerAnswer(), []);
check("the writer workflow names laminar-design-writers, declares its 3 phases, enters the phase Write, gives the phase Self-check per agent call and enters the phase Build only in the build mode after-the-last-group, reads no file, imports nothing and uses no clock",
  /name: 'laminar-design-writers'/.test(WRITER_WORKFLOW.meta) && phaseTitlesOf(WRITER_WORKFLOW).join(",") === "Write,Self-check,Build" && phasesUsedIn(WRITER_WORKFLOW) === 2
  && written.phases.join(",") === "Write"
  && !/\brequire\(|from ['"]node:|import\(/.test(WRITER_WORKFLOW.body) && !/Date\.now|Math\.random|new Date/.test(WRITER_WORKFLOW.body),
  WRITER_WORKFLOW.meta.split("\n")[1].trim());
check("the writer workflow given the results folder loads migration.workflow.js and starts 1 writer per migration group, each group after the earlier groups it touches and the others side by side",
  written.childWorkflows.join(",") === `${writerResultsFolder}/migration.workflow.js`
  && written.calls.slice().sort().join(",") === [1, 2, 3, 4].map(group => `${WRITER_LABEL_PREFIX}${group}`).join(",")
  && eventAt(written.events, `start ${WRITER_LABEL_PREFIX}3`) < eventAt(written.events, `done ${WRITER_LABEL_PREFIX}1`)
  && startsAfterTheEndOf(written.events, 2, 1) && startsAfterTheEndOf(written.events, 4, 2) && startsAfterTheEndOf(written.events, 4, 3)
  && written.out.groups.map(group => `${group.group}:${group.outcome}`).join(",") === "1:finished,2:finished,3:finished,4:finished"
  && written.out.groups.every(group => group.files.length === 1 && group.build.result === "passed" && group.tests.length === 1 && group.commitMessage),
  written.events.join(" · "));

const stoppedRun = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder }, writerAnswer([2]), []);
const groupOfTheRun = (run, number) => run.out.groups.find(group => group.group === number);
check("a stop in 1 migration group keeps every later group that touches it from starting, and the groups that touch no stopped group still run",
  stoppedRun.calls.length === 3 && !stoppedRun.calls.includes(`${WRITER_LABEL_PREFIX}4`)
  && groupOfTheRun(stoppedRun, 2).outcome === "stopped" && groupOfTheRun(stoppedRun, 2).stop.reason === "behavior-the-design-did-not-decide"
  && groupOfTheRun(stoppedRun, 4).outcome === "not started" && groupOfTheRun(stoppedRun, 4).waitedOn.join(",") === "2"
  && groupOfTheRun(stoppedRun, 3).outcome === "finished",
  stoppedRun.out.groups.map(group => `${group.group}:${group.outcome}`).join(", "));

const restarted = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder, groups: [2], leftFiles: { 2: ["src/Group2.java"] } }, writerAnswer(), []);
const silentWriter = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder }, writerAnswer(), [`${WRITER_LABEL_PREFIX}1`]);
const withDefects = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder, planned: { ...PLANNED_MIGRATION, defects: 1 } }, writerAnswer(), []);
const unknownGroup = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder, groups: [9] }, writerAnswer(), []);
check("the writer workflow restarts only the groups it is given with the files the writer before left, lists a group with no answer and the groups after it, and starts no writer on a migration with defects or on a group the migration does not plan",
  restarted.calls.join(",") === `${WRITER_LABEL_PREFIX}2` && restarted.prompts[`${WRITER_LABEL_PREFIX}2`].includes("Files left by the writer before: src/Group2.java")
  && groupOfTheRun(silentWriter, 1).outcome === "no answer" && groupOfTheRun(silentWriter, 2).outcome === "not started" && groupOfTheRun(silentWriter, 3).outcome === "finished"
  && withDefects.calls.length === 0 && withDefects.out.stopped.includes("1 defect(s)")
  && unknownGroup.calls.length === 0 && unknownGroup.out.stopped.includes("no group 9"),
  `restart ${restarted.calls.join(",")}, silent ${silentWriter.out.groups.map(group => group.outcome).join(",")}, defects ${withDefects.calls.length} call(s)`);

const stoppedWithoutAStop = (prompt, given) => ({ ...writerAnswer([groupNumberOfTheLabel(given.label)])(prompt, given), stop: undefined });
const plannedWithFirstClasses = { ...PLANNED_MIGRATION, groups: PLANNED_MIGRATION.groups.map(group => (group.group === 1 ? { ...group, firstClass: "Group1Desk" } : group)) };
const stopWithNoStopObject = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder, planned: plannedWithFirstClasses, groups: [1] }, stoppedWithoutAStop, []);
const noAnswerOfTheGroup = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder, planned: plannedWithFirstClasses, groups: [3] }, writerAnswer(), [`${WRITER_LABEL_PREFIX}3`]);
const writtenAlone = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder, groups: [4] }, writerAnswer(), []);
check("a stopped writer with no stop and a writer with no answer each return a stop, stopped-without-a-reason at the first class of the group or at the group, and a call with 1 group writes that group alone, so a caller can commit group by group",
  JSON.stringify(groupOfTheRun(stopWithNoStopObject, 1).stop) === JSON.stringify({ reason: "stopped-without-a-reason", at: "Group1Desk", says: "the writer stopped without a reason" })
  && groupOfTheRun(noAnswerOfTheGroup, 3).outcome === "no answer" && JSON.stringify(groupOfTheRun(noAnswerOfTheGroup, 3).stop) === JSON.stringify({ reason: "stopped-without-a-reason", at: "migration group 3", says: "the writer stopped without a reason" })
  && writtenAlone.calls.join(",") === `${WRITER_LABEL_PREFIX}4` && groupOfTheRun(writtenAlone, 4).outcome === "finished",
  `${JSON.stringify(groupOfTheRun(stopWithNoStopObject, 1).stop)} · ${JSON.stringify(groupOfTheRun(noAnswerOfTheGroup, 3).stop)} · ${writtenAlone.calls.join(",")}`);

const withModel = await evaluate(WRITER_WORKFLOW, { results: writerResultsFolder, model: "sonnet", effort: "high" }, writerAnswer(), []);
const WRITER_AGENT_FILE = agentFilesByName().get("design-writer");
const writerOptionsOf = run => run.calls.map(label => run.options[label]);
check("every writer agent starts as the agent type laminar:design-writer, whose file the manifest lists and pins model, effort and tools, and the call arguments may still set model and effort",
  [written, stoppedRun, restarted].every(run => writerOptionsOf(run).every(options => options.agentType === "laminar:design-writer"))
  && listedAgentNames.has("design-writer") && Boolean(WRITER_AGENT_FILE) && listedAgentFiles.includes(WRITER_AGENT_FILE)
  && /^model: \S+$/m.test(fs.readFileSync(WRITER_AGENT_FILE, "utf8")) && /^effort: \S+$/m.test(fs.readFileSync(WRITER_AGENT_FILE, "utf8"))
  && toolsOfAgent("design-writer").join(",") === "Read,Write,Edit,Bash,Grep,Glob,Skill"
  && toolsOfAgent("design-forecaster").join(",") === "Read,Grep,Glob,Bash"
  && toolsOfAgent("design-answer-check").join(",") === "Read,Grep,Glob,Write"
  && writerOptionsOf(withModel).every(options => options.agentType === "laminar:design-writer" && options.model === "sonnet" && options.effort === "high"),
  [...new Set([written, stoppedRun, restarted].flatMap(writerOptionsOf).map(options => options.agentType))].join(", "));

const writerLabels = [...WRITER_WORKFLOW.source.matchAll(/^  [A-Z_]+: '([^']+:)',$/gm)].map(found => found[1]);
const writerPrompt = written.prompts[`${WRITER_LABEL_PREFIX}1`];
const promptLabels = writerPrompt.split("\n").map(line => line.slice(0, line.indexOf(":") + 1));
check("every label of the writer prompt stands in writer.md and in the writer body, the prompt holds data lines only, the writer brief and the design SKILL.md name the writer workflow, and SKILL.md names the forecaster agent and the answer check agent",
  writerLabels.length === 11 && writerLabels.every(label => WRITER_BRIEF_TEXT.includes(`\`${label}`) && fs.readFileSync(WRITER_AGENT_FILE, "utf8").includes(`\`${label}`))
  && DESIGN_SKILL_TEXT.includes("`laminar:design-forecaster`") && DESIGN_SKILL_TEXT.includes("`laminar:design-answer-check`") && DESIGN_SKILL_TEXT.includes("`laminar:design-writer`")
  && promptLabels.every(label => writerLabels.includes(label))
  && writerPrompt.includes("Commit: by the session") && WRITER_BRIEF_TEXT.includes("`Commit: by the session`")
  && !writerPrompt.includes("Writer brief:") && writerPrompt.startsWith(`Design: ${writerResultsFolder}/design.md`) && writerPrompt.includes("Open questions: one-transaction")
  && WRITER_BRIEF_TEXT.includes("`laminar:laminar-design-writers`") && DESIGN_SKILL_TEXT.includes('name: "laminar:laminar-design-writers"'),
  `${writerLabels.length} label(s): ${promptLabels.join(" ")}`);

const SELF_CHECK_LABELS = ["Write:", "Content:", "Command:"];
const SELF_CHECK_AGENT_FILE = agentFilesByName().get("design-self-check");
const selfCheckResultsFolder = `${SCRATCH}/self-check-results`;
const selfCheckCostOf = judgeCalls => ({ judgeCalls, dollars: judgeCalls * 0.02 });
const SELF_CHECKED_MIGRATION = {
  ...PLANNED_MIGRATION,
  design: `${selfCheckResultsFolder}/design.md`,
  migration: `${selfCheckResultsFolder}/migration.md`,
  plan: 2,
  reviewScripts: "/plugin/skills/review/scripts",
  designScripts: "/plugin/skills/design/scripts",
  selfCheckJudges: ["simplicity-decision", "simplicity-method", "simplicity-variable", "correctness-simplicity-test-method"],
  groups: [plannedGroupOf(1, []), plannedGroupOf(2, [1]), plannedGroupOf(3, [])].map(group => ({ ...group, selfCheckCost: selfCheckCostOf(10 * group.group) })),
};
const selfCheckRunOf = group => `${selfCheckResultsFolder}/plans/2/self-check/group-${group}`;
const groupOfTheSelfCheckLabel = label => Number(label.split(" ").pop());

// keptOfGroup: the kept items per group; toConsiderOfGroup: the items to consider; refuterCallsOfGroup: the refuter calls of the merge; wavesOfGroup: the judge waves; aboveOfGroup: groups whose cost line passes the threshold; writtenOfGroup: the build and the tests a writer returns in place of a passed build and a passed test.
const selfCheckAnswer = ({ keptOfGroup = {}, toConsiderOfGroup = {}, refuterCallsOfGroup = {}, wavesOfGroup = {}, aboveOfGroup = [], stoppedWriters = [], writtenOfGroup = {}, decidedOfGroup = {}, changedSinceOfGroup = {}, answeredOfGroup = {} } = {}) => (prompt, given) => {
  if (given.label.startsWith(WRITER_LABEL_PREFIX)) return { ...writerAnswer(stoppedWriters)(prompt, given), ...writtenOfGroup[groupNumberOfTheLabel(given.label)] };
  const group = groupOfTheSelfCheckLabel(given.label);
  const run = selfCheckRunOf(group);
  if (given.label.startsWith("writer answers")) {
    const kept = keptOfGroup[group] || [];
    const answers = [
      ...kept.map((item, at) => (at === 0 ? { number: item.number, check: item.check, answer: "fixed", says: "named the step" } : { number: item.number, check: item.check, answer: "recorded", reason: "changes-the-model", says: "the rule needs 1 owner" })),
      ...(toConsiderOfGroup[group] || []).map(item => ({ number: item.number, check: item.check, answer: "fixed", says: "an item to consider the writer should not answer" })),
    ];
    return { outcome: "finished", files: [`src/Group${group}.java`, `src/Group${group}Test.java`], commitMessage: "", steps: [], filled: [], build: { command: "mvn -q compile", result: "passed" }, tests: [{ command: "mvn -q test", result: "passed" }], answers, ...answeredOfGroup[group] };
  }
  fs.mkdirSync(run, { recursive: true });
  if (given.label.startsWith("self-check prepare")) {
    const waves = Array.from({ length: wavesOfGroup[group] || 1 }, (unused, at) => ({ number: at + 1 }));
    writeWorkflowReturnFile(`${run}/prepare-return.workflow.js`, { name: "prepare-return", description: "The prepare return of 1 run" }, { runFolder: run, counts: { codeUnderReview: 4 }, waves: waves.length > 1 ? waves : [waves[0]], costPlan: `cost plan: judge calls 4 up to · above the threshold of 750 calls or 2.0M new tokens: ${aboveOfGroup.includes(group) ? "yes" : "no"} · filtered` });
    return { ran: true, result: "" };
  }
  if (given.label.startsWith("self-check merge")) {
    writeWorkflowReturnFile(`${run}/merge-return.workflow.js`, { name: "merge-return", description: "The merge return of 1 run" }, { runFolder: run, counts: { refuterCalls: refuterCallsOfGroup[group] || 0 }, verify: { waves: [{ number: 1 }] } });
    return { ran: true, result: "" };
  }
  return { ran: true, result: `RESULT ${JSON.stringify({ kept: keptOfGroup[group] || [], toConsider: toConsiderOfGroup[group] || [], ...(decidedOfGroup[group] ? { decided: decidedOfGroup[group] } : {}), ...(changedSinceOfGroup[group] ? { changedSince: changedSinceOfGroup[group] } : {}) })}` };
};

const answerTheReviewWorkflows = stoppedWorkflow => (name, given) => {
  if (name === stoppedWorkflow) return { findings: [], stopped: "the call did not run: a test stop" };
  if (name === "laminar:laminar-review-judge") return { ...(given.wave ? { wave: given.wave } : {}), findings: [{ id: "U1" }], covered: [], notRun: [], counts: { judgeCalls: 4 } };
  return { verdicts: [{ id: "P1" }], refutations: [], notVerified: [] };
};

const KEPT_OF_GROUP_2 = [{ number: 1, check: "S5", displayName: "Group2#write" }, { number: 2, check: "S1", displayName: "Group2#limit" }];
const TO_CONSIDER_OF_GROUP_2 = [{ number: 3, check: "S2", displayName: "Group2Test#fake" }];
const selfChecked = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION }, selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 }, toConsiderOfGroup: { 2: TO_CONSIDER_OF_GROUP_2 }, refuterCallsOfGroup: { 2: 3 } }), [], [], answerTheReviewWorkflows());
const selfCheckOf = (run, number) => groupOfTheRun(run, number).selfCheck;
const callsOfTheGroup = (run, prefix, number) => run.calls.filter(label => label === `${prefix} group ${number}`);
check("a finished group gets 1 self-check by the helper, the judge workflow with prepared and the verify workflow with merged only where the merge plans a refuter call, and a group that keeps 0 findings gets no answer call",
  [1, 2, 3].every(number => ["self-check prepare", "self-check merge", "self-check render"].every(prefix => callsOfTheGroup(selfChecked, prefix, number).length === 1))
  && selfChecked.namedWorkflowCalls.filter(call => call.name === "laminar:laminar-review-judge").length === 3
  && selfChecked.namedWorkflowCalls.every(call => call.name !== "laminar:laminar-review-judge" || (call.args.prepared && call.args.prepared.runFolder && call.args.wave === undefined))
  && selfChecked.namedWorkflowCalls.filter(call => call.name === "laminar:laminar-review-verify").map(call => call.args.merged.runFolder).join(",") === selfCheckRunOf(2)
  && selfChecked.childWorkflows.filter(child => child.endsWith("prepare-return.workflow.js")).length === 3
  && callsOfTheGroup(selfChecked, "writer answers", 1).length === 0 && callsOfTheGroup(selfChecked, "writer answers", 3).length === 0
  && selfCheckOf(selfChecked, 1).judgeCalls === 4 && selfCheckOf(selfChecked, 1).kept.length === 0 && selfCheckOf(selfChecked, 1).answered === true
  && selfChecked.out.groups.every(group => group.outcome === "finished"),
  selfChecked.events.filter(event => !event.startsWith("start")).join(" · "));

const answerPrompt = selfChecked.prompts["writer answers group 2"];
const prepareMessage = selfChecked.prompts["self-check prepare group 2"];
const mergeMessage = selfChecked.prompts["self-check merge group 2"];
check("a group that keeps findings gets exactly 1 answer call with the line Self-check: and the files of its first call, no second self-check, and its record counts fixed, recorded by reason and needsModelChange, while an item to consider stays out of the answers",
  callsOfTheGroup(selfChecked, "writer answers", 2).length === 1
  && answerPrompt.includes(`Self-check: ${selfCheckRunOf(2)}/review.md`) && answerPrompt.includes("Files left by the writer before: src/Group2.java")
  && selfChecked.options["writer answers group 2"].agentType === "laminar:design-writer" && selfChecked.options["writer answers group 2"].schema.required.includes("answers")
  && selfCheckOf(selfChecked, 2).fixed === 1 && JSON.stringify(selfCheckOf(selfChecked, 2).recorded) === JSON.stringify({ "changes-the-model": 1 })
  && selfCheckOf(selfChecked, 2).needsModelChange.map(answer => answer.number).join(",") === "2"
  && selfCheckOf(selfChecked, 2).answers.length === 2 && selfCheckOf(selfChecked, 2).toConsider.map(item => item.number).join(",") === "3"
  && groupOfTheRun(selfChecked, 2).files.join(",") === "src/Group2.java,src/Group2Test.java",
  JSON.stringify(selfCheckOf(selfChecked, 2)));

check("the helper message holds data lines only, Write:, Content: and Command:, with the extract of the group's files by --uncommitted and the prepare with the 4 judges, the merge of the returned possible findings, and the helper body quotes each label",
  [prepareMessage, mergeMessage].every(message => message.split("\n").every(line => SELF_CHECK_LABELS.some(label => line.startsWith(`${label} `))))
  && prepareMessage.includes(`extract --run "${selfCheckRunOf(2)}" --repo "/repo" --uncommitted "src/Group2.java"`)
  && prepareMessage.includes("prepare --run") && prepareMessage.includes("--judges simplicity-decision,simplicity-method,simplicity-variable,correctness-simplicity-test-method")
  && mergeMessage.startsWith(`Write: ${selfCheckRunOf(2)}/returns/possible-findings.json\nContent: {`) && mergeMessage.includes(`merge --run "${selfCheckRunOf(2)}" --findings "${selfCheckRunOf(2)}/returns/possible-findings.json"`)
  && selfChecked.prompts["self-check render group 1"].includes(`Write: ${selfCheckRunOf(1)}/returns/verdicts.json\nContent: {"verdicts":[],"refutations":[],"notVerified":[]}`)
  && selfChecked.prompts["self-check render group 1"].includes("/plugin/skills/design/scripts/selfCheckItems.mjs")
  && Boolean(SELF_CHECK_AGENT_FILE) && SELF_CHECK_LABELS.every(label => fs.readFileSync(SELF_CHECK_AGENT_FILE, "utf8").includes(`\`${label}\``))
  && listedAgentNames.has("design-self-check") && toolsOfAgent("design-self-check").join(",") === "Read,Write,Bash"
  && /^model: sonnet$/m.test(fs.readFileSync(SELF_CHECK_AGENT_FILE, "utf8")) && /^effort: low$/m.test(fs.readFileSync(SELF_CHECK_AGENT_FILE, "utf8"))
  && selfChecked.options["self-check prepare group 2"].agentType === "laminar:design-self-check",
  prepareMessage.split("\n").map(line => line.slice(0, 60)).join(" | "));

const DECIDED_REVIEW_OF_THE_PLAN = `${selfCheckResultsFolder}/plans/2/decided-review.json`;
const DECIDED_OF_GROUP_2 = [{ check: "S2", displayName: "Group2#place", reason: "question to the author" }];
const CHANGED_SINCE_OF_GROUP_2 = [{ check: "S5", displayName: "Group2#send", reason: "fix apart" }];
const selfCheckedWithDecisions = await evaluate(WRITER_WORKFLOW, { planned: { ...SELF_CHECKED_MIGRATION, decidedReview: DECIDED_REVIEW_OF_THE_PLAN }, groups: [2] }, selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 }, decidedOfGroup: { 2: DECIDED_OF_GROUP_2 }, changedSinceOfGroup: { 2: CHANGED_SINCE_OF_GROUP_2 } }), [], [], answerTheReviewWorkflows());

check("the self-check render passes --decided-review exactly where the migration file names decidedReview, and the selfCheck of the group carries the decided results apart from the kept ones",
  selfCheckedWithDecisions.prompts["self-check render group 2"].includes(`render --run "${selfCheckRunOf(2)}" --verdicts "${selfCheckRunOf(2)}/returns/verdicts.json" --decided-review "${DECIDED_REVIEW_OF_THE_PLAN}"`)
  && [1, 2, 3].every(number => !selfChecked.prompts[`self-check render group ${number}`].includes("--decided-review"))
  && JSON.stringify(selfCheckOf(selfCheckedWithDecisions, 2).decided) === JSON.stringify(DECIDED_OF_GROUP_2)
  && selfCheckOf(selfCheckedWithDecisions, 2).kept.length === 2
  && !("decided" in selfCheckOf(selfChecked, 2)),
  JSON.stringify(selfCheckOf(selfCheckedWithDecisions, 2).decided));

check("the selfCheck of the group carries the results decided but changed since apart from the kept and the decided ones, and the writer is asked about none of them",
  JSON.stringify(selfCheckOf(selfCheckedWithDecisions, 2).changedSince) === JSON.stringify(CHANGED_SINCE_OF_GROUP_2)
  && selfCheckOf(selfCheckedWithDecisions, 2).answers.every(answer => answer.number !== undefined && KEPT_OF_GROUP_2.some(item => item.number === answer.number))
  && selfCheckOf(selfCheckedWithDecisions, 2).needsModelChange.every(answer => !CHANGED_SINCE_OF_GROUP_2.some(item => item.displayName === answer.displayName))
  && !("changedSince" in selfCheckOf(selfChecked, 2)),
  JSON.stringify(selfCheckOf(selfCheckedWithDecisions, 2).changedSince));

const turnedOff = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, selfCheck: false }, selfCheckAnswer(), [], [], answerTheReviewWorkflows());
const judgeStopped = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [1] }, selfCheckAnswer(), [], [], answerTheReviewWorkflows("laminar:laminar-review-judge"));
const aboveTheThreshold = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3] }, selfCheckAnswer({ aboveOfGroup: [3] }), [], [], answerTheReviewWorkflows());
const helperSilent = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3] }, selfCheckAnswer(), ["self-check prepare group 3"], [], answerTheReviewWorkflows());
const writerStopped = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [1] }, selfCheckAnswer({ stoppedWriters: [1] }), [], [], answerTheReviewWorkflows());
const answerSilent = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [2] }, selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 } }), ["writer answers group 2"], [], answerTheReviewWorkflows());
check("a self-check that is turned off gives notRun with its reason and the group still finishes, while one whose review workflow stopped, whose cost line passes the threshold or whose helper gave no answer gives notRun with its reason and stops the group with self-check-not-run, that reason as says, so no group ends finished with no check; a stopped group gets no self-check, and an answer round with no answer leaves the kept findings unanswered",
  turnedOff.calls.every(label => label.startsWith(WRITER_LABEL_PREFIX)) && turnedOff.out.groups.every(group => group.outcome === "finished" && group.selfCheck.notRun === "the self-check is turned off for this run")
  && groupOfTheRun(judgeStopped, 1).outcome === "stopped" && groupOfTheRun(judgeStopped, 1).stop.reason === "self-check-not-run" && groupOfTheRun(judgeStopped, 1).stop.says === selfCheckOf(judgeStopped, 1).notRun && selfCheckOf(judgeStopped, 1).notRun.includes("a test stop") && !judgeStopped.calls.includes("self-check merge group 1")
  && groupOfTheRun(aboveTheThreshold, 3).stop.reason === "self-check-not-run" && selfCheckOf(aboveTheThreshold, 3).notRun.startsWith("the cost line is above the threshold") && aboveTheThreshold.namedWorkflowCalls.length === 0
  && groupOfTheRun(helperSilent, 3).outcome === "stopped" && groupOfTheRun(helperSilent, 3).stop.reason === "self-check-not-run" && selfCheckOf(helperSilent, 3).notRun.includes("the prepare commands did not run")
  && groupOfTheRun(writerStopped, 1).outcome === "stopped" && groupOfTheRun(writerStopped, 1).selfCheck === undefined && !writerStopped.calls.includes("self-check prepare group 1")
  && groupOfTheRun(answerSilent, 2).outcome === "finished" && selfCheckOf(answerSilent, 2).answered === false && selfCheckOf(answerSilent, 2).unanswered.join(",") === "1,2",
  [selfCheckOf(judgeStopped, 1).notRun, selfCheckOf(aboveTheThreshold, 3).notRun.slice(0, 40), selfCheckOf(helperSilent, 3).notRun].join(" · "));

const KEPT_BEHAVIOR_LABEL_PREFIX = "self-check kept behavior group ";
const ROUND_REVIEW = `${selfCheckResultsFolder}/run/review.md`;
const LOST_OF_GROUP_1 = [{ at: "Group1#renew", file: "src/Group1.java", kind: "failure text", says: "Group1#renew lost the failure text \"loan was renewed times\"" }];
const keptBehaviorAnswer = lostOfGroup => (prompt, given) => (given.label.startsWith(KEPT_BEHAVIOR_LABEL_PREFIX)
  ? { ran: true, result: `RESULT ${JSON.stringify({ lost: lostOfGroup[groupOfTheSelfCheckLabel(given.label)] || [] })}` }
  : selfCheckAnswer()(prompt, given));
const keptBehaviorKept = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, review: ROUND_REVIEW }, keptBehaviorAnswer({}), [], [], answerTheReviewWorkflows());
const keptBehaviorLost = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, review: ROUND_REVIEW }, keptBehaviorAnswer({ 1: LOST_OF_GROUP_1 }), [], [], answerTheReviewWorkflows());
const keptBehaviorSilent = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, review: ROUND_REVIEW, groups: [3] }, keptBehaviorAnswer({}), [`${KEPT_BEHAVIOR_LABEL_PREFIX}3`], [], answerTheReviewWorkflows());
const keptBehaviorMessage = keptBehaviorKept.prompts[`${KEPT_BEHAVIOR_LABEL_PREFIX}2`] || "";
check("on a plan from a run folder, each finished group gets 1 kept behavior check by the helper before its self-check, with the files of the group, and a plan with no run folder gets none",
  [1, 2, 3].every(number => eventAt(keptBehaviorKept.events, `done ${KEPT_BEHAVIOR_LABEL_PREFIX}${number}`) >= 0 && eventAt(keptBehaviorKept.events, `done ${KEPT_BEHAVIOR_LABEL_PREFIX}${number}`) < eventAt(keptBehaviorKept.events, `start self-check prepare group ${number}`))
  && keptBehaviorMessage === `Command: node "/plugin/skills/design/scripts/checkKeptBehavior.mjs" --repo "/repo" --files "src/Group2.java"`
  && keptBehaviorKept.options[`${KEPT_BEHAVIOR_LABEL_PREFIX}2`].agentType === "laminar:design-self-check"
  && keptBehaviorKept.out.groups.every(group => group.outcome === "finished" && group.keptBehavior.lost.length === 0)
  && !selfChecked.calls.some(label => label.startsWith(KEPT_BEHAVIOR_LABEL_PREFIX)) && selfChecked.out.groups.every(group => group.keptBehavior === undefined),
  keptBehaviorMessage);
check("a kept behavior check that lists a lost text stops the group with behavior-the-design-did-not-decide at the first lost place, before its self-check, and a group that builds on it does not start; a check whose helper gives no answer leaves the group finished with keptBehavior.notRun",
  groupOfTheRun(keptBehaviorLost, 1).outcome === "stopped"
  && JSON.stringify(groupOfTheRun(keptBehaviorLost, 1).stop) === JSON.stringify({ reason: "behavior-the-design-did-not-decide", at: "Group1#renew", says: LOST_OF_GROUP_1[0].says })
  && STOP_REASONS_OF_THE_MODEL.includes("behavior-the-design-did-not-decide")
  && groupOfTheRun(keptBehaviorLost, 1).keptBehavior.lost.length === 1 && !keptBehaviorLost.calls.includes("self-check prepare group 1")
  && groupOfTheRun(keptBehaviorLost, 2).outcome === "not started" && groupOfTheRun(keptBehaviorLost, 3).outcome === "finished"
  && groupOfTheRun(keptBehaviorSilent, 3).outcome === "finished" && groupOfTheRun(keptBehaviorSilent, 3).keptBehavior.notRun.includes("the kept behavior commands did not run")
  && keptBehaviorSilent.calls.includes("self-check prepare group 3"),
  `${JSON.stringify(groupOfTheRun(keptBehaviorLost, 1).stop)} · ${JSON.stringify(groupOfTheRun(keptBehaviorSilent, 3).keptBehavior)}`);

const NO_BUILD_STEP = { command: "none: no build step", result: "not run" };
const PASSED_TEST = { command: "node --test", result: "passed" };
const readiness = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION }, selfCheckAnswer({ writtenOfGroup: {
  1: { build: NO_BUILD_STEP, tests: [PASSED_TEST] },
  2: { build: { command: "mvn -q compile", result: "failed" } },
  3: { tests: [] },
} }), [], [], answerTheReviewWorkflows());
const failedTest = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { tests: [{ command: "mvn -q test", result: "failed" }] } } }), [], [], answerTheReviewWorkflows());
check("a finished group runs the self-check where its build passed or did not run, as in a project with no build step, and it ran at least 1 test and every test passed; a group with no test is stopped with self-check-not-run, carries selfCheck.notRun with its reason and starts no self-check call, a group whose build failed comes back stopped with build-failed at the group and the build command as says, and no finished group comes back without selfCheck",
  callsOfTheGroup(selfChecked, "self-check prepare", 1).length === 1 && selfCheckOf(selfChecked, 1).notRun === undefined && groupOfTheRun(selfChecked, 1).build.result === "passed"
  && callsOfTheGroup(readiness, "self-check prepare", 1).length === 1 && selfCheckOf(readiness, 1).notRun === undefined && selfCheckOf(readiness, 1).answered === true
  && groupOfTheRun(readiness, 2).outcome === "stopped" && JSON.stringify(groupOfTheRun(readiness, 2).stop) === JSON.stringify({ reason: "build-failed", at: "migration group 2", says: "mvn -q compile" }) && selfCheckOf(readiness, 2) === undefined && callsOfTheGroup(readiness, "self-check prepare", 2).length === 0
  && selfCheckOf(readiness, 3).notRun === "the writer ran no test" && JSON.stringify(groupOfTheRun(readiness, 3).stop) === JSON.stringify({ reason: "self-check-not-run", at: "migration group 3", says: "the writer ran no test" }) && STOP_REASONS_OF_THE_MODEL.includes("self-check-not-run") && !selfChecked.options[`${WRITER_LABEL_PREFIX}1`].schema.properties.stop.properties.reason.enum.includes("self-check-not-run") && callsOfTheGroup(readiness, "self-check prepare", 3).length === 0
  && failedTest.calls.every(label => label.startsWith(WRITER_LABEL_PREFIX))
  && [...selfChecked.out.groups, ...readiness.out.groups, ...failedTest.out.groups].every(group => group.outcome !== "finished" || group.selfCheck !== undefined),
  [1, 2, 3].map(number => `group ${number}: ${JSON.stringify(groupOfTheRun(readiness, number).stop || selfCheckOf(readiness, number).notRun)}`).join(" · "));

const CHECK_ONLY_GROUP_2 = { files: ["src/Group2.java", "src/Group2Test.java"], commitMessage: "feat: write group 2", build: { command: "mvn -q compile", result: "passed" }, tests: [{ command: "mvn -q test", result: "passed", testsRun: 3 }] };
const CHECK_ONLY_CALL = { planned: SELF_CHECKED_MIGRATION, checkOnly: { 2: CHECK_ONLY_GROUP_2 } };
const checkedOnly = await evaluate(WRITER_WORKFLOW, CHECK_ONLY_CALL, selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 } }), [], [], answerTheReviewWorkflows());
const checkedOnlyWithNoTest = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, checkOnly: { 3: { files: ["src/Group3.java"], build: NO_BUILD_STEP } } }, selfCheckAnswer(), [], [], answerTheReviewWorkflows());
const checkedOnlyWithAFailedBuild = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, checkOnly: { 2: { ...CHECK_ONLY_GROUP_2, build: { command: "mvn -q compile", result: "failed" } } } }, selfCheckAnswer(), [], [], answerTheReviewWorkflows());
const checkedOnlyHelperSilent = await evaluate(WRITER_WORKFLOW, CHECK_ONLY_CALL, selfCheckAnswer(), ["self-check prepare group 2"], [], answerTheReviewWorkflows());
const checkOnlyNotAllowed = await Promise.all([
  { checkOnly: {} },
  { checkOnly: { 2: { files: [] } } },
  { checkOnly: { 2: CHECK_ONLY_GROUP_2 }, selfCheck: false },
  { checkOnly: { 2: CHECK_ONLY_GROUP_2 }, build: "after-the-last-group" },
  { checkOnly: { 9: CHECK_ONLY_GROUP_2 } },
].map(given => evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, ...given }, selfCheckAnswer(), [], [], answerTheReviewWorkflows())));
check("with checkOnly, a group that it names starts no writer and no kept behavior check, and its self-check runs on the given files, build and tests, and a group that it leaves out is not written; it comes back finished with its selfCheck, as the answer round of its kept findings is the only writer call, or stopped with self-check-not-run where the given values let no self-check run, with build-failed where the given build failed, and with the reason in says; a call whose checkOnly is empty, names no files, turns the self-check off, builds after the last group or names a group the migration does not plan does not run",
  !checkedOnly.calls.includes(`${WRITER_LABEL_PREFIX}2`) && !checkedOnly.calls.some(label => label.startsWith(WRITER_LABEL_PREFIX) && label !== "writer answers group 2")
  && callsOfTheGroup(checkedOnly, "self-check prepare", 2).length === 1 && checkedOnly.out.groups.length === 1
  && groupOfTheRun(checkedOnly, 2).outcome === "finished" && JSON.stringify(groupOfTheRun(checkedOnly, 2).files) === JSON.stringify(CHECK_ONLY_GROUP_2.files) && groupOfTheRun(checkedOnly, 2).commitMessage === "feat: write group 2" && selfCheckOf(checkedOnly, 2).kept.length === 2 && selfCheckOf(checkedOnly, 2).answered === true
  && checkedOnlyWithNoTest.calls.length === 0 && JSON.stringify(groupOfTheRun(checkedOnlyWithNoTest, 3).stop) === JSON.stringify({ reason: "self-check-not-run", at: "migration group 3", says: "the writer ran no test" })
  && groupOfTheRun(checkedOnlyWithAFailedBuild, 2).stop.reason === "build-failed" && checkedOnlyWithAFailedBuild.calls.length === 0
  && groupOfTheRun(checkedOnlyHelperSilent, 2).stop.reason === "self-check-not-run" && groupOfTheRun(checkedOnlyHelperSilent, 2).stop.says.includes("the prepare commands did not run")
  && checkOnlyNotAllowed.every(run => run.calls.length === 0 && run.out.groups.length === 0 && run.out.stopped.startsWith("the call did not run")),
  checkOnlyNotAllowed.map(run => run.out.stopped).join(" · "));

const NO_TEST_STARTED = { command: "mvn -q test", result: "passed", testsRun: 0 };
const WITH_TEST_STEPS_IN_GROUP_3 = { ...SELF_CHECKED_MIGRATION, groups: SELF_CHECKED_MIGRATION.groups.map(group => ({ ...group, testSteps: group.group === 3 ? [7] : [] })) };
const noTestStarted = await evaluate(WRITER_WORKFLOW, { planned: WITH_TEST_STEPS_IN_GROUP_3, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { tests: [PASSED_TEST, NO_TEST_STARTED] } } }), [], [], answerTheReviewWorkflows());
const noTestStartedWithNoTestStep = await evaluate(WRITER_WORKFLOW, { planned: WITH_TEST_STEPS_IN_GROUP_3, groups: [1] }, selfCheckAnswer({ writtenOfGroup: { 1: { tests: [NO_TEST_STARTED] } } }), [], [], answerTheReviewWorkflows());
const noTestStartedInAnOldMigration = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { tests: [NO_TEST_STARTED] } } }), [], [], answerTheReviewWorkflows());
const countOfAnOldBodyMissing = await evaluate(WRITER_WORKFLOW, { planned: WITH_TEST_STEPS_IN_GROUP_3, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { tests: [{ command: "mvn -q test", result: "passed" }] } } }), [], [], answerTheReviewWorkflows());
const failedWithTheCountMissing = await evaluate(WRITER_WORKFLOW, { planned: WITH_TEST_STEPS_IN_GROUP_3, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { tests: [{ command: "mvn -q test", result: "failed" }] } } }), [], [], answerTheReviewWorkflows());
const failedTestBeforeALaterGroup = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [1, 2] }, selfCheckAnswer({ writtenOfGroup: { 1: { tests: [{ command: "mvn -q test", result: "failed", testsRun: 12 }] } } }), [], [], answerTheReviewWorkflows());
const failedBuildAndTest = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { build: { command: "mvn -q compile", result: "failed" }, tests: [{ command: "mvn -q test", result: "failed" }] } } }), [], [], answerTheReviewWorkflows());
const failedAfterTheAnswer = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [2] }, selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 }, answeredOfGroup: { 2: { tests: [{ command: "mvn -q test", result: "failed", testsRun: 9 }] } } }), [], [], answerTheReviewWorkflows());
const buildFailedAfterTheAnswer = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [2] }, selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 }, answeredOfGroup: { 2: { build: { command: "mvn -q compile", result: "failed" } } } }), [], [], answerTheReviewWorkflows());
const writerTestItem = selfChecked.options[`${WRITER_LABEL_PREFIX}1`].schema.properties.tests.items;
check("a finished group with a build that did not fail and a test command that failed, or that ran no test where the migration gives the group test steps, comes back stopped with tests-failed at the first class of the group or at the group, before its self-check or after its answer round, and a group that waits for it does not start; 0 tests in a group with no test step or with no testSteps, and a missing testsRun, keep the group finished; a failed build with a failed test stops the group with build-failed, also after its answer round; the writer schema holds testsRun as optional and its stop reasons hold neither build-failed nor tests-failed",
  groupOfTheRun(failedTest, 3).outcome === "stopped" && JSON.stringify(groupOfTheRun(failedTest, 3).stop) === JSON.stringify({ reason: "tests-failed", at: "migration group 3", says: "mvn -q test" }) && groupOfTheRun(failedTest, 3).selfCheck === undefined
  && groupOfTheRun(noTestStarted, 3).outcome === "stopped" && groupOfTheRun(noTestStarted, 3).stop.says === "mvn -q test: no test ran" && callsOfTheGroup(noTestStarted, "self-check prepare", 3).length === 0
  && groupOfTheRun(failedTestBeforeALaterGroup, 1).stop.reason === "tests-failed" && groupOfTheRun(failedTestBeforeALaterGroup, 2).outcome === "not started" && groupOfTheRun(failedTestBeforeALaterGroup, 2).waitedOn.join(",") === "1"
  && groupOfTheRun(failedBuildAndTest, 3).outcome === "stopped" && JSON.stringify(groupOfTheRun(failedBuildAndTest, 3).stop) === JSON.stringify({ reason: "build-failed", at: "migration group 3", says: "mvn -q compile" }) && selfCheckOf(failedBuildAndTest, 3) === undefined
  && groupOfTheRun(buildFailedAfterTheAnswer, 2).outcome === "stopped" && groupOfTheRun(buildFailedAfterTheAnswer, 2).stop.reason === "build-failed" && selfCheckOf(buildFailedAfterTheAnswer, 2).answered === true
  && !selfChecked.options[`${WRITER_LABEL_PREFIX}1`].schema.properties.stop.properties.reason.enum.includes("build-failed")
  && callsOfTheGroup(failedAfterTheAnswer, "writer answers", 2).length === 1 && groupOfTheRun(failedAfterTheAnswer, 2).outcome === "stopped" && groupOfTheRun(failedAfterTheAnswer, 2).stop.reason === "tests-failed" && selfCheckOf(failedAfterTheAnswer, 2).answered === true
  && groupOfTheRun(noTestStartedWithNoTestStep, 1).outcome === "finished" && callsOfTheGroup(noTestStartedWithNoTestStep, "self-check prepare", 1).length === 1
  && groupOfTheRun(noTestStartedInAnOldMigration, 3).outcome === "finished"
  && groupOfTheRun(countOfAnOldBodyMissing, 3).outcome === "finished" && callsOfTheGroup(countOfAnOldBodyMissing, "self-check prepare", 3).length === 1
  && groupOfTheRun(failedWithTheCountMissing, 3).outcome === "stopped" && groupOfTheRun(failedWithTheCountMissing, 3).stop.says === "mvn -q test"
  && !writerTestItem.required.includes("testsRun") && writerTestItem.properties.testsRun.type === "integer"
  && STOP_REASONS_OF_THE_MODEL.includes("tests-failed") && !selfChecked.options[`${WRITER_LABEL_PREFIX}1`].schema.properties.stop.properties.reason.enum.includes("tests-failed"),
  [failedTest, noTestStarted, failedBuildAndTest, failedAfterTheAnswer].map(run => JSON.stringify(run.out.groups.map(group => group.stop || group.outcome))).join(" · "));

const FAILED_LOAN_TEST = { command: "mvn -q test -Dtest=LoanTest", class: "LoanTest", result: "failed", testsRun: 4 };
const PASSED_LOAN_TEST = { ...FAILED_LOAN_TEST, result: "passed" };
const PASSED_RETURN_TEST = { command: "mvn -q test -Dtest=ReturnTest", class: "ReturnTest", result: "passed", testsRun: 3 };
const FAILED_RETURN_TEST = { ...PASSED_RETURN_TEST, result: "failed" };
const rerunsEndGreen = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { tests: [FAILED_LOAN_TEST, FAILED_LOAN_TEST, PASSED_LOAN_TEST, PASSED_RETURN_TEST] } } }), [], [], answerTheReviewWorkflows());
const lastRunFailed = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { tests: [PASSED_LOAN_TEST, PASSED_RETURN_TEST, FAILED_RETURN_TEST] } } }), [], [], answerTheReviewWorkflows());
const rerunOfACommandWithNoClass = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3] }, selfCheckAnswer({ writtenOfGroup: { 3: { tests: [{ command: "mvn -q test", result: "failed" }, { command: "mvn -q test", result: "passed" }] } } }), [], [], answerTheReviewWorkflows());
check("a group whose test class failed in an earlier run and passed in its last run, or whose command with no class did, stays finished, a class whose last run failed stops the group with tests-failed at that class, and the writer schema holds class as optional",
  groupOfTheRun(rerunsEndGreen, 3).outcome === "finished" && groupOfTheRun(rerunOfACommandWithNoClass, 3).outcome === "finished"
  && JSON.stringify(groupOfTheRun(lastRunFailed, 3).stop) === JSON.stringify({ reason: "tests-failed", at: "ReturnTest", says: "mvn -q test -Dtest=ReturnTest" })
  && writerTestItem.properties.class.type === "string" && !writerTestItem.required.includes("class"),
  [rerunsEndGreen, lastRunFailed, rerunOfACommandWithNoClass].map(run => JSON.stringify(run.out.groups.map(group => group.stop || group.outcome))).join(" · "));

const inWaves = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_MIGRATION, groups: [3], agentTypes: { writer: "design-writer-arm-b", selfCheck: "design-self-check-arm-b" } }, selfCheckAnswer({ wavesOfGroup: { 3: 2 } }), [], [], answerTheReviewWorkflows());
check("a self-check whose prepare plans 2 waves calls the judge workflow once per wave and merges both possible findings files, and agentTypes replaces the agent types of the writer and of the helper, such as the project agents of an arm",
  inWaves.namedWorkflowCalls.filter(call => call.name === "laminar:laminar-review-judge").map(call => call.args.wave).join(",") === "1,2"
  && inWaves.prompts["self-check merge group 3"].includes(`--findings "${selfCheckRunOf(3)}/returns/possible-findings-1.json,${selfCheckRunOf(3)}/returns/possible-findings-2.json"`)
  && inWaves.options[`${WRITER_LABEL_PREFIX}3`].agentType === "design-writer-arm-b" && inWaves.options["self-check prepare group 3"].agentType === "design-self-check-arm-b"
  && inWaves.notes.some(note => note === "self-check of group 3: judge calls about 30, dollars about $0.6"),
  inWaves.namedWorkflowCalls.map(call => `${call.name} ${call.args.wave}`).join(", "));

// The writer workflow as it stood before the argument build, frozen, so the default call shows it unchanged.
const WRITER_WORKFLOW_BEFORE_THE_BUILD_MODE = partsOf(path.join(path.dirname(fileURLToPath(import.meta.url)), "fixtures", "design-writers-before-the-build-mode.js"));
const DEFAULT_CALLS = [
  [{ results: writerResultsFolder }, writerAnswer(), []],
  [{ results: writerResultsFolder }, writerAnswer([2]), []],
  [{ results: writerResultsFolder, groups: [2], leftFiles: { 2: ["src/Group2.java"] } }, writerAnswer(), []],
  [{ results: writerResultsFolder }, writerAnswer(), [`${WRITER_LABEL_PREFIX}1`]],
  [{ planned: SELF_CHECKED_MIGRATION }, selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 }, toConsiderOfGroup: { 2: TO_CONSIDER_OF_GROUP_2 }, refuterCallsOfGroup: { 2: 3 } }), [], [], answerTheReviewWorkflows()],
  [{ planned: SELF_CHECKED_MIGRATION }, selfCheckAnswer({ writtenOfGroup: { 1: { build: NO_BUILD_STEP, tests: [PASSED_TEST] }, 2: { build: { command: "mvn -q compile", result: "failed" } }, 3: { tests: [] } } }), [], [], answerTheReviewWorkflows()],
  [{ planned: SELF_CHECKED_MIGRATION, groups: [2] }, selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 }, answeredOfGroup: { 2: { tests: [{ command: "mvn -q test", result: "failed", testsRun: 9 }] } } }), [], [], answerTheReviewWorkflows()],
];
// The field referencesRead of the writer return came after the frozen workflow, so the trace leaves it out of the schema and of the return.
const withoutReferencesRead = (key, value) => {
  if (key === "referencesRead") return undefined;
  return key === "required" && Array.isArray(value) ? value.filter(field => field !== "referencesRead") : value;
};
const traceOf = run => JSON.stringify({ out: run.out, calls: run.calls, prompts: run.prompts, options: run.options, events: run.events, notes: run.notes, phases: run.phases, childWorkflows: run.childWorkflows, namedWorkflowCalls: run.namedWorkflowCalls }, withoutReferencesRead);
const differingDefaultCalls = [];
for (const [at, [given, answer, silent, throwing, answerNamed]] of DEFAULT_CALLS.entries()) {
  const before = traceOf(await evaluate(WRITER_WORKFLOW_BEFORE_THE_BUILD_MODE, given, answer, silent, throwing, answerNamed));
  const now = traceOf(await evaluate(WRITER_WORKFLOW, given, answer, silent, throwing, answerNamed));
  const perGroup = traceOf(await evaluate(WRITER_WORKFLOW, { ...given, build: "per-group" }, answer, silent, throwing, answerNamed));
  if (before !== now || before !== perGroup) differingDefaultCalls.push(at + 1);
}
check("with no argument build, or with build per-group, every agent call, every writer message, every option, every event, every log line and the return equal those of the writer workflow before the argument, on 7 calls that cover the writers, a stop, a restart, a silent writer, the self-check, a failed build and a failed test after the answer round",
  differingDefaultCalls.length === 0,
  differingDefaultCalls.length ? `differ on call ${differingDefaultCalls.join(", ")}` : `${DEFAULT_CALLS.length} call(s) equal`);

const BUILD_LINE = "Build: after the last group";
const NO_BUILD_OF_THE_WRITER = { command: "none: after the last group", result: "not run" };
const testFileOfGroup = group => `src/Group${group}Test.java`;
const BUILT_MIGRATION = { ...PLANNED_MIGRATION, plan: 3, groups: PLANNED_MIGRATION.groups.map(group => ({ ...group, files: [`src/Group${group.group}.java`, testFileOfGroup(group.group)], testFiles: [testFileOfGroup(group.group)] })) };
const BUILD_LABEL_PREFIX = "build ";
const FIX_LABEL_PREFIX = "writer fixes group ";
const BUILD_HELPER_LABEL_LIST = ["Repository:", "Build commands:", "Test files:", "Failures file:"];
const ROUND_BUILD_COMMAND = "gradle compileJava compileTestJava";
const PASSED_ROUND_TEST = { command: "gradle test --tests Group1Test --tests Group2Test", result: "passed", testsRun: 8 };
const FAILED_ROUND_TEST = { ...PASSED_ROUND_TEST, result: "failed" };

// failuresOfBuild: the failures that each build of the round returns, by its number; a build with none passes. fixedStops: the groups whose fix call stops; silentBuilds: the builds whose helper gives no answer.
const builtAnswer = ({ failuresOfBuild = {}, fixedStops = [] } = {}) => (prompt, given) => {
  if (given.label.startsWith(BUILD_LABEL_PREFIX)) {
    const failures = failuresOfBuild[Number(given.label.slice(BUILD_LABEL_PREFIX.length))] || [];
    const testFailed = failures.some(failure => failure.test);
    return { ran: true, command: ROUND_BUILD_COMMAND, result: failures.length ? "failed" : "passed", tests: [testFailed ? FAILED_ROUND_TEST : PASSED_ROUND_TEST], failures };
  }
  if (given.label.startsWith(FIX_LABEL_PREFIX)) {
    const group = Number(given.label.slice(FIX_LABEL_PREFIX.length));
    if (fixedStops.includes(group)) return { outcome: "stopped", files: [testFileOfGroup(group)], steps: [], build: NO_BUILD_OF_THE_WRITER, tests: [], stop: { reason: "behavior-the-design-did-not-decide", at: `Group${group}Test#limit`, says: "the test expects the old limit" } };
    return { outcome: "finished", files: [testFileOfGroup(group)], commitMessage: "", steps: [], filled: [], build: NO_BUILD_OF_THE_WRITER, tests: [] };
  }
  return { ...writerAnswer()(prompt, given), build: NO_BUILD_OF_THE_WRITER, tests: [] };
};
const buildCallsOf = run => run.calls.filter(label => label.startsWith(BUILD_LABEL_PREFIX));
const fixCallsOf = run => run.calls.filter(label => label.startsWith(FIX_LABEL_PREFIX));
const afterTheLastGroup = { results: writerResultsFolder, planned: BUILT_MIGRATION, build: "after-the-last-group" };
const failuresFileOf = build => `${writerResultsFolder}/plans/3/build/build-groups-1-2-3-4-${build}.txt`;

const builtAndPassed = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer(), []);
const lastWriterDone = run => Math.max(...[1, 2, 3, 4].map(group => eventAt(run.events, `done ${WRITER_LABEL_PREFIX}${group}`)));
const BUILD_AGENT_FILE = agentFilesByName().get("design-build");
const BUILD_AGENT_TEXT = BUILD_AGENT_FILE ? fs.readFileSync(BUILD_AGENT_FILE, "utf8") : "";
const firstBuildMessage = builtAndPassed.prompts[`${BUILD_LABEL_PREFIX}1`] || "";
check("with build after-the-last-group, every writer message holds Build: after the last group before Commit:, the writers build nothing, the helper laminar:design-build runs 1 build after every writer, in the phase Build, with the data lines Repository:, Build commands:, Test files: and Failures file:, and a build that passes gives each group build passed and the return roundBuild",
  [1, 2, 3, 4].every(group => (builtAndPassed.prompts[`${WRITER_LABEL_PREFIX}${group}`] || "").split("\n").slice(-2).join("|") === `${BUILD_LINE}|Commit: by the session`)
  && Object.values(written.prompts).every(prompt => !prompt.includes("Build:"))
  && buildCallsOf(builtAndPassed).join(",") === `${BUILD_LABEL_PREFIX}1` && fixCallsOf(builtAndPassed).length === 0
  && eventAt(builtAndPassed.events, `start ${BUILD_LABEL_PREFIX}1`) > lastWriterDone(builtAndPassed)
  && builtAndPassed.phases.join(",") === "Write,Build" && builtAndPassed.options[`${BUILD_LABEL_PREFIX}1`].agentType === "laminar:design-build" && builtAndPassed.options[`${BUILD_LABEL_PREFIX}1`].phase === "Build"
  && firstBuildMessage === `Repository: /repo\nBuild commands: none\nTest files: ${[1, 2, 3, 4].map(testFileOfGroup).join(", ")}\nFailures file: ${failuresFileOf(1)}`
  && builtAndPassed.out.groups.every(group => group.outcome === "finished" && group.build.result === "passed" && group.build.command === ROUND_BUILD_COMMAND && group.tests.length === 1)
  && builtAndPassed.out.roundBuild.result === "passed" && builtAndPassed.out.roundBuild.fixPasses === 0 && builtAndPassed.out.roundBuild.mode === "after-the-last-group" && builtAndPassed.out.roundBuild.unmapped.length === 0,
  `${builtAndPassed.calls.join(", ")} · ${JSON.stringify(builtAndPassed.out.roundBuild)}`);

check("the build helper is listed, runs on Sonnet at effort low with the instruction files of the project, holds Grep and Glob among its tools, quotes each label of its message, and the call arguments buildCommands and agentTypes.build reach it",
  listedAgentNames.has("design-build") && Boolean(BUILD_AGENT_FILE)
  && /^model: sonnet$/m.test(BUILD_AGENT_TEXT) && /^effort: low$/m.test(BUILD_AGENT_TEXT) && /^omitClaudeMd: false$/m.test(BUILD_AGENT_TEXT)
  && ["Grep", "Glob", "Bash", "Read", "Write"].every(tool => toolsOfAgent("design-build").includes(tool)) && !toolsOfAgent("design-build").includes("Edit")
  && BUILD_HELPER_LABEL_LIST.every(label => BUILD_AGENT_TEXT.includes(`\`${label}\``))
  && firstBuildMessage.split("\n").every(line => BUILD_HELPER_LABEL_LIST.some(label => line.startsWith(`${label} `))),
  toolsOfAgent("design-build").join(","));

const testFailureOfGroup2 = { file: testFileOfGroup(2), test: "shouldRefuseAHoldOverTheLimit", says: "expected 409 but was 200" };
const fixedInTheFixPass = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer({ failuresOfBuild: { 1: [testFailureOfGroup2] } }), []);
const standsAfterTheFixPass = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer({ failuresOfBuild: { 1: [testFailureOfGroup2], 2: [testFailureOfGroup2] } }), []);
const fixMessage = fixedInTheFixPass.prompts[`${FIX_LABEL_PREFIX}2`] || "";
check("a failing test in the test file of group 2, which no writer returned and the test step of group 2 lists, gives exactly 1 fix call of group 2 with Build: and Build failures: and a second build; where the second build passes, every group passes, and where it fails, group 2 alone comes back stopped with tests-failed naming the file, the test and the error, with buildFailures, its build passed, the group that builds on it stops with tests-failed and waits on group 2, and the other groups pass",
  fixCallsOf(fixedInTheFixPass).join(",") === `${FIX_LABEL_PREFIX}2` && buildCallsOf(fixedInTheFixPass).join(",") === `${BUILD_LABEL_PREFIX}1,${BUILD_LABEL_PREFIX}2`
  && fixMessage.includes(`${BUILD_LINE}\nBuild failures: ${failuresFileOf(1)}\nCommit: by the session`) && fixMessage.includes("Files left by the writer before: src/Group2.java")
  && fixedInTheFixPass.options[`${FIX_LABEL_PREFIX}2`].agentType === "laminar:design-writer" && fixedInTheFixPass.options[`${FIX_LABEL_PREFIX}2`].phase === "Build"
  && fixedInTheFixPass.out.groups.every(group => group.outcome === "finished" && group.build.result === "passed") && fixedInTheFixPass.out.roundBuild.fixPasses === 1
  && groupOfTheRun(fixedInTheFixPass, 2).files.join(",") === `src/Group2.java,${testFileOfGroup(2)}`
  && fixCallsOf(standsAfterTheFixPass).length === 1 && buildCallsOf(standsAfterTheFixPass).length === 2
  && JSON.stringify(groupOfTheRun(standsAfterTheFixPass, 2).stop) === JSON.stringify({ reason: "tests-failed", at: "migration group 2", says: "src/Group2Test.java: shouldRefuseAHoldOverTheLimit: expected 409 but was 200" })
  && JSON.stringify(groupOfTheRun(standsAfterTheFixPass, 2).buildFailures) === JSON.stringify([testFailureOfGroup2]) && groupOfTheRun(standsAfterTheFixPass, 2).build.result === "passed"
  && JSON.stringify(groupOfTheRun(standsAfterTheFixPass, 4).stop) === JSON.stringify({ reason: "tests-failed", at: "migration group 4", says: "waits on group 2" }) && groupOfTheRun(standsAfterTheFixPass, 4).waitedOn.join(",") === "2"
  && [1, 3].every(number => groupOfTheRun(standsAfterTheFixPass, number).outcome === "finished" && groupOfTheRun(standsAfterTheFixPass, number).build.result === "passed")
  && standsAfterTheFixPass.out.groups.filter(group => group.buildFailures).map(group => group.group).join(",") === "2",
  standsAfterTheFixPass.out.groups.map(group => `${group.group}:${group.outcome}${group.stop ? ` ${group.stop.reason} ${group.stop.says}` : ""}`).join(" · "));

const compileErrorOfGroup3 = { file: "/repo/src/Group3.java", says: "cannot find symbol: method holdLimit()" };
const compileFailed = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer({ failuresOfBuild: { 1: [compileErrorOfGroup3], 2: [compileErrorOfGroup3] } }), []);
const unmappedFailure = { file: "src/billing/Ledger.java", says: "cannot find symbol: class HoldLimit" };
const unmapped = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer({ failuresOfBuild: { 1: [unmappedFailure] } }), []);
check("a compile error in a file that the writer of group 3 returned, given as an absolute path, gives 1 fix call of group 3 and, where it stands, stops group 3 with build-failed, the group that builds on it waits on it, and the groups with no failure stop with build-failed, because no test ran; a failure in a file of no group gives no fix call and stops every finished group with build-failed and the failure in buildFailures and in roundBuild.unmapped",
  fixCallsOf(compileFailed).join(",") === `${FIX_LABEL_PREFIX}3`
  && JSON.stringify(groupOfTheRun(compileFailed, 3).stop) === JSON.stringify({ reason: "build-failed", at: "migration group 3", says: "/repo/src/Group3.java: cannot find symbol: method holdLimit()" })
  && JSON.stringify(groupOfTheRun(compileFailed, 4).stop) === JSON.stringify({ reason: "build-failed", at: "migration group 4", says: "waits on group 3" })
  && [1, 2].every(number => JSON.stringify(groupOfTheRun(compileFailed, number).stop) === JSON.stringify({ reason: "build-failed", at: `migration group ${number}`, says: "the compile of the round failed in group 3" }) && groupOfTheRun(compileFailed, number).build.result === "failed")
  && fixCallsOf(unmapped).length === 0 && buildCallsOf(unmapped).length === 1
  && unmapped.out.groups.every(group => group.outcome === "stopped" && group.stop.reason === "build-failed" && JSON.stringify(group.buildFailures) === JSON.stringify([unmappedFailure]))
  && JSON.stringify(unmapped.out.roundBuild.unmapped) === JSON.stringify([unmappedFailure]) && unmapped.out.roundBuild.fixPasses === 0,
  `${compileFailed.calls.filter(label => !label.startsWith(WRITER_LABEL_PREFIX)).join(", ")} · ${unmapped.out.groups.map(group => `${group.group}:${group.stop.reason}`).join(" ")}`);

const sharedFailure = { file: "src/Shared.java", says: "incompatible types" };
const sharedAnswer = (prompt, given) => {
  const answered = builtAnswer({ failuresOfBuild: { 1: [sharedFailure] } })(prompt, given);
  return [1, 3].map(group => `${WRITER_LABEL_PREFIX}${group}`).includes(given.label) ? { ...answered, files: [...answered.files, "src/Shared.java"] } : answered;
};
const sharedFile = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, sharedAnswer, []);
const noFixPass = await evaluate(WRITER_WORKFLOW, { ...afterTheLastGroup, buildFixPasses: 0 }, builtAnswer({ failuresOfBuild: { 1: [testFailureOfGroup2] } }), []);
const fixStopped = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer({ failuresOfBuild: { 1: [testFailureOfGroup2] }, fixedStops: [2] }), []);
check("a failure in a file that 2 writers returned gives 2 fix calls, 1 after the other in group order; buildFixPasses 0 gives no fix call and 1 build; a fix call that stops keeps its own stop, and the group that builds on it waits on it",
  fixCallsOf(sharedFile).join(",") === `${FIX_LABEL_PREFIX}1,${FIX_LABEL_PREFIX}3` && eventAt(sharedFile.events, `start ${FIX_LABEL_PREFIX}3`) > eventAt(sharedFile.events, `done ${FIX_LABEL_PREFIX}1`)
  && fixCallsOf(noFixPass).length === 0 && buildCallsOf(noFixPass).length === 1 && groupOfTheRun(noFixPass, 2).stop.reason === "tests-failed" && noFixPass.out.roundBuild.fixPasses === 0
  && groupOfTheRun(fixStopped, 2).stop.reason === "behavior-the-design-did-not-decide" && groupOfTheRun(fixStopped, 4).stop.says === "waits on group 2",
  `${fixCallsOf(sharedFile).join(", ")} · ${JSON.stringify(groupOfTheRun(fixStopped, 2).stop)}`);

const helperSilentOnTheBuild = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer(), [`${BUILD_LABEL_PREFIX}1`]);
const withCommands = await evaluate(WRITER_WORKFLOW, { ...afterTheLastGroup, buildCommands: { compile: "make compile", test: "make test" }, agentTypes: { build: "design-build-arm-b" } }, builtAnswer(), []);
const unknownMode = await evaluate(WRITER_WORKFLOW, { ...afterTheLastGroup, build: "each-group" }, builtAnswer(), []);
check("a build helper with no answer leaves every finished group with the build of its writer, not run, and gives roundBuild.notRun; buildCommands reaches the helper as 1 line of JSON and agentTypes.build replaces its agent type; a build mode the workflow does not know stops the call before any writer",
  helperSilentOnTheBuild.out.groups.every(group => group.outcome === "finished" && JSON.stringify(group.build) === JSON.stringify(NO_BUILD_OF_THE_WRITER)) && helperSilentOnTheBuild.out.roundBuild.notRun === "the build helper gave no answer"
  && withCommands.prompts[`${BUILD_LABEL_PREFIX}1`].includes('Build commands: {"compile":"make compile","test":"make test"}') && withCommands.options[`${BUILD_LABEL_PREFIX}1`].agentType === "design-build-arm-b"
  && unknownMode.calls.length === 0 && unknownMode.out.stopped.startsWith("the call did not run: build takes per-group or after-the-last-group"),
  `${JSON.stringify(helperSilentOnTheBuild.out.roundBuild)} · ${unknownMode.out.stopped}`);

const SELF_CHECKED_AND_BUILT = { ...SELF_CHECKED_MIGRATION, groups: SELF_CHECKED_MIGRATION.groups.map(group => ({ ...group, files: [`src/Group${group.group}.java`], testFiles: [] })) };
const selfCheckedThenBuilt = await evaluate(WRITER_WORKFLOW, { planned: SELF_CHECKED_AND_BUILT, build: "after-the-last-group" }, (prompt, given) => (given.label.startsWith(BUILD_LABEL_PREFIX) ? builtAnswer()(prompt, given) : { ...selfCheckAnswer({ keptOfGroup: { 2: KEPT_OF_GROUP_2 } })(prompt, given), ...(given.label.startsWith("writer") ? { build: NO_BUILD_OF_THE_WRITER, tests: [] } : {}) }), [], [], answerTheReviewWorkflows());
const lastSelfCheckDone = Math.max(...[1, 2, 3].map(group => eventAt(selfCheckedThenBuilt.events, `done self-check render group ${group}`)), eventAt(selfCheckedThenBuilt.events, "done writer answers group 2"));
check("with build after-the-last-group, a group whose writer ran no test still gets its self-check, the answer round holds Build: after the last group, and the build of the round starts only after every self-check and every answer round; with build per-group, such a group carries notRun",
  [1, 2, 3].every(group => callsOfTheGroup(selfCheckedThenBuilt, "self-check prepare", group).length === 1 && selfCheckOf(selfCheckedThenBuilt, group).notRun === undefined)
  && selfCheckedThenBuilt.prompts["writer answers group 2"].includes(`Self-check: ${selfCheckRunOf(2)}/review.md\n${BUILD_LINE}\nCommit: by the session`)
  && eventAt(selfCheckedThenBuilt.events, `start ${BUILD_LABEL_PREFIX}1`) > lastSelfCheckDone
  && selfCheckedThenBuilt.out.groups.every(group => group.outcome === "finished" && group.build.result === "passed")
  && selfCheckOf(readiness, 3).notRun === "the writer ran no test",
  selfCheckedThenBuilt.events.filter(event => event.startsWith("start")).map(event => event.slice(6)).join(" · "));

const failureNamedByItsTest = { test: "com.shop.holds.Group2Test > shouldRefuseAHoldOverTheLimit()", says: "expected 409 but was 200" };
const namedByItsTest = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer({ failuresOfBuild: { 1: [failureNamedByItsTest], 2: [failureNamedByItsTest] } }), []);
const mappedAndUnmapped = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, builtAnswer({ failuresOfBuild: { 1: [testFailureOfGroup2, unmappedFailure], 2: [unmappedFailure] } }), []);
check("a failing test that the helper names only by its class and test name goes to the group whose test file has that base name; a failure in a file of no group fails every group but leaves the fix call of a failure that maps to a group",
  fixCallsOf(namedByItsTest).join(",") === `${FIX_LABEL_PREFIX}2` && groupOfTheRun(namedByItsTest, 2).stop.reason === "tests-failed" && namedByItsTest.out.roundBuild.unmapped.length === 0
  && [1, 3].every(number => groupOfTheRun(namedByItsTest, number).build.result === "passed")
  && fixCallsOf(mappedAndUnmapped).join(",") === `${FIX_LABEL_PREFIX}2` && buildCallsOf(mappedAndUnmapped).length === 2
  && mappedAndUnmapped.out.groups.every(group => group.outcome === "stopped" && group.buildFailures.some(failure => failure === unmappedFailure || JSON.stringify(failure) === JSON.stringify(unmappedFailure))),
  `${fixCallsOf(namedByItsTest).join(",")} · ${mappedAndUnmapped.out.groups.map(group => `${group.group}:${group.stop.reason}`).join(" ")}`);

const noTestRanAnswer = (prompt, given) => (given.label.startsWith(BUILD_LABEL_PREFIX) ? { ran: true, command: ROUND_BUILD_COMMAND, result: "passed", tests: [{ ...PASSED_ROUND_TEST, testsRun: 0 }], failures: [] } : builtAnswer()(prompt, given));
const noTestRan = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, noTestRanAnswer, []);
const BUILT_WITH_A_STOP_IN_GROUP_3 = { ...BUILT_MIGRATION, groups: BUILT_MIGRATION.groups.map(group => (group.group === 4 ? { ...group, dependsOn: [2] } : group)) };
const failureOfAStoppedGroup = { file: testFileOfGroup(3), test: "shouldKeepTheHold", says: "expected true" };
const stoppedGroupAnswer = (prompt, given) => (given.label === `${WRITER_LABEL_PREFIX}3` ? { ...writerAnswer([3])(prompt, given), build: NO_BUILD_OF_THE_WRITER } : builtAnswer({ failuresOfBuild: { 1: [failureOfAStoppedGroup] } })(prompt, given));
const failureOfNoFinishedGroup = await evaluate(WRITER_WORKFLOW, { ...afterTheLastGroup, planned: BUILT_WITH_A_STOP_IN_GROUP_3 }, stoppedGroupAnswer, []);
check("a run of the test files where every test command ran 0 tests fails every group with no test ran and tests-failed; a failure that maps only to a group that did not finish gets no fix call and stops every finished group, so no group passes beside it",
  noTestRan.out.groups.every(group => group.outcome === "stopped" && group.stop.reason === "tests-failed" && group.stop.says === "no test ran") && noTestRan.out.roundBuild.result === "failed" && fixCallsOf(noTestRan).length === 0
  && groupOfTheRun(failureOfNoFinishedGroup, 3).stop.reason === "behavior-the-design-did-not-decide" && fixCallsOf(failureOfNoFinishedGroup).length === 0
  && [1, 2, 4].every(number => groupOfTheRun(failureOfNoFinishedGroup, number).outcome === "stopped" && groupOfTheRun(failureOfNoFinishedGroup, number).stop.says.startsWith("src/Group3Test.java")),
  `${noTestRan.out.groups.map(group => (group.stop ? group.stop.says : group.outcome)).join(" | ")} · ${failureOfNoFinishedGroup.out.groups.map(group => `${group.group}:${group.stop ? group.stop.reason : group.outcome}`).join(" ")}`);

const noCompileStepAnswer = (prompt, given) => (given.label.startsWith(BUILD_LABEL_PREFIX) ? { ran: true, command: "none", compile: "none", result: "passed", tests: [{ command: "node --test", result: "passed", testsRun: 12 }], failures: [] } : builtAnswer()(prompt, given));
const noCompileStep = await evaluate(WRITER_WORKFLOW, afterTheLastGroup, noCompileStepAnswer, []);
const silentFixCalls = await evaluate(WRITER_WORKFLOW, { ...afterTheLastGroup, buildFixPasses: 3 }, builtAnswer({ failuresOfBuild: { 1: [testFailureOfGroup2], 2: [testFailureOfGroup2] } }), [`${FIX_LABEL_PREFIX}2`]);
const tooManyPasses = await evaluate(WRITER_WORKFLOW, { ...afterTheLastGroup, buildFixPasses: 4 }, builtAnswer(), []);
check("a project with no compile step passes the build of the round on its test run; a fix pass whose every fix call gives no answer runs no second build and no further pass; buildFixPasses above 3 stops the call before any writer",
  noCompileStep.out.groups.every(group => group.outcome === "finished" && group.build.result === "passed") && noCompileStep.out.roundBuild.compile === "none"
  && fixCallsOf(silentFixCalls).length === 1 && buildCallsOf(silentFixCalls).length === 1 && groupOfTheRun(silentFixCalls, 2).stop.reason === "tests-failed"
  && tooManyPasses.calls.length === 0 && tooManyPasses.out.stopped === "the call did not run: buildFixPasses takes a whole number from 0 to 3, not 4",
  `${buildCallsOf(silentFixCalls).join(",")} · ${tooManyPasses.out.stopped}`);
