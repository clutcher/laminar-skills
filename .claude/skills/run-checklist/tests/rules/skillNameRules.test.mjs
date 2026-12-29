import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getBrokenSkillNameRules } from "../../scripts/text/SkillNameRules.mjs";

const SETTINGS_PATH = new URL("../../../../maintainer-settings.json", import.meta.url);
const hostSpec = JSON.parse(readFileSync(SETTINGS_PATH, "utf8")).hostSpec;

function getRuleClasses(name, folderName) {
  return getBrokenSkillNameRules(name, folderName, hostSpec).map((brokenRule) => brokenRule.ruleClass);
}

test("should report no rule when the name of the review skill follows every host rule", () => {
  assert.deepEqual(getRuleClasses("check-conventions", "check-conventions"), []);
});

test("should report no rule when the name of the guide skill follows every host rule", () => {
  assert.deepEqual(getRuleClasses("abstraction-guide", "abstraction-guide"), []);
});

test("should report the folder rule when the name differs from its folder name", () => {
  assert.deepEqual(getRuleClasses("check-conventions", "abstraction-guide"), ["skill-name-differs-from-folder"]);
});

test("should report the pattern rule when the name holds a capital", () => {
  assert.deepEqual(getRuleClasses("Abstraction-review", "Abstraction-review"), ["skill-name-out-of-pattern"]);
});

test("should report the pattern rule when the name holds a double hyphen", () => {
  assert.deepEqual(getRuleClasses("abstraction--review", "abstraction--review"), ["skill-name-out-of-pattern"]);
});

test("should report the pattern rule when the name starts or ends with a hyphen", () => {
  assert.deepEqual(getRuleClasses("-abstraction-", "-abstraction-"), ["skill-name-out-of-pattern"]);
});

test("should report the length rule when the name holds more characters than the limit", () => {
  const longName = "a".repeat(hostSpec.nameCharacters + 1);

  assert.deepEqual(getRuleClasses(longName, longName), ["skill-name-too-long"]);
});

test("should report each broken rule when the name holds a capital, a double hyphen and too many characters", () => {
  const brokenName = `Review--${"a".repeat(hostSpec.nameCharacters)}`;

  assert.deepEqual(getRuleClasses(brokenName, "review"), [
    "skill-name-differs-from-folder",
    "skill-name-out-of-pattern",
    "skill-name-too-long",
  ]);
});

test("should read the limits from hostSpec and keep no copy of them", () => {
  const shortLimitSpec = { ...hostSpec, nameCharacters: 5 };

  const brokenRules = getBrokenSkillNameRules("review", "review", shortLimitSpec);

  assert.deepEqual(brokenRules.map((brokenRule) => brokenRule.ruleClass), ["skill-name-too-long"]);
});
