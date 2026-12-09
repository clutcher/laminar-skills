import { createTemporaryFolder } from "./temporary-folders.mjs";
import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";

after(removeScratchRepositories);

const REVIEW = path.join(scripts, "runReview.mjs");

const HARBOUR = "harbour-office";

const A_LINE_PAST_THE_END = 40;

const javaClass = (name, berths = 12) => [`public class ${name} {`, "", "    public int berths() {", `        return ${berths};`, "    }", "}"];

const runFolders = [];

after(() => { for (const folder of runFolders) fs.rmSync(folder, { recursive: true, force: true }); });

const review = (...args) => execFileSync("node", [REVIEW, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

const newRunFolder = () => {
  const folder = createTemporaryFolder("laminar-module-listing-run-");
  runFolders.push(folder);
  return folder;
};

const preparedRunFromPatch = (base, change) => {
  const run = newRunFolder();
  const patchFile = path.join(run, "change.diff");
  fs.writeFileSync(patchFile, scratchChange(base, change).diff);
  review("extract", "--run", run, "--diff", patchFile);
  review("prepare", "--run", run);
  return run;
};

const preparedRunFromRepository = (base, change) => {
  const run = newRunFolder();
  const { repository } = scratchChange(base, change);
  review("extract", "--run", run, "--repo", repository, "--range", "main...change");
  review("prepare", "--run", run);
  return run;
};

const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

const codeUnderReviewOf = (run, judgeType, folder) => readJson(path.join(run, "prepare.json")).codeUnderReview
  .find(codeUnderReview => codeUnderReview.judgeType === judgeType && codeUnderReview.path === folder);

const moduleFinding = (moduleCodeUnderReview, files) => ({
  check: "S5",
  codeUnderReviewId: moduleCodeUnderReview.id,
  summary: "The folder holds controller, service and repository files as peers with no folder naming which part each belongs to.",
  direction: "Group the files into folders named for each part.",
  confidence: "moderate",
  inChange: true,
  evidence: files.map(file => ({ file, lines: [A_LINE_PAST_THE_END] })),
  belongingAnswers: files.map(file => `${path.basename(file)}: a peer with no named part`),
});

const mergedDraftLines = (run, findings) => {
  const judgeReturnFile = path.join(run, "possible-findings.json");
  fs.writeFileSync(judgeReturnFile, JSON.stringify({ findings, covered: [], notRun: [] }));
  review("merge", "--run", run, "--findings", judgeReturnFile);
  return readJson(path.join(run, "merge.json")).draftLines;
};

const changedLinesLineOf = file => fs.readFileSync(file, "utf8").split("\n").find(line => line.startsWith("Changed lines: ")) || "";

const moduleItemTextOf = (run, folder) => {
  const codeUnderReview = codeUnderReviewOf(run, "judge-simplicity-module", folder);
  return codeUnderReview ? changedLinesLineOf(path.join(run, "code-under-review", `${codeUnderReview.id}-${codeUnderReview.judgeType}.md`)) : "";
};

const TWO_FOLDERS_OF_MIXED_KINDS = {
  [`${HARBOUR}/berth/internal/BerthController.java`]: javaClass("BerthController"),
  [`${HARBOUR}/berth/internal/BerthRepository.java`]: javaClass("BerthRepository"),
  [`${HARBOUR}/pilot/internal/PilotController.java`]: javaClass("PilotController"),
  [`${HARBOUR}/pilot/internal/PilotRepository.java`]: javaClass("PilotRepository"),
};

test("should keep a module finding when it names a line of a file its folder listing shows only by name", () => {
  // given
  const run = preparedRunFromPatch({ "README.md": ["harbour"] }, TWO_FOLDERS_OF_MIXED_KINDS);
  const pilots = codeUnderReviewOf(run, "judge-simplicity-module", `${HARBOUR}/pilot/internal`);

  // when
  const draftLines = mergedDraftLines(run, [moduleFinding(pilots, [`${HARBOUR}/pilot/internal/PilotController.java`, `${HARBOUR}/pilot/internal/PilotRepository.java`])]);

  // then
  assert.deepEqual(draftLines.items.map(item => item.displayName), [`${HARBOUR}/pilot/internal`]);
  assert.deepEqual(draftLines.items[0].quotedLines.map(quoted => `${quoted.file}:${quoted.line}`),
    [`${HARBOUR}/pilot/internal/PilotController.java:0`, `${HARBOUR}/pilot/internal/PilotRepository.java:0`]);
});

test("should report 2 items when the same check finds the same failure in 2 different folders", () => {
  // given
  const run = preparedRunFromPatch({ "README.md": ["harbour"] }, TWO_FOLDERS_OF_MIXED_KINDS);
  const berths = codeUnderReviewOf(run, "judge-simplicity-module", `${HARBOUR}/berth/internal`);
  const pilots = codeUnderReviewOf(run, "judge-simplicity-module", `${HARBOUR}/pilot/internal`);

  // when
  const draftLines = mergedDraftLines(run, [
    { ...moduleFinding(berths, [`${HARBOUR}/berth/internal/BerthController.java`]), evidence: [{ file: `${HARBOUR}/berth/internal/BerthController.java` }] },
    moduleFinding(pilots, [`${HARBOUR}/pilot/internal/PilotController.java`]),
  ]);

  // then
  assert.deepEqual(draftLines.items.map(item => item.displayName).sort(), [`${HARBOUR}/berth/internal`, `${HARBOUR}/pilot/internal`]);
});

test("should drop a class finding that names a line its code under review does not show", () => {
  // given
  const run = preparedRunFromPatch({ "README.md": ["harbour"] }, TWO_FOLDERS_OF_MIXED_KINDS);
  const controller = codeUnderReviewOf(run, "judge-simplicity-class", `${HARBOUR}/pilot/internal/PilotController.java`);

  // when
  const draftLines = mergedDraftLines(run, [{
    check: "S5",
    codeUnderReviewId: controller.id,
    summary: "The controller holds a berth count that serves the berth part.",
    direction: "Move the berth count to the berth part.",
    confidence: "moderate",
    inChange: true,
    evidence: [{ file: `${HARBOUR}/pilot/internal/PilotController.java`, lines: [40] }],
    belongingAnswers: ["berths: serves the berth part"],
  }]);

  // then
  assert.deepEqual(draftLines.items, []);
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
  const run = preparedRunFromRepository(base, change);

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
  const everyChangedLine = fs.readdirSync(path.join(run, "code-under-review"))
    .map(file => changedLinesLineOf(path.join(run, "code-under-review", file)))
    .filter(Boolean);
  assert.ok(everyChangedLine.length > 0);
  assert.equal(everyChangedLine.some(line => / added\b/.test(line)), false);
});

test("should mark the added file in the draft line of a module finding that quotes a numbered line of it", () => {
  // given
  const run = preparedRunFromPatch({ "README.md": ["harbour"] }, TWO_FOLDERS_OF_MIXED_KINDS);
  const pilots = codeUnderReviewOf(run, "judge-simplicity-module", `${HARBOUR}/pilot/internal`);

  // when
  const draftLines = mergedDraftLines(run, [{ ...moduleFinding(pilots, [`${HARBOUR}/pilot/internal/PilotController.java`]), evidence: [{ file: `${HARBOUR}/pilot/internal/PilotController.java`, lines: [3] }] }]);

  // then
  assert.deepEqual(draftLines.items[0].quotedLines.map(quoted => quoted.line), [3]);
  assert.ok(draftLines.items[0].changedLines.split(", ").includes(`${HARBOUR}/pilot/internal/PilotController.java added`));
});

test("should mark the added file when the patch names it only by an empty old side", () => {
  // given
  const run = newRunFolder();
  const patchFile = path.join(run, "change.diff");
  const diff = scratchChange({ "README.md": ["harbour"] }, { [`${HARBOUR}/Berth.java`]: javaClass("Berth") }).diff;
  fs.writeFileSync(patchFile, diff.split("\n").filter(line => !line.startsWith("new file mode")).join("\n"));

  // when
  review("extract", "--run", run, "--diff", patchFile);
  review("prepare", "--run", run);

  // then
  assert.equal(moduleItemTextOf(run, HARBOUR), `Changed lines: ${HARBOUR}/Berth.java added`);
});

test("should mark no file as added when the review names whole files of the repository", () => {
  // given
  const run = newRunFolder();
  const { repository } = scratchChange({ "README.md": ["harbour"] }, { [`${HARBOUR}/Berth.java`]: javaClass("Berth"), [`${HARBOUR}/BerthRepository.java`]: javaClass("BerthRepository") });

  // when
  review("extract", "--run", run, "--repo", repository, "--files", HARBOUR);
  review("prepare", "--run", run);

  // then
  const everyChangedLine = fs.readdirSync(path.join(run, "code-under-review"))
    .map(file => changedLinesLineOf(path.join(run, "code-under-review", file)))
    .filter(Boolean);
  assert.equal(everyChangedLine.some(line => / added\b/.test(line)), false);
});
