import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAPatch } from "./review-of-a-change-fixture.mjs";

const PARCEL_FILE = "depot/src/main/java/com/depot/Parcel.java";

const THE_READ_OF_THE_WEIGHT = "        return weightInGrams > 31500;";

const PARCEL = ["package com.depot;", "", "public class Parcel {", "    private int weightInGrams;", "", "    boolean isTooHeavy() {", THE_READ_OF_THE_WEIGHT, "    }", "}"];

const PATCH_THAT_ADDS_THE_PARCEL = ["diff --git a/x b/x".replaceAll("x", PARCEL_FILE), "new file mode 100644", "--- /dev/null", `+++ b/${PARCEL_FILE}`, `@@ -0,0 +1,${PARCEL.length} @@`, ...PARCEL.map(line => `+${line}`), ""].join("\n");

const METHOD_JUDGE = "judge-simplicity-method";

const askAboutTheWeight = planned => ({ judgeCallId: planned.findJudgeCall(METHOD_JUDGE, "Parcel#isTooHeavy").id, check: "S5", confidence: "low", evidence: [{ file: PARCEL_FILE, lines: [7] }], summary: "The limit has no name.", consider: "Does the carrier set this limit?" });

const readRoot = questionFile => /^Input: patch\nRoot: (.+)$/m.exec(questionFile)[1];

test("should give the answer finder the folder that holds the pieces of the judges when the review was given a patch", () => {
  // given
  const planned = planTheReviewOfAPatch(PATCH_THAT_ADDS_THE_PARCEL, { judges: [METHOD_JUDGE] });

  // when
  const review = answerTheReview(planned, { findings: [askAboutTheWeight(planned)] });

  // then
  const root = readRoot(review.listFilesOf("answer-finder")[0]);
  const texts = fs.readdirSync(root).map(file => fs.readFileSync(path.join(root, file), "utf8"));
  assert.ok(texts.some(text => text.includes(`path: ${PARCEL_FILE}`) && text.includes(`7: ${THE_READ_OF_THE_WEIGHT}`)));
});
