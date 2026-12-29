import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createTemporaryFolder } from "../../run-checklist/tests/review-scripts/temporary-folders.mjs";

const CHECK_SCRIPT = path.join(import.meta.dirname, "../scripts/eval-integrity/check.mjs");

const CASE_OF_A_JUDGE = "any-matcher-on-the-pickup-text";

const CASE_THAT_THE_SCRIPT_SETTLES = "barrel-re-exports-the-domain-model";

const CASE_OF_A_TYPE_USED_BARE = "mispredicting-names-inside-a-change";

const CASE_OF_A_TEST_FILE_NAME = "test-name-names-no-file";

const DESIGN_CASE_WITH_2_TYPES_OF_1_NAME = "design/renewal-asked-by-a-member-at-the-web-entry";

const DESIGN_CASE_WITH_A_REVIEW = "contact-channel-chosen-in-two-reminder-methods";

function checkTheCases(caseNames) {
  const gateFolder = createTemporaryFolder("eval-integrity-");
  const { status, stdout, stderr } = spawnSync("node", [CHECK_SCRIPT, "--gate-folder", gateFolder, ...caseNames], { encoding: "utf8" });
  assert.equal(status, 0, stderr);
  return { lines: stdout.split("\n"), results: JSON.parse(fs.readFileSync(path.join(gateFolder, "eval-integrity", "results.json"), "utf8")) };
}

test("should find each case whole when no judge of its plan was asked", () => {
  // when
  const { lines, results } = checkTheCases([CASE_OF_A_JUDGE, CASE_THAT_THE_SCRIPT_SETTLES, `design/${DESIGN_CASE_WITH_A_REVIEW}`]);

  // then
  assert.deepEqual(lines.filter(line => line.includes("BROKEN: ")), []);
  assert.deepEqual(results.map(({ caseName, build }) => [caseName, build]), [[CASE_OF_A_JUDGE, "ok"], [CASE_THAT_THE_SCRIPT_SETTLES, "ok"], [DESIGN_CASE_WITH_A_REVIEW, "ok"]]);
});

test("should see what the script settles with no judge when the case expects it", () => {
  // when
  const { results: [{ expected }] } = checkTheCases([CASE_THAT_THE_SCRIPT_SETTLES]);

  // then
  assert.ok(expected.length > 0);
  assert.deepEqual([...new Set(expected.map(({ scheduled }) => scheduled))], ["settled by the script"]);
});

for (const [thing, caseName] of [["a type by the method that uses it bare", CASE_OF_A_TYPE_USED_BARE], ["a test file by its file name", CASE_OF_A_TEST_FILE_NAME], ["a method of 1 of 2 types with 1 name", DESIGN_CASE_WITH_2_TYPES_OF_1_NAME]]) {
  test(`should find a case whole when it names ${thing}`, () => {
    // when
    const { lines } = checkTheCases([caseName]);

    // then
    assert.deepEqual(lines.filter(line => line.includes("BROKEN: ")), []);
  });
}
