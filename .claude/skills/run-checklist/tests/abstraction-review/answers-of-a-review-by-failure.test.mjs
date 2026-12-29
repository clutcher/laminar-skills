import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { answerThatAPriceLacksIt, listMessages, readJson, ReviewByFailure, writeFile } from "./reviewByFailureFixture.mjs";

const GIFT_BOX_TEXT = "# Gift Box\n\nA gift box costs 12 for each customer.\n";

async function createReviewOfTheGiftBox(ownCheck, text = GIFT_BOX_TEXT) {
  const review = ReviewByFailure.withAnOwnCheck(ownCheck);
  await review.extractText(text);
  return review;
}

test("should set a finding apart with the reason of its decision when results gets the decided findings of the user", async () => {
  // given
  const review = await createReviewOfTheGiftBox();
  await review.finish(answerThatAPriceLacksIt);
  const [{ checkId, abstractionId }] = readJson(review.runFolder, "findings.json").findings;
  const decided = { checkId, abstractionId, scope: "abstraction", reason: "the shop sells in 1 currency", decidedBy: "the shop team", reasonClass: "accepted name" };
  const decidedFile = writeFile(review.userFolder, "decided.json", JSON.stringify({ version: 1, decided: [decided] }));

  // when
  const counts = await review.writeResults(["--decided", decidedFile]);

  // then
  const { findings, decidedFindings } = readJson(review.runFolder, "findings.json");
  assert.deepEqual([counts.findings, counts.decidedFindings, findings.length, decidedFindings.length], [1, 1, 0, 1]);
  assert.match(review.readFile("report.md"), /the shop sells in 1 currency/);
});

test("should name the calls and the dollars of the questions before any is asked when the review is planned", async () => {
  // given
  const review = await createReviewOfTheGiftBox({}, `${GIFT_BOX_TEXT}\n## Delivery\n\nThe delivery costs 5 for each box.\n`);

  // when
  const { lines } = await review.plan();
  const { calls, dollars, mostCalls, mostDollars } = JSON.parse(lines.at(-1).slice("RESULT ".length));
  const askedCalls = await review.ask(answerThatAPriceLacksIt);

  // then
  assert.equal(calls, askedCalls.length);
  assert.ok(dollars > 0);
  assert.ok(mostCalls > calls && mostDollars > dollars);
  assert.ok(lines.some(line => line.includes(`${calls} question call(s)`)), lines.join("\n"));
});

const createStepWithItsOwnMessage = `whichPricesLackIt: {
          ask: "SU1-which-prices-lack-a-currency",
          answer: { lacks: { type: "yesOrNo" } },
          writeMessage: ({ name, statements }) => "Prices of " + name + ": " + statements.length,
        }`;

test("should send the message that the script of the user writes when its step holds writeMessage", async () => {
  // given
  const review = await createReviewOfTheGiftBox({ step: createStepWithItsOwnMessage });

  // when
  const { askedCalls, counts } = await review.finish(answerThatAPriceLacksIt);

  // then
  assert.deepEqual(listMessages(askedCalls).map(message => message.trim()), ["Prices of Gift Box: 1"]);
  assert.equal(counts.findings, 1);
});

const STEP_ABOUT_EACH_INNER_PART = `whichPricesLackIt: {
          ask: "SU1-which-prices-lack-a-currency",
          about: "each inner part",
          sees: ["name", "innerPart"],
          answer: { lacks: { type: "yesOrNo" } },
        }`;

const NAME_THE_INNER_PARTS_THAT_LACK_IT = `({ whichPricesLackIt }, { innerParts }) => {
        const lacking = innerParts.filter((_, index) => whichPricesLackIt[index + 1]?.lacks);
        return lacking.length === 0 ? undefined : { why: "No currency in " + lacking.map(({ name }) => name).join(" and ") + ".", cites: {} };
      }`;

test("should ask a step 1 time for each inner abstraction when the step is about each inner part", async () => {
  // given
  const text = "# Gift Box\n\n## Delivery\n\nThe delivery costs 5 for each box.\n\n## Return\n\nA return costs 3 for each box.\n";
  const review = await createReviewOfTheGiftBox({ needs: "{ innerParts: 2 }", step: STEP_ABOUT_EACH_INNER_PART, decide: NAME_THE_INNER_PARTS_THAT_LACK_IT }, text);

  // when
  const { askedCalls, report } = await review.finish(({ message }) => ({ lacks: message.includes("Return") }));

  // then
  assert.equal(askedCalls.length, 2);
  assert.match(report, /No currency in Return\./);
});

const ASK_THE_WRITER = `({ whichPricesLackIt }) => (whichPricesLackIt.lacks ? { consider: "Which currency does the price have?", cites: { statements: [1] } } : undefined)`;

test("should print a question to the writer apart from the findings when the text does not settle it", async () => {
  // given
  const review = await createReviewOfTheGiftBox({ decide: ASK_THE_WRITER });

  // when
  const { counts, report } = await review.finish(answerThatAPriceLacksIt);

  // then
  assert.deepEqual([counts.findings, counts.considerations], [0, 1]);
  assert.match(report, /## To consider[\s\S]*Which currency does the price have\?/);
});

test("should name the failure of the user in the report when its marker is new", async () => {
  // given
  const review = await createReviewOfTheGiftBox();

  // when
  const { report } = await review.finish(answerThatAPriceLacksIt);

  // then
  assert.match(report, /Price Without Unit/);
  assert.equal(readJson(review.runFolder, "findings.json").findings[0].failure, "Price Without Unit");
});

test("should stop before a call when the document changed after the plan", async () => {
  // given
  const review = ReviewByFailure.withAnOwnCheck();
  const document = writeFile(review.userFolder, "gift-box.md", GIFT_BOX_TEXT);
  await review.extract(["--document", document]);
  await review.plan();
  fs.appendFileSync(document, "\nA ribbon costs 2.\n");

  // when
  const { exitCode, errorLines } = await review.run(["next", "--run", review.runFolder, "--approved"]);

  // then
  assert.equal(exitCode, 1);
  assert.match(errorLines.join("\n"), /gift-box\.md.*changed/);
  assert.equal(fs.existsSync(path.join(review.runFolder, "stages", "1.1.workflow.js")), false);
});

test("should refuse the run folder and keep its files when it holds files of the user", async () => {
  // given
  const review = ReviewByFailure.withAnOwnCheck();
  const notes = writeFile(review.runFolder, "report.md", "the words of the user");

  // when
  const { exitCode, errorLines } = await review.run(["extract", "--by-failure", "--text", "-", "--run", review.runFolder], GIFT_BOX_TEXT);

  // then
  assert.equal(exitCode, 2);
  assert.match(errorLines[0], /is not empty and holds no earlier run of this review/);
  assert.deepEqual([fs.readdirSync(review.runFolder), fs.readFileSync(notes, "utf8")], [["report.md"], "the words of the user"]);
});

test("should ask a call again and take its second answer when the first answer is out of form", async () => {
  // given
  const review = await createReviewOfTheGiftBox();
  const answers = [{ lacks: "perhaps" }, { lacks: true }];

  // when
  const { askedCalls, counts } = await review.finish(() => answers.shift());

  // then
  assert.equal(askedCalls.length, 2);
  assert.equal(askedCalls[0].callHash, askedCalls[1].callHash);
  assert.deepEqual([counts.findings, counts.notJudged], [1, 0]);
});
