import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createTemporaryFolder } from "./temporary-folders.mjs";
import { createJudgedCode, scripts } from "./judged-code-fixture.mjs";

const { checkTheAnswerOfAJudge, createDecisionsOfAJudge } = await import(path.join(scripts, "review/findings/FindingsOfAJudge.mjs"));
const { SLICE } = await import(path.join(scripts, "enrichments/declarations/Slice.mjs"));

const LOCKER_FILE = "lockers/src/main/java/com/example/lockers/LockerRental.java";

const LINES = [[12, "void markReserved() {"], [13, "this.status = RESERVED;"], [14, "}"]];

const CHECK_IDS = ["CP1", "CP3", "CP4", "CP6", "CP7"];

const RENTAL = createJudgedCode({
  judgeType: "judge-correctness-prevention", scale: "method", name: "markReserved", enclosing: "LockerRental", file: LOCKER_FILE, from: 12, to: 14, checkIds: CHECK_IDS,
  enrichments: [[SLICE, [{ role: "section", name: "ownLines", items: LINES.map(([line, text]) => ({ role: "line", text, place: { source: LOCKER_FILE, fromLine: line, toLine: line } })) }]]],
});

// The text of the judge file: the code stands from its line 3 on.
const JUDGE_FILE = ["### U1", "```text", "--- ownLines", ...LINES.map(([line, text]) => `${line}: ${text}`), "```"].join("\n");

const createAsked = asked => ({
  judgeCall: RENTAL.judgeCall,
  given: { runFolder: createTemporaryFolder("judge-"), abstractionsFile: RENTAL.abstractionsFile, enrichments: RENTAL.enrichments, runFacts: { mode: "REPOSITORY", target: "", applicationRoots: [], judgeCalls: [RENTAL.judgeCall] } },
  readTheJudgeFile: () => JUDGE_FILE,
  openCheckIds: CHECK_IDS,
  ...asked,
});

const createFinding = fields => ({ check: "CP3", confidence: "high", summary: "A caller moves a rental from paid back to reserved.", evidence: [{ file: LOCKER_FILE, lines: [13] }], ...fields });

const decide = (finding, asked) => createDecisionsOfAJudge({ findings: [finding] }, createAsked(asked));

test("should report a finding at the record of the judge call, with the text of each line it cites", () => {
  // when
  const [decision] = decide(createFinding(), { checkId: "CP3" });

  // then
  assert.equal(decision.why, "A caller moves a rental from paid back to reserved.");
  assert.deepEqual(decision.reportedAt, { place: { source: LOCKER_FILE, fromLine: 13 }, shownName: "LockerRental#markReserved", recordId: "A1" });
  assert.deepEqual(decision.citations.map(({ text }) => text), ["this.status = RESERVED;"]);
});

test("should give a question of the judge as a question with the claim that holds once it is proved", () => {
  // when
  const [decision] = decide(createFinding({ consider: "May a paid rental become reserved again?" }), { checkId: "CP3" });

  // then
  assert.equal(decision.why, undefined);
  assert.deepEqual([decision.consider, decision.claimWhenProved], ["May a paid rental become reserved again?", "A caller moves a rental from paid back to reserved."]);
});

for (const { words, finding, openCheckIds = CHECK_IDS, checkIdsWithADecision } of [
  { words: "keep a finding under the check that its decision names", finding: { decision: "Protect the State" }, checkIdsWithADecision: ["CP3"] },
  { words: "read the check id alone where the judge wrote the check with its name", finding: { check: "CP3 Protect the State" }, checkIdsWithADecision: ["CP3"] },
  { words: "keep a finding with a decision that no check has", finding: { decision: "Guard the ledger" }, checkIdsWithADecision: ["CP3"] },
  { words: "file a finding under the check that its decision names where the judge was asked that check", finding: { decision: "Remove Edge Cases" }, checkIdsWithADecision: ["CP4"] },
  { words: "drop a finding whose decision names a check that the screen closed", finding: { decision: "Fail Fast" }, openCheckIds: ["CP3"], checkIdsWithADecision: [] },
]) {
  test(`should ${words}`, () => {
    // when
    const checkIds = CHECK_IDS.filter(checkId => decide(createFinding(finding), { checkId, openCheckIds }).length > 0);

    // then
    assert.deepEqual(checkIds, checkIdsWithADecision);
  });
}

test("should read a line that the judge named by its number in the judge file back to the line of the code", () => {
  // when
  const [decision] = decide(createFinding({ evidence: [{ file: LOCKER_FILE, lines: [5] }] }), { checkId: "CP3" });

  // then
  assert.deepEqual(decision.citations.map(({ place }) => place), [{ source: LOCKER_FILE, fromLine: 13 }]);
});

test("should give no decision for a finding with no line that is in the code, and count it as dropped", () => {
  // given
  const finding = createFinding({ evidence: [{ file: LOCKER_FILE, lines: [400] }] });

  // when
  const decisions = decide(finding, { checkId: "CP3" });
  const checked = checkTheAnswerOfAJudge({ findings: [finding] }, createAsked());

  // then
  assert.deepEqual(decisions, []);
  assert.deepEqual(checked.findings.map(({ isDropped }) => isDropped), [true]);
});

test("should keep the evidence as the judge wrote it only when the line check repaired a line of it", () => {
  // given
  const namedByTheLineOfTheJudgeFile = createFinding({ evidence: [{ file: LOCKER_FILE, lines: [5] }] });

  // when
  const [[repaired], [asWritten]] = [namedByTheLineOfTheJudgeFile, createFinding()].map(finding => decide(finding, { checkId: "CP3" }));

  // then
  assert.deepEqual([repaired.citations[0].place.fromLine, repaired.judgeAnswer.evidenceAsNamed], [13, [{ file: LOCKER_FILE, line: 5 }]]);
  assert.equal(asWritten.judgeAnswer.evidenceAsNamed, undefined);
});
