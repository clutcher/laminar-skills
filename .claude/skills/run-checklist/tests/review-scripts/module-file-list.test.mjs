import test, { after } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { answerTheReview } from "./answered-review-fixture.mjs";
import { planTheReviewOfAChange, planTheReviewOfAPatch } from "./review-of-a-change-fixture.mjs";
import { removeScratchRepositories, scratchChange } from "./scratch-change.mjs";

after(removeScratchRepositories);

const HARBOUR = "harbour-office";

const A_LINE_PAST_THE_END = 40;

const javaClass = (name, berths = 12) => [`public class ${name} {`, "", "    public int berths() {", `        return ${berths};`, "    }", "}"];

const preparedRunFromPatch = (base, change) => planTheReviewOfAPatch(scratchChange(base, change).diff);

const codeUnderReviewOf = (run, judgeType, about) => run.findJudgeCall(judgeType, about);

const moduleFinding = (moduleCodeUnderReview, files) => ({
  check: "S5",
  judgeCallId: moduleCodeUnderReview.id,
  summary: "The folder holds controller, service and repository files as peers with no folder naming which part each belongs to.",
  confidence: "moderate",
  inChange: true,
  evidence: files.map(file => ({ file, lines: [A_LINE_PAST_THE_END] })),
  belongingAnswers: files.map(file => `${path.basename(file)}: a peer with no named part`),
});

const changedLinesLineOf = text => text.split("\n").find(line => line.startsWith("Changed lines: ")) ?? "";

const listChangedLinesLines = run => run.judgeCalls.map(({ text }) => changedLinesLineOf(text)).filter(Boolean);

const moduleItemTextOf = (run, folder) => changedLinesLineOf(codeUnderReviewOf(run, "judge-simplicity-module", folder).text);

const TWO_FOLDERS_OF_MIXED_KINDS = {
  [`${HARBOUR}/berth/internal/BerthController.java`]: javaClass("BerthController"),
  [`${HARBOUR}/berth/internal/BerthRepository.java`]: javaClass("BerthRepository"),
  [`${HARBOUR}/pilot/internal/PilotController.java`]: javaClass("PilotController"),
  [`${HARBOUR}/pilot/internal/PilotRepository.java`]: javaClass("PilotRepository"),
};

test("should keep a module finding when it names a line of a file its folder listing shows only by name", async () => {
  // given
  const run = preparedRunFromPatch({ "README.md": ["harbour"] }, TWO_FOLDERS_OF_MIXED_KINDS);
  const pilots = codeUnderReviewOf(run, "judge-simplicity-module", `${HARBOUR}/pilot/internal`);

  // when
  const merged = await answerTheReview(run, { findings: [moduleFinding(pilots, [`${HARBOUR}/pilot/internal/PilotController.java`, `${HARBOUR}/pilot/internal/PilotRepository.java`])] });

  // then
  assert.deepEqual(merged.groupsOfTheJudges.map(item => item.shownName), [`${HARBOUR}/pilot/internal`]);
  assert.deepEqual(merged.findItem(`${HARBOUR}/pilot/internal`).quotedLines.map(quoted => `${quoted.file}:${quoted.line}`),
    [`${HARBOUR}/pilot/internal/PilotController.java:0`, `${HARBOUR}/pilot/internal/PilotRepository.java:0`]);
});

test("should report 2 items when the same check finds the same failure in 2 different folders", async () => {
  // given
  const run = preparedRunFromPatch({ "README.md": ["harbour"] }, TWO_FOLDERS_OF_MIXED_KINDS);
  const berths = codeUnderReviewOf(run, "judge-simplicity-module", `${HARBOUR}/berth/internal`);
  const pilots = codeUnderReviewOf(run, "judge-simplicity-module", `${HARBOUR}/pilot/internal`);

  // when
  const merged = await answerTheReview(run, { findings: [
    { ...moduleFinding(berths, [`${HARBOUR}/berth/internal/BerthController.java`]), evidence: [{ file: `${HARBOUR}/berth/internal/BerthController.java` }] },
    moduleFinding(pilots, [`${HARBOUR}/pilot/internal/PilotController.java`]),
  ] });

  // then
  assert.deepEqual(merged.groupsOfTheJudges.map(item => item.shownName).sort(), [`${HARBOUR}/berth/internal`, `${HARBOUR}/pilot/internal`]);
});

test("should drop a class finding that names a line its code under review does not show", async () => {
  // given
  const run = preparedRunFromPatch({ "README.md": ["harbour"] }, TWO_FOLDERS_OF_MIXED_KINDS);
  const controller = codeUnderReviewOf(run, "judge-simplicity-class", `${HARBOUR}/pilot/internal/PilotController.java`);

  // when
  const merged = await answerTheReview(run, { findings: [{
    check: "S5",
    judgeCallId: controller.id,
    summary: "The controller holds a berth count that serves the berth part.",
    confidence: "moderate",
    inChange: true,
    evidence: [{ file: `${HARBOUR}/pilot/internal/PilotController.java`, lines: [40] }],
    belongingAnswers: ["berths: serves the berth part"],
  }] });

  // then
  assert.deepEqual(merged.groupsOfTheJudges, []);
});

test("should mark every file the patch adds as added in the module item", () => {
  // given
  const change = { [`${HARBOUR}/Berth.java`]: javaClass("Berth"), [`${HARBOUR}/BerthRepository.java`]: javaClass("BerthRepository") };

  // when
  const run = preparedRunFromPatch({ "README.md": ["harbour"] }, change);

  // then
  assert.equal(moduleItemTextOf(run, HARBOUR), `Changed lines: ${HARBOUR}/Berth.java added, ${HARBOUR}/BerthRepository.java added`);
});

test("should mark the added file and leave the altered file unmarked when the change is read from the repository", () => {
  // given
  const base = { [`${HARBOUR}/Tide.java`]: javaClass("Tide"), [`${HARBOUR}/Harbour.java`]: javaClass("Harbour") };
  const change = { [`${HARBOUR}/Tide.java`]: javaClass("Tide", 14), [`${HARBOUR}/Pilot.java`]: javaClass("Pilot") };

  // when
  const run = planTheReviewOfAChange(base, change);

  // then
  const changedLines = moduleItemTextOf(run, HARBOUR);
  assert.ok(changedLines.includes(`${HARBOUR}/Pilot.java added`));
  assert.ok(changedLines.includes(`${HARBOUR}/Tide.java`));
  assert.equal(changedLines.includes(`${HARBOUR}/Tide.java added`), false);
});

test("should mark no file when the patch only alters files that already exist", () => {
  // given
  const base = { [`${HARBOUR}/pilot/Tide.java`]: javaClass("Tide"), [`${HARBOUR}/pilot/Harbour.java`]: javaClass("Harbour") };
  const change = { [`${HARBOUR}/pilot/Tide.java`]: javaClass("Tide", 14) };

  // when
  const run = preparedRunFromPatch(base, change);

  // then
  const everyChangedLine = listChangedLinesLines(run);
  assert.ok(everyChangedLine.length > 0);
  assert.equal(everyChangedLine.some(line => / added\b/.test(line)), false);
});

test("should mark the added file in the draft line of a module finding that quotes a numbered line of it", async () => {
  // given
  const run = preparedRunFromPatch({ "README.md": ["harbour"] }, TWO_FOLDERS_OF_MIXED_KINDS);
  const pilots = codeUnderReviewOf(run, "judge-simplicity-module", `${HARBOUR}/pilot/internal`);

  // when
  const merged = await answerTheReview(run, { findings: [{ ...moduleFinding(pilots, [`${HARBOUR}/pilot/internal/PilotController.java`]), evidence: [{ file: `${HARBOUR}/pilot/internal/PilotController.java`, lines: [3] }] }] });

  // then
  assert.deepEqual(merged.findItem(`${HARBOUR}/pilot/internal`).quotedLines.map(quoted => quoted.line), [3]);
  assert.ok(merged.findItem(`${HARBOUR}/pilot/internal`).changedLines.split(", ").includes(`${HARBOUR}/pilot/internal/PilotController.java added`));
});

test("should mark the added file when the patch names it only by an empty old side", () => {
  // given
  const diff = scratchChange({ "README.md": ["harbour"] }, { [`${HARBOUR}/Berth.java`]: javaClass("Berth") }).diff;
  const patch = diff.split("\n").filter(line => !line.startsWith("new file mode")).join("\n");

  // when
  const run = planTheReviewOfAPatch(patch);

  // then
  assert.equal(moduleItemTextOf(run, HARBOUR), `Changed lines: ${HARBOUR}/Berth.java added`);
});

test("should mark no file as added when the review names whole files of the repository", () => {
  // given
  const change = [{ "README.md": ["harbour"] }, { [`${HARBOUR}/Berth.java`]: javaClass("Berth"), [`${HARBOUR}/BerthRepository.java`]: javaClass("BerthRepository") }];

  // when
  const run = planTheReviewOfAChange(...change, { source: { files: [HARBOUR] } });

  // then
  const everyChangedLine = listChangedLinesLines(run);
  assert.equal(everyChangedLine.some(line => / added\b/.test(line)), false);
});
