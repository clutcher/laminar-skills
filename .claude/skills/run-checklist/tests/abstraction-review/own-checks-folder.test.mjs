import test from "node:test";
import assert from "node:assert/strict";
import { AGENT_OF_THE_OWN_CHECK, answerThatAPriceLacksIt, ReviewByFailure } from "./reviewByFailureFixture.mjs";

const DOCUMENT = "# Gift Box\n\nA gift box costs 12 for each customer.\n";

test("should ask the check of the user and report its finding when plan gets a folder of own checks", async () => {
  // given
  const review = ReviewByFailure.withAnOwnCheck();
  await review.extractText(DOCUMENT);

  // when
  const { askedCalls, counts, report } = await review.finish(answerThatAPriceLacksIt);

  // then
  assert.deepEqual([...new Set(askedCalls.map(({ agentType }) => agentType))], [AGENT_OF_THE_OWN_CHECK]);
  assert.equal(counts.findings, 1);
  assert.match(report, /A price says no currency/);
});
