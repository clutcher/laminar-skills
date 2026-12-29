import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createFolder } from "./documentsFixture.mjs";
import { planTheReviewOfTheDocuments } from "./review-of-a-change-fixture.mjs";

const ORDERS = [
  "# Order service",
  "",
  "Takes an order from the cart to the parcel.",
  "",
  "## The states of an order",
  "",
  "| State | Text on the order page |",
  "| --- | --- |",
  "| `PAID` | \"Waiting to be packed\" |",
  "| `SENT` | \"On its way\" |",
  "",
  "## Contents",
  "",
  "- [The states of an order](#the-states-of-an-order)",
  "",
].join("\n");

const listItems = review => review.judgeCalls.map(call => [call.shownName, call.judgeType]);

test("should write the file of a section with its table", context => {
  // given
  const filesByPathMap = { "orders.md": ORDERS };

  // when
  const review = planTheReviewOfTheDocuments({ document: path.join(createFolder(context, filesByPathMap), "orders.md") });

  // then
  const file = review.judgeCalls[3].text;
  assert.equal(file, [
    "### U4 · section `The states of an order`",
    "",
    "Change: CREATED · path: orders.md · boundary rank: INTERNAL · production code",
    "",
    "Slice:",
    "```",
    "--- ownLines",
    "5: ## The states of an order",
    "6: ",
    "7: | State | Text on the order page |",
    "8: | --- | --- |",
    "9: | `PAID` | \"Waiting to be packed\" |",
    "10: | `SENT` | \"On its way\" |",
    "```",
    "",
    "Changed lines: 5-10",
    "",
  ].join("\n"));
});

test("should show the title as the whole of its sections without a table of contents", context => {
  // given
  const filesByPathMap = { "orders.md": ORDERS };

  // when
  const review = planTheReviewOfTheDocuments({ document: path.join(createFolder(context, filesByPathMap), "orders.md") });

  // then
  assert.match(review.judgeCalls[0].text, /1: # Order service\n2: \n3: Takes an order from the cart to the parcel\.\n5: ## The states of an order\n```/);
});

test("should hold the root and the paths of the documents in the facts of the run", context => {
  // given
  const filesByPathMap = { "orders.md": ORDERS };

  // when
  const documents = createFolder(context, filesByPathMap);
  const { runFacts } = planTheReviewOfTheDocuments({ document: path.join(documents, "orders.md") });

  // then
  assert.deepEqual([runFacts.mode, runFacts.target, runFacts.documents], ["DOCUMENT", documents, ["orders.md"]]);
});

test("should ask only the prevention judge about a text with no name", () => {
  // when
  const review = planTheReviewOfTheDocuments({ text: "-" }, { input: "Stock Keeper counts the books and sends the reminder mails" });

  // then
  assert.deepEqual(listItems(review), [["the text of the request", "judge-correctness-prevention"]]);
});

test("should judge a text with only a title by the 3 judges of a section", () => {
  // when
  const review = planTheReviewOfTheDocuments({ text: "-", title: "Stock Keeper" }, { input: "Counts the books." });

  // then
  assert.deepEqual(listItems(review).map(([, judgeType]) => judgeType), ["judge-simplicity-class", "judge-simplicity-class-inner-abstractions", "judge-correctness-prevention"]);
});

test("should judge each folder of documents and show its drawing", context => {
  // given
  const filesByPathMap = { "docs/orders.md": ORDERS, "docs/states.drawio": "" };

  // when
  const review = planTheReviewOfTheDocuments({ documents: path.join(createFolder(context, filesByPathMap), "docs") });

  // then
  const folderItems = listItems(review).filter(([, judgeType]) => judgeType.includes("module"));
  assert.equal(folderItems.length, 2);
  assert.match(review.judgeCalls.at(-1).text, /states\.drawio/);
});

test("should stop when a judge is named that no document allows", context => {
  // given
  const document = path.join(createFolder(context, { "orders.md": ORDERS }), "orders.md");

  // when
  const plan = () => planTheReviewOfTheDocuments({ document }, { judges: ["simplicity-method"] });

  // then
  assert.throws(plan, /a document allows only the judge types/);
});
