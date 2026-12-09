import test from "node:test";
import assert from "node:assert/strict";
import { skippedChecksOf, stampRefusalOf } from "../../scripts/report/ChecklistStampDecision.mjs";

const BOOK_SKIP_LINE = "SKIPPED  quotes: the book was not found: no book root set (book.root in .claude/maintainer-settings.local.json)";
const CLIENT_WORDS_SKIP_LINE = "SKIPPED  client-words: no client word file is set";
const RULES_CHECK_OUTPUT_WITH_A_BOOK_SKIP = [
  "READ      client-words  1604 file(s)",
  "TOTAL     0 defects, 0 informational, 51 advisory",
  BOOK_SKIP_LINE,
].join("\n");
const FINGERPRINT = "3f1c9a";

function cleanResult(skippedChecks = []) {
  return { verdict: { clean: true }, skippedChecks };
}

function failedResult(skippedChecks = []) {
  return { verdict: { clean: false }, skippedChecks };
}

test("should read the name and the reason of each skipped check from the output of a command", () => {
  // given
  const output = `${RULES_CHECK_OUTPUT_WITH_A_BOOK_SKIP}\n${CLIENT_WORDS_SKIP_LINE}\n`;

  // when
  const skippedChecks = skippedChecksOf(output);

  // then
  assert.deepEqual(skippedChecks, [
    { check: "quotes", reason: "the book was not found: no book root set (book.root in .claude/maintainer-settings.local.json)" },
    { check: "client-words", reason: "no client word file is set" },
  ]);
});

test("should write the stamp when the only skipped checks skipped because the book was not found", () => {
  // given
  const commandResults = [cleanResult(skippedChecksOf(RULES_CHECK_OUTPUT_WITH_A_BOOK_SKIP)), cleanResult(), cleanResult()];

  // when
  const refusal = stampRefusalOf({ commandResults, fingerprintBeforeTheRun: FINGERPRINT, fingerprintAfterTheRun: FINGERPRINT });

  // then
  assert.equal(refusal, null);
});

test("should write no stamp and name the check when a clean command skipped a check for another reason than the book", () => {
  // given
  const commandResults = [cleanResult(skippedChecksOf(`${BOOK_SKIP_LINE}\n${CLIENT_WORDS_SKIP_LINE}`)), cleanResult(), cleanResult()];

  // when
  const refusal = stampRefusalOf({ commandResults, fingerprintBeforeTheRun: FINGERPRINT, fingerprintAfterTheRun: FINGERPRINT });

  // then
  assert.equal(refusal, "STAMP not written: SKIPPED client-words, so a check did not run");
});

test("should write no stamp when a command failed beside a skip because the book was not found", () => {
  // given
  const commandResults = [cleanResult(skippedChecksOf(RULES_CHECK_OUTPUT_WITH_A_BOOK_SKIP)), failedResult(), cleanResult()];

  // when
  const refusal = stampRefusalOf({ commandResults, fingerprintBeforeTheRun: FINGERPRINT, fingerprintAfterTheRun: FINGERPRINT });

  // then
  assert.equal(refusal, "STAMP not written: a command is not clean");
});

test("should write the stamp when every command is clean and no check was skipped", () => {
  // given
  const commandResults = [cleanResult(), cleanResult(), cleanResult()];

  // when
  const refusal = stampRefusalOf({ commandResults, fingerprintBeforeTheRun: FINGERPRINT, fingerprintAfterTheRun: FINGERPRINT });

  // then
  assert.equal(refusal, null);
});

test("should write no stamp when a shipped file changed during the run", () => {
  // given
  const commandResults = [cleanResult(), cleanResult(), cleanResult()];

  // when
  const refusal = stampRefusalOf({ commandResults, fingerprintBeforeTheRun: FINGERPRINT, fingerprintAfterTheRun: "8be04d" });

  // then
  assert.equal(refusal, "STAMP not written: a shipped file changed during the run, so run the checklist again");
});
