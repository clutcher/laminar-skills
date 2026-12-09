import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const RECORD_ROUND = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts/recordRound.mjs");
const ROUNDS = path.join(here, "fixtures/design/rounds");

// The shape runs stand in as rounds only for this replay; the dispositions come from decisions.findings of each stored model.
const replayRound = (resultsFolder, caseName, runName, words = []) => {
  const runFolder = path.join(ROUNDS, caseName, runName);
  const dispositionsPath = path.join(runFolder, "dispositions.json");
  const given = ["--results", resultsFolder, "--run", runFolder, "--model", path.join(ROUNDS, caseName, "design-model.json"), "--autonomous", ...words];
  if (fs.existsSync(dispositionsPath)) given.push("--dispositions", dispositionsPath);
  const result = spawnSync(process.execPath, [RECORD_ROUND, ...given], { encoding: "utf8" });
  const lines = result.stdout.split("\n").filter(Boolean);
  return { status: result.status, stderr: result.stderr, lines: lines.filter(line => !line.startsWith("round: ") && !line.startsWith("dollars: ") && !line.startsWith("fix-created files: ")) };
};

const SHOP = "src/main/kotlin/com/example/shop";

const PAY_WITH_GIFT_CARD = "OrderPaymentService#payWithGiftCard";

const GET_GIFT_CARD = "OrderService#getGiftCard";

const ORDER_PAYMENT_MODEL = `${SHOP}/orderpayment/model`;

const writeStillOpenLine = (displayName, check, round) => `not judged\tstill open\t${displayName}\t${check}\tno review judged it since round ${round}`;

const writeAbsentDefect = (displayName, check) => `defect\topen-key-absent-from-model\t${displayName}\t${check} is still open, and the model neither holds ${displayName} nor lists it as removed or as the old name or old path of another abstraction; record the removal or the rename in the model, or give it a reason class`;

const PAYMENT_DEFECT = `defect\topen-finding-on-unchanged-abstraction\t${SHOP}/payment\tS5 is still open, and the model marks ${SHOP}/payment unchanged, so no review of the change judges it again; give it a reason class or change the model`;

// The 5 keys that no round after them judges, in the order the round script prints them from round 3 on.
const LINES_OF_THE_KEYS_NOT_JUDGED = [
  writeStillOpenLine(ORDER_PAYMENT_MODEL, "S5", 2),
  writeStillOpenLine(PAY_WITH_GIFT_CARD, "S2", 1),
  writeStillOpenLine(`${SHOP}/payment`, "S5", 1),
  writeStillOpenLine(GET_GIFT_CARD, "S5", 1),
  writeStillOpenLine(PAY_WITH_GIFT_CARD, "S5", 1),
  writeAbsentDefect(ORDER_PAYMENT_MODEL, "S5"),
  writeAbsentDefect(PAY_WITH_GIFT_CARD, "S2"),
  PAYMENT_DEFECT,
  writeAbsentDefect(GET_GIFT_CARD, "S5"),
  writeAbsentDefect(PAY_WITH_GIFT_CARD, "S5"),
];

test("should stop piece 2 with no-lower-count on the 3 findings the review raised on keys the shape run judged clean", () => {
  // given
  const resultsFolder = createTemporaryFolder("design-replay-piece-2-");

  // when
  const first = replayRound(resultsFolder, "piece-2", "shape-run-1");
  const second = replayRound(resultsFolder, "piece-2", "review-1");

  // then
  assert.deepEqual(first.lines, [
    "counts: findings 4 · open 2 · with a reason 2 · closed by an answer 0 · carried 0 · to the designer 2 · to the writers 0 · still open, not judged 0",
    "compared: first round",
    "open on keys judged in both rounds: first round",
    "exclude\tsrc/main/java/com/example/workshop/repair/RepairDesk.java",
    "loop\tcontinue\tfirst-round\tthe open count is 2 after the first round",
  ]);
  assert.deepEqual(second.lines, [
    "counts: findings 5 · open 7 · with a reason 0 · closed by an answer 0 · carried 0 · to the designer 0 · to the writers 0 · still open, not judged 2",
    "compared with round 1: judged in both 36 · vanished 0 (closed by a fix 0, no fix step 0) · not judged again 4 (still open 2, closed by the model 0) · appeared 5 (on keys judged in round 1: 3, carried: 0)",
    "open on keys judged in both rounds: 0 then 3",
    "not judged\tstill open\tJobCheckout#sendReadyToCollect\tS2\tno review judged it since round 1",
    "not judged\tstill open\tJobInvoicing#findCataloguePartsByPartNumber\tS5\tno review judged it since round 1",
    "exclude\tsrc/main/java/com/example/workshop/repair/RepairDesk.java",
    "loop\tstop\tno-lower-count\tthe open count on keys judged in both rounds rose from 0 to 3",
  ]);
  assert.deepEqual([first.status, second.status], [0, 0]);
});

test("should keep every still-open key of feature F open with a defect, because its model lists no removal and no old path, so round 4 continues in place of a pass", () => {
  // given
  const resultsFolder = createTemporaryFolder("design-replay-feature-f-");

  // when
  const [first, second, third] = ["shape-run-1", "shape-run-2", "shape-run-3"].map(runName => replayRound(resultsFolder, "feature-f", runName));
  const fourth = replayRound(resultsFolder, "feature-f", "shape-run-4", ["--no-findings"]);

  // then
  assert.deepEqual(first.lines, [
    "counts: findings 8 · open 8 · with a reason 0 · closed by an answer 0 · carried 0 · to the designer 8 · to the writers 0 · still open, not judged 0",
    "compared: first round",
    "open on keys judged in both rounds: first round",
    "loop\tcontinue\tfirst-round\tthe open count is 8 after the first round",
  ]);
  assert.deepEqual(second.lines, [
    "counts: findings 3 · open 7 · with a reason 0 · closed by an answer 0 · carried 0 · to the designer 3 · to the writers 0 · still open, not judged 4",
    "compared with round 1: judged in both 50 · vanished 4 (closed by a fix 4, no fix step 0) · not judged again 4 (still open 4, closed by the model 0) · appeared 3 (on keys judged in round 1: 2, carried: 0)",
    "open on keys judged in both rounds: 4 then 2",
    writeStillOpenLine(PAY_WITH_GIFT_CARD, "S2", 1),
    writeStillOpenLine(`${SHOP}/payment`, "S5", 1),
    writeStillOpenLine(GET_GIFT_CARD, "S5", 1),
    writeStillOpenLine(PAY_WITH_GIFT_CARD, "S5", 1),
    writeAbsentDefect(PAY_WITH_GIFT_CARD, "S2"),
    PAYMENT_DEFECT,
    writeAbsentDefect(GET_GIFT_CARD, "S5"),
    writeAbsentDefect(PAY_WITH_GIFT_CARD, "S5"),
    "loop\tcontinue\topen-findings-remain\tthe open count is 7 after round 2",
  ]);
  assert.deepEqual(third.lines, [
    "counts: findings 2 · open 6 · with a reason 0 · closed by an answer 1 · carried 0 · to the designer 1 · to the writers 0 · still open, not judged 5",
    "compared with round 2: judged in both 62 · vanished 2 (closed by a fix 2, no fix step 0) · not judged again 1 (still open 1, closed by the model 0) · appeared 2 (on keys judged in round 2: 2, carried: 0)",
    "open on keys judged in both rounds: 2 then 1",
    ...LINES_OF_THE_KEYS_NOT_JUDGED,
    "loop\tcontinue\topen-findings-remain\tthe open count is 6 after round 3",
  ]);
  assert.deepEqual(fourth.lines, [
    "counts: findings 0 · open 5 · with a reason 0 · closed by an answer 0 · carried 0 · to the designer 0 · to the writers 0 · still open, not judged 5",
    "compared with round 3: judged in both 10 · vanished 1 (closed by a fix 1, no fix step 0) · not judged again 1 (still open 0, closed by the model 0) · appeared 0 (on keys judged in round 3: 0, carried: 0)",
    "open on keys judged in both rounds: 1 then 0",
    ...LINES_OF_THE_KEYS_NOT_JUDGED,
    "loop\tcontinue\topen-findings-remain\tthe open count is 5 after round 4",
  ]);
  assert.deepEqual([first.status, second.status, third.status, fourth.status], [0, 1, 1, 1]);
});
