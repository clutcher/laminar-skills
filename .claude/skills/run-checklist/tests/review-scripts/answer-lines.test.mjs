import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { AnswerLines } = await import(path.join(scripts, "review/findings/lines/AnswerLines.mjs"));
const { findGivenInput } = await import(path.join(scripts, "review/findings/second-look/GivenInput.mjs"));

const REFUSAL = "    if (state == State.PAID) throw new AlreadyPaid();";
const ORDER_LINES = ["class Order {", "  void pay() {", REFUSAL, "    state = State.PAID;", "  }", "}"];

// The answers of this file name a repository, where no line shown to a judge is read.
const NO_SHOWN_LINES = undefined;

function answerLinesOfTheShop() {
  const root = createTemporaryFolder("answer-lines-");
  const target = path.join(root, "shop");
  fs.mkdirSync(path.join(target, "src"), { recursive: true });
  fs.writeFileSync(path.join(target, "src/Order.java"), ORDER_LINES.join("\n"));
  fs.writeFileSync(path.join(root, "Secret.java"), REFUSAL);
  const runFacts = { mode: "REPOSITORY", target };
  return { target, answerLines: new AnswerLines(findGivenInput(runFacts, root), NO_SHOWN_LINES) };
}

test("should hold a quoted line when the file has its text at that line", () => {
  // given
  const { answerLines } = answerLinesOfTheShop();

  // when
  const place = answerLines.checkQuotedLine({ file: "src/Order.java", line: 3, text: REFUSAL.trim() });

  // then
  assert.deepEqual(place, { file: "src/Order.java", line: 3, text: REFUSAL.trim() });
});

test("should give the right line and the path from the root when the text stands at another line and the file is named by its whole path", () => {
  // given
  const { target, answerLines } = answerLinesOfTheShop();

  // when
  const place = answerLines.checkQuotedLine({ file: path.join(target, "src/Order.java"), line: 9, text: "throw new AlreadyPaid();" });

  // then
  assert.deepEqual(place, { file: "src/Order.java", line: 3, text: "throw new AlreadyPaid();" });
});

test("should hold a quote of 2 lines when they follow each other in the file", () => {
  // given
  const { answerLines } = answerLinesOfTheShop();

  // when
  const place = answerLines.checkQuotedLine({ file: "src/Order.java", line: 3, text: `${REFUSAL}\n    state = State.PAID;` });

  // then
  assert.equal(place.line, 3);
});

const QUOTES_NOT_IN_THE_INPUT = [
  ["text that nobody wrote", { file: "src/Order.java", line: 3, text: "if (state == State.SHIPPED) return;" }],
  ["a short piece of a line", { file: "src/Order.java", line: 3, text: "state" }],
  ["a file that does not exist", { file: "src/Cart.java", line: 3, text: REFUSAL }],
  ["a file outside the root", { file: "../Secret.java", line: 1, text: REFUSAL }],
  ["no text", { file: "src/Order.java", line: 3, text: "" }],
];

for (const [name, quoted] of QUOTES_NOT_IN_THE_INPUT) {
  test(`should not hold the quote when it is ${name}`, () => {
    // given
    const { answerLines } = answerLinesOfTheShop();

    // when
    const place = answerLines.checkQuotedLine(quoted);

    // then
    assert.equal(place, null);
  });
}
