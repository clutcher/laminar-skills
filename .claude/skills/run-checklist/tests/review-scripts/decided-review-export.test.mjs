import test from "node:test";
import assert from "node:assert/strict";
import { computeFingerprintOfAnEarlierItem, readFingerprintsOfAnEarlierRun } from "./decided-run-fixture.mjs";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";
import { writeReportWithDecisions } from "./decided-report-fixture.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const designScripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const FINISH_SCRIPT = path.join(designScripts, "finishModel.mjs");
const FIXTURE = path.join(here, "fixtures/design/repair-jobs-design-model.json");

const { buildDecidedReview, DECIDED_BY_THE_DESIGNER } = await import(path.join(designScripts, "plan/DecidedReview.mjs"));
const { createDesignModel } = await import(path.join(designScripts, "model/DesignModel.mjs"));

const DESK_FILE = "src/main/java/com/example/workshop/repair/RepairDesk.java";
const JOB_FILE = "src/main/java/com/example/workshop/repair/RepairJob.java";
const REPAIR_FOLDER = "src/main/java/com/example/workshop/repair";

const readTheFixture = () => JSON.parse(fs.readFileSync(FIXTURE, "utf8"));

const createModel = changeTheFixture => {
  const given = readTheFixture();
  changeTheFixture(given);
  return createDesignModel(given);
};

const findClass = (given, name) => given.classes.find(theClass => theClass.name === name);

const runFinding = (index, displayName, check, scale, file) => ({ index, displayName, check, scale, places: [{ file, line: 12 }] });

// A run as readRunFolder returns it: each item with the findings of its head.
const createRun = items => ({ items: items.map(([number, ...findings]) => ({ number, findings })), findings: items.flatMap(([, ...findings]) => findings) });

const exportThePlan = (model, fields = {}) => buildDecidedReview({ model, modelBefore: null, plan: 1, inputRun: null, entries: [], readShapeRun: () => null, baseCommit: "a1", planCommit: "b2", earlier: null, ...fields });

test("should export a decision under the planned name with the name of the base as a former name when the model renames the class of an input run item", () => {
  // given
  const model = createModel(given => {
    findClass(given, "RepairDesk").oldName = "RepairCounter";
    given.decisions.findings = [{ number: 3, reason: "question to the author", says: "the user keeps 2 steps for opening a job" }];
  });
  const inputRun = createRun([[3, runFinding(0, "RepairCounter#openJob", "S5", "method", DESK_FILE)]]);

  // when
  const { decidedReview } = exportThePlan(model, { inputRun });

  // then
  assert.deepEqual(decidedReview.decided, [{
    check: "S5", scale: "method", displayName: "RepairDesk#openJob", formerNames: ["RepairCounter#openJob"], classDisplayName: "RepairDesk", classFormerNames: ["RepairCounter"], file: DESK_FILE,
    reason: "question to the author", says: "the user keeps 2 steps for opening a job", decidedBy: DECIDED_BY_THE_DESIGNER, plan: 1, source: "input run item 3", plannedKind: "modified",
  }]);
});

test("should export no decision for an object that a fix closes or that stays open after the ceiling", () => {
  // given
  const model = createModel(given => {
    given.decisions.findings = [
      { number: 1, reason: "question to the author", says: "keep it", closedBy: "a fix of group 2" },
      { number: 2, reason: "fix apart", says: "later", openAfterCeiling: "the ceiling of 3 rounds" },
    ];
  });
  const inputRun = createRun([[1, runFinding(0, "RepairDesk", "S1", "class", DESK_FILE)], [2, runFinding(1, "RepairJob", "S2", "class", JOB_FILE)]]);

  // when
  const { decidedReview } = exportThePlan(model, { inputRun });

  // then
  assert.deepEqual(decidedReview.decided, []);
});

test("should resolve an object of a shape run by its run and its item number, and keep only the check it names", () => {
  // given
  const model = createModel(given => {
    given.decisions.findings = [{ run: 4, number: 2, check: "S5", reason: "exempt by the book", says: "the folder holds the job and its parts", decidedBy: "autonomous" }];
  });
  const shapeRun = createRun([[2, runFinding(0, REPAIR_FOLDER, "S2", "module", DESK_FILE), runFinding(1, REPAIR_FOLDER, "S5", "module", DESK_FILE)]]);

  // when
  const { decidedReview } = exportThePlan(model, { readShapeRun: run => (run === 4 ? shapeRun : null) });

  // then
  assert.equal(decidedReview.decided.length, 1);
  assert.deepEqual({ ...decidedReview.decided[0], formerNames: undefined }, {
    check: "S5", scale: "module", displayName: REPAIR_FOLDER, formerNames: undefined, file: "", reason: "exempt by the book", says: "the folder holds the job and its parts", decidedBy: "autonomous", plan: 1, source: "shape run 4 item 2", plannedKind: "",
  });
});

test("should export an entry of findings.json that holds a reason, and no entry with none", () => {
  // given
  const model = createModel(() => {});
  const entries = [
    { number: 5, check: "CP7", displayName: "RepairJob#finishOn", scale: "method", file: JOB_FILE, reason: "outside the change", says: "the job is untouched", decidedBy: "user" },
    { number: 6, check: "S2", displayName: "RepairJob#isOpen", scale: "method", file: JOB_FILE },
  ];

  // when
  const { decidedReview } = exportThePlan(model, { entries });

  // then
  assert.equal(decidedReview.decided.length, 1);
  assert.equal(decidedReview.decided[0].source, "findings.json");
  assert.equal(decidedReview.decided[0].decidedBy, "user");
  assert.equal(decidedReview.decided[0].plannedKind, "unchanged");
});

test("should carry an existing defect left unfixed and an answered question as context, and never as a decision", () => {
  // given
  const model = createModel(given => {
    given.decisions.existingDefects = [
      { class: "RepairJob", member: "isOpen", defect: "a flag for 3 states", notFixed: "outside the change" },
      { class: "RepairJob", member: "finishOn", defect: "a hidden clock", fix: "take the clock as a parameter" },
    ];
  });

  // when
  const { decidedReview } = exportThePlan(model);

  // then
  assert.deepEqual(decidedReview.decided, []);
  assert.deepEqual(decidedReview.existingDefects, [{ class: "RepairJob", member: "isOpen", defect: "a flag for 3 states", notFixed: "outside the change" }]);
  assert.deepEqual(decidedReview.answeredQuestions.map(question => question.id), ["message-after-billing", "one-transaction"]);
});

test("should keep a decision of an earlier plan under the name a later plan renames it to, with the earlier name as a former name", () => {
  // given
  const earlierModel = createModel(() => {});
  const model = createModel(given => { findClass(given, "RepairDesk").name = "RepairCounter"; });
  const earlier = { model: earlierModel, decided: [{ check: "S1", scale: "class", displayName: "RepairDesk", formerNames: [], file: DESK_FILE, reason: "question to the author", says: "keep it", decidedBy: "user", plan: 1, source: "input run item 1", plannedKind: "modified" }] };

  // when
  const { decidedReview, droppedLines } = exportThePlan(model, { plan: 2, earlier });

  // then
  assert.equal(decidedReview.decided[0].displayName, "RepairCounter");
  assert.deepEqual(decidedReview.decided[0].formerNames, ["RepairDesk"]);
  assert.equal(decidedReview.decided[0].plan, 1);
  assert.deepEqual(droppedLines, []);
});

test("should drop a decision of an earlier plan with its line when the later model removes its class", () => {
  // given
  const earlierModel = createModel(() => {});
  const model = createModel(given => { given.folders[1].innerAbstractions.find(innerAbstraction => innerAbstraction.name === "RepairJob.java").kind = "removed"; });
  const earlier = { model: earlierModel, decided: [{ check: "S2", scale: "class", displayName: "RepairJob", formerNames: [], file: JOB_FILE, reason: "outside the change", says: "untouched", decidedBy: "designer", plan: 1, source: "findings.json", plannedKind: "unchanged" }] };

  // when
  const { decidedReview, droppedLines } = exportThePlan(model, { plan: 2, earlier });

  // then
  assert.deepEqual(decidedReview.decided, []);
  assert.deepEqual(droppedLines, ["dropped: RepairJob (class, S2): the model removes it"]);
});

const writeModelIntoResults = changeTheFixture => {
  const resultsFolder = createTemporaryFolder("decided-review-export-");
  const given = readTheFixture();
  changeTheFixture(given);
  const modelPath = path.join(resultsFolder, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(given));
  return { resultsFolder, modelPath };
};

const runFinishModel = ({ resultsFolder, modelPath }) => spawnSync(process.execPath, [FINISH_SCRIPT, "--model", modelPath, "--results", resultsFolder], { encoding: "utf8" });

const answerEveryQuestion = given => {
  for (const question of given.decisions.questions) question.answer = { option: question.options?.[0]?.name || "the first option", by: "user" };
};

test("should write an empty decided review file into the plan folder when a ready plan decides nothing", () => {
  // given
  const given = writeModelIntoResults(answerEveryQuestion);

  // when
  const run = runFinishModel(given);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /plan 1 ready /);
  const decidedReview = JSON.parse(fs.readFileSync(path.join(given.resultsFolder, "plans", "1", "decided-review.json"), "utf8"));
  assert.deepEqual(decidedReview.decided, []);
  assert.equal(decidedReview.plan, 1);
});

test("should write no decided review file when the plan stops on a question", () => {
  // given
  const given = writeModelIntoResults(() => {});

  // when
  const run = runFinishModel(given);

  // then
  assert.match(run.stdout, /plan 1 question /);
  assert.equal(fs.existsSync(path.join(given.resultsFolder, "plans", "1", "decided-review.json")), false);
});

test("should export the nested class that holds a decided method by the nesting of the model, with the name the review gives it in the method name", () => {
  // given
  const model = createModel(given => {
    given.classes.push({ name: "FinishJobRequest.PartLine", file: "src/main/java/com/example/workshop/in/web/FinishJobRequest.java", methods: [{ name: "readQuantity" }] });
    given.decisions.findings = [{ number: 5, reason: "question to the author", says: "the user reads an empty quantity as 1 part" }];
  });
  const inputRun = createRun([[5, runFinding(0, "PartLine#readQuantity", "CP7", "method", "src/main/java/com/example/workshop/in/web/FinishJobRequest.java")]]);

  // when
  const { decidedReview } = exportThePlan(model, { inputRun });

  // then
  assert.equal(decidedReview.decided[0].classDisplayName, "FinishJobRequest.PartLine");
  assert.deepEqual(decidedReview.decided[0].classFormerNames, ["PartLine"]);
});

test("should export no class for a method decision whose method the model holds in no class", () => {
  // given
  const model = createModel(given => {
    given.decisions.findings = [{ number: 6, reason: "question to the author", says: "the user keeps the lookup" }];
  });
  const inputRun = createRun([[6, runFinding(0, "RepairDesk#findOpenJob", "S1", "method", DESK_FILE)]]);

  // when
  const { decidedReview } = exportThePlan(model, { inputRun });

  // then
  assert.equal(decidedReview.decided.length, 1);
  assert.ok(!("classDisplayName" in decidedReview.decided[0]));
});

// The code under review of an input run folder as prepare.json holds it, each entry with whole own lines.
const reviewedCode = (displayName, name, scale, file, texts) => ({
  displayName, name, scale, path: file, lines: { from: 10, to: 10 + texts.length - 1 },
  slice: { need: "OWN", sections: [{ section: "ownLines", lines: texts.map((text, offset) => `${10 + offset}: ${text}`) }] },
});

const OPEN_JOB = reviewedCode("RepairDesk#openJob", "openJob", "METHOD", DESK_FILE, ["public RepairJob openJob(Bike bike) {", "    return jobs.add(new RepairJob(bike));", "}"]);

const REPAIR_DESK = reviewedCode("RepairDesk", "RepairDesk", "CLASS", DESK_FILE, ["public class RepairDesk {", "    private final Jobs jobs;", "}"]);

const readFingerprintsOfTheInputRun = () => readFingerprintsOfAnEarlierRun([REPAIR_DESK, OPEN_JOB]);

test("should write the lines fingerprint of the abstraction of an input run item from the input run folder", () => {
  // given
  const model = createModel(given => {
    given.decisions.findings = [{ number: 3, reason: "question to the author", says: "the user keeps the desk as 1 class" }];
  });
  const inputRun = createRun([[3, runFinding(0, "RepairDesk", "S5", "class", DESK_FILE)]]);

  // when
  const { decidedReview } = exportThePlan(model, { inputRun, linesFingerprints: readFingerprintsOfTheInputRun() });

  // then
  assert.equal(decidedReview.decided[0].linesFingerprint, computeFingerprintOfAnEarlierItem(REPAIR_DESK));
  assert.equal(Object.keys(decidedReview.decided[0]).at(-1), "linesFingerprint");
});

test("should write the lines fingerprint of an existing method of a shape run item by its name in the input run folder", () => {
  // given
  const model = createModel(given => {
    findClass(given, "RepairDesk").oldName = "RepairCounter";
    given.decisions.findings = [{ run: 2, number: 1, reason: "question to the author", says: "the user keeps 2 steps for opening a job" }];
  });
  const shapeRun = createRun([[1, runFinding(0, "RepairDesk#openJob", "S2", "method", DESK_FILE)]]);

  // when
  const { decidedReview } = exportThePlan(model, { readShapeRun: run => (run === 2 ? shapeRun : null), linesFingerprints: readFingerprintsOfTheInputRun() });

  // then
  assert.equal(decidedReview.decided[0].linesFingerprint, computeFingerprintOfAnEarlierItem(OPEN_JOB));
});

test("should write no lines fingerprint for a class the input run folder does not hold, such as one the plan creates", () => {
  // given
  const model = createModel(() => {});
  const entries = [{ number: 5, check: "S2", displayName: "RepairInvoice", scale: "class", file: "src/main/java/com/example/workshop/repair/RepairInvoice.java", reason: "fix apart", says: "the invoice comes later" }];

  // when
  const { decidedReview } = exportThePlan(model, { entries, linesFingerprints: readFingerprintsOfTheInputRun() });

  // then
  assert.equal(decidedReview.decided.length, 1);
  assert.ok(!("linesFingerprint" in decidedReview.decided[0]));
});

test("should write the fingerprint of the names of the inner abstractions of a folder for a decision on the folder", () => {
  // given
  const model = createModel(given => {
    given.decisions.findings = [{ number: 2, reason: "exempt by the book", says: "the folder holds the job and its parts" }];
  });
  const inputRun = createRun([[2, runFinding(0, REPAIR_FOLDER, "S2", "module", REPAIR_FOLDER)]]);
  const folderCode = { displayName: REPAIR_FOLDER, name: REPAIR_FOLDER, scale: "MODULE", path: REPAIR_FOLDER, lines: null, slice: { need: "THE_MODULE_TREE", sections: [{ section: "moduleTree", lines: [DESK_FILE, JOB_FILE] }] } };

  // when
  const { decidedReview } = exportThePlan(model, { inputRun, linesFingerprints: readFingerprintsOfAnEarlierRun([folderCode]) });

  // then
  assert.equal(decidedReview.decided[0].linesFingerprint, computeFingerprintOfAnEarlierItem(folderCode));
  assert.match(decidedReview.decided[0].linesFingerprint, /^[0-9a-f]{12}$/);
});

test("should keep the lines fingerprint of a decision of an earlier plan through a rename of a later plan", () => {
  // given
  const earlierModel = createModel(() => {});
  const model = createModel(given => { findClass(given, "RepairDesk").name = "RepairCounter"; });
  const earlier = { model: earlierModel, decided: [{ check: "S1", scale: "class", displayName: "RepairDesk", formerNames: [], file: DESK_FILE, reason: "question to the author", says: "keep it", decidedBy: "user", plan: 1, source: "input run item 1", plannedKind: "modified", linesFingerprint: "0a1b2c3d4e5f" }] };

  // when
  const { decidedReview } = exportThePlan(model, { plan: 2, earlier, linesFingerprints: readFingerprintsOfAnEarlierRun([]) });

  // then
  assert.equal(decidedReview.decided[0].displayName, "RepairCounter");
  assert.equal(decidedReview.decided[0].linesFingerprint, "0a1b2c3d4e5f");
});

const DESK_CODE = { displayName: "RepairDesk", name: "RepairDesk", scale: "CLASS", path: DESK_FILE, lines: { from: 12, to: 13 }, slice: { need: "THE_ABSTRACTION", sections: [{ section: "ownLines", lines: ["12: class RepairDesk {", "13: }"] }] } };

const STAYS_DECIDED = "stays decided also when the code changes, because the decision has no lines fingerprint";

// A finish with a review asks a recheck for each rename with no finding, so the model renames nothing.
const writeTheFinishOfAnEarlierInputRun = ({ codeUnderReview = [], stored, heading = "Class", displayName = "RepairDesk", scale = "class", file = DESK_FILE }) => {
  const given = writeModelIntoResults(fixture => {
    answerEveryQuestion(fixture);
    for (const member of fixture.classes.flatMap(theClass => [theClass, ...(theClass.fields || []), ...(theClass.methods || [])])) delete member.oldName;
    fixture.decisions.findings = [{ number: 1, check: "S5", reason: "question to the author", says: "the user keeps the desk as 1 class" }];
  });
  const runFolder = path.join(given.resultsFolder, "input-run");
  fs.mkdirSync(runFolder);
  fs.writeFileSync(path.join(runFolder, "prepare.json"), JSON.stringify({ codeUnderReview }));
  fs.writeFileSync(path.join(runFolder, "review.md"), ["**Run** · repository mode", "## Simplicity", "### Production code", `1. ${heading} \`${displayName}\``, "   - Unnamed Part Failure: a part has no name.", "## Limits", ""].join("\n"));
  const result = { ruleId: "S5", level: "warning", message: { text: "a part has no name." }, locations: [{ physicalLocation: { artifactLocation: { uri: file }, region: { startLine: 12 } } }], properties: { abstraction: displayName, scale, check: "S5", test_code: false } };
  fs.writeFileSync(path.join(runFolder, "review.sarif"), JSON.stringify({ runs: [{ results: [result] }] }));
  if (stored !== null) fs.writeFileSync(path.join(runFolder, "review-abstractions.json"), JSON.stringify(stored));
  const finish = spawnSync(process.execPath, [FINISH_SCRIPT, "--model", given.modelPath, "--results", given.resultsFolder, "--review", path.join(runFolder, "review.md")], { encoding: "utf8" });
  const exportPath = path.join(given.resultsFolder, "plans", "1", "decided-review.json");
  assert.equal(finish.stderr, "");
  return { finish, exportPath, decided: JSON.parse(fs.readFileSync(exportPath, "utf8")).decided };
};

const EARLIER_FORMS = [["nested", "innerAbstractions"], ["children", "children"]];

const storeInTheEarlierForm = (innerKey, abstraction) => ({ abstractions: [{ ...abstraction, [innerKey]: [] }] });

for (const [form, innerKey] of EARLIER_FORMS) {
  test(`should export the decision of an input run of an earlier ${form} version with the lines fingerprint of its own file of the abstractions`, () => {
    // given
    const parts = { id: "A1", [innerKey]: [{ ...DESK_CODE, id: "A2", [innerKey]: [] }] };

    // when
    const { finish, decided } = writeTheFinishOfAnEarlierInputRun({ stored: { abstractions: [parts] } });

    // then
    assert.match(computeFingerprintOfAnEarlierItem(DESK_CODE), /^[0-9a-f]{12}$/);
    assert.deepEqual(decided.map(decision => [decision.displayName, decision.linesFingerprint]), [["RepairDesk", computeFingerprintOfAnEarlierItem(DESK_CODE)]]);
    assert.doesNotMatch(finish.stdout, /prepare\.json only|stays decided/);
  });
}

for (const [given, stored] of [["no file of the abstractions", null], ["a file of an earlier version with no lines of the class", { abstractions: [] }]]) {
  test(`should say in 1 line that a decision stays decided when the input run holds ${given}`, () => {
    // when
    const { finish, decided } = writeTheFinishOfAnEarlierInputRun({ stored });

    // then
    assert.deepEqual(decided.map(decision => [decision.displayName, "linesFingerprint" in decision]), [["RepairDesk", false]]);
    assert.ok(finish.stdout.split("\n").includes(`decided: RepairDesk (S5) ${STAYS_DECIDED}`), finish.stdout);
  });
}

const createApplication = folders => ({ id: "A1", displayName: "workshop", name: "workshop", scale: "APPLICATION", path: "", slice: { need: "THE_ABSTRACTION", sections: [{ section: "moduleTree", lines: folders }] } });

const reviewALaterRun = (folders, exportPath) => {
  const application = { id: "A1", scale: "system", name: "workshop", file: ".", listedFiles: folders };
  const finding = { code: application, shownName: "workshop", checkId: "S5", text: folders[0], summary: "A part has no name." };
  const { decided, ...fileFields } = JSON.parse(fs.readFileSync(exportPath, "utf8"));
  return writeReportWithDecisions({ codes: [application], findings: [finding], decided, fileFields }).written.counts;
};

for (const [form, innerKey] of EARLIER_FORMS) {
  for (const [state, folders, expected] of [["a folder was added", ["orders/", "parts/", "billing/"], [0, 1]], ["nothing changed", ["orders/", "parts/"], [1, 0]]]) {
    test(`should read the decision on the application from an input run of an earlier ${form} version as it stands when ${state}`, () => {
      // given
      const stored = storeInTheEarlierForm(innerKey, createApplication(["orders/", "parts/"]));
      const { exportPath } = writeTheFinishOfAnEarlierInputRun({ stored, heading: "Application", displayName: "workshop", scale: "application", file: "" });

      // when
      const counts = reviewALaterRun(folders, exportPath);

      // then
      assert.deepEqual([counts.decided, counts.decidedChangedSince], expected);
    });
  }
}
