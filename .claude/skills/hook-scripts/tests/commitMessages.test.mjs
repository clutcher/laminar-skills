import test from "node:test";
import assert from "node:assert/strict";
import { BODY_LIMIT, LONG_TITLE_REASON, TITLE_LIMIT, messageRefusalOf } from "../scripts/rules/CommitMessages.mjs";

function wordOf(text) {
  return { text, rawText: text, expands: false };
}

function getRefusalOfMessage(...messageParagraphs) {
  const commitArguments = messageParagraphs.flatMap((paragraph) => [wordOf("-m"), wordOf(paragraph)]);

  return messageRefusalOf({ commitArguments, heredocs: [], hereStrings: [], workingFolder: "." });
}

test("should accept a Conventional Commits title alone", () => {
  assert.equal(getRefusalOfMessage("fix(review): read a moved call as outside the change"), null);
});

test("should accept a title with a breaking mark and a body of 1 blank line", () => {
  assert.equal(getRefusalOfMessage("feat!: drop the old flag", "The old flag hid a state that no caller read."), null);
});

test("should refuse a title that is no Conventional Commits title", () => {
  assert.match(getRefusalOfMessage("update the readme"), /is not a Conventional Commits title/);
});

test("should refuse a type that is not allowed", () => {
  assert.match(getRefusalOfMessage("feature: add the flag"), /the type "feature" is not allowed/);
});

test("should refuse an upper case type", () => {
  assert.match(getRefusalOfMessage("Fix: add the flag"), /the type "Fix" is not allowed/);
});

test("should refuse an empty scope", () => {
  assert.match(getRefusalOfMessage("fix(): add the flag"), /the scope is empty/);
});

test("should refuse a title that ends with a period", () => {
  assert.match(getRefusalOfMessage("fix: add the flag."), /ends with a period/);
});

test("should refuse a title of more than the limit", () => {
  assert.equal(getRefusalOfMessage(`fix: ${"x".repeat(TITLE_LIMIT)}`), LONG_TITLE_REASON);
});

test("should accept a title of exactly the limit", () => {
  assert.equal(getRefusalOfMessage(`fix: ${"x".repeat(TITLE_LIMIT - "fix: ".length)}`), null);
});

test("should refuse text that follows the title directly", () => {
  assert.match(getRefusalOfMessage("fix: add the flag\nthe body starts too early"), /followed directly by text/);
});

test("should refuse a body of more than the limit", () => {
  assert.match(getRefusalOfMessage("fix: add the flag", "y".repeat(BODY_LIMIT + 1)), /the body is 501 characters long/);
});

test("should accept a body of exactly the limit", () => {
  assert.equal(getRefusalOfMessage("fix: add the flag", "y".repeat(BODY_LIMIT)), null);
});

test("should refuse a Co-Authored-By trailer in the body", () => {
  assert.match(getRefusalOfMessage("fix: add the flag", "Co-Authored-By: Someone <someone@example.com>"), /attribution trailer/);
});

test("should refuse a generated-with link in the body", () => {
  assert.match(getRefusalOfMessage("fix: add the flag", "Generated with [Claude Code](https://claude.ai/code)"), /attribution trailer/);
});

test("should refuse an attribution given as a --trailer option", () => {
  const commitArguments = [wordOf("-m"), wordOf("fix: add the flag"), wordOf("--trailer"), wordOf("Co-Authored-By: Someone <someone@example.com>")];

  assert.match(messageRefusalOf({ commitArguments, heredocs: [], hereStrings: [], workingFolder: "." }), /attribution trailer/);
});

test("should say nothing where the commit reuses a message and gives none", () => {
  assert.equal(messageRefusalOf({ commitArguments: [wordOf("--amend"), wordOf("--no-edit")], heredocs: [], hereStrings: [], workingFolder: "." }), null);
});
