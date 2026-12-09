import test from "node:test";
import assert from "node:assert/strict";
import { FixtureRepository } from "./support/FixtureRepository.mjs";
import { JUDGE_SECTIONS, METHOD_JUDGE_PATH, judgeBodyOf } from "./support/JudgeBodyFixture.mjs";

const UNQUOTED_ENTRY = "- Prediction Failure: a method that changes the state it reads is a prediction failure of its name.";
const PRINCIPLES_WITHOUT_A_QUOTE = ["### Principles", "", UNQUOTED_ENTRY, ""];
const ENTRY_LINE = 26;

function allowanceFor(line) {
  return { file: METHOD_JUDGE_PATH, line, class: "rules-entry-without-a-book-quote", lineStart: UNQUOTED_ENTRY.slice(0, 60), reason: "deferred on 2026-10-29: the entry takes its book sentence through a wording test" };
}

function repositoryWith(context, bodyText, allowances) {
  const repository = new FixtureRepository()
    .writeBook()
    .writeFile(METHOD_JUDGE_PATH, bodyText)
    .writeConfig((config) => ({ ...config, allowances }));
  context.after(() => repository.remove());
  return repository;
}

test("should stop as a tool and name the missing key when an allowance has no line start", (context) => {
  // given
  const { lineStart, ...allowanceWithoutLineStart } = allowanceFor(ENTRY_LINE);
  const repository = repositoryWith(context, judgeBodyOf({ ...JUDGE_SECTIONS, principles: PRINCIPLES_WITHOUT_A_QUOTE }), [allowanceWithoutLineStart]);

  // when
  const check = () => repository.check("body-form");

  // then
  assert.throws(check, /allowance 0 of .*maintainer-settings\.json has no lineStart/);
});

test("should not fail and should list the allowance as an advisory when an allowed line holds its deferred defect", (context) => {
  // given
  const repository = repositoryWith(context, judgeBodyOf({ ...JUDGE_SECTIONS, principles: PRINCIPLES_WITHOUT_A_QUOTE }), [allowanceFor(ENTRY_LINE)]);

  // when
  const result = repository.check("body-form");

  // then
  assert.deepEqual(result.items.map((item) => `${item.key} ${item.className} ${item.category}`), [`${METHOD_JUDGE_PATH}:${ENTRY_LINE} deferred-allowance ADVISORY`]);
  assert.match(result.items[0].message, /deferred on 2026-10-29/);
  assert.equal(result.exitCode, 0);
});

test("should still match the allowance when an edit above moved its line", (context) => {
  // given
  const movedBody = judgeBodyOf({ ...JUDGE_SECTIONS, whatYouJudge: ["## What you judge", "", "You judge 1 method that a change touched.", "", "You read its callers too.", ""], principles: PRINCIPLES_WITHOUT_A_QUOTE });
  const repository = repositoryWith(context, movedBody, [allowanceFor(ENTRY_LINE)]);

  // when
  const result = repository.check("body-form");

  // then
  assert.deepEqual(result.places, [`${METHOD_JUDGE_PATH}:${ENTRY_LINE} deferred-allowance`]);
  assert.equal(result.exitCode, 0);
});

test("should report a stale allowance as a defect when the allowed line no longer holds the defect", (context) => {
  // given
  const repository = repositoryWith(context, judgeBodyOf(), [allowanceFor(ENTRY_LINE)]);

  // when
  const result = repository.check("body-form");

  // then
  assert.deepEqual(result.places, [`${METHOD_JUDGE_PATH}:${ENTRY_LINE} deferred-allowance`, `${METHOD_JUDGE_PATH}:${ENTRY_LINE} stale-allowance`]);
  assert.equal(result.exitCode, 1);
});

test("should not block the check of 1 file on an allowed defect, and should not list the allowance there", (context) => {
  // given
  const repository = repositoryWith(context, judgeBodyOf({ ...JUDGE_SECTIONS, principles: PRINCIPLES_WITHOUT_A_QUOTE }), [allowanceFor(ENTRY_LINE)]);

  // when
  const result = repository.check("body-form", ["--file", `${repository.repositoryRoot}/${METHOD_JUDGE_PATH}`]);

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report the defect when the allowance holds the text of another line", (context) => {
  // given
  const otherAllowance = { ...allowanceFor(ENTRY_LINE), lineStart: "- Unnamed Part Failure: a method that names 1 part and runs" };
  const repository = repositoryWith(context, judgeBodyOf({ ...JUDGE_SECTIONS, principles: PRINCIPLES_WITHOUT_A_QUOTE }), [otherAllowance]);

  // when
  const result = repository.check("body-form");

  // then
  assert.deepEqual(result.places, [`${METHOD_JUDGE_PATH}:${ENTRY_LINE} rules-entry-without-a-book-quote`, `${METHOD_JUDGE_PATH}:${ENTRY_LINE} deferred-allowance`, `${METHOD_JUDGE_PATH}:${ENTRY_LINE} stale-allowance`]);
});
