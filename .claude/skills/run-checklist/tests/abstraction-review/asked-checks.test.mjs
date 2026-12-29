import test from "node:test";
import assert from "node:assert/strict";
import { chooseAskedChecks, chooseChecksOfTheList } from "../../../../../plugins/laminar/skills/review/scripts/cli/AskedChecks.mjs";
import { SHIPPED_CHECKS_FOLDER } from "../../../../../plugins/laminar/skills/review/scripts/ask/QuestionAgents.mjs";
import { CHECKS_BY_FAILURE } from "../../../../../plugins/laminar/skills/review/analyse-abstractions/ChecksByFailure.mjs";
import { CHECKS_OF_THE_CODE_REVIEW } from "../../../../../plugins/laminar/skills/review/analyse-abstractions/ChecksOfTheCodeReview.mjs";
import { readChecksOfTheFolder } from "../../../../../plugins/laminar/skills/review/scripts/checks/CheckFolder.mjs";

for (const [condition, checksFolder, runFacts, expected] of [
  ["the facts say that it asks by failure", SHIPPED_CHECKS_FOLDER, { isAskedByFailure: true }, CHECKS_BY_FAILURE],
  ["the run has no facts", SHIPPED_CHECKS_FOLDER, undefined, CHECKS_BY_FAILURE],
  ["the facts do not say that it asks by failure", SHIPPED_CHECKS_FOLDER, {}, CHECKS_OF_THE_CODE_REVIEW],
]) {
  test(`should choose the list of checks when ${condition}`, () => {
    // when
    const asked = chooseAskedChecks(checksFolder, runFacts);

    // then
    assert.equal(asked, expected);
  });
}

test("should choose every check of a folder that a user names", () => {
  // when
  const asked = chooseAskedChecks("/shop/checks", {});

  // then
  assert.deepEqual(asked, { checkIds: undefined, asksTheSlotsOfTheRun: true });
});

test("should order the checks by the list and leave the others out", () => {
  // given
  const checks = [{ id: "PF/name" }, { id: "IM/copy" }, { id: "UP/detail" }];

  // when
  const chosen = chooseChecksOfTheList(checks, { checkIds: ["UP/detail", "PF/name"] }, "/shop/checks");

  // then
  assert.deepEqual(chosen.map(({ id }) => id), ["UP/detail", "PF/name"]);
});

test("should stop on a listed check that the folder lacks", () => {
  // when
  const choose = () => chooseChecksOfTheList([{ id: "PF/name" }], { checkIds: ["OE/chain"] }, "/shop/checks");

  // then
  assert.throws(choose, /holds no check OE\/chain/);
});

test("should hold each check of the shipped folder in exactly 1 of the 2 lists", async () => {
  // given
  const checks = await readChecksOfTheFolder(SHIPPED_CHECKS_FOLDER);

  // when
  const listedIds = [...CHECKS_BY_FAILURE.checkIds, ...CHECKS_OF_THE_CODE_REVIEW.checkIds];

  // then
  assert.equal(new Set(listedIds).size, listedIds.length);
  assert.deepEqual(checks.map(({ id }) => id).filter(id => !listedIds.includes(id)), []);
});
