import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const { stopOnRunFactsOutOfForm } = await import(path.join(scripts, "run-files/RunFactsForm.mjs"));
const { asksByFailure, readRunFacts, writeRunFacts, writeRunFactsOfThePlan } = await import(path.join(scripts, "run-files/RunFactsFile.mjs"));

const FACTS_OF_THE_EXTRACT = Object.freeze({
  mode: "REPOSITORY",
  modeReason: "a range",
  target: "/shop",
  counts: { files: 1 },
  excluded: [],
  notParsed: [],
  dependencies: { identity: "", files: [] },
  publicChangeKinds: { kindBase: null, files: [], folders: [] },
});

const NO_FILTER = Object.freeze({ paths: [], scales: [], judges: [] });

const FACTS_OF_THE_PLAN = Object.freeze({
  codeGraphHash: "abc",
  applicationRoots: ["shop"],
  filter: NO_FILTER,
  judgedOrder: [{ id: "A1" }, { id: "A2", listedUnderAbstractionId: null }],
  judgeCalls: [{ id: "U1", judgeType: "judge-simplicity-class", target: { ids: ["A1"] }, checkIds: ["S2"] }],
  ioRuleKey: "key",
});

const PLANNED = Object.freeze({ ...FACTS_OF_THE_EXTRACT, ...FACTS_OF_THE_PLAN });

const without = (facts, ...keys) => Object.fromEntries(Object.entries(facts).filter(([key]) => !keys.includes(key)));

for (const [condition, facts] of [
  ["of the extract alone", FACTS_OF_THE_EXTRACT],
  ["of a planned code run", PLANNED],
  ["of a planned document run", { ...without(PLANNED, "codeGraphHash", "applicationRoots"), mode: "DOCUMENT", documents: ["shop.md"] }],
  ["of a planned review by failure on code", { ...FACTS_OF_THE_EXTRACT, isAskedByFailure: true, codeGraphHash: "abc", applicationRoots: [], filter: NO_FILTER }],
]) {
  test(`should take the facts ${condition}`, () => {
    // when
    const check = () => stopOnRunFactsOutOfForm(facts);

    // then
    assert.doesNotThrow(check);
  });
}

for (const [fault, facts, named] of [
  ["hold a key that is not listed", { ...PLANNED, waves: 3 }, 'unknown key "waves"'],
  ["lack the target of the run", without(PLANNED, "target"), 'lack the key "target"'],
  ["lack the filter after the plan", without(PLANNED, "filter"), 'lack the key "filter"'],
  ["lack the judge calls after the plan", without(PLANNED, "judgeCalls"), 'lack the key "judgeCalls"'],
  ["hold the documents of a code run", { ...PLANNED, documents: ["shop.md"] }, '"documents", and it belongs to a document or a shape run'],
  ["hold judge calls of a review by failure", { ...PLANNED, isAskedByFailure: true }, '"judgedOrder", and a review by failure asks no judge'],
  ["say that the review is not by failure", { ...PLANNED, isAskedByFailure: false }, '"isAskedByFailure"'],
  ["hold a judge call whose target names 1 id 2 times", { ...PLANNED, judgeCalls: [{ ...FACTS_OF_THE_PLAN.judgeCalls[0], target: { ids: ["A1", "A1"] } }] }, '"judgeCalls"'],
  ["hold an empty list of what was left out", { ...PLANNED, notAnswered: [] }, '"notAnswered"'],
]) {
  test(`should stop and name the key when the facts ${fault}`, () => {
    // when
    const check = () => stopOnRunFactsOutOfForm(facts);

    // then
    assert.throws(check, error => error.message.includes(named));
  });
}

test("should take nothing over from an earlier plan when the plan runs again", () => {
  // given
  const runFolder = createTemporaryFolder("run-facts-");
  writeRunFacts(runFolder, { ...PLANNED, notAnswered: [{ reason: "nothing to show", classes: [] }] });

  // when
  writeRunFactsOfThePlan(runFolder, FACTS_OF_THE_PLAN);

  // then
  assert.deepEqual(readRunFacts(runFolder), PLANNED);
});

for (const [condition, facts, expected] of [["the run has no facts", undefined, true], ["the facts say it", { isAskedByFailure: true }, true], ["the facts do not say it", {}, false]]) {
  test(`should ${expected ? "" : "not "}ask by failure when ${condition}`, () => {
    // when
    const asked = asksByFailure(facts);

    // then
    assert.equal(asked, expected);
  });
}
