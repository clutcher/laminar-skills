import fs from "node:fs";
import path from "node:path";
import { answerEachStage, readResultOfTheReview, runTheReview } from "./commandLineFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";

const CHECKS_FOLDER_NAME = "shop-checks";

export const AGENT_OF_THE_OWN_CHECK = `ab-arm-${CHECKS_FOLDER_NAME}-su1-which-prices-lack-a-currency`;

const CURRENCY_STEP = `whichPricesLackIt: {
          ask: "SU1-which-prices-lack-a-currency",
          sees: ["name", "statements"],
          answer: { lacks: { type: "yesOrNo" } },
        }`;

const FINDING_WHERE_A_PRICE_LACKS_IT = `({ whichPricesLackIt }) => (whichPricesLackIt.lacks ? { why: "A price says no currency.", cites: { statements: [1] } } : undefined)`;

const writeScriptOfTheShop = ({ step, needs, decide }) => `export const SU = {
  failure: "Price Without Unit",
  question: "Does each price say its currency?",
  questionSource: "the review's own",
  search: null,
  decideByModel: null,
  checks: {
    priceWithNoCurrency: {
      guide: "Write the currency beside each price.",
      guideSource: "the review's own",
      needs: ${needs},
      steps: { ${step} },
      decide: ${decide},
    },
  },
};
`;

const AGENT_OF_THE_QUESTION = `---
name: ${AGENT_OF_THE_OWN_CHECK}
description: "Answers 1 question on 1 text of the shop."
model: haiku
effort: low
tools: []
---

You answer 1 question on a text under review.

## The question

Does a price in the statements lack its currency?
`;

export function writeFile(folder, fileName, text) {
  const filePath = path.join(folder, fileName);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, text);
  return filePath;
}

export const readJson = (...names) => JSON.parse(fs.readFileSync(path.join(...names), "utf8"));

const giveNoAnswer = () => undefined;

// 1 review by failure in a folder of a user, asked only through the 4 commands. The user also has a folder with 1 check of their own, whose 1 answer is a yes or a no.
export class ReviewByFailure {
  constructor(userFolder = createTemporaryFolder("shop-of-the-user-")) {
    this.userFolder = userFolder;
    this.runFolder = path.join(createTemporaryFolder("run-by-failure-"), "run");
  }

  static withAnOwnCheck({ step = CURRENCY_STEP, needs = "{ statements: 1 }", decide = FINDING_WHERE_A_PRICE_LACKS_IT } = {}, userFolder) {
    const review = new ReviewByFailure(userFolder);
    review.checksFolder = path.join(review.userFolder, CHECKS_FOLDER_NAME);
    writeFile(review.checksFolder, "SU.mjs", writeScriptOfTheShop({ step, needs, decide }));
    writeFile(review.checksFolder, "Failures.mjs", `export const Failures = { SU: "Price Without Unit" };\n`);
    writeFile(review.userFolder, `.claude/agents/ab-arm-${CHECKS_FOLDER_NAME}-SU1-which-prices-lack-a-currency.md`, AGENT_OF_THE_QUESTION);
    return review;
  }

  run(words, text) {
    return runTheReview(words, this.userFolder, text);
  }

  readResult(words, text) {
    return readResultOfTheReview(words, this.userFolder, text);
  }

  // No agent answers the text stages, so the headings and the texts below them are read by the script alone.
  async extract(sourceWords, text) {
    const extracted = await this.readResult(["extract", "--by-failure", "--run", this.runFolder, ...sourceWords], text);
    return answerEachStage(extracted, ["extract", "--by-failure", "--run", this.runFolder], this.userFolder, giveNoAnswer);
  }

  extractText(text) {
    return this.extract(["--text", "-"], text);
  }

  plan(words = []) {
    return this.run(["plan", "--run", this.runFolder, ...(this.checksFolder === undefined ? [] : ["--checks-folder", this.checksFolder]), ...words]);
  }

  async ask(createAnswer) {
    const approved = await this.readResult(["next", "--run", this.runFolder, "--approved"]);
    return answerEachStage(approved, ["next", "--run", this.runFolder], this.userFolder, createAnswer);
  }

  writeResults(words = []) {
    return this.readResult(["results", "--run", this.runFolder, ...words]);
  }

  async finish(createAnswer, { plan = [], results = [] } = {}) {
    await this.plan(plan);
    const askedCalls = await this.ask(createAnswer);
    return { askedCalls, counts: await this.writeResults(results), report: this.readFile("report.md") };
  }

  readFile(fileName) {
    return fs.readFileSync(path.join(this.runFolder, fileName), "utf8");
  }

  listNames() {
    return readJson(this.runFolder, "abstractions.json").abstractions.map(({ name }) => name);
  }
}

export const answerThatAPriceLacksIt = () => ({ lacks: true });

export const listMessages = calls => calls.map(({ message }) => message);
