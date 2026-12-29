import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { matchesGlob, findRuleAnswer, parseRules, MIN_LITERAL_PREFIX } = await import(path.join(scripts, "review/judges/io/IoRules.mjs"));

const STORE_RULES = [
  { on: "org.harbour.store.*", callee: ["find*", "save", "delete?y*"], answer: "io" },
  { on: "org.harbour.store.MemoryBerths", callee: ["*"], answer: "not_io" },
  { on: "text.format", callee: ["*"], answer: "not_io" },
];

const endCall = (id, callee, on) => ({ id, callee, on });

const answerEach = (rules, endCalls) => endCalls.map(each => [each.id, findRuleAnswer(rules, each)]);

test("should match a simple glob where a star stands for any text and a question mark for 1 character, and read every other character as itself", () => {
  // given
  const cases = [
    ["find*", "findFreeBerth", true],
    ["find*", "refind", false],
    ["org.harbour.*", "org.harbour.store.Berths", true],
    ["org.harbour.*", "org.harbours.Berths", false],
    ["get?", "getX", true],
    ["get?", "getXY", false],
    ["a.b", "axb", false],
    ["[io]", "[io]", true],
    ["*", "", true],
  ];

  // when
  const answers = cases.map(([glob, text]) => matchesGlob(glob, text));

  // then
  assert.deepEqual(answers, cases.map(([, , expected]) => expected));
});

test("should keep a rule that rests on a type or a module and drop a rule on a callee name alone, a rule with no callee and a rule with a third answer", () => {
  // given
  const given = [
    ...STORE_RULES,
    { on: "*", callee: ["query"], answer: "io" },
    { on: "*.Store", callee: ["save"], answer: "io" },
    { on: "o*", callee: ["save"], answer: "io" },
    { on: "org.harbour.Berths", callee: [], answer: "io" },
    { on: "org.harbour.Berths", callee: ["save"], answer: "unsure" },
    { on: "org.harbour. Berths", callee: ["save"], answer: "io" },
  ];

  // when
  const { rules, dropped } = parseRules(given);

  // then
  assert.equal(MIN_LITERAL_PREFIX, 2);
  assert.deepEqual(rules.map(rule => `${rule.id} ${rule.on}`), ["R1 org.harbour.store.*", "R2 org.harbour.store.MemoryBerths", "R3 text.format"]);
  assert.equal(dropped.length, 6);
});

test("should never answer an end call that has no type or module, whatever its callee", () => {
  // given
  const { rules } = parseRules([...STORE_RULES, { on: "**", callee: ["save"], answer: "io" }]);

  // when
  const answer = findRuleAnswer(rules, endCall("E1.1", "save", []));

  // then
  assert.equal(answer, null);
});

test("should answer io where an io rule and a not io rule both cover the same end call, and name the rule that decided", () => {
  // given
  const { rules } = parseRules(STORE_RULES);

  // when
  const answers = answerEach(rules, [
    endCall("E1.1", "findFreeBerth", ["org.harbour.store.MemoryBerths"]),
    endCall("E1.2", "count", ["org.harbour.store.MemoryBerths"]),
    endCall("E1.3", "save", ["org.harbour.store.jdbc.JdbcBerths", "berths.BerthRepository"]),
    endCall("E1.4", "count", ["org.harbour.store.jdbc.JdbcBerths"]),
    endCall("E1.5", "join", ["text.format"]),
  ]);

  // then
  assert.deepEqual(answers, [
    ["E1.1", { answer: "io", rule: "R1" }],
    ["E1.2", { answer: "not_io", rule: "R2" }],
    ["E1.3", { answer: "io", rule: "R1" }],
    ["E1.4", null],
    ["E1.5", { answer: "not_io", rule: "R3" }],
  ]);
});

test("should cover an end call where the rule matches any of its names, such as the interface of the repository behind the outside type", () => {
  // given
  const { rules } = parseRules([{ on: "berths.BerthRepository", callee: ["findFreeBerth"], answer: "io" }]);

  // when
  const answer = findRuleAnswer(rules, endCall("E2.1", "findFreeBerth", ["org.example.CrudStore", "berths.BerthRepository"]));

  // then
  assert.deepEqual(answer, { answer: "io", rule: "R1" });
});

test("should apply a rule on the bare group of a language family like a rule on any type or module", () => {
  // given
  const { rules, dropped } = parseRules([
    { on: "bare:python", callee: ["len", "max", "set", "print"], answer: "not_io" },
    { on: "bare:python", callee: ["open"], answer: "io" },
  ]);

  // when
  const answers = answerEach(rules, [
    endCall("E1.1", "len", ["bare:python"]),
    endCall("E1.2", "open", ["bare:python"]),
    endCall("E1.3", "open", ["bare:golang"]),
    endCall("E1.4", "refresh_docks", ["bare:python"]),
  ]);

  // then
  assert.deepEqual(dropped, []);
  assert.deepEqual(answers, [
    ["E1.1", { answer: "not_io", rule: "R1" }],
    ["E1.2", { answer: "io", rule: "R2" }],
    ["E1.3", null],
    ["E1.4", null],
  ]);
});
