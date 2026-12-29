import test, { after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { createPlace, createStatedText, GARDEN_SHOP_FOLDER, readGardenShopAbstractionsJson } from "./abstractionsFixture.mjs";
import { answerThatAPriceLacksIt, listMessages, ReviewByFailure, writeFile } from "./reviewByFailureFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { removeScratchRepositories, scratchChange } from "../review-scripts/scratch-change.mjs";

const GIFT_BOX_TEXT = "# Gift Box\n\nA gift box costs 12 for each customer.\n\n## Delivery\n\nThe delivery costs 5 for each box.\n";

const CODE_BEFORE_THE_CHANGE = Object.freeze({ "src/orders.js": ["export function countOrders(orders) {", "  return orders.length;", "}"] });

const CART_FILE = "src/carts.js";

const CHANGE = Object.freeze({ [CART_FILE]: ["export function countCarts(carts) {", "  const price = 5;", "  return carts.length * price;", "}"] });

after(removeScratchRepositories);

test("should report on each heading when the source is a document", async () => {
  // given
  const review = ReviewByFailure.withAnOwnCheck();
  const document = writeFile(review.userFolder, "gift-box.md", GIFT_BOX_TEXT);

  // when
  await review.extract(["--document", document]);
  const { askedCalls, counts, report } = await review.finish(answerThatAPriceLacksIt);

  // then
  assert.ok(listMessages(askedCalls).some(message => message.includes("The delivery costs 5 for each box.")));
  assert.equal(counts.findings, 2);
  assert.match(report, /Gift Box/);
  assert.match(report, /Delivery/);
});

test("should ask about a text under the name that the user gives when the text gets a title", async () => {
  // given
  const review = ReviewByFailure.withAnOwnCheck();

  // when
  await review.extract(["--text", "-", "--title", "Gift Desk"], "A gift box costs 12 for each customer.\n");
  const { askedCalls, counts } = await review.finish(answerThatAPriceLacksIt);

  // then
  assert.deepEqual(review.listNames().slice(0, 1), ["Gift Desk"]);
  assert.match(askedCalls[0].message, /Gift Desk/);
  assert.equal(counts.findings, 1);
});

test("should take the name from the heading of the text when the text gets no title", async () => {
  // given
  const review = ReviewByFailure.withAnOwnCheck();

  // when
  await review.extractText(GIFT_BOX_TEXT);
  const { counts } = await review.finish(answerThatAPriceLacksIt);

  // then
  assert.deepEqual(review.listNames().slice(0, 1), ["Gift Box"]);
  assert.equal(counts.findings, 2);
});

test("should ask nothing about the front matter of a document", async () => {
  // given
  const review = ReviewByFailure.withAnOwnCheck();
  const document = writeFile(review.userFolder, "gift-box.md", `---\nowner: the box costs nothing\n---\n${GIFT_BOX_TEXT}`);

  // when
  const callsOfTheText = await review.extract(["--document", document]);
  const { askedCalls, report } = await review.finish(answerThatAPriceLacksIt);

  // then
  assert.ok(askedCalls.length > 0);
  assert.equal([...listMessages(callsOfTheText), ...listMessages(askedCalls), report].some(text => text.includes("the box costs nothing")), false);
});

const RULE_THAT_A_TEST_CHECKS = createStatedText("the Order Service sends this event when the payment of an order is captured", createPlace(68, 68, "Events"));

const CHECKING_TEXTS = Object.freeze({ name: "textsThatCheckARule", items: [{ role: "text", ...RULE_THAT_A_TEST_CHECKS }] });

async function askAboutTheAbstractionsFile({ checkId, enrichments }) {
  const review = new ReviewByFailure();
  const abstractionsFile = writeFile(review.userFolder, "abstractions.json", JSON.stringify({ ...readGardenShopAbstractionsJson(), sourceRoot: GARDEN_SHOP_FOLDER }));
  if (enrichments !== undefined) writeFile(review.userFolder, "enrichments.json", JSON.stringify({ enrichments }));
  await review.extract(["--abstractions", abstractionsFile]);
  await review.plan(["--checks", checkId]);
  return review.ask(() => undefined);
}

test("should ask about the abstractions of the file when the source is an abstractions file", async () => {
  // when
  const askedCalls = await askAboutTheAbstractionsFile({ checkId: "PF/misleadingName" });

  // then
  assert.ok(askedCalls.length > 0);
  assert.ok(listMessages(askedCalls).some(message => message.includes("Name: Delivery Service")));
});

test("should also show the texts that an enrichments file names when it stands beside the abstractions file", async () => {
  // when
  const callsWithNone = await askAboutTheAbstractionsFile({ checkId: "IM/decisionInSeveralPlaces" });
  const calls = await askAboutTheAbstractionsFile({ checkId: "IM/decisionInSeveralPlaces", enrichments: [CHECKING_TEXTS] });

  // then
  assert.ok(calls.length > callsWithNone.length);
  assert.ok(listMessages(calls).filter(message => !listMessages(callsWithNone).includes(message)).every(message => message.includes(RULE_THAT_A_TEST_CHECKS.text)));
});

const createReviewOfTheChange = () => {
  const { repository } = scratchChange(CODE_BEFORE_THE_CHANGE, CHANGE);
  return { review: ReviewByFailure.withAnOwnCheck({ needs: "{ name: 1 }" }), repository };
};

async function assertThatTheCartsAreAsked(review) {
  const { askedCalls } = await review.finish(() => ({ lacks: false }));
  const messages = listMessages(askedCalls);
  assert.ok(messages.some(message => message.includes("countCarts")), messages.join("\n---\n"));
  assert.equal(messages.some(message => message.includes("countOrders")), false);
}

test("should ask about the changed code and write its coverage when the source is a range", async () => {
  // given
  const { review, repository } = createReviewOfTheChange();

  // when
  await review.extract(["--repo", repository, "--range", "main...change"]);

  // then
  await assertThatTheCartsAreAsked(review);
  assert.match(review.readFile("coverage.md"), /src\/carts\.js|countCarts/);
});

test("should ask about the named files alone when the source is a list of files", async () => {
  // given
  const { review, repository } = createReviewOfTheChange();

  // when
  await review.extract(["--repo", repository, "--files", CART_FILE]);

  // then
  await assertThatTheCartsAreAsked(review);
});

test("should ask about the code of a patch when no repository is given", async () => {
  // given
  const { review, repository } = createReviewOfTheChange();
  const patch = path.join(createTemporaryFolder("patch-"), "change.diff");
  fs.writeFileSync(patch, execFileSync("git", ["-C", repository, "diff", "main...change"], { encoding: "utf8" }));

  // when
  await review.extract(["--diff", patch]);

  // then
  await assertThatTheCartsAreAsked(review);
});

test("should list each abstraction and the lines that were not read when the source is a document", async () => {
  // given
  const review = ReviewByFailure.withAnOwnCheck();

  // when
  await review.extractText(GIFT_BOX_TEXT);

  // then
  const found = review.readFile("found.md");
  assert.match(found, /Gift Box/);
  assert.match(found, /Delivery/);
  assert.match(found, /NOT READ/);
});
