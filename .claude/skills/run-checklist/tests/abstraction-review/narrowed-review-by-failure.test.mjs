import test from "node:test";
import assert from "node:assert/strict";
import { answerThatAPriceLacksIt, listMessages, readJson, ReviewByFailure, writeFile } from "./reviewByFailureFixture.mjs";

const GIFT_BOX_TEXT = "# Gift Box\n\nA gift box costs 12 for each customer.\n\n## Delivery\n\nThe delivery costs 5 for each box.\n\n## Return\n\nA return costs 3 for each box.\n";

const CONVENTIONS_FILE = ".claude/rules/conventions/prices.md";

async function createReviewOfTheGiftBox({ conventions } = {}) {
  const review = ReviewByFailure.withAnOwnCheck();
  if (conventions !== undefined) writeFile(review.userFolder, CONVENTIONS_FILE, conventions);
  await review.extractText(GIFT_BOX_TEXT);
  return review;
}

const listCheckResults = review => readJson(review.runFolder, "results.json").checkResults;

test("should ask every check of 1 failure and no other when plan gets its marker", async () => {
  // given
  const review = new ReviewByFailure();
  await review.extractText(GIFT_BOX_TEXT);

  // when
  await review.finish(() => undefined, { plan: ["--checks", "PF"] });

  // then
  assert.deepEqual([...new Set(listCheckResults(review).map(({ checkId }) => checkId))].sort(), ["PF/misleadingName", "PF/misplacedInnerPart"]);
});

test("should ask only about the part of the source when plan gets the id of a section", async () => {
  // given
  const review = await createReviewOfTheGiftBox();
  const deliveryId = readJson(review.runFolder, "abstractions.json").abstractions.find(({ name }) => name === "Delivery").id;

  // when
  const { askedCalls, counts } = await review.finish(answerThatAPriceLacksIt, { plan: ["--under", deliveryId] });

  // then
  assert.equal(askedCalls.length, 1);
  assert.match(askedCalls[0].message, /The delivery costs 5/);
  assert.equal(counts.findings, 1);
});

test("should not ask about a name that a conventions file of the project leaves out", async () => {
  // given
  const review = await createReviewOfTheGiftBox({ conventions: '- Narrows: SU/priceWithNoCurrency leaves out "Delivery"\n' });

  // when
  const { askedCalls, counts } = await review.finish(answerThatAPriceLacksIt);

  // then
  assert.equal(listMessages(askedCalls).some(message => message.includes("The delivery costs 5")), false);
  assert.equal(counts.findings, 2);
  assert.ok(counts.notAsked > 0);
});

test("should name a narrowing of the project when it matches nothing of the source", async () => {
  // given
  const review = await createReviewOfTheGiftBox({ conventions: "- Narrows: SU/priceWithNoCurrency leaves out under `document:/gift-wrap`\n" });

  // when
  const { lines } = await review.plan();

  // then
  assert.ok(lines.includes(`plan: ${CONVENTIONS_FILE} names the prefix \`document:/gift-wrap\`, which matched nothing in this run`), lines.join("\n"));
});
