import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { planTheReviewOfAChange } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories, scripts } from "./scratch-change.mjs";

const { checkTheAnswerOfAJudge } = await import(path.join(scripts, "review/findings/FindingsOfAJudge.mjs"));

test.after(removeScratchRepositories);

const FOLDER = "locker/src/main/java/com/example/parcels";

const FEE_TABLE_FILE = `${FOLDER}/FeeTable.java`;

const PARCEL_PRICES_FILE = `${FOLDER}/ParcelPrices.java`;

const createJavaFile = lines => ["package com.example.parcels;", "", ...lines];

const FEE_TABLE_BASE = {
  [FEE_TABLE_FILE]: createJavaFile(["public class FeeTable {", "    public int findFee(int zone) {", "        return zone > 3 ? 40 : 20;", "    }", "}"]),
};

const PARCEL_CHANGE = {
  [PARCEL_PRICES_FILE]: createJavaFile([
    "public class ParcelPrices {", "    private final FeeTable feeTable = new FeeTable();", "",
    "    public int calculatePrice(int zone, int weight) {", "        return feeTable.findFee(zone) + chooseWeightFee(weight);", "    }", "",
    "    private int chooseWeightFee(int weight) {", "        return weight > 10 ? 15 : 5;", "    }", "}",
  ]),
};

test("should read a line number of the judge file in the file of the start method when another file holds the first method of the chain group", () => {
  // given
  const review = planTheReviewOfAChange(FEE_TABLE_BASE, PARCEL_CHANGE, { judges: ["judge-design-over-extraction"] });
  const [chainCall] = review.listJudgeCalls("judge-design-over-extraction");
  const lineOfTheJudgeFile = chainCall.text.split("\n").findIndex(line => line.includes("return weight > 10")) + 1;
  const answer = { findings: [{ check: "D1", summary: "the fee is split over 2 classes", confidence: "high", evidence: [{ file: FEE_TABLE_FILE, lines: [lineOfTheJudgeFile] }] }] };

  // when
  const { findings } = checkTheAnswerOfAJudge(answer, { judgeCall: chainCall.judgeCall, given: review.given, readTheJudgeFile: () => chainCall.text });

  // then
  assert.deepEqual(findings[0].finding?.citedLines.map(({ file, line }) => [file, line]), [[PARCEL_PRICES_FILE, 11]]);
});
