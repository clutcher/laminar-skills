import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { answerTheCalls, runReviewCommand } from "./answered-review-fixture.mjs";
import { readPlannedReview } from "./review-of-a-change-fixture.mjs";
import { readSliceSection } from "./slices-of-the-judges.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const designScripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const CARRY_SCRIPT = path.join(designScripts, "carryShapeDecisions.mjs");

const { buildShapeRunDecidedReview } = await import(path.join(designScripts, "plan/DecidedReview.mjs"));
const { createDesignModel } = await import(path.join(designScripts, "model/DesignModel.mjs"));
const { readNamedReviewItems } = await import(path.join(designScripts, "check/ReviewItems.mjs"));

const WATERING = "src/main/kotlin/org/greenhouse/watering";
const PLANNER_FILE = `${WATERING}/WateringPlanner.kt`;
const ROTA_FILE = `${WATERING}/WateringRota.kt`;

const ROTA_SOURCE = "package org.greenhouse.watering\n\ninterface WateringRota {\n    fun listBeds(day: Day): List<Bed>\n}\n";

const PLANNER_NAME_SAYS = "the user plans 1 bed at a time, and a plan of many beds is not on the roadmap";

const createTheRotaMethods = rotaMethodNames => [
  { name: "listBeds", parameters: [{ name: "day", type: "Day" }], returns: "List<Bed>", unchanged: true },
  ...rotaMethodNames.map(name => ({ name, parameters: [{ name: "day", type: "Day" }], returns: "List<Bed>" })),
];

// A planner the change creates, with a private part whose name ends in a relating word, so the script settles its name, and a rota of a modified file.
const SCHEDULE_BODY = "val litres = measureLitresFor(bed)\nreturn Watering(bed, litres)";

const createTheWateringModel = ({ findings = [], rotaMethodNames = ["listDryBeds"], scheduleBody = SCHEDULE_BODY } = {}) => ({
  version: 1,
  folders: [{ path: WATERING, kind: "modified", innerAbstractions: [{ name: "WateringRota.kt", kind: "modified" }, { name: "WateringPlanner.kt", kind: "created" }] }],
  classes: [
    {
      file: PLANNER_FILE,
      kindWord: "class",
      name: "WateringPlanner",
      fields: [],
      methods: [
        { name: "schedule", parameters: [{ name: "bed", type: "Bed" }], returns: "Watering", body: scheduleBody },
        { visibility: "private", name: "measureLitresFor", parameters: [{ name: "bed", type: "Bed" }], returns: "Int" },
      ],
    },
    { file: ROTA_FILE, kindWord: "interface", name: "WateringRota", fields: [], methods: createTheRotaMethods(rotaMethodNames) },
  ],
  decisions: { findings },
});

const createTheResultsFolder = () => {
  const root = createTemporaryFolder("shape-run-decided-carry-");
  const repository = path.join(root, "repo");
  fs.mkdirSync(path.join(repository, WATERING), { recursive: true });
  fs.writeFileSync(path.join(repository, ROTA_FILE), ROTA_SOURCE);
  return { repository, results: path.join(root, "results") };
};

const runTheScript = (script, args) => {
  const result = spawnSync(process.execPath, [script, ...args], { encoding: "utf8" });
  assert.equal(result.status, 0, `${path.basename(script)} ${args[0]}: ${result.stderr}${result.stdout}`);
  return result.stdout;
};

const findTheCodeUnderReviewId = (runFolder, shownName) => readPlannedReview(runFolder).findJudgeCall("judge-simplicity-class", shownName).id;

const EVERY_RAISED_CLASS = ["WateringPlanner", "WateringRota"];

// The 2 judge findings that a shape run of the watering model raises unless it names fewer: a name of the planner and a part of the rota.
const listThePossibleFindings = (runFolder, raisedClasses) => [
  { shownName: "WateringPlanner", check: "S2", evidence: [{ file: PLANNER_FILE, lines: [1] }], summary: "The name WateringPlanner predicts a plan of many beds, but its 1 method schedules 1 bed.", confidence: "moderate", whatWouldConfirm: "Whether a plan of many beds is coming." },
  { shownName: "WateringRota", check: "S5", evidence: [{ file: ROTA_FILE, lines: [2] }], summary: "WateringRota lists beds and also reads the soil, a part the rota does not name.", confidence: "moderate", whatWouldConfirm: "Where the soil reading lives." },
].filter(({ shownName }) => raisedClasses.includes(shownName)).map(({ shownName, ...finding }) => ({ ...finding, judgeCallId: findTheCodeUnderReviewId(runFolder, shownName) }));

const runTheCommand = async (words, workingFolder) => {
  const { exitCode, lines, errorLines } = await runReviewCommand(words, workingFolder);
  assert.equal(exitCode, 0, `${words[0]}: ${errorLines.join("\n")}`);
  return lines;
};

const RESULT_LINE = "RESULT ";

// 1 shape run as the design skill runs it: the plan command on the model, the answers of the judges, the carry of the decisions of the shape runs before it, and the results with that decided review file.
const runTheShapeRun = async ({ repository, results }, run, model, raisedClasses = EVERY_RAISED_CLASS) => {
  const runFolder = path.join(results, "shape-runs", String(run));
  fs.mkdirSync(results, { recursive: true });
  const modelPath = path.join(results, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(model));
  await runTheCommand(["plan", "--run", runFolder, "--repo", repository, "--shape", modelPath], repository);
  await answerTheCalls(runFolder, { findings: listThePossibleFindings(runFolder, raisedClasses) });
  runTheScript(CARRY_SCRIPT, ["--run", runFolder]);
  const lines = await runTheCommand(["results", "--run", runFolder, "--decided-review", path.join(runFolder, "decided-review.json")], repository);
  const review = fs.readFileSync(path.join(runFolder, "review.md"), "utf8");
  return { runFolder, review, items: readNamedReviewItems(review), counts: JSON.parse(lines.find(line => line.startsWith(RESULT_LINE)).slice(RESULT_LINE.length)).counts };
};

const findTheItemNumber = (shapeRun, name) => shapeRun.items.find(item => item.name === name).number;

const readTheDecidedSection = review => review.slice(review.indexOf("## Decided by the design"), review.indexOf("## Limits"));

test("should carry a question to the author of shape run 1 into shape run 2, where its result leaves the kept findings and stands under Decided by the design", async () => {
  // given
  const folders = createTheResultsFolder();
  const first = await runTheShapeRun(folders, 1, createTheWateringModel());
  const findings = [
    { run: 1, number: findTheItemNumber(first, "WateringPlanner"), reason: "question to the author", says: PLANNER_NAME_SAYS },
    { run: 1, number: findTheItemNumber(first, "WateringRota"), closedBy: "moves the soil reading of WateringRota to a new SoilReading" },
    { run: 1, number: findTheItemNumber(first, "measureLitresFor"), closedBy: "renames WateringPlanner#measureLitresFor to measureLitres" },
  ];

  // when
  const second = await runTheShapeRun(folders, 2, createTheWateringModel({ findings }));

  // then
  assert.equal(first.counts.kept, 3);
  assert.equal(second.counts.kept, 2);
  assert.equal(second.counts.decided, 1);
  assert.deepEqual(second.items.map(item => item.name).sort(), ["WateringRota", "measureLitresFor"]);
  assert.match(readTheDecidedSection(second.review), new RegExp(`Class \`WateringPlanner\` \\(S2\\) · question to the author, decided by designer: ${PLANNER_NAME_SAYS}`));
});

const EARLIER_STORED_FORMS = [["nested", '{"abstractions":[]}'], ["children", '{"abstractions":[{"id":"A1","children":[]}]}']];

// The class of a run as prepare.json of an earlier version holds it, with its own lines.
const createCodeUnderReviewOfAnEarlierRun = (runFolder, shownName) => {
  const { path: file, text } = readPlannedReview(runFolder).findJudgeCall("judge-simplicity-class", shownName);
  const ownLines = readSliceSection(text, "ownLines");
  return { displayName: shownName, name: shownName, scale: "CLASS", path: file, lines: { from: Number.parseInt(ownLines[0], 10), to: Number.parseInt(ownLines.at(-1), 10) }, slice: { sections: [{ section: "ownLines", lines: ownLines }] } };
};

const FILES_OF_THIS_VERSION = ["abstractions.json", "enrichments.json", "run-facts.json", "plan.json", "results.json"];

for (const reason of ["question to the author", "outside the change"]) {
  for (const [form, stored] of EARLIER_STORED_FORMS) {
    test(`should carry a decision of the reason ${reason} from a shape run of an earlier ${form} version`, async () => {
      // given
      const folders = createTheResultsFolder();
      const first = await runTheShapeRun(folders, 1, createTheWateringModel());
      const findings = [{ run: 1, number: findTheItemNumber(first, "WateringPlanner"), reason, says: PLANNER_NAME_SAYS }];
      const codeUnderReview = [createCodeUnderReviewOfAnEarlierRun(first.runFolder, "WateringPlanner")];
      for (const file of FILES_OF_THIS_VERSION) fs.rmSync(path.join(first.runFolder, file), { force: true });
      fs.writeFileSync(path.join(first.runFolder, "review-abstractions.json"), stored);
      fs.writeFileSync(path.join(first.runFolder, "prepare.json"), JSON.stringify({ codeUnderReview }));

      // when
      const second = await runTheShapeRun(folders, 2, createTheWateringModel({ findings }));

      // then
      assert.equal(second.counts.decided, 1);
      assert.match(readTheDecidedSection(second.review), new RegExp(`Class \`WateringPlanner\` \\(S2\\) · ${reason}, decided by designer`));
    });
  }
}

test("should carry a decision on a script finding of shape run 1 as it carries a judge finding", async () => {
  // given
  const folders = createTheResultsFolder();
  const first = await runTheShapeRun(folders, 1, createTheWateringModel());
  const findings = [{ run: 1, number: findTheItemNumber(first, "measureLitresFor"), reason: "project convention", says: "the project names a private measure by what it is for" }];

  // when
  const second = await runTheShapeRun(folders, 2, createTheWateringModel({ findings }));

  // then
  assert.equal(second.counts.decided, 1);
  assert.ok(!second.items.some(item => item.name === "measureLitresFor"));
  assert.match(readTheDecidedSection(second.review), /Method `WateringPlanner#measureLitresFor` \(S2\) · project convention, decided by designer/);
});

test("should write a decided review file with no decision for shape run 1, so the render of every shape run takes the same flag", async () => {
  // given
  const folders = createTheResultsFolder();

  // when
  const first = await runTheShapeRun(folders, 1, createTheWateringModel());

  // then
  assert.deepEqual(JSON.parse(fs.readFileSync(path.join(first.runFolder, "decided-review.json"), "utf8")).decided, []);
  assert.equal(first.counts.kept, 3);
  assert.equal(first.counts.decided, 0);
});

const ROTA_OUTSIDE_SAYS = "the rota reads the soil in the base commit, and the change leaves both of its lists as they are";

// Shape run 1 of the watering model, with the rota left outside the change and the other 2 items closed by a change of the tree.
const decideTheRotaOutsideTheChange = async folders => {
  const first = await runTheShapeRun(folders, 1, createTheWateringModel());
  return [
    { run: 1, number: findTheItemNumber(first, "WateringRota"), reason: "outside the change", says: ROTA_OUTSIDE_SAYS },
    { run: 1, number: findTheItemNumber(first, "WateringPlanner"), closedBy: "renames WateringPlanner to BedWatering" },
    { run: 1, number: findTheItemNumber(first, "measureLitresFor"), closedBy: "renames WateringPlanner#measureLitresFor to measureLitres" },
  ];
};

const readTheCarriedDecisions = shapeRun => JSON.parse(fs.readFileSync(path.join(shapeRun.runFolder, "decided-review.json"), "utf8")).decided;

test("should keep an outside-the-change decision of shape run 1 decided in shape run 2 while the lines of its class stay, also where another class changes", async () => {
  // given
  const folders = createTheResultsFolder();
  const findings = await decideTheRotaOutsideTheChange(folders);

  // when
  const second = await runTheShapeRun(folders, 2, createTheWateringModel({ findings, scheduleBody: "return Watering(bed, measureLitresFor(bed))" }));

  // then
  assert.match(readTheCarriedDecisions(second)[0].linesFingerprint, /^[0-9a-f]{12}$/);
  assert.equal(second.counts.decided, 1);
  assert.ok(!second.items.some(item => item.name === "WateringRota"));
  assert.match(readTheDecidedSection(second.review), new RegExp(`Class \`WateringRota\` \\(S5\\) · outside the change, decided by designer: ${ROTA_OUTSIDE_SAYS}`));
});

test("should let an outside-the-change decision of shape run 1 expire in shape run 2 once the lines of its class change, so its result stands again as a kept item", async () => {
  // given
  const folders = createTheResultsFolder();
  const findings = await decideTheRotaOutsideTheChange(folders);

  // when
  const second = await runTheShapeRun(folders, 2, createTheWateringModel({ findings, rotaMethodNames: ["listDryBeds", "listWetBeds"] }));

  // then
  const evidence = fs.readFileSync(path.join(second.runFolder, "review-evidence.md"), "utf8");
  assert.equal(second.counts.decided, 0);
  assert.equal(second.counts.kept, 3);
  assert.ok(second.items.some(item => item.name === "WateringRota"));
  assert.ok(!second.review.includes("## Decided, but changed since the decision"));
  assert.match(evidence, /Not applied, expired:\n\n- .*WateringRota.*: its lines changed since the decision, lines fingerprint [0-9a-f]{12} at the decision and [0-9a-f]{12} now/);
});

const readTheConsiderationSection = review => review.slice(review.indexOf("## To consider"), review.indexOf("## Limits"));

test("should move a finding of shape run 2 to the items to consider where whole shape run 1 judged its class unchanged and kept nothing on it", async () => {
  // given
  const folders = createTheResultsFolder();
  await runTheShapeRun(folders, 1, createTheWateringModel(), ["WateringRota"]);

  // when
  const second = await runTheShapeRun(folders, 2, createTheWateringModel());

  // then
  const carried = JSON.parse(fs.readFileSync(path.join(second.runFolder, "decided-review.json"), "utf8"));
  assert.ok(carried.judgedUnchanged.some(code => code.id === findTheCodeUnderReviewId(second.runFolder, "WateringPlanner") && code.run === 1));
  assert.ok(!carried.judgedUnchanged.some(code => code.id === findTheCodeUnderReviewId(second.runFolder, "WateringRota")));
  assert.equal(second.counts.kept, 2);
  assert.equal(second.counts.considered, 1);
  assert.ok(second.items.some(item => item.name === "WateringPlanner" && item.toConsider));
  assert.ok(second.items.some(item => item.name === "WateringRota" && !item.toConsider));
  assert.match(readTheConsiderationSection(second.review), /Class `WateringPlanner`[\s\S]*Shape run 1 judged this code as it stands and kept nothing on it\. Does the claim hold on the code\?/);
});

test("should keep a finding of shape run 2 where its class changed since whole shape run 1 kept nothing on it", async () => {
  // given
  const folders = createTheResultsFolder();
  await runTheShapeRun(folders, 1, createTheWateringModel(), ["WateringRota"]);

  // when
  const second = await runTheShapeRun(folders, 2, createTheWateringModel({ scheduleBody: "return Watering(bed, measureLitresFor(bed))" }));

  // then
  assert.equal(second.counts.considered, 0);
  assert.ok(second.items.some(item => item.name === "WateringPlanner" && !item.toConsider));
});

test("should write the base commit and the plan commit of the results folder into the decided review file of a shape run", async () => {
  // given
  const folders = createTheResultsFolder();
  fs.mkdirSync(folders.results, { recursive: true });
  fs.writeFileSync(path.join(folders.results, "base-commit.txt"), "9a8b7c6d\n");
  fs.writeFileSync(path.join(folders.results, "plan-commit.txt"), "4f1c2d3e\n");

  // when
  const first = await runTheShapeRun(folders, 1, createTheWateringModel());

  // then
  const carried = JSON.parse(fs.readFileSync(path.join(first.runFolder, "decided-review.json"), "utf8"));
  assert.equal(carried.baseCommit, "9a8b7c6d");
  assert.equal(carried.planCommit, "4f1c2d3e");
});

// A shape run as readRunFolder returns it: each item with the findings of its head.
const createShapeRun = items => ({ items: items.map(([number, ...findings]) => ({ number, findings })) });

const shapeFinding = (displayName, check, scale, file) => ({ displayName, check, scale, places: [{ file, line: 1 }] });

const PLANNER_ITEM = shapeFinding("WateringPlanner", "S2", "class", PLANNER_FILE);

const buildTheDecidedReviewOfRun = (run, findings, shapeRunOfNumberMap) => buildShapeRunDecidedReview({ model: createDesignModel(createTheWateringModel({ findings })), run, readShapeRun: number => shapeRunOfNumberMap.get(number) || null });

test("should decide a key by the object of the later shape run where the designer changes its reason class", () => {
  // given
  const shapeRuns = new Map([[1, createShapeRun([[2, PLANNER_ITEM]])], [2, createShapeRun([[1, PLANNER_ITEM]])]]);
  const findings = [
    { run: 2, number: 1, reason: "project convention", says: "the project names a planner by what it plans" },
    { run: 1, number: 2, reason: "question to the author", says: PLANNER_NAME_SAYS },
  ];

  // when
  const decidedReview = buildTheDecidedReviewOfRun(3, findings, shapeRuns);

  // then
  assert.deepEqual(decidedReview.decided.map(decision => [decision.displayName, decision.reason, decision.source]), [["WateringPlanner", "project convention", "shape run 2 item 1"]]);
});

test("should carry no decision on a key whose object of a later shape run asks for a change of the tree", () => {
  // given
  const shapeRuns = new Map([[1, createShapeRun([[2, PLANNER_ITEM]])], [2, createShapeRun([[1, PLANNER_ITEM]])]]);
  const findings = [
    { run: 1, number: 2, reason: "question to the author", says: PLANNER_NAME_SAYS },
    { run: 2, number: 1, closedBy: "renames WateringPlanner to BedWatering" },
  ];

  // when
  const decidedReview = buildTheDecidedReviewOfRun(3, findings, shapeRuns);

  // then
  assert.deepEqual(decidedReview.decided, []);
});

test("should carry only the objects of the shape runs before the run, never one of the run itself or of a later run", () => {
  // given
  const shapeRuns = new Map([[2, createShapeRun([[1, PLANNER_ITEM]])], [3, createShapeRun([[1, PLANNER_ITEM]])]]);
  const findings = [
    { run: 2, number: 1, reason: "question to the author", says: PLANNER_NAME_SAYS },
    { run: 3, number: 1, reason: "project convention", says: "the project names a planner by what it plans" },
  ];

  // when
  const decidedReview = buildTheDecidedReviewOfRun(2, findings, shapeRuns);

  // then
  assert.deepEqual(decidedReview.decided, []);
});
