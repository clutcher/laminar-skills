import test from "node:test";
import assert from "node:assert/strict";
import { BANNED_PROMPT_SOURCE, FixtureRepository } from "./support/FixtureRepository.mjs";

const CASE_FILE_PATH = "plugins/laminar/evals/review/loan-limits-checked-twice/change.diff";

test("should pass and note 0 projects registered when no client word file is set and no project folder exists", (context) => {
  // given
  const repository = new FixtureRepository().writeFile(CASE_FILE_PATH, "+ public class LoanLimits {\n");
  context.after(() => repository.remove());

  // when
  const result = repository.check("client-words");

  // then
  assert.deepEqual(result.skipped, []);
  assert.deepEqual(result.notes, [{ check: "client-words", text: "0 projects registered" }]);
  assert.deepEqual(result.items, []);
  assert.equal(result.exitCode, 0);
});

test("should report nothing when no file under plugins holds a client word", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(CASE_FILE_PATH, "+ public class LoanLimits {\n")
    .writeClientWords(["Northwind"]);
  context.after(() => repository.remove());

  // when
  const result = repository.check("client-words");

  // then
  assert.deepEqual(result.places, []);
  assert.deepEqual(result.skipped, []);
});

test("should report a defect in every file, the workspace too, when it holds a client word in any letter case, apart from the records the config leaves out", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(CASE_FILE_PATH, "+ package com.northwind.loans;\n+ public class LoanLimits {\n")
    .writeFile("README.md", "NORTHWIND is outside the plugins folder.\n")
    .writeFile(".workspace/reports/loans.md", "Northwind is named in a working note.\n")
    .writeFile(".workspace/reports/2026-10-29-rules-step-1.md", "Northwind is quoted in a dated record.\n")
    .writeClientWords(["Northwind"])
    .writeLocalSettings((localSettings) => ({ ...localSettings, leftOut: { clientWords: [{ path: ".workspace/reports/2026-10-29-rules-step-1.md", reason: "a dated record of the rules step 1" }] } }));
  context.after(() => repository.remove());

  // when
  const result = repository.check("client-words");

  // then
  assert.deepEqual(result.places.sort(), [".workspace/reports/loans.md:1 client-word", "README.md:1 client-word", `${CASE_FILE_PATH}:1 client-word`]);
  assert.equal(result.exitCode, 1);
});

test("should never print a word of the client word file when it reports it", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile("LICENSE", "Copyright Northwind-orders\n")
    .writeClientWords(["Northwind-orders"]);
  context.after(() => repository.remove());

  // when
  const result = repository.check("client-words");

  // then
  assert.equal(result.items.length, 1);
  assert.doesNotMatch(result.items[0].message, /Northwind/i);
});

const IGNORE_EVERY_ROOT_ENTRY_BUT_THE_PLUGINS = "/*\n!/.gitignore\n!/plugins/\n";

test("should report a client word in the maintainer files that git ignores when every file is checked", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(".gitignore", IGNORE_EVERY_ROOT_ENTRY_BUT_THE_PLUGINS)
    .writeFile("AGENTS.md", "The Northwind repository is never named here.\n")
    .writeFile(".claude/rules/prose.md", "Write for Northwind readers.\n")
    .writeFile(".workspace/briefs/loans.md", "Measure the review on Northwind.\n")
    .writeFile("drafts/notes.md", "A Northwind note outside the maintainer files.\n")
    .writeClientWords(["Northwind"]);
  context.after(() => repository.remove());

  // when
  const result = repository.check("client-words");

  // then
  assert.deepEqual(result.places.sort(), [".claude/rules/prose.md:1 client-word", ".workspace/briefs/loans.md:1 client-word", "AGENTS.md:1 client-word"]);
  assert.equal(result.exitCode, 1);
});

test("should pass a dated record that the config leaves out when git ignores it", (context) => {
  // given
  const recordPath = ".workspace/reports/2026-10-20-first-measure.md";
  const repository = new FixtureRepository()
    .writeConfig((config) => ({ ...config, scopes: { ...config.scopes, clientWordsLeftOut: [{ path: recordPath, reason: "a dated record that quotes the first measure" }] } }))
    .writeFile(".gitignore", IGNORE_EVERY_ROOT_ENTRY_BUT_THE_PLUGINS)
    .writeFile(recordPath, "The first measure ran on Northwind.\n")
    .writeClientWords(["Northwind"]);
  context.after(() => repository.remove());

  // when
  const result = repository.check("client-words");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should not read a file under a node_modules folder when it stands among the maintainer files", (context) => {
  // given
  const repository = new FixtureRepository()
    .writeFile(".gitignore", IGNORE_EVERY_ROOT_ENTRY_BUT_THE_PLUGINS)
    .writeFile(".claude/node_modules/ajv/README.md", "Sponsored by Northwind.\n")
    .writeClientWords(["Northwind"]);
  context.after(() => repository.remove());

  // when
  const result = repository.check("client-words");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.filesRead["client-words"], 1);
});

test("should leave out the scratch folder .workspace/tmp/ and report the same words in another ignored workspace file", (context) => {
  // given
  const scratchLine = `Measure the review on Northwind; the prompt was ${BANNED_PROMPT_SOURCE}.\n`;
  const repository = new FixtureRepository()
    .writeFile(".gitignore", IGNORE_EVERY_ROOT_ENTRY_BUT_THE_PLUGINS)
    .writeFile(".workspace/tmp/loan-limits/notes.md", scratchLine)
    .writeFile(".workspace/briefs/loans.md", scratchLine)
    .writeClientWords(["Northwind"]);
  context.after(() => repository.remove());

  // when
  const result = repository.check("client-words,banned-strings");

  // then
  assert.deepEqual(result.places.sort(), [".workspace/briefs/loans.md:1 banned-string", ".workspace/briefs/loans.md:1 client-word"]);
  assert.equal(result.exitCode, 1);
});

test("should leave out a .jsonl log under .workspace/ and report an .md file beside it and a .jsonl file outside .workspace/", (context) => {
  // given
  const logLine = `Measure the review on Northwind; the prompt was ${BANNED_PROMPT_SOURCE}.\n`;
  const repository = new FixtureRepository()
    .writeFile(".gitignore", IGNORE_EVERY_ROOT_ENTRY_BUT_THE_PLUGINS)
    .writeFile(".workspace/run.jsonl", logLine)
    .writeFile(".workspace/runs/first/transcript.jsonl", logLine)
    .writeFile(".workspace/runs/first/notes.md", logLine)
    .writeFile(".claude/logs/run.jsonl", logLine)
    .writeClientWords(["Northwind"]);
  context.after(() => repository.remove());

  // when
  const result = repository.check("client-words,banned-strings");

  // then
  assert.deepEqual(result.places.sort(), [
    ".claude/logs/run.jsonl:1 banned-string",
    ".claude/logs/run.jsonl:1 client-word",
    ".workspace/runs/first/notes.md:1 banned-string",
    ".workspace/runs/first/notes.md:1 client-word",
  ]);
});
