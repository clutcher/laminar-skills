import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const plugin = path.resolve(here, "../../../../../plugins/laminar");
const scripts = path.join(plugin, "skills/review/scripts");

const { readCheckRules, findAgentFile } = await import(path.join(scripts, "checks/CheckText.mjs"));
const { SCREEN_FIELDS } = await import(path.join(scripts, "checks/CheckCatalog.mjs"));

const bodyOf = agent => fs.readFileSync(findAgentFile(agent.replace(/^review-/, "")), "utf8");

const sectionOf = (body, heading) => {
  const start = body.indexOf(`\n## ${heading}\n`);
  const next = body.indexOf("\n## ", start + 1);
  return body.slice(start, next === -1 ? body.length : next);
};

const questionNamesOf = screenBody => sectionOf(screenBody, "The questions").split("\n")
  .map(line => /^- `(\w+)` —/.exec(line))
  .filter(Boolean)
  .map(match => match[1]);

const FRICTION_KINDS = ["setup grew", "partial substitute", "substitute returns substitute", "private method reached"];

test("should ask the screen every field the schedule gates on and no other", () => {
  // given
  const screenBody = bodyOf("review-screen-presence");

  // when
  const asked = questionNamesOf(screenBody);

  // then
  assert.deepEqual([...asked].sort(), [...SCREEN_FIELDS].sort());
  assert.match(screenBody, /You answer the presence questions below on every abstraction of 1 batch/);
  assert.doesNotMatch(screenBody, /You answer \d+ questions/);
});

test("should ask the screen no question on whether a type holds behavior", () => {
  // given
  const screenBody = bodyOf("review-screen-presence");

  // when
  const asked = questionNamesOf(screenBody);

  // then
  assert.ok(!asked.includes("declaresBehavior"));
  assert.ok(asked.includes("changesStateBeyondTheCall"));
  assert.ok(asked.includes("encodesCaseAsPrimitiveOrFallback"));
  assert.ok(asked.includes("signalsFailureAsValueOrError"));
});

test("should quote code outside the change with the same form under established only as context of a variable finding", () => {
  // given
  const variableBody = bodyOf("review-judge-simplicity-variable");

  // when
  const output = sectionOf(variableBody, "Output");

  // then
  assert.match(output, /code outside this change with the same form, where a finding names it as context, is quoted in `established`/);
  assert.doesNotMatch(output, /quoted in `found`/);
});

test("should give the class judge and its verifier every kind of test friction as evidence", () => {
  // given
  const classBody = bodyOf("review-judge-simplicity-class");

  // when
  const standards = readCheckRules("judge-simplicity-class");

  // then
  for (const kind of FRICTION_KINDS) assert.ok(standards.includes(`\`${kind}\``), kind);
  assert.match(sectionOf(classBody, "What you judge"), /`Test friction`/);
  assert.match(standards, /It is never a finding on its own/);
});

test("should give the method judge only the partial substitutes and the substitutes that return substitutes of the class that holds the method", () => {
  // given
  const methodBody = bodyOf("review-judge-simplicity-method");

  // when
  const standards = readCheckRules("judge-simplicity-method");

  // then
  assert.match(sectionOf(methodBody, "What you judge"), /`Test friction`/);
  assert.ok(standards.includes("`partial substitute`"));
  assert.ok(standards.includes("`substitute returns substitute`"));
  assert.ok(!standards.includes("`setup grew`"));
  assert.ok(!standards.includes("`private method reached`"));
});

test("should leave every test method rule out of the production method judge", () => {
  // given
  const methodBody = bodyOf("review-judge-simplicity-method");

  // when
  const standards = readCheckRules("judge-simplicity-method");

  // then
  assert.doesNotMatch(standards, /Given|Arrange-Act-Assert|schema|test name/);
  assert.doesNotMatch(methodBody, /`Declarations`|`Read at`|On a method that tests other code/);
  assert.match(sectionOf(methodBody, "What you judge"), /A method that tests other code is judged elsewhere/);
});

test("should never make one test class per production class a finding on its own", () => {
  // given
  const classBody = bodyOf("review-judge-simplicity-class");

  // when
  const standards = readCheckRules("judge-simplicity-class");

  // then
  assert.match(standards, /One test class per production class is never a finding on its own/);
  assert.match(standards, /shared setup no longer applies to every test/);
  assert.match(standards, /groups its tests by implementation structure/);
  assert.doesNotMatch(classBody, /only where the repository keeps those behaviors apart/);
});
