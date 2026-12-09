import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { WalkedExtract, fileReadingOf } from "./scratch-change.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));
const { formatCodeUnderReviewText } = await import(path.join(scripts, "review/prepare/formats/CodeUnderReviewText.mjs"));
const { selectSectionsReadByTheChecks } = await import(path.join(scripts, "review/prepare/selection/SectionsByCheck.mjs"));

const MAIN = "library/src/main/java/com/example/library/loan";
const TEST = "library/src/test/java/com/example/library/loan";
const LEDGER = `${MAIN}/LoanLedger.java`;
const LEDGER_TEST = `${TEST}/LoanLedgerTest.java`;
const OVERDUE_SCENARIOS_TEST = `${TEST}/OverdueScenariosTest.java`;

const LEDGER_BEFORE = [
  "package com.example.library.loan;",
  "",
  "import java.math.BigDecimal;",
  "import java.time.LocalDate;",
  "",
  "public class LoanLedger {",
  "    private final FeeSchedule feeSchedule;",
  "",
  "    public LoanLedger(FeeSchedule feeSchedule) {",
  "        this.feeSchedule = feeSchedule;",
  "    }",
  "",
  "    public BigDecimal outstandingBalance(Loan loan) {",
  "        return loan.principal().subtract(loan.paid());",
  "    }",
  "}",
];

const LEDGER_AFTER = [
  ...LEDGER_BEFORE.slice(0, -1),
  "",
  "    public BigDecimal lateFeeFor(Loan loan) {",
  "        long daysLate = LocalDate.now().toEpochDay() - loan.dueDate().toEpochDay();",
  "        if (daysLate <= 0) {",
  "            return BigDecimal.ZERO;",
  "        }",
  "        return feeSchedule.dailyFee().multiply(BigDecimal.valueOf(daysLate));",
  "    }",
  "}",
];

const RETURN_DESK = [
  "package com.example.library.loan;",
  "",
  "import java.math.BigDecimal;",
  "",
  "public class ReturnDesk {",
  "    private final LoanLedger ledger;",
  "",
  "    public ReturnDesk(LoanLedger ledger) {",
  "        this.ledger = ledger;",
  "    }",
  "",
  "    public BigDecimal chargeOnReturn(Loan loan) {",
  "        return ledger.lateFeeFor(loan);",
  "    }",
  "}",
];

const LEDGER_TEST_LINES = [
  "package com.example.library.loan;",
  "",
  "import java.math.BigDecimal;",
  "import java.util.Map;",
  "",
  "class LoanLedgerTest {",
  "    private static final Map<LoanKind, BigDecimal> DAILY_FEES = Map.of(",
  "        LoanKind.BOOK, new BigDecimal(\"0.25\"),",
  "        LoanKind.DVD, dailyFeeOf(\"1.00\"));",
  "",
  "    private final LoanLedger ledger = new LoanLedger(new FeeSchedule(DAILY_FEES));",
  "",
  "    @Test",
  "    void shouldChargeNoFeeWhenTheLoanIsReturnedOnTime() {",
  "        // given",
  "        Loan loan = loanDueInDays(3);",
  "",
  "        // when",
  "        BigDecimal fee = ledger.lateFeeFor(loan);",
  "",
  "        // then",
  "        assertThat(fee).isEqualByComparingTo(\"0\");",
  "    }",
  "}",
];

const OVERDUE_SCENARIOS_TEST_LINES = [
  "package com.example.library.loan;",
  "",
  "class OverdueScenariosTest {",
  "    @Test",
  "    void shouldChargeTheDailyFeeForEveryDayLate() {",
  "        // given",
  "        Loan loan = loanDueInDays(-4);",
  "",
  "        // when",
  "        BigDecimal fee = new LoanLedger(new FeeSchedule(DAILY_FEES)).lateFeeFor(loan);",
  "",
  "        // then",
  "        assertThat(fee).isEqualByComparingTo(\"1.00\");",
  "    }",
  "}",
];

const writeAll = (repository, files) => {
  for (const [given, lines] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  }
};

const repositoryOf = (base, change) => {
  const repository = createTemporaryFolder("laminar-parts-by-check-");
  const git = (...args) => execFileSync("git",
    ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args],
    { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });
  git("init", "--quiet", "--initial-branch=main");
  writeAll(repository, base);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the base state");
  git("checkout", "--quiet", "-b", "change");
  writeAll(repository, change);
  git("add", "-A");
  git("commit", "--quiet", "-m", "the change under review");
  return repository;
};

const foldersToRemove = [];

test.after(() => {
  for (const folder of foldersToRemove) fs.rmSync(folder, { recursive: true, force: true });
});

const reviewOfTheLateFee = () => {
  const repository = repositoryOf(
    { [LEDGER]: LEDGER_BEFORE },
    { [LEDGER]: LEDGER_AFTER, [`${MAIN}/ReturnDesk.java`]: RETURN_DESK, [LEDGER_TEST]: LEDGER_TEST_LINES, [OVERDUE_SCENARIOS_TEST]: OVERDUE_SCENARIOS_TEST_LINES },
  );
  const runFolder = createTemporaryFolder("laminar-parts-by-check-run-");
  foldersToRemove.push(repository, runFolder);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  const extracted = step.writeTo(runFolder, step.run());
  const prepared = new PrepareStep(extracted).run();
  prepared.writeTo(runFolder);
  return { runFolder, prepared };
};

const theReview = reviewOfTheLateFee();

const writtenFor = (displayName, judgeType) => {
  const codeUnderReview = theReview.prepared.codeUnderReview.find(given => given.displayName === displayName && given.judgeType === judgeType);
  assert.ok(codeUnderReview, `no ${judgeType} call on ${displayName}`);
  return fs.readFileSync(path.join(theReview.runFolder, "code-under-review", `${codeUnderReview.id}-${codeUnderReview.judgeType}.md`), "utf8");
};

const sectionOf = (written, sectionName) => {
  const lines = written.split("\n");
  const start = lines.indexOf(`--- ${sectionName}`);
  if (start < 0) return [];
  const rest = lines.slice(start + 1);
  const end = rest.findIndex(line => line.startsWith("--- ") || line === "```");
  return end < 0 ? rest : rest.slice(0, end);
};

const everyWrittenFile = () => {
  const folder = path.join(theReview.runFolder, "code-under-review");
  return fs.readdirSync(folder).map(name => fs.readFileSync(path.join(folder, name), "utf8"));
};

test("should write the heads of the production class a test method tests, never the heads of the test's own file", () => {
  // given
  const written = writtenFor("LoanLedgerTest#shouldChargeNoFeeWhenTheLoanIsReturnedOnTime", "judge-correctness-simplicity-test-method");

  // when
  const heads = sectionOf(written, "typeHeads");

  // then
  assert.ok(heads.includes(`${LEDGER}:6: public class LoanLedger {`));
  assert.ok(heads.includes(`${LEDGER}:17: public BigDecimal lateFeeFor(Loan loan) {`));
  assert.ok(heads.every(head => head.startsWith(`${LEDGER}:`)));
  assert.ok(!written.includes("class LoanLedgerTest {\n"));
});

test("should write no heads for a test method whose test class names no production class", () => {
  // given
  const written = writtenFor("OverdueScenariosTest#shouldChargeTheDailyFeeForEveryDayLate", "judge-correctness-simplicity-test-method");

  // when
  const heads = sectionOf(written, "typeHeads");

  // then
  assert.deepEqual(heads, []);
  assert.ok(sectionOf(written, "ownLines").some(line => line.includes("shouldChargeTheDailyFeeForEveryDayLate")));
});

test("should tag no entry of a map initializer as a declaration, while a method head that ends in a comma and each field stay tagged", () => {
  // given
  const lines = [
    ...LEDGER_TEST_LINES.slice(0, -1),
    "",
    "    private BigDecimal feeFor(LoanKind kind,",
    "                              int daysLate) {",
    "        return DAILY_FEES.get(kind).multiply(BigDecimal.valueOf(daysLate));",
    "    }",
    "}",
  ];

  // when
  const tagged = fileReadingOf(LEDGER_TEST, lines).tags.map(tag => `${tag.line} ${tag.name}`);

  // then
  assert.deepEqual(tagged, ["6 LoanLedgerTest", "14 shouldChargeNoFeeWhenTheLoanIsReturnedOnTime", "25 feeFor", "7 DAILY_FEES", "11 ledger"]);
});

test("should write no count and no open constructs into any code under review when no method holds more than 3 open constructs", () => {
  // given
  const written = everyWrittenFile();

  // when
  const withCounts = written.filter(text => /^(Open constructs|Deepest line):/m.test(text));

  // then
  assert.ok(written.length > 0);
  assert.deepEqual(withCounts, []);
});

test("should write the call sites of a created method for the method judge and the prevention judge only", () => {
  // given
  const callSite = `${MAIN}/ReturnDesk.java:13: return ledger.lateFeeFor(loan);`;

  // when
  const referencesByJudge = Object.fromEntries(["judge-simplicity-method", "judge-correctness-prevention", "judge-performance-abstraction", "judge-simplicity-decision"]
    .filter(judgeType => theReview.prepared.codeUnderReview.some(codeUnderReview => codeUnderReview.displayName === "LoanLedger#lateFeeFor" && codeUnderReview.judgeType === judgeType))
    .map(judgeType => [judgeType, sectionOf(writtenFor("LoanLedger#lateFeeFor", judgeType), "references")]));

  // then
  assert.ok(referencesByJudge["judge-simplicity-method"].includes(callSite));
  assert.ok(referencesByJudge["judge-correctness-prevention"].includes(callSite));
  assert.deepEqual(referencesByJudge["judge-performance-abstraction"], []);
  assert.deepEqual(referencesByJudge["judge-simplicity-decision"] || [], []);
});

test("should write the heads of the class for the prevention judge and not for the method judge or the performance judge", () => {
  // given
  const displayName = "LoanLedger#lateFeeFor";

  // when
  const forPrevention = sectionOf(writtenFor(displayName, "judge-correctness-prevention"), "typeHeads");
  const forMethod = sectionOf(writtenFor(displayName, "judge-simplicity-method"), "typeHeads");
  const forPerformance = sectionOf(writtenFor(displayName, "judge-performance-abstraction"), "typeHeads");

  // then
  assert.ok(forPrevention.includes("13: public BigDecimal outstandingBalance(Loan loan) {"));
  assert.deepEqual(forMethod, []);
  assert.deepEqual(forPerformance, []);
});

test("should write the hidden dependency flag only for the prevention judge that answers Remove Hidden Dependencies", () => {
  // given
  const displayName = "LoanLedger#lateFeeFor";

  // when
  const judgeTypesShowingTheFact = ["judge-correctness-prevention", "judge-simplicity-method", "judge-performance-abstraction"]
    .filter(judgeType => /^Facts: .*hiddenDependency/m.test(writtenFor(displayName, judgeType)));

  // then
  assert.deepEqual(judgeTypesShowingTheFact, ["judge-correctness-prevention"]);
});

test("should write no head line of a class that its own lines already hold", () => {
  // given
  const written = writtenFor("LoanLedger", "judge-simplicity-class");

  // when
  const ownNumbers = new Set(sectionOf(written, "ownLines").map(line => line.split(":")[0]));
  const repeated = sectionOf(written, "typeHeads").filter(head => ownNumbers.has(head.split(":")[0]));

  // then
  assert.ok(ownNumbers.has("17"));
  assert.deepEqual(repeated, []);
});

test("should keep the uses of a removed method for every judge, because they are the only code the judge has", () => {
  // given
  const removed = {
    judgeType: "judge-performance-abstraction",
    checks: [{ id: "P3" }],
    facts: {},
    openConstructs: { deepestLine: { line: 20, text: "reserve(line);" }, constructs: [{ line: 16, text: "for (Order order : orders) {" }] },
    slice: { need: "THE_REFERENCES_AND_TYPE_HEADS", sections: [
      { section: "references", lines: [`${MAIN}/ReturnDesk.java:13: return ledger.lateFeeFor(loan);`] },
      { section: "typeHeads", lines: ["6: public class LoanLedger {"] },
    ] },
  };

  // when
  const written = selectSectionsReadByTheChecks(removed);

  // then
  assert.deepEqual(written.slice.sections.map(section => section.section), ["references", "typeHeads"]);
  assert.equal(written.openConstructs, null);
});

const LEDGER_FRICTION = [
  { kind: "PARTIAL_SUBSTITUTE", path: LEDGER_TEST, line: 12, text: "LoanLedger ledger = spy(new LoanLedger(schedule));" },
  { kind: "PRIVATE_METHOD_REACHED", path: LEDGER_TEST, line: 30, text: "Method days = LoanLedger.class.getDeclaredMethod(\"daysLate\", Loan.class);" },
];

const ledgerCodeUnderReviewOf = (judgeType, ...checks) => ({
  id: "U3",
  displayName: "LoanLedger",
  scale: "CLASS",
  judgeType,
  checks: checks.map(id => ({ id })),
  facts: {},
  testFriction: LEDGER_FRICTION,
  slice: { need: "THE_MEMBER_AND_ITS_TYPE_HEADS", sections: [] },
});

test("should write the test friction of a production class for the class judge and the method judge that answer Unnamed Part Failure, and for no other judge", () => {
  // given
  const everyLedgerCodeUnderReview = [
    ledgerCodeUnderReviewOf("judge-simplicity-class", "S2", "S5"),
    ledgerCodeUnderReviewOf("judge-simplicity-method", "S2", "S5"),
    ledgerCodeUnderReviewOf("judge-correctness-prevention", "CP1", "CP3"),
    ledgerCodeUnderReviewOf("judge-performance-abstraction", "P3"),
    ledgerCodeUnderReviewOf("judge-simplicity-method", "S2"),
  ];

  // when
  const withFriction = everyLedgerCodeUnderReview
    .filter(ledgerCodeUnderReview => formatCodeUnderReviewText(selectSectionsReadByTheChecks(ledgerCodeUnderReview)).includes("Test friction:"))
    .map(ledgerCodeUnderReview => `${ledgerCodeUnderReview.judgeType} ${ledgerCodeUnderReview.checks.map(check => check.id).join(",")}`);

  // then
  assert.deepEqual(withFriction, ["judge-simplicity-class S2,S5", "judge-simplicity-method S2,S5"]);
});

test("should write each test friction line with its kind, its test file, its line number and its text", () => {
  // given
  const ledgerCodeUnderReview = ledgerCodeUnderReviewOf("judge-simplicity-class", "S2", "S5");

  // when
  const written = formatCodeUnderReviewText(selectSectionsReadByTheChecks(ledgerCodeUnderReview));

  // then
  assert.ok(written.includes([
    "Test friction:",
    `- partial substitute · ${LEDGER_TEST}:12: LoanLedger ledger = spy(new LoanLedger(schedule));`,
    `- private method reached · ${LEDGER_TEST}:30: Method days = LoanLedger.class.getDeclaredMethod("daysLate", Loan.class);`,
  ].join("\n")));
});

test("should write no test friction line where the tests of the class hold none", () => {
  // given
  const ledgerCodeUnderReview = { ...ledgerCodeUnderReviewOf("judge-simplicity-class", "S2", "S5"), testFriction: [] };

  // when
  const written = formatCodeUnderReviewText(selectSectionsReadByTheChecks(ledgerCodeUnderReview));

  // then
  assert.ok(!written.includes("Test friction"));
});
