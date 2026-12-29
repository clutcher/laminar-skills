import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { answerTheRun, runReviewCommand } from "./answered-review-fixture.mjs";
import { readPlannedReview } from "./review-of-a-change-fixture.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const DOCUMENT_BY_PATH_MAP = {
  "orders.md": [
    "# Order service", "", "The shop sells tools.", "",
    "## Items in stock", "", "The shelf holds the stock and the price of each item.", "",
    "## C# client", "", "The client reads the orders of a customer.", "",
    "## Version 2.0", "", "A refused order can carry a price.", "",
    "## Rollout", "", "The shop starts with 1 city.", "",
  ],
  "returns.md": ["# Returns", "", "The shop takes tools back.", "", "## Rollout", "", "Returns start 1 month later.", ""],
};

function writeShopDocuments(root, documentByPathMap) {
  for (const [documentPath, lines] of Object.entries(documentByPathMap)) {
    fs.mkdirSync(path.dirname(path.join(root, documentPath)), { recursive: true });
    fs.writeFileSync(path.join(root, documentPath), lines.join("\n"));
  }
}

async function reviewDocuments(listFindings, { documents = DOCUMENT_BY_PATH_MAP, otherFiles = {}, answers } = {}) {
  const root = createTemporaryFolder("document-run-");
  const shop = path.join(root, "shop");
  const runFolder = path.join(root, "run");
  writeShopDocuments(shop, { ...documents, ...otherFiles });
  const paths = Object.keys(documents);
  const source = paths.length === 1 ? ["--by-judges", "--document", path.join(shop, paths[0])] : ["--documents", shop];
  await runReviewCommand(["extract", "--run", runFolder, ...source], root);
  await runReviewCommand(["plan", "--run", runFolder], root);

  const { judgeCalls } = readPlannedReview(runFolder);
  const findCodeUnderReview = (shownName, judgeType, file) => judgeCalls
    .find(call => call.shownName === shownName && call.judgeType === judgeType && (!file || call.path === file)).id;
  return answerTheRun(runFolder, { findings: listFindings(findCodeUnderReview), answers });
}

const CLASS_JUDGE = "judge-simplicity-class";
const PREVENTION_JUDGE = "judge-correctness-prevention";

const findingOn = (judgeCallId, check, file, line, fields = {}) => ({ judgeCallId, check, summary: `The text on line ${line} is a defect.`, confidence: "high", evidence: [{ file, lines: [line] }], ...fields });

const DIRECTION_BY_CHECK = [
  ["S2", CLASS_JUDGE, "Encapsulate: rename the heading for what its text holds, or move that text to the section that its name fits."],
  ["S5", CLASS_JUDGE, "Restore single level of abstraction: give the details a heading of their own, or move them to the section they belong to."],
  ["CP1", PREVENTION_JUDGE, "Encapsulate: state each case by a name of its own, with what may stand beside it."],
  ["CP3", PREVENTION_JUDGE, "Encapsulate: name the 1 part that may change this state, and the changes it refuses."],
  ["CP4", PREVENTION_JUDGE, "Encapsulate: say what this input gives, so the caller needs no special case."],
  ["CP7", PREVENTION_JUDGE, "Encapsulate: say what stops here and who is told."],
];

const ONE_DOCUMENT = { documents: { "orders.md": DOCUMENT_BY_PATH_MAP["orders.md"] } };

for (const [check, judgeType, direction] of DIRECTION_BY_CHECK) {
  test(`should print the direction for a document when a section holds a finding of ${check}`, async () => {
    // when
    const { review } = await reviewDocuments(findCodeUnderReview => [findingOn(findCodeUnderReview("Items in stock", judgeType), check, "orders.md", 7)], ONE_DOCUMENT);

    // then
    assert.ok(review.includes("1. Section `Items in stock` in `orders.md`, line 7\n"), review);
    assert.ok(review.includes(`   - Direction: ${direction}\n`), review);
  });
}

test("should keep a heading whole when it holds the word in, a number sign or a full stop", async () => {
  // when
  const reviewed = await reviewDocuments(findCodeUnderReview => [
    findingOn(findCodeUnderReview("Items in stock", CLASS_JUDGE), "S5", "orders.md", 7),
    findingOn(findCodeUnderReview("C# client", CLASS_JUDGE), "S5", "orders.md", 11),
    findingOn(findCodeUnderReview("Version 2.0", CLASS_JUDGE), "S5", "orders.md", 15),
  ], ONE_DOCUMENT);
  const { review } = reviewed;
  const [refuteFile] = reviewed.listFilesOf("refuter");

  // then
  assert.deepEqual(review.match(/^\d+\. .*$/gm), [
    "1. Section `Items in stock` in `orders.md`, line 7",
    "2. Section `C# client` in `orders.md`, line 11",
    "3. Section `Version 2.0` in `orders.md`, line 15",
  ]);
  assert.ok(refuteFile.startsWith("Finding: Items in stock · SECTION\n"));
});

test("should name the document of each section and keep the 2 apart when 2 documents hold the same heading", async () => {
  // when
  const { review } = await reviewDocuments(findCodeUnderReview => [
    findingOn(findCodeUnderReview("Rollout", CLASS_JUDGE, "orders.md"), "S2", "orders.md", 19),
    findingOn(findCodeUnderReview("Rollout", CLASS_JUDGE, "returns.md"), "S2", "returns.md", 7),
  ]);

  // then
  assert.deepEqual(review.match(/^\d+\. .*$/gm), ["1. Section `Rollout` in `orders.md`, line 19", "2. Section `Rollout` in `returns.md`, line 7"]);
});

test("should speak of documents, name what was not read and leave out the words of code when the run read a folder", async () => {
  // when
  const { review, evidence } = await reviewDocuments(
    findCodeUnderReview => [findingOn(findCodeUnderReview("Rollout", CLASS_JUDGE, "orders.md"), "S2", "orders.md", 19)],
    { otherFiles: { "states.drawio": ["<mxfile/>"] } },
  );

  // then
  assert.ok(review.startsWith("**Run** · documents mode, "), review);
  assert.ok(review.includes("\nThe review read 7 sections of 2 documents, `orders.md` and `returns.md`.\n"), review);
  assert.ok(review.includes("\nA finding on a name, or on a part that has no name, is to be fixed like every other finding.\n"));
  assert.match(review.split("## Limits")[1], /does not check whether the design meets its requirements[^]*The review did not read `states\.drawio` \(/);
  assert.ok(!/Production code|tax formula|The change/.test(review), review);
  assert.ok(evidence.includes("## What was read") && !/Cause:|## The change|Correctness · Detection|I\/O ends/.test(evidence), evidence);
  assert.match(evidence.split("## Not read")[1], /^\n\n- `states\.drawio` \(/);
});

test("should keep a finding on a folder as a finding when the names of its documents hold a space", async () => {
  // given
  const documents = { "docs/late orders.md": DOCUMENT_BY_PATH_MAP["orders.md"], "docs/tool returns.md": DOCUMENT_BY_PATH_MAP["returns.md"] };

  // when
  const { review } = await reviewDocuments(findCodeUnderReview => [
    findingOn(findCodeUnderReview("docs", "judge-simplicity-module"), "S5", "docs/late orders.md", 0, { belongingAnswers: ["docs/late orders.md: detail of orders"] }),
  ], { documents });

  // then
  assert.ok(review.includes("1. Module `docs`"), review);
  assert.ok(!review.includes("## To consider"), review);
});

test("should ask the open question and drop the answered question when the answer finder answered on a document", async () => {
  // given
  const answers = [
    { question: 1, cases: [{ case: "another city", asks: "what holds", proof: "stated rule", result: "ruled out", line: { file: "orders.md", line: 19, text: "The shop starts with 1 city." } }], openQuestion: "" },
    { question: 2, cases: [{ case: "the price", asks: "what holds", proof: "none", result: "open", line: { file: "", line: 0, text: "" } }], openQuestion: "Does a refused order keep its price?" },
  ];

  // when
  const { review, evidence } = await reviewDocuments(findCodeUnderReview => [
    findingOn(findCodeUnderReview("Items in stock", PREVENTION_JUDGE), "CP3", "orders.md", 7, { consider: "Who may change the stock?" }),
    findingOn(findCodeUnderReview("Version 2.0", PREVENTION_JUDGE), "CP3", "orders.md", 15, { consider: "Is the price of a refused order removed?" }),
  ], { ...ONE_DOCUMENT, answers });

  // then
  assert.ok(review.includes("   - Protect the State: Does a refused order keep its price?\n"), review);
  assert.ok(!review.includes("Who may change the stock?") && !review.includes("Is the price of a refused order removed?"), review);
  assert.ok(review.includes("1 to consider") && review.includes("1 answered by the input"), review);
  assert.ok(evidence.split("## Answered by the input")[1].includes("- another city: ruled out · `orders.md:19`: The shop starts with 1 city."), evidence);
});

const INNER_ABSTRACTIONS_JUDGE = "judge-simplicity-class-inner-abstractions";

const quotingLines = lines => ({ evidence: [{ file: "orders.md", lines }] });

test("should name the lines of the fault and not the line of the heading when a claim quotes both", async () => {
  // when
  const { review } = await reviewDocuments(findCodeUnderReview => [findingOn(findCodeUnderReview("Order service", CLASS_JUDGE), "S5", "orders.md", 1, quotingLines([1, 3, 5, 9]))], ONE_DOCUMENT);

  // then
  assert.ok(review.includes("1. Section `Order service` in `orders.md`, lines 3, 5 and 9\n"), review);
});

test("should name the lines of each claim beside it when 1 section holds 2 claims", async () => {
  // when
  const { review } = await reviewDocuments(findCodeUnderReview => [
    findingOn(findCodeUnderReview("Order service", CLASS_JUDGE), "S5", "orders.md", 3),
    findingOn(findCodeUnderReview("Order service", INNER_ABSTRACTIONS_JUDGE), "S5", "orders.md", 9),
  ], ONE_DOCUMENT);

  // then
  assert.ok(review.includes("1. Section `Order service` in `orders.md`, lines 3 and 9\n   - Unnamed Part Failure, line 3: The text on line 3 is a defect.\n   - Unnamed Part Failure, line 9: The text on line 9 is a defect.\n"), review);
});

test("should print 1 claim when both class judges name the same lines of a section and 1 of them also quotes the heading", async () => {
  // when
  const { review } = await reviewDocuments(findCodeUnderReview => [
    findingOn(findCodeUnderReview("Items in stock", CLASS_JUDGE), "S5", "orders.md", 7, { ...quotingLines([5, 7]), belongingAnswers: ["the shelf (line 7): no, it is a price"] }),
    findingOn(findCodeUnderReview("Items in stock", INNER_ABSTRACTIONS_JUDGE), "S5", "orders.md", 7, { details: ["The price paragraph"] }),
  ], ONE_DOCUMENT);

  // then
  assert.equal(review.match(/Unnamed Part Failure/g).length, 1, review);
  assert.ok(review.includes("findings: 1 kept"), review);
});

test("should join the 2 class judges to 1 claim with both checks when they file the same lines under 2 checks", async () => {
  // when
  const { review } = await reviewDocuments(findCodeUnderReview => [
    findingOn(findCodeUnderReview("Items in stock", CLASS_JUDGE), "S2", "orders.md", 7, quotingLines([5, 7])),
    findingOn(findCodeUnderReview("Items in stock", INNER_ABSTRACTIONS_JUDGE), "S5", "orders.md", 7),
  ], ONE_DOCUMENT);

  // then
  assert.ok(review.includes("   - Prediction Failure / Unnamed Part Failure: "), review);
  assert.ok(review.includes("findings: 1 kept"), review);
});

test("should print no scope line when the user narrowed nothing, and name the 3 questions that no judge of a document asks", async () => {
  // when
  const { review } = await reviewDocuments(() => [], ONE_DOCUMENT);

  // then
  assert.ok(!review.includes("**Scope**"), review);
  assert.match(review.split("## Limits")[1], /several places hold the same decision[^]*1 request for each item of a list[^]*details that belong inside/);
});
