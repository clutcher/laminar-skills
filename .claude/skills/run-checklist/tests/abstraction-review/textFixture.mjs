import fs from "node:fs";
import path from "node:path";
import { EXTRACT_SCRIPTS_FOLDER } from "./documentExtractFixture.mjs";
import { REVIEW_DOCUMENT_SCRIPTS_FOLDER } from "./abstractionsFixture.mjs";

const { DocumentOutline } = await import(path.join(REVIEW_DOCUMENT_SCRIPTS_FOLDER, "extract/DocumentOutline.mjs"));
const { saveTextAnswers } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextStageStep.mjs"));
const { createTextGroups } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextGroups.mjs"));
const { TEXT_QUESTIONS } = await import(path.join(EXTRACT_SCRIPTS_FOLDER, "text/TextQuestions.mjs"));

export const CHEESE_SHOP_LINES = Object.freeze([
  "# Cheese shop",
  "",
  "## Orders",
  "",
  "The Order service takes an order, e.g. Gouda. It writes the",
  "pick list.",
  "",
  "- **Pick list:** the cheeses of 1 order",
  "  - Label printer - prints 1 label",
  "- Prints the list every morning.",
  "",
  "| Service | Owns |",
  "|---|---|",
  "| Order service | orders |",
  "|  | carts |",
]);

export function createGroupsOfTheLines(lines) {
  const outline = new DocumentOutline("/cheese-shop", "design.md", lines);
  return createTextGroups(outline, outline.listStatedParts());
}

export const createQuestionsWithFakeAgents = () =>
  Object.fromEntries(Object.entries(TEXT_QUESTIONS).map(([ask, question]) => [ask, { ...question, agentType: `fake-${ask}`, agentText: `agent of ${ask}` }]));

export const readAskOfTheCall = ({ agentType }) => agentType.slice("fake-".length);

export const createPlainAnswer = call => createPlainAnswerOfTheAsk(readAskOfTheCall(call), call.shownFields);

const createPlainAnswerOfTheAsk = (ask, fields) =>
  ({
    "EA1-what-each-column-holds": () => ({ columns: fields.columns.map(({ number }) => ({ number, holds: "label" })) }),
    "EA2-what-each-list-item-is": () => ({ items: fields.items.map(({ number }) => ({ number, starts: "statement" })) }),
    "EA3-which-things-are-named": () => ({ names: [] }),
    "EA4-which-rules-are-stated": () => ({ sentences: fields.sentences.map(({ number }) => ({ number, rule: "none" })) }),
    "EA8-whether-it-states-a-rule": () => ({ rule: "none" }),
    "EA5-how-things-relate": () => ({ relations: [] }),
    "EA6-what-is-said-of-each-thing": () => ({ statements: [] }),
    "EA7-which-things-are-described": () => ({ things: fields.names.map(({ number }) => ({ number, part: "described" })) }),
  })[ask]();

const STATES = "states";

export function createAnswersOnTheRules(rules, groupNumber = 1) {
  const answerOfTheGroup = { askedPart: { ask: "EA4-which-rules-are-stated", groupNumber }, answer: { sentences: rules.map(({ number, rule }) => ({ number, rule })) } };
  const answersOnEachSentence = rules
    .filter(({ rule }) => rule === STATES)
    .map(({ number, ruleAlone = STATES }) => ({ askedPart: { ask: "EA8-whether-it-states-a-rule", groupNumber, sentenceNumber: number }, answer: { rule: ruleAlone } }));
  return [answerOfTheGroup, ...answersOnEachSentence];
}

export function answerTheOpenStage(runFolder, createAnswer = createPlainAnswer) {
  const { calls } = JSON.parse(fs.readFileSync(path.join(runFolder, "extraction", "open-stage.json"), "utf8"));
  return saveTextAnswers(runFolder, { answers: calls.map(call => ({ callHash: call.callHash, answer: createAnswer(call) })) });
}
