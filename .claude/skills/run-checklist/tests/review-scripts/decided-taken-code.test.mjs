import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");
const designScripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const GRADER = path.resolve(here, "../../../../../plugins/laminar/evals/grade-one-shot.mjs");

const { readJudgeType } = await import(path.join(scripts, "checks/JudgeType.mjs"));
const { DecidedResults } = await import(path.join(scripts, "review/render/verdicts/DecidedResults.mjs"));
const { computeLinesFingerprint, LinesFingerprintsOfTheRun } = await import(path.join(scripts, "review/render/verdicts/LinesFingerprint.mjs"));
const { buildDecidedReview } = await import(path.join(designScripts, "plan/DecidedReview.mjs"));
const { createDesignModel } = await import(path.join(designScripts, "model/DesignModel.mjs"));
const { findTakenCodeDefects } = await import(path.join(designScripts, "check/TakenCode.mjs"));

// A parcel counter: the person ruled P3 on the send of a parcel "fix apart", and S5 on the loop over the routes as a part with no name, and the design moves that loop into a new private method.
const COUNTER_FILE = "post/src/main/java/org/example/post/ParcelCounter.java";

const SEND_LINES = ["10: Receipt sendParcel(Parcel parcel) {", "11: for (Route route : routes.findAllRoutes()) {", "12: if (route.serves(parcel.town())) return receipts.save(parcel, route);", "13: }", "14: throw new NoRouteException(parcel);", "15: }"];

const codeUnderReview = (id, name, from, ownLines) => ({
  id, abstractionId: "A1", displayName: `ParcelCounter#${name}`, name, enclosing: "ParcelCounter", path: COUNTER_FILE, lines: { from, to: from + ownLines.length - 1 }, scale: "METHOD", track: "PERFORMANCE",
  judgeType: readJudgeType({ track: "PERFORMANCE", scale: "METHOD" }),
  checks: [{ id: "P3", name: "P3", fields: [] }, { id: "S5", name: "S5", fields: [] }],
  slice: { need: "OWN", sections: [{ section: "ownLines", lines: ownLines }] },
});

const SEND_PARCEL = codeUnderReview("U1", "sendParcel", 10, SEND_LINES);

// The loop moved whole: the own name stands masked in a lines fingerprint, so these lines read as the lines the person ruled on.
const FIND_ROUTE_MOVED_WHOLE = codeUnderReview("U2", "findRouteOfParcel", 20, SEND_LINES.map((line, at) => line.replace(/^\d+:/, `${20 + at}:`).replace("sendParcel", "findRouteOfParcel")));

const FIND_ROUTE_CHANGED = codeUnderReview("U2", "findRouteOfParcel", 20, ["20: Route findRouteOfParcel(Parcel parcel) {", "21: for (Route route : routes.findAllRoutes()) {", "22: if (route.serves(parcel.town())) return route;", "23: }", "24: throw new NoRouteException(parcel);", "25: }"]);

const P3_ENTRY = { number: 1, check: "P3", displayName: "ParcelCounter#sendParcel", scale: "method", file: COUNTER_FILE, reason: "fix apart", says: "the lookup by town is fixed apart", decidedBy: "user" };

const S5_ENTRY = { number: 2, check: "S5", displayName: "ParcelCounter#sendParcel", scale: "method", file: COUNTER_FILE, reason: "fix apart", says: "the route search gets its name apart", decidedBy: "user" };

const TAKEN_P3 = { displayName: "ParcelCounter#sendParcel", check: "P3" };

const findRouteMethod = fields => ({ visibility: "private", name: "findRouteOfParcel", parameters: [{ name: "parcel", type: "Parcel" }], returns: "Route", ...fields });

const createCounterModel = findRoute => createDesignModel({
  version: 1,
  folders: [{ path: "post/src/main/java/org/example/post", kind: "modified", children: [{ name: "ParcelCounter.java", kind: "modified" }] }],
  classes: [{ file: COUNTER_FILE, name: "ParcelCounter", methods: [{ visibility: "public", name: "sendParcel", parameters: [{ name: "parcel", type: "Parcel" }], returns: "Receipt", uses: ["findRouteOfParcel"] }, findRoute] }],
  decisions: {},
});

const TAKING_MODEL = createCounterModel(findRouteMethod({ takesCodeFrom: [TAKEN_P3] }));

const exportTheDecisions = (model, entries = [P3_ENTRY]) => buildDecidedReview({ model, modelBefore: null, plan: 1, inputRun: null, entries, readShapeRun: () => null, baseCommit: "a1", planCommit: "b2", earlier: null, linesFingerprints: new LinesFingerprintsOfTheRun({ codeUnderReview: [SEND_PARCEL] }, null) }).decidedReview.decided;

const findTakenDecision = decided => decided.find(decision => decision.takenFrom);

const CHANGE_KINDS = { readKindOfTheFinding: () => "modified" };

const findRouteResult = () => ({ check: "P3", scale: "method", displayName: "ParcelCounter#findRouteOfParcel", abstraction: { displayName: "ParcelCounter#findRouteOfParcel" }, file: COUNTER_FILE, line: 21, inChange: true, evidence: [] });

const matchTheDecisions = (decisions, codeUnderReviewOfTheRun) => new DecidedResults({ filePath: "decided-review.json", decisions, overrides: [] }, [findRouteResult()], CHANGE_KINDS, { linesFingerprints: new LinesFingerprintsOfTheRun({ codeUnderReview: [codeUnderReviewOfTheRun] }, null) });

test("should take the decision of a named check of the decided method onto the created method that takes its code, with the lines fingerprint of the decided method", () => {
  // given
  const model = TAKING_MODEL;

  // when
  const decided = exportTheDecisions(model);

  // then
  const taken = findTakenDecision(decided);
  assert.equal(decided.length, 2);
  assert.deepEqual([taken.check, taken.scale, taken.displayName, taken.takenFrom, taken.source], ["P3", "method", "ParcelCounter#findRouteOfParcel", "ParcelCounter#sendParcel", "code taken from P3 ParcelCounter#sendParcel"]);
  assert.deepEqual([taken.reason, taken.says, taken.decidedBy, taken.file, taken.plannedKind], ["fix apart", "the lookup by town is fixed apart", "user", COUNTER_FILE, "modified"]);
  assert.equal(taken.linesFingerprint, computeLinesFingerprint(SEND_PARCEL));
  assert.ok(!("classDisplayName" in taken) && !("reachOf" in taken));
});

test("should take no decision of a check of the decided method that the key does not name", () => {
  // given
  const entries = [P3_ENTRY, S5_ENTRY];

  // when
  const decided = exportTheDecisions(TAKING_MODEL, entries);

  // then
  assert.deepEqual(decided.filter(decision => decision.takenFrom).map(decision => `${decision.check} ${decision.displayName}`), ["P3 ParcelCounter#findRouteOfParcel"]);
  assert.deepEqual(decided.filter(decision => !decision.takenFrom).map(decision => decision.check).sort(), ["P3", "S5"]);
});

test("should decide the result on the created method while its lines are the lines the person ruled on", () => {
  // given
  const decisions = exportTheDecisions(TAKING_MODEL);

  // when
  const matched = matchTheDecisions(decisions, FIND_ROUTE_MOVED_WHOLE);

  // then
  assert.equal(matched.decided.length, 1);
  assert.equal(matched.changedSince.length, 0);
  assert.equal(matched.decided[0].decision.takenFrom, "ParcelCounter#sendParcel");
});

test("should set the result on the created method apart as decided but changed since when its lines differ from the lines the person ruled on", () => {
  // given
  const decisions = exportTheDecisions(TAKING_MODEL);

  // when
  const matched = matchTheDecisions(decisions, FIND_ROUTE_CHANGED);

  // then
  assert.equal(matched.decided.length, 0);
  assert.equal(matched.changedSince.length, 1);
  assert.equal(matched.listDecidedFindings().length, 1);
});

test("should take no decision onto a created method without the key, so its result stays open", () => {
  // given
  const model = createCounterModel(findRouteMethod({}));

  // when
  const decided = exportTheDecisions(model);
  const matched = matchTheDecisions(decided, FIND_ROUTE_MOVED_WHOLE);

  // then
  assert.deepEqual(decided.map(decision => decision.displayName), ["ParcelCounter#sendParcel"]);
  assert.equal(matched.listDecidedFindings().length, 0);
  assert.deepEqual(matched.notMet.map(decision => decision.displayName), ["ParcelCounter#sendParcel"]);
});

test("should give the defect takes-code-from-no-decision for a key that names no decided method, a check the method does not hold as decided, a decided check with no lines fingerprint, or a method that is not created", () => {
  // given
  const cases = [
    { model: createCounterModel(findRouteMethod({ takesCodeFrom: [{ displayName: "ParcelCounter#weighParcel", check: "P3" }] })), decided: exportTheDecisions(TAKING_MODEL) },
    { model: createCounterModel(findRouteMethod({ takesCodeFrom: [{ displayName: "ParcelCounter#sendParcel", check: "S5" }] })), decided: exportTheDecisions(TAKING_MODEL) },
    { model: TAKING_MODEL, decided: exportTheDecisions(TAKING_MODEL).map(({ linesFingerprint, ...decision }) => decision) },
    { model: createCounterModel(findRouteMethod({ unchanged: true, takesCodeFrom: [TAKEN_P3] })), decided: exportTheDecisions(TAKING_MODEL) },
  ];

  // when
  const defects = cases.map(({ model, decided }) => findTakenCodeDefects(model, decided));

  // then
  assert.deepEqual(defects.map(found => found.map(defect => [defect.code, defect.path])), [1, 2, 3, 4].map(() => [["takes-code-from-no-decision", "classes[0].methods[1].takesCodeFrom"]]));
  assert.match(defects[0][0].sentence, /^ParcelCounter#findRouteOfParcel takes code from P3 ParcelCounter#weighParcel, and no decision of the input run folder, of a shape run or of an earlier plan holds P3 on that method/);
  assert.match(defects[1][0].sentence, /^ParcelCounter#findRouteOfParcel takes code from S5 ParcelCounter#sendParcel, and no decision .* holds S5 on that method/);
  assert.match(defects[2][0].sentence, /no decision of P3 on that method holds a lines fingerprint/);
  assert.match(defects[3][0].sentence, /marked unchanged or renamed by oldName/);
  assert.deepEqual(findTakenCodeDefects(TAKING_MODEL, exportTheDecisions(TAKING_MODEL)), []);
});

test("should take no decision onto a method marked unchanged, even where it holds the key", () => {
  // given
  const model = createCounterModel(findRouteMethod({ unchanged: true, takesCodeFrom: [TAKEN_P3] }));

  // when
  const decided = exportTheDecisions(model);

  // then
  assert.equal(findTakenDecision(decided), undefined);
});

// The class decisions: the person ruled P3 on the counter "fix apart", whose cause is the loop that moves into the new method, and S1 on the counter as a whole.
const COUNTER_LINES = ["9: class ParcelCounter {", ...SEND_LINES, "16: }"];

const COUNTER = { ...codeUnderReview("U3", "ParcelCounter", 9, COUNTER_LINES), displayName: "ParcelCounter", name: "ParcelCounter", enclosing: "", scale: "CLASS", judgeType: readJudgeType({ track: "PERFORMANCE", scale: "CLASS" }) };

// The move changes a line of the class, so the lines of the class are no longer the lines the person ruled on.
const COUNTER_CHANGED = { ...COUNTER, slice: { need: "OWN", sections: [{ section: "ownLines", lines: COUNTER_LINES.map(line => line.replace("return receipts.save(parcel, route)", "return route")) }] } };

const CLASS_P3_ENTRY = { number: 3, check: "P3", displayName: "ParcelCounter", scale: "class", file: COUNTER_FILE, reason: "fix apart", says: "every route is fetched to find 1, fixed apart", decidedBy: "user" };

const CLASS_S1_ENTRY = { number: 4, check: "S1", displayName: "ParcelCounter", scale: "class", file: COUNTER_FILE, reason: "fix apart", says: "the counter is named apart", decidedBy: "user" };

const TAKEN_CLASS_P3 = { displayName: "ParcelCounter", check: "P3" };

const exportTheClassDecisions = (model, entries) => buildDecidedReview({ model, modelBefore: null, plan: 1, inputRun: null, entries, readShapeRun: () => null, baseCommit: "a1", planCommit: "b2", earlier: null, linesFingerprints: new LinesFingerprintsOfTheRun({ codeUnderReview: [SEND_PARCEL, COUNTER] }, null) }).decidedReview.decided;

const counterResult = () => ({ check: "P3", scale: "class", displayName: "ParcelCounter", abstraction: { displayName: "ParcelCounter" }, file: COUNTER_FILE, line: 9, inChange: true, evidence: [] });

test("should take a named class decision of the class that holds the created method onto that class, with the lines fingerprint of the class, and set its result apart as carried", () => {
  // given
  const model = createCounterModel(findRouteMethod({ takesCodeFrom: [TAKEN_P3, TAKEN_CLASS_P3] }));

  // when
  const decided = exportTheClassDecisions(model, [P3_ENTRY, CLASS_P3_ENTRY]);
  const matched = new DecidedResults({ filePath: "decided-review.json", decisions: decided, overrides: [] }, [counterResult()], CHANGE_KINDS, { linesFingerprints: new LinesFingerprintsOfTheRun({ codeUnderReview: [COUNTER_CHANGED] }, null) });

  // then
  const takenOfTheClass = decided.filter(decision => decision.takenFrom && decision.scale === "class");
  assert.deepEqual(takenOfTheClass.map(decision => [decision.check, decision.displayName, decision.takenFrom, decision.source, decision.reason]), [["P3", "ParcelCounter", "ParcelCounter", "code taken from P3 ParcelCounter", "fix apart"]]);
  assert.equal(takenOfTheClass[0].linesFingerprint, computeLinesFingerprint(COUNTER));
  assert.equal(decided.filter(decision => !decision.takenFrom && decision.scale === "class").length, 1);
  assert.equal(matched.decided.length, 0);
  assert.equal(matched.changedSince.length, 1);
  assert.equal(matched.changedSince[0].decision.takenFrom, "ParcelCounter");
  assert.equal(matched.changedSince[0].alsoDecidedBy.length, 1);
});

test("should take no class decision of a check that the key does not name, so its result stays changed since by the class decision alone", () => {
  // given
  const model = createCounterModel(findRouteMethod({ takesCodeFrom: [TAKEN_P3, TAKEN_CLASS_P3] }));

  // when
  const decided = exportTheClassDecisions(model, [P3_ENTRY, CLASS_P3_ENTRY, CLASS_S1_ENTRY]);
  const unnamed = exportTheClassDecisions(createCounterModel(findRouteMethod({ takesCodeFrom: [TAKEN_P3] })), [P3_ENTRY, CLASS_P3_ENTRY]);
  const matched = new DecidedResults({ filePath: "decided-review.json", decisions: unnamed, overrides: [] }, [counterResult()], CHANGE_KINDS, { linesFingerprints: new LinesFingerprintsOfTheRun({ codeUnderReview: [COUNTER_CHANGED] }, null) });

  // then
  assert.deepEqual(decided.filter(decision => decision.takenFrom).map(decision => `${decision.check} ${decision.scale} ${decision.displayName}`), ["P3 method ParcelCounter#findRouteOfParcel", "P3 class ParcelCounter"]);
  assert.deepEqual(unnamed.filter(decision => decision.takenFrom).map(decision => decision.scale), ["method"]);
  assert.equal(matched.changedSince.length, 1);
  assert.equal(matched.changedSince[0].decision.takenFrom, undefined);
});

test("should give the defect takes-code-from-no-decision for a class check that the class does not hold as decided, and for a class that does not hold the created method", () => {
  // given
  const decided = exportTheClassDecisions(TAKING_MODEL, [P3_ENTRY, CLASS_P3_ENTRY]);
  const models = [
    createCounterModel(findRouteMethod({ takesCodeFrom: [{ displayName: "ParcelCounter", check: "S1" }] })),
    createCounterModel(findRouteMethod({ takesCodeFrom: [{ displayName: "RouteBook", check: "P3" }] })),
  ];

  // when
  const defects = models.map(model => findTakenCodeDefects(model, decided));

  // then
  assert.deepEqual(defects.map(found => found.map(defect => [defect.code, defect.path])), [1, 2].map(() => [["takes-code-from-no-decision", "classes[0].methods[1].takesCodeFrom"]]));
  assert.match(defects[0][0].sentence, /^ParcelCounter#findRouteOfParcel takes code from S1 ParcelCounter, and no decision .* holds S1 on that class/);
  assert.match(defects[1][0].sentence, /takes code from P3 RouteBook, and RouteBook is not the class ParcelCounter that holds the method/);
  assert.deepEqual(findTakenCodeDefects(createCounterModel(findRouteMethod({ takesCodeFrom: [TAKEN_CLASS_P3] })), decided), []);
});

// The design check reads the decisions as the finish command exports them, from the run folder of --review and its decided list.
const REVIEW_TEXT = ["**Run** · repository mode", "## Performance", "### Production code", "1. Method `sendParcel` in `ParcelCounter`", "   - Excess Retrieval: every route is fetched to find 1.", "## Limits", ""].join("\n");

const writeRunFolder = () => {
  const folder = createTemporaryFolder("laminar-taken-code-run-");
  fs.writeFileSync(path.join(folder, "prepare.json"), JSON.stringify({ codeUnderReview: [SEND_PARCEL] }));
  fs.writeFileSync(path.join(folder, "review.md"), REVIEW_TEXT);
  fs.writeFileSync(path.join(folder, "review.sarif"), JSON.stringify({ runs: [{ results: [{
    ruleId: "P3", level: "warning", message: { text: "P3 on ParcelCounter#sendParcel" },
    locations: [{ physicalLocation: { artifactLocation: { uri: COUNTER_FILE }, region: { startLine: 11 } } }],
    properties: { abstraction: "ParcelCounter#sendParcel", scale: "method", check: "P3", test_code: false },
  }] }] }));
  return folder;
};

const runTheDesignCheck = (takesCodeFrom, decided) => {
  const resultsFolder = createTemporaryFolder("laminar-taken-code-results-");
  const runFolder = writeRunFolder();
  const modelPath = path.join(resultsFolder, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify({ version: 1, folders: [], classes: [{ file: COUNTER_FILE, name: "ParcelCounter", methods: [{ name: "sendParcel", unchanged: true }, findRouteMethod({ takesCodeFrom })] }], decisions: {} }));
  const decidedPath = path.join(resultsFolder, "decided.json");
  fs.writeFileSync(decidedPath, JSON.stringify(decided));
  return spawnSync(process.execPath, [path.join(designScripts, "checkDesign.mjs"), "--model", modelPath, "--review", path.join(runFolder, "review.md"), "--decided", decidedPath], { encoding: "utf8" });
};

const DECIDED_SEND = [{ displayName: "ParcelCounter#sendParcel", check: "P3", reason: "fix apart", says: "the lookup by town is fixed apart", decidedBy: "user" }];

const TAKES_CODE_LINE = /^defect\ttakes-code-from-no-decision\t/m;

test("should print the defect takes-code-from-no-decision from the design check for a key that names a method the decided list does not decide", () => {
  // given
  const takesCodeFrom = [{ displayName: "ParcelCounter#weighParcel", check: "P3" }];

  // when
  const command = runTheDesignCheck(takesCodeFrom, DECIDED_SEND);

  // then
  assert.match(command.stdout, TAKES_CODE_LINE);
  assert.equal(command.status, 1);
  assert.equal(command.stderr, "");
});

test("should print no defect takes-code-from-no-decision from the design check for a key that names a method the decided list decides", () => {
  // given
  const takesCodeFrom = [TAKEN_P3];

  // when
  const command = runTheDesignCheck(takesCodeFrom, DECIDED_SEND);

  // then
  assert.doesNotMatch(command.stdout, TAKES_CODE_LINE);
  assert.match(command.stdout, /^RESULT /m);
  assert.equal(command.stderr, "");
});

test("should print the defect takes-code-from-no-decision from the design check for a check that the decided list does not decide on the named method", () => {
  // given
  const takesCodeFrom = [{ displayName: "ParcelCounter#sendParcel", check: "S5" }];

  // when
  const command = runTheDesignCheck(takesCodeFrom, DECIDED_SEND);

  // then
  assert.match(command.stdout, /^defect\ttakes-code-from-no-decision\tParcelCounter#findRouteOfParcel\tParcelCounter#findRouteOfParcel takes code from S5 ParcelCounter#sendParcel, and no decision /m);
  assert.equal(command.status, 1);
});

// The one-shot grade of a closing review: the branch change rewrites the counter, so every line of it is on the change.
const git = (repository, ...args) => execFileSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null", ...args], { cwd: repository, stdio: ["ignore", "pipe", "pipe"] });

const writeIntoTheFolder = (folder, filePath, text) => {
  fs.mkdirSync(path.dirname(path.join(folder, filePath)), { recursive: true });
  fs.writeFileSync(path.join(folder, filePath), text);
};

const buildTheCounterRepository = () => {
  const repository = createTemporaryFolder("laminar-taken-code-repository-");
  git(repository, "init", "--quiet", "--initial-branch=main");
  writeIntoTheFolder(repository, COUNTER_FILE, "class ParcelCounter {}\n");
  git(repository, "add", "-A");
  git(repository, "commit", "--quiet", "-m", "base");
  git(repository, "checkout", "--quiet", "-b", "change");
  writeIntoTheFolder(repository, COUNTER_FILE, `${Array.from({ length: 30 }, (_, at) => `// line ${at + 1}`).join("\n")}\n`);
  git(repository, "add", "-A");
  git(repository, "commit", "--quiet", "-m", "change");
  return repository;
};

const writeTheReadyResults = () => {
  const results = createTemporaryFolder("laminar-taken-code-grade-results-");
  writeIntoTheFolder(results, "plans/1/outcome.json", JSON.stringify({ plan: 1, outcome: "ready", questions: [], considerations: [], stop: null }));
  writeIntoTheFolder(results, "writers-return.json", JSON.stringify({ groups: [{ group: 1, outcome: "finished", files: [], filled: [], build: { result: "passed" }, selfCheck: { kept: [], fixed: 0, recorded: {} } }] }));
  writeIntoTheFolder(results, "build.txt", "build: passed\ntests: 3 run, 0 failed\n");
  return results;
};

const createChangedSinceSuppression = takenFrom => ({ kind: "external", status: "underReview", justification: "fix apart: the lookup by town is fixed apart; the lines changed since the decision", properties: { check: "P3", displayName: "ParcelCounter#findRouteOfParcel", ...(takenFrom ? { takenFrom } : {}), linesFingerprint: "0a1b2c3d4e5f", linesFingerprintNow: "5f4e3d2c1b0a" } });

const gradeTheClosingReview = suppression => {
  const review = createTemporaryFolder("laminar-taken-code-closing-review-");
  fs.writeFileSync(path.join(review, "prepare.json"), JSON.stringify({ codeUnderReview: [] }));
  fs.writeFileSync(path.join(review, "review.sarif"), JSON.stringify({ runs: [{ tool: {}, results: [{
    ruleId: "P3", level: "warning", baselineState: "new", suppressions: [suppression], message: { text: "P3 on ParcelCounter#findRouteOfParcel" },
    locations: [{ physicalLocation: { artifactLocation: { uri: COUNTER_FILE }, region: { startLine: 21 } } }],
    properties: { abstraction: "ParcelCounter#findRouteOfParcel", scale: "METHOD", check: "P3", test_code: false },
  }] }] }));
  const results = writeTheReadyResults();
  const jsonFile = path.join(results, "grade.json");
  const graded = spawnSync(process.execPath, [GRADER, "--results", results, "--review", review, "--repo", buildTheCounterRepository(), "--range", "main...change", "--build", path.join(results, "build.txt"), "--json", jsonFile], { encoding: "utf8" });
  return { stdout: graded.stdout, grade: JSON.parse(fs.readFileSync(jsonFile, "utf8")) };
};

test("should set a result decided but changed since apart for the bar when its decision was carried onto the code a created method took", () => {
  // given
  const suppression = createChangedSinceSuppression("ParcelCounter#sendParcel");

  // when
  const graded = gradeTheClosingReview(suppression);

  // then
  assert.equal(graded.grade.review.kept.total, 0);
  assert.equal(graded.grade.review.apart["carried, but changed since"], 1);
  assert.match(graded.stdout, /^ {2}carried but changed since: method P3 ParcelCounter#findRouteOfParcel /m);
  assert.match(graded.stdout, /^one shot: yes .* · decided 0 · carried but changed since 1 · stops 0 /m);
});

test("should keep a result decided but changed since open when no carried decision holds it", () => {
  // given
  const suppression = createChangedSinceSuppression(null);

  // when
  const graded = gradeTheClosingReview(suppression);

  // then
  assert.equal(graded.grade.review.kept.total, 1);
  assert.match(graded.stdout, /^ {2}method P3 ParcelCounter#findRouteOfParcel \S+:21 \(decided but changed since\)$/m);
  assert.match(graded.stdout, /^one shot: no .* · decided 0 · carried but changed since 0 · stops 0 /m);
});
