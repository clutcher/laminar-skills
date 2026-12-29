import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createTemporaryFolder } from "./temporary-folders.mjs";
import { scripts } from "./judged-code-fixture.mjs";

const { createSlotsOfTheSecondLook } = await import(path.join(scripts, "review/findings/second-look/SlotsOfTheSecondLook.mjs"));
const { HandOffOfTheRun } = await import(path.join(scripts, "review/findings/second-look/HandOffOfTheRun.mjs"));
const { readAnswerOfTheFinder } = await import(path.join(scripts, "review/findings/second-look/FinderAnswers.mjs"));
const { EnrichmentsFile } = await import(path.join(scripts, "enrichments/file/EnrichmentsFile.mjs"));
const { SLICE } = await import(path.join(scripts, "enrichments/declarations/Slice.mjs"));
const { TargetAbstractionIds } = await import(path.join(scripts, "abstractions/TargetAbstractionIds.mjs"));

const FILE = "lockers/src/main/java/com/example/lockers/LockerRental.java";

const createPlace = (fromLine, toLine = fromLine) => ({ source: FILE, fromLine, toLine });

const createAbstraction = fields => ({ ...fields, namePlace: createPlace(fields.places[0].fromLine) });

const ABSTRACTIONS = {
  version: 5,
  sourceRoot: "source",
  sources: [{ path: FILE, lineCount: 20 }],
  abstractions: [
    createAbstraction({ id: "A1", scale: "class", name: "LockerRental", places: [createPlace(3, 20)] }),
    createAbstraction({ id: "A2", scale: "method", name: "withoutPaidRentals", enclosingAbstractionId: "A1", places: [createPlace(12, 14)] }),
  ],
  decisions: [],
  changes: [{ abstractionId: "A2", kind: "created", kindByItsLines: "created" }],
  relations: [],
};

const JUDGE_CALL = { id: "U1", judgeType: "judge-simplicity-method", checkIds: ["S2", "S5"], target: { ids: ["A2"] } };

const RUN_FACTS = { mode: "REPOSITORY", target: "/repositories/lockers", applicationRoots: [], judgeCalls: [JUDGE_CALL] };

const CLAIM = "The name opens with a relating word and has no verb.";

const createFinding = (id, fields = {}) => ({
  id, checkId: "PF/simplicityMethod", failure: "PF", target: { ids: ["A2"] }, state: "fail", claim: CLAIM, confidence: "high", inChange: true,
  reportedAt: { place: createPlace(12), shownName: "LockerRental#withoutPaidRentals", recordId: "A2" },
  citations: [{ field: "evidence", place: createPlace(12), text: "List<Rental> withoutPaidRentals() {" }], joinedRecordIds: [],
  judgeAnswer: { judgeCallId: "U1", checkId: "S2" },
  ...fields,
});

const createQuestion = id => createFinding(id, { state: "to consider", claim: "Is the relating word a rule of the team?", claimWhenProved: CLAIM });

function createEnrichments() {
  const enrichments = new EnrichmentsFile();
  const line = { role: "line", text: "List<Rental> withoutPaidRentals() {", place: createPlace(12) };
  enrichments.addEnrichment(SLICE.createEnrichment([{ role: "section", name: "ownLines", items: [line] }], new TargetAbstractionIds(["A2"])));
  return enrichments;
}

function createRun(findings, runFacts = RUN_FACTS) {
  const runFolder = createTemporaryFolder("second-look-");
  const input = {
    resultsOfTheRun: { checkResults: [{ checkId: "PF/simplicityMethod", target: { ids: ["A2"] }, findings, coveredPaths: [] }] },
    runFolder, abstractionsFile: ABSTRACTIONS, enrichments: createEnrichments(), runFacts,
    writeFileBeside: () => `${runFolder}/given-files/judge.md`,
  };
  const handOff = new HandOffOfTheRun(input, () => "the code of the method");
  return { input, handOff, slots: createSlotsOfTheSecondLook(() => handOff) };
}

test("should write the refute file with the claim and the file of the judge when a finding is refuted", () => {
  // given
  const { input, slots } = createRun([createFinding("F1")]);

  // when
  const text = slots.refute.writeFile({ ...input, finding: createFinding("F1") });

  // then
  assert.match(text, /^Finding: LockerRental#withoutPaidRentals · METHOD\n/);
  assert.match(text, /Claim: The name opens with a relating word and has no verb\./);
  assert.match(text, /Code under review: .*given-files\/judge\.md\n\nthe code of the method/);
  assert.equal(text.includes("Confidence:"), false);
});

test("should ask the question and leave it out of the refute file when a judge raised a question", () => {
  // given
  const { input, handOff, slots } = createRun([createQuestion("F1")]);

  // when
  const questionFile = slots.answerQuestions.writeFile({ ...input, findings: [createQuestion("F1")], verdicts: [] });
  const refuteFile = handOff.writeRefuterFile("F1", input);

  // then
  assert.match(questionFile, /To consider: Is the relating word a rule of the team\?/);
  assert.equal(refuteFile.includes("To consider:"), false);
});

test("should ask no question when the run judges a planned shape", () => {
  // given
  const { handOff } = createRun([createQuestion("F1")], { ...RUN_FACTS, mode: "SHAPE" });

  // then
  assert.deepEqual(handOff.questionCalls, []);
});

test("should ask the verifier for the refuted findings by their numbers", () => {
  // given
  const findings = [createFinding("F1"), createFinding("F2", { claim: "The class name hides the filtering." })];
  const { input, slots } = createRun(findings);
  const attempts = [{ resultId: "F1", isRefuted: false, line: "12", rule: "", reason: "no verb" }, { resultId: "F2", isRefuted: true, line: "12", rule: "a rule", reason: "a framework name" }];

  // when
  const message = slots.verify.writeMessage({ ...input, filePath: "/run/verify.md", attempts, foundLinesByResultIdMap: new Map() });

  // then
  assert.equal(message, "/run/verify.md\nRefutation: 1 · not refuted · 12 · none · no verb\nRefutation: 2 · refuted · 12 · a rule · a framework name\nVerdicts needed: 2");
});

test("should not ask the verifier when the refuter refuted no finding", () => {
  // given
  const { input, slots } = createRun([createFinding("F1")]);

  // when
  const message = slots.verify.writeMessage({ ...input, filePath: "/run/verify.md", attempts: [{ resultId: "F1", isRefuted: false, line: "12", rule: "", reason: "r" }], foundLinesByResultIdMap: new Map() });

  // then
  assert.equal(message, undefined);
});

test("should give a verdict to the finding of its number and keep the number of an unknown one in words", () => {
  // given
  const { input, slots } = createRun([createFinding("F1")]);

  // when
  const verdicts = slots.verify.takeAnswer({ ...input, findings: [createFinding("F1")], coveredPaths: [] }, { verdicts: [{ possibleFinding: 1, decision: "keep" }, { possibleFinding: 9, decision: "keep" }] });

  // then
  assert.deepEqual(verdicts.map(({ resultId }) => resultId), ["F1", "possible finding 9"]);
});

test("should leave a case open when the answer rules out its enforcement with no refusal, constraint or other owner", () => {
  // given
  const answer = { cases: [{ asks: "what enforces it", proof: "stated rule", result: "ruled out", line: { file: FILE, line: 12, text: "a rule" } }], openQuestion: "who refuses it?" };

  // when
  const { outcome, openQuestion } = readAnswerOfTheFinder(answer, { isACopyInAnotherApplication: false }, { checkQuotedLine: line => line });

  // then
  assert.deepEqual([outcome, openQuestion], ["open", "who refuses it?"]);
});

for (const [condition, checks] of [["names the code", ["S5"]], ["names no code beside its finding", undefined]]) {
  test(`should join the findings of 1 code and no finding of another code of the same check when a combine on the findings of 2 judges ${condition}`, () => {
    // given
    const createFindingOfAClass = (id, checkId, code) => createFinding(id, { checkId, failure: "UP", judgeAnswer: { judgeCallId: "U1", checkId: code } });
    const findings = [createFindingOfAClass("F1", "UP/simplicityClass", "S5"), createFindingOfAClass("F2", "UP/simplicityClassInnerAbstractions", "S5"), createFindingOfAClass("F3", "UP/simplicityClass", "S6")];
    const { input, slots } = createRun(findings);

    // when
    const [verdict] = slots.verify.takeAnswer({ ...input, findings, coveredPaths: [] }, { verdicts: [{ possibleFinding: 2, decision: "combine", checks, summary: "1 part has no name." }] });

    // then
    assert.deepEqual([verdict.resultId, verdict.memberIds], ["F2", ["F1", "F2"]]);
  });
}
