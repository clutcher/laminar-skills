import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { scripts } from "./judged-code-fixture.mjs";

const { splitByWhatTheScriptSettled } = await import(path.join(scripts, "review/findings/groups/SettledByTheScript.mjs"));

const { sortInTheOrderOfTheScripts } = await import(path.join(scripts, "review/findings/ScriptChecks.mjs"));

const DOMAIN = "kennel/src/Boarding/App/Domain";
const IN_MEMORY_RECORDS = `${DOMAIN}/VaccinationRecordsInMemory.php`;
const BOOKING_SERVICE = `${DOMAIN}/StayBookingService.php`;

const createEvidence = places => places.map(([file, line]) => ({ field: "evidence", file, line, text: "a line" }));

const IMPLEMENTED_INSIDE_THE_APP = { scriptCheck: "spiImplementedInsideApp", recordId: "A1", checkId: "S2", citedLines: createEvidence([[IN_MEMORY_RECORDS, 9]]) };

const createUnnamedPartOn = files => ({ judgeType: "judge-simplicity-module", recordId: "A2", checkId: "S5", scale: "module", file: DOMAIN, summary: "The folder holds a part it does not name.", citedLines: createEvidence(files.map(file => [file, 1])) });

for (const { words, files, isFolded } of [
  { words: "fold a module finding whose ground is a class that the script settled", files: [IN_MEMORY_RECORDS, BOOKING_SERVICE], isFolded: true },
  { words: "keep a module finding whose ground is a file that the script did not settle", files: [BOOKING_SERVICE, IN_MEMORY_RECORDS], isFolded: false },
]) {
  test(`should ${words}`, () => {
    // when
    const split = splitByWhatTheScriptSettled([createUnnamedPartOn(files)], [IMPLEMENTED_INSIDE_THE_APP]);

    // then
    assert.deepEqual([split.folded.length, split.kept.length], isFolded ? [1, 0] : [0, 1]);
  });
}

const RULE = { rule: ".claude/rules/conventions/naming.md", overrides: "references/naming.md, section 3", formWords: "relating word" };

const BERTHS = "berths/src/main/java/com/example/berths/BerthSearch.java";

const OVERRIDDEN_NAME = { scriptCheck: "methodNameWithARelatingWord", recordId: "A3", checkId: "S2", leftOutByTheProject: RULE, citedLines: createEvidence([[BERTHS, 12]]) };

const createNameFinding = summary => ({ judgeType: "judge-simplicity-method", recordId: "A3", checkId: "S2", scale: "method", file: BERTHS, summary, citedLines: createEvidence([[BERTHS, 12]]) });

test("should leave out a judge finding on a form that a convention of the project overrides, with the rule of the project", () => {
  // when
  const split = splitByWhatTheScriptSettled([createNameFinding("The name opens with a relating word.")], [OVERRIDDEN_NAME]);

  // then
  assert.deepEqual(split.kept, []);
  assert.deepEqual(split.leftOutByTheProject.map(finding => finding.leftOutByTheProject), [RULE]);
});

test("should keep a judge finding on another ground at the place of the overridden form", () => {
  // when
  const split = splitByWhatTheScriptSettled([createNameFinding("The name hides that the method writes the berth.")], [OVERRIDDEN_NAME]);

  // then
  assert.equal(split.kept.length, 1);
});

const SETTLED_NAME = { scriptCheck: "methodNameWithARelatingWord", recordId: "A3", checkId: "S2", citedLines: createEvidence([[BERTHS, 12]]) };

for (const { words, finding, isFolded } of [
  { words: "fold a finding of the judge that the script stands in for when it rests on the settled name", finding: createNameFinding("The name states no work."), isFolded: true },
  { words: "keep a finding on a line of the body", finding: { ...createNameFinding("The line hides a write."), citedLines: createEvidence([[BERTHS, 14]]) }, isFolded: false },
  { words: "keep a finding of another judge on the settled name", finding: { ...createNameFinding("The name states no work."), judgeType: "judge-simplicity-class" }, isFolded: false },
]) {
  test(`should ${words}`, () => {
    // when
    const split = splitByWhatTheScriptSettled([finding], [SETTLED_NAME]);

    // then
    assert.deepEqual([split.folded.length, split.kept.length], isFolded ? [1, 0] : [0, 1]);
  });
}

test("should keep a module finding when the judge wrote the path of the settled file from the source root", () => {
  // given
  const finding = { ...createUnnamedPartOn([IN_MEMORY_RECORDS]), evidenceAsNamed: [{ file: "Boarding/App/Domain/VaccinationRecordsInMemory.php", line: 0 }] };

  // when
  const split = splitByWhatTheScriptSettled([finding], [IMPLEMENTED_INSIDE_THE_APP]);

  // then
  assert.deepEqual([split.folded, split.kept], [[], [finding]]);
});

test("should list what the scripts found folder by folder first, and then form by form in the order of the judged abstractions", () => {
  // given
  const createFound = (scriptCheck, recordId) => ({ scriptCheck, recordId });
  const found = [createFound("singleLetterName", "A2"), createFound("testNameWithNoShould", "A4"), createFound("testNameWithNoShould", "A3"), createFound("exposedDomainTypes", "A5"), createFound("spiImplementedInsideApp", "A1")];

  // when
  const sorted = sortInTheOrderOfTheScripts(found, ["A1", "A2", "A3", "A4", "A5"].map(id => ({ id })));

  // then
  assert.deepEqual(sorted.map(({ scriptCheck, recordId }) => [scriptCheck, recordId]), [
    ["spiImplementedInsideApp", "A1"], ["exposedDomainTypes", "A5"], ["testNameWithNoShould", "A3"], ["testNameWithNoShould", "A4"], ["singleLetterName", "A2"],
  ]);
});
