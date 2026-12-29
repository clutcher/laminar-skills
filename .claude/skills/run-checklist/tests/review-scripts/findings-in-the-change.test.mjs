import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAChange, planTheReviewOfTheRepository } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories, scratchChange } from "./scratch-change.mjs";

after(removeScratchRepositories);

const LEDGER = "ledger/src/main/java/com/example/ledger";

const A_FILE_LIST_LINE_NUMBER = 21;

const javaClass = (name, body = ["    public int days() {", "        return 2;", "    }"]) => [`package com.example.ledger;`, "", `public class ${name} {`, ...body, "}"];

const preparedRunOf = (base, change) => planTheReviewOfAChange(base, change);

const moduleUnderReviewOf = (run, folder) => run.findJudgeCall("judge-simplicity-module", folder);

const innerModuleUnderReviewOf = (run, folder) => run.findJudgeCall("judge-simplicity-module-inner-abstractions", folder);

const folderFinding = (codeUnderReview, files) => ({
  check: "S5",
  judgeCallId: codeUnderReview.id,
  summary: "The settlement folder holds the netting schedule beside the files that settle a day.",
  confidence: "moderate",
  evidence: files.map(file => ({ file, lines: [A_FILE_LIST_LINE_NUMBER] })),
  belongingAnswers: files.map(file => `${path.basename(file)}: other place netting schedule`),
});

const mergedItemsOf = async (run, findings) => (await answerTheReview(run, { findings })).groupsOfTheJudges;

test("should keep a finding on a folder the change created in the change through the merge", async () => {
  // given
  const run = preparedRunOf({ "README.md": ["ledger"] }, {
    [`${LEDGER}/settlement/NettingRun.java`]: javaClass("NettingRun"),
    [`${LEDGER}/settlement/NettingSchedule.java`]: javaClass("NettingSchedule"),
    [`${LEDGER}/settlement/SettlementFile.java`]: javaClass("SettlementFile"),
  });
  const settlement = moduleUnderReviewOf(run, `${LEDGER}/settlement`);

  // when
  const items = await mergedItemsOf(run, [folderFinding(settlement, ["settlement/NettingSchedule.java"])]);

  // then
  assert.deepEqual(items.map(item => [item.shownName, item.inChange]), [[`${LEDGER}/settlement`, true]]);
});

test("should leave a folder finding in existing code through the merge when the change added a file to the folder that the finding does not name", async () => {
  // given
  const base = {
    [`${LEDGER}/settlement/NettingRun.java`]: javaClass("NettingRun"),
    [`${LEDGER}/settlement/SettlementFile.java`]: javaClass("SettlementFile"),
  };
  const run = preparedRunOf(base, { ...base, [`${LEDGER}/settlement/NettingSchedule.java`]: javaClass("NettingSchedule") });
  const settlement = moduleUnderReviewOf(run, `${LEDGER}/settlement`);

  // when
  const items = await mergedItemsOf(run, [folderFinding(settlement, [`${LEDGER}/settlement/SettlementFile.java`])]);

  // then
  assert.deepEqual(items.map(item => [item.shownName, item.inChange]), [[`${LEDGER}/settlement`, false]]);
});

const PAYOUTS = `${LEDGER}/payouts`;
const WAYS_TO_PAY_OUT = [`${PAYOUTS}/CardPayout.java`, `${PAYOUTS}/SepaPayout.java`, `${PAYOUTS}/WirePayout.java`];
const PAYOUT_CHOOSER = `${PAYOUTS}/PayoutChooser.java`;

const prepareRunThatAddsAChooserBesideTheWays = () => {
  const waysToPayOut = Object.fromEntries(WAYS_TO_PAY_OUT.map(file => [file, javaClass(path.basename(file, ".java"))]));
  return preparedRunOf(waysToPayOut, { ...waysToPayOut, [PAYOUT_CHOOSER]: javaClass("PayoutChooser") });
};

const buildFindingOnTheWays = (run, filesInTheEvidence) => ({
  check: "S5",
  judgeCallId: innerModuleUnderReviewOf(run, PAYOUTS).id,
  summary: "The payouts folder holds the ways to pay out and no folder names them.",
  confidence: "high",
  missingName: "payout ways",
  details: WAYS_TO_PAY_OUT.map(file => path.basename(file)),
  evidence: filesInTheEvidence.map(file => ({ file })),
  belongingAnswers: ["PayoutChooser.java: yes", ...WAYS_TO_PAY_OUT.map(file => `${path.basename(file)}: detail of payout ways`)],
});

test("should mark a folder finding in the change through the merge when its evidence names the added file that takes the older details as 1 thing", async () => {
  // given
  const run = prepareRunThatAddsAChooserBesideTheWays();
  const finding = buildFindingOnTheWays(run, [...WAYS_TO_PAY_OUT, PAYOUT_CHOOSER]);

  // when
  const items = await mergedItemsOf(run, [finding]);

  // then
  assert.deepEqual(items.map(item => [item.shownName, item.inChange]), [[PAYOUTS, true]]);
});

test("should leave a folder finding in existing code through the merge when its evidence names only the older details and not the added file beside them", async () => {
  // given
  const run = prepareRunThatAddsAChooserBesideTheWays();
  const finding = buildFindingOnTheWays(run, WAYS_TO_PAY_OUT);

  // when
  const items = await mergedItemsOf(run, [finding]);

  // then
  assert.deepEqual(items.map(item => [item.shownName, item.inChange]), [[PAYOUTS, false]]);
});

const SETTLEMENT_BEFORE_THE_SPLIT = {
  [`${LEDGER}/settlement/NettingRun.java`]: javaClass("NettingRun"),
  [`${LEDGER}/settlement/SettlementFile.java`]: javaClass("SettlementFile"),
  [`${LEDGER}/settlement/PayoutFee.java`]: javaClass("PayoutFee", ["    public int feeCents(int payoutCents) {", "        int feeCents = payoutCents / 100;", "        return Math.max(25, feeCents);", "    }"]),
};

test("should leave a finding on a folder a file left in existing code through the merge when it names only files the change did not touch", async () => {
  // given
  const payoutFeeMovedToFees = { [`${LEDGER}/settlement/PayoutFee.java`]: null, [`${LEDGER}/fees/PayoutFee.java`]: SETTLEMENT_BEFORE_THE_SPLIT[`${LEDGER}/settlement/PayoutFee.java`] };
  const run = preparedRunOf(SETTLEMENT_BEFORE_THE_SPLIT, payoutFeeMovedToFees);
  const settlement = moduleUnderReviewOf(run, `${LEDGER}/settlement`);
  const markedExistingByTheJudge = { ...folderFinding(settlement, ["settlement/SettlementFile.java", "settlement/NettingRun.java"]), inChange: false };

  // when
  const items = await mergedItemsOf(run, [markedExistingByTheJudge]);

  // then
  assert.deepEqual(items.map(item => [item.shownName, item.inChange]), [[`${LEDGER}/settlement`, false]]);
});

const PAYOUT_FEES = `${LEDGER}/fees/PayoutFees.java`;

const payoutFees = (divisor, minimumCents) => javaClass("PayoutFees", [
  "    public int feeCents(int payoutCents) {",
  `        int feeCents = payoutCents / ${divisor};`,
  `        return Math.max(${minimumCents}, feeCents);`,
  "    }",
]);

const THE_LINE_THE_FIRST_ROUND_CHANGED = 5;

const commitTheSecondRound = (repository, files) => {
  const git = (...args) => execFileSync("git", ["-c", "user.name=fixture", "-c", "user.email=fixture@example.com", ...args], { cwd: repository, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
  const lastReviewed = git("rev-parse", "HEAD").trim();
  for (const [given, lines] of Object.entries(files)) fs.writeFileSync(path.join(repository, given), lines.join("\n") + "\n");
  git("commit", "--quiet", "-am", "the fix after the review");
  return lastReviewed;
};

const preparedRunOfTheSecondRound = kindBase => {
  const { repository } = scratchChange({ [PAYOUT_FEES]: payoutFees(100, 25) }, { [PAYOUT_FEES]: payoutFees(50, 25) });
  const lastReviewed = commitTheSecondRound(repository, { [PAYOUT_FEES]: payoutFees(50, 30) });
  return planTheReviewOfTheRepository(repository, { source: { revisions: `${lastReviewed}..change`, ...kindBase } });
};

const methodUnderReviewOf = (run, shownName) => run.findJudgeCall("judge-simplicity-method", shownName);

const findingOnTheFirstRoundLine = codeUnderReview => ({
  check: "S2",
  judgeCallId: codeUnderReview.id,
  summary: "feeCents halves the divisor of the fee, so a payout pays twice the fee its name predicts.",
  confidence: "moderate",
  evidence: [{ file: PAYOUT_FEES, lines: [THE_LINE_THE_FIRST_ROUND_CHANGED] }],
});

test("should mark a finding on a line an earlier round of the branch changed in the change when the kind base is the start of the branch", async () => {
  // given
  const run = preparedRunOfTheSecondRound({ kindBase: "main" });
  const feeCents = methodUnderReviewOf(run, "PayoutFees#feeCents");

  // when
  const items = await mergedItemsOf(run, [findingOnTheFirstRoundLine(feeCents)]);

  // then
  assert.deepEqual(items.map(item => [item.shownName, item.inChange]), [["PayoutFees#feeCents", true]]);
});

test("should mark a finding on a line an earlier round changed as existing code when no kind base is given", async () => {
  // given
  const run = preparedRunOfTheSecondRound({});
  const feeCents = methodUnderReviewOf(run, "PayoutFees#feeCents");

  // when
  const items = await mergedItemsOf(run, [findingOnTheFirstRoundLine(feeCents)]);

  // then
  assert.deepEqual(items.map(item => [item.shownName, item.inChange]), [["PayoutFees#feeCents", false]]);
});

const PAYOUT_LIMITS = `${LEDGER}/fees/PayoutLimits.java`;

const FEE_CENTS = ["    public int feeCents(int payoutCents) {", "        return payoutCents / 100;", "    }"];

const REFUND_FEE_CENTS = ["    public int refundFeeCents(int refundCents) {", "        int feeCents = refundCents / 200;", "        return Math.max(10, feeCents);", "    }"];

const THE_FIRST_LINE_OF_THE_REFUND_FEE = 8;

const payoutLimits = maximumCents => javaClass("PayoutLimits", ["    public int maximumCents() {", `        return ${maximumCents};`, "    }"]);

const preparedRunOfTheRoundThatRevertedTheBranch = kindBase => {
  const { repository } = scratchChange({ [PAYOUT_FEES]: payoutFees(100, 25) }, { [PAYOUT_FEES]: payoutFees(50, 25) });
  const lastReviewed = commitTheSecondRound(repository, { [PAYOUT_FEES]: payoutFees(100, 25) });
  return planTheReviewOfTheRepository(repository, { source: { revisions: `${lastReviewed}..change`, ...kindBase } });
};

test("should mark a finding as existing code when a later round reverted every change of the branch since the kind base", async () => {
  // given
  const run = preparedRunOfTheRoundThatRevertedTheBranch({ kindBase: "main" });
  const feeCents = methodUnderReviewOf(run, "PayoutFees#feeCents");

  // when
  const items = await mergedItemsOf(run, [findingOnTheFirstRoundLine(feeCents)]);

  // then
  assert.deepEqual(items.map(item => [item.shownName, item.inChange]), [["PayoutFees#feeCents", false]]);
});

const preparedRunOfTheRoundThatRestoredARemovedMethod = kindBase => {
  const withTheRefundFee = javaClass("PayoutFees", [...FEE_CENTS, "", ...REFUND_FEE_CENTS]);
  const base = { [PAYOUT_FEES]: withTheRefundFee, [PAYOUT_LIMITS]: payoutLimits(500000) };
  const { repository } = scratchChange(base, { [PAYOUT_FEES]: javaClass("PayoutFees", FEE_CENTS), [PAYOUT_LIMITS]: payoutLimits(750000) });
  const lastReviewed = commitTheSecondRound(repository, { [PAYOUT_FEES]: withTheRefundFee });
  return planTheReviewOfTheRepository(repository, { source: { revisions: `${lastReviewed}..change`, ...kindBase } });
};

const findingOnTheRefundFee = codeUnderReview => ({
  check: "S2",
  judgeCallId: codeUnderReview.id,
  summary: "refundFeeCents floors the fee at 10 cents, so a small refund pays more than its name predicts.",
  confidence: "moderate",
  evidence: [{ file: PAYOUT_FEES, lines: [THE_FIRST_LINE_OF_THE_REFUND_FEE + 2] }],
});

test("should mark a finding on a method an earlier round removed and a later round restored as existing code when the kind base is the start of the branch", async () => {
  // given
  const run = preparedRunOfTheRoundThatRestoredARemovedMethod({ kindBase: "main" });
  const refundFeeCents = methodUnderReviewOf(run, "PayoutFees#refundFeeCents");

  // when
  const items = await mergedItemsOf(run, [findingOnTheRefundFee(refundFeeCents)]);

  // then
  assert.deepEqual(items.map(item => [item.shownName, item.inChange]), [["PayoutFees#refundFeeCents", false]]);
});

test("should mark a finding on a method the last round restored in the change when no kind base is given", async () => {
  // given
  const run = preparedRunOfTheRoundThatRestoredARemovedMethod({});
  const refundFeeCents = methodUnderReviewOf(run, "PayoutFees#refundFeeCents");

  // when
  const items = await mergedItemsOf(run, [findingOnTheRefundFee(refundFeeCents)]);

  // then
  assert.deepEqual(items.map(item => [item.shownName, item.inChange]), [["PayoutFees#refundFeeCents", true]]);
});

const LOAN_CALENDAR = "seedlibrary/src/main/java/com/example/seedlibrary/loans/LoanCalendar.java";

const LOAN_PERIOD_DAYS = 21;

const LONGER_LOAN_PERIOD_DAYS = 28;

const loanCalendarWith = methods => ["package com.example.seedlibrary.loans;", "", "import java.time.LocalDate;", "", "public class LoanCalendar {", ...methods, "}"];

const dueDateForWith = loanPeriodDays => ["    public LocalDate dueDateFor(LocalDate borrowedOn) {", `        return borrowedOn.plusDays(${loanPeriodDays});`, "    }"];

const RENEWAL_DATE_FOR = ["", "    public LocalDate renewalDateFor(LocalDate dueOn) {", "        return dueOn.plusDays(14);", "    }"];

const readScriptFindingOn = async (run, shownName) => {
  const { findings } = await answerTheReview(run);
  return findings.find(finding => finding.scriptCheck !== undefined && finding.shownName === shownName);
};

test("should mark a script finding on a method name the change did not write as existing code when the change wrote another line of its file", async () => {
  // given
  const run = preparedRunOf({ [LOAN_CALENDAR]: loanCalendarWith(dueDateForWith(LOAN_PERIOD_DAYS)) }, { [LOAN_CALENDAR]: loanCalendarWith(dueDateForWith(LONGER_LOAN_PERIOD_DAYS)) });

  // when
  const relatingWordFinding = await readScriptFindingOn(run, "LoanCalendar#dueDateFor");

  // then
  assert.equal(relatingWordFinding.checkId, "S2");
  assert.equal(relatingWordFinding.inChange, false);
});

test("should mark a script finding on a method name the change wrote in the change", async () => {
  // given
  const run = preparedRunOf({ [LOAN_CALENDAR]: loanCalendarWith(dueDateForWith(LOAN_PERIOD_DAYS)) }, { [LOAN_CALENDAR]: loanCalendarWith([...dueDateForWith(LOAN_PERIOD_DAYS), ...RENEWAL_DATE_FOR]) });

  // when
  const relatingWordFinding = await readScriptFindingOn(run, "LoanCalendar#renewalDateFor");

  // then
  assert.equal(relatingWordFinding.checkId, "S2");
  assert.equal(relatingWordFinding.inChange, true);
});
