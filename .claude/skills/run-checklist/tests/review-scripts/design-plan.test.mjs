import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { acceptEveryItemOfTheAnswerCheck } from "./answer-check-returns.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const FIXTURE = path.join(here, "fixtures/design/fix-path-f");
const RUN_FOLDER = path.join(FIXTURE, "run");
const DECIDED_PATH = path.join(FIXTURE, "decided.json");

const { readRunFolder } = await import(path.join(scripts, "round/RunFolder.mjs"));

const { readNamedReviewItems } = await import(path.join(scripts, "check/ReviewItems.mjs"));

const runScript = (script, words) => spawnSync(process.execPath, [path.join(scripts, script), ...words], { encoding: "utf8" });

const runGit = (repositoryRoot, words) => spawnSync("git", ["-c", "user.name=Shop Clerk", "-c", "user.email=clerk@shop.example", ...words], { cwd: repositoryRoot, encoding: "utf8" });

const commitTheTree = (repositoryRoot, treeFolder, message) => {
  for (const name of fs.readdirSync(repositoryRoot).filter(other => other !== ".git")) fs.rmSync(path.join(repositoryRoot, name), { recursive: true, force: true });
  fs.cpSync(treeFolder, repositoryRoot, { recursive: true });
  runGit(repositoryRoot, ["add", "-A"]);
  runGit(repositoryRoot, ["commit", "-q", "-m", message]);
  return runGit(repositoryRoot, ["rev-parse", "HEAD"]).stdout.trim();
};

// The repository of the stored run: the base commit, then the head the review judged.
const createShopRepository = () => {
  const repositoryRoot = createTemporaryFolder("design-plan-repo-");
  runGit(repositoryRoot, ["init", "-q"]);
  const baseCommit = commitTheTree(repositoryRoot, path.join(FIXTURE, "repo-base"), "the base state");
  const headCommit = commitTheTree(repositoryRoot, path.join(FIXTURE, "repo-head"), "pay orders with a gift card");
  return { repositoryRoot, baseCommit, headCommit };
};

// A results folder of 0.72.0: the model of plan 1 and its base commit, with no plans/ folder.
const createEarlierResults = baseCommit => {
  const resultsFolder = createTemporaryFolder("design-plan-results-");
  fs.copyFileSync(path.join(FIXTURE, "results/design-model.json"), path.join(resultsFolder, "design-model.json"));
  fs.writeFileSync(path.join(resultsFolder, "base-commit.txt"), `${baseCommit}\n`);
  return resultsFolder;
};

// The files of the skill code-style that the designer lists as read, by SKILL.md, section 7, for a design in Java.
const REFERENCES_READ = ["references/naming.md", "references/methods.md", "references/correctness.md", "references/comments.md", "references/performance.md", "references/tests.md", "references/classes.md sections 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12", "references/modules.md sections 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13", "conventions/java.md"];

const readJson = filePath => JSON.parse(fs.readFileSync(filePath, "utf8"));

const MODEL_FILE = "design-model.json";

const runStartPlan = (resultsFolder, shop, words = []) => runScript("startPlan.mjs", ["--results", resultsFolder, "--repo", shop.repositoryRoot, ...words]);

const runFinishModel = (resultsFolder, shop, words = []) => {
  acceptEveryItemOfTheAnswerCheck(resultsFolder, shop.repositoryRoot);
  return runScript("finishModel.mjs", ["--model", path.join(resultsFolder, MODEL_FILE), "--results", resultsFolder, "--repo", shop.repositoryRoot, ...words]);
};

const runTheReview = (runFolder = RUN_FOLDER) => ["--review", path.join(runFolder, "review.md")];

const changeTheModel = (resultsFolder, change) => {
  const modelPath = path.join(resultsFolder, MODEL_FILE);
  const given = readJson(modelPath);
  change(given);
  fs.writeFileSync(modelPath, JSON.stringify(given, null, 2));
};

const FIRST_MODEL = readJson(path.join(FIXTURE, "results/design-model.json"));

// The designer takes the finding of each method that the plan commit already holds, so the method changes again, with its body, and its finding step may stand.
const takeTheMethodsOfTheFindings = given => {
  for (const [className, methodName] of [["OrderService", "createOrderLines"], ["OrderPaymentService", "pay"]]) {
    const findMethod = model => model.classes.find(theClass => theClass.name === className).methods.find(other => other.name === methodName);
    const method = findMethod(given);
    delete method.unchanged;
    const { body } = findMethod(FIRST_MODEL);
    if (body) method.body = body;
  }
};

// Plan 1 is the stored plan; plan 2 starts from it on the run folder at every scale, with the decided list of the input.
const startTheSecondPlan = (decidedPath = DECIDED_PATH) => {
  const shop = createShopRepository();
  const resultsFolder = createEarlierResults(shop.baseCommit);
  const started = runStartPlan(resultsFolder, shop, ["--base", shop.baseCommit, "--run", RUN_FOLDER, "--decided", decidedPath]);
  return { shop, resultsFolder, started };
};

// A second start of the plan in progress keeps its number and takes another decided list of the input, as a new call of the designer with that list does.
const startThePlanAgainWithTheList = (resultsFolder, shop, decidedPath) => runStartPlan(resultsFolder, shop, ["--base", shop.baseCommit, "--run", RUN_FOLDER, "--decided", decidedPath]);

const finishTheSecondPlan = () => {
  const plan = startTheSecondPlan();
  changeTheModel(plan.resultsFolder, takeTheMethodsOfTheFindings);
  const finished = runFinishModel(plan.resultsFolder, plan.shop, [...runTheReview(), "--decided", path.join(FIXTURE, "decided.json"), "--classes", ""]);
  return { ...plan, finished };
};

test("should carry the answers, the renamed names and the reason classes of plan 1 into plan 2 and leave the renames and removals that the plan commit holds", () => {
  // given
  const shop = createShopRepository();
  const resultsFolder = createEarlierResults(shop.baseCommit);
  changeTheModel(resultsFolder, given => {
    given.decisions.questions = [{ id: "gift-card-first", fact: "the order of the 2 payments", recommendation: "gift card first", autonomous: "default", options: [{ name: "gift card first", shape: "OrderPaymentService#pay charges the gift card first" }, { name: "card first", shape: "OrderPaymentService#pay charges the card first" }], answer: { option: "gift card first", by: "user", says: "the customer keeps the card for the rest" } }];
    given.decisions.findings.push({ run: 3, number: 2, reason: "outside the change", says: "the handler of the shop stays as it is" });
  });
  const firstModel = readJson(path.join(resultsFolder, MODEL_FILE));

  // when
  const started = runStartPlan(resultsFolder, shop, ["--base", shop.baseCommit, "--run", RUN_FOLDER]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.match(started.stdout, /^plan: 2$/m);
  const secondModel = readJson(path.join(resultsFolder, MODEL_FILE));
  assert.deepEqual(readJson(path.join(resultsFolder, "plans/1", MODEL_FILE)), firstModel);
  assert.deepEqual(secondModel.decisions.questions, firstModel.decisions.questions);
  assert.deepEqual(secondModel.decisions.findings, firstModel.decisions.findings);
  const lineRequest = secondModel.classes.find(theClass => theClass.name === "PlaceOrderRequest.LineRequest");
  assert.equal(firstModel.classes.find(theClass => theClass.name === "PlaceOrderRequest.LineRequest").oldName, "Item");
  assert.equal(lineRequest.oldName, undefined);
  assert.equal(secondModel.classes.find(theClass => theClass.name === "OrderDraft").removed, undefined);
  const giftCardFolder = secondModel.folders.find(folder => folder.path.endsWith("/giftcard"));
  assert.ok(giftCardFolder.innerAbstractions.every(innerAbstraction => innerAbstraction.kind !== "created"));
  assert.ok(secondModel.classes.find(theClass => theClass.name === "OrderPaymentService").methods.every(method => method.unchanged === true && method.body === undefined));
  assert.equal(fs.readFileSync(path.join(resultsFolder, "base-commit.txt"), "utf8").trim(), shop.baseCommit);
  assert.equal(fs.readFileSync(path.join(resultsFolder, "plan-commit.txt"), "utf8").trim(), shop.headCommit);
  const checked = runScript("checkDesign.mjs", ["--model", path.join(resultsFolder, MODEL_FILE), "--repo", shop.repositoryRoot]);
  assert.match(checked.stdout, /^RESULT \{"defects":0,"recheck":0,/m, checked.stdout);
  const checkedOnTheBase = runScript("checkDesign.mjs", ["--model", path.join(resultsFolder, MODEL_FILE), "--repo", shop.repositoryRoot, "--tree", shop.baseCommit]);
  assert.equal(checkedOnTheBase.status, 1);
});

test("should carry each decided finding as a no-step line with its decidedBy and give every other finding of the run a step", () => {
  // given
  const { resultsFolder, finished } = finishTheSecondPlan();
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);

  // when
  const entries = readJson(path.join(resultsFolder, "findings.json"));
  const migration = fs.readFileSync(path.join(resultsFolder, "migration.md"), "utf8");

  // then
  assert.deepEqual(entries.map(entry => [entry.number, entry.check, entry.group, entry.decidedBy ?? null]), [[1, "S2", 1, "user"], [2, "S2", 3, null], [3, "S2", 2, "autonomous"], [4, "S5", 3, null], [5, "S5", 2, null]]);
  assert.match(migration, /\n## Findings with no step\n\n- finding 1: S2 on amount in GiftCardService#charge: decided by user: question to the author\n- finding 3: S2 on OrderPayment#cardPayment: decided by autonomous: fix apart\n$/);
  const findingSteps = migration.split("\n").filter(line => /^\d+\. \[\w+\] fixes finding /.test(line)).map(line => line.replace(/^\d+\. /, ""));
  assert.deepEqual(findingSteps, ["[bodies] fixes finding 5: S5 on OrderPaymentService#pay", "[bodies] fixes finding 2: S2 on InvoicePayment.GiftCard#amount", "[bodies] fixes finding 4: S5 on OrderService#createOrderLines"]);
  assert.equal(finished.stdout.trimEnd().split("\n").at(-1), `plan 2 ready ${resultsFolder}`);
  assert.deepEqual(readJson(path.join(resultsFolder, "plans/2/outcome.json")), { plan: 2, outcome: "ready", questions: [], considerations: [], openAfterCeiling: [], doesNotClose: [], referencesRead: FIRST_MODEL.decisions.referencesRead, stop: null });
  assert.deepEqual(readJson(path.join(resultsFolder, "plans/2/dispositions.json")), [
    { number: 1, reason: "question to the author", says: readJson(path.join(FIXTURE, "decided.json"))[0].says, decidedBy: "user" },
    { number: 2, to: "writer" },
    { number: 3, reason: "fix apart", says: readJson(path.join(FIXTURE, "decided.json"))[1].says, decidedBy: "autonomous" },
    { number: 4, to: "writer" },
    { number: 5, to: "writer" },
  ]);
});

test("should keep the group numbers of a cut plan and plan only the groups that hold a finding step", () => {
  // given
  const { resultsFolder } = finishTheSecondPlan();

  // when
  const migration = fs.readFileSync(path.join(resultsFolder, "migration.md"), "utf8");
  const workflowText = fs.readFileSync(path.join(resultsFolder, "migration.workflow.js"), "utf8");

  // then
  assert.match(migration, /^# Migration\n\nPlanned groups: 2, 3; every other group is left out\n/);
  assert.deepEqual([...migration.matchAll(/^## Migration group (\d+)$/gm)].map(match => Number(match[1])), [2, 3]);
  assert.deepEqual(JSON.parse(/^return (.*)$/m.exec(workflowText)[1]).groups.map(group => group.group), [2, 3]);
  assert.deepEqual(JSON.parse(/^return (.*)$/m.exec(workflowText)[1]).groups.map(group => group.firstClass), ["PaymentInstruments", "PlaceOrderRequest"]);
});

test("should refuse a decided list with a reason outside the closed list and report an object whose finding key no finding holds", () => {
  // given
  const { shop, resultsFolder } = startTheSecondPlan(path.join(FIXTURE, "decided-bad-reason.json"));
  changeTheModel(resultsFolder, takeTheMethodsOfTheFindings);
  const modelPath = path.join(resultsFolder, MODEL_FILE);

  // when
  const finishedWithABadReason = runFinishModel(resultsFolder, shop, [...runTheReview(), "--decided", path.join(FIXTURE, "decided-bad-reason.json")]);
  const checkedWithABadReason = runScript("checkDesign.mjs", ["--model", modelPath, ...runTheReview(), "--decided", path.join(FIXTURE, "decided-bad-reason.json")]);
  startThePlanAgainWithTheList(resultsFolder, shop, path.join(FIXTURE, "decided-unknown-key.json"));
  const checkedWithAnUnknownKey = runScript("checkDesign.mjs", ["--model", modelPath, ...runTheReview(), "--decided", path.join(FIXTURE, "decided-unknown-key.json")]);
  const finishedWithAnUnknownKey = runFinishModel(resultsFolder, shop, [...runTheReview(), "--decided", path.join(FIXTURE, "decided-unknown-key.json")]);

  // then
  assert.equal(finishedWithABadReason.status, 2);
  assert.match(finishedWithABadReason.stdout, /^defect\tdecided-list-malformed\t\tdecided\[0\]: reason "not a defect" is not 1 of outside the change, /m);
  assert.equal(fs.existsSync(path.join(resultsFolder, "findings.json")), false);
  assert.equal(checkedWithABadReason.status, 2);
  assert.equal(checkedWithAnUnknownKey.status, 1);
  assert.match(checkedWithAnUnknownKey.stdout, /^defect\tdecided-key-unknown\tShipment#trackingCode\tthe decided list names the finding key Shipment#trackingCode with the check S2, and no finding of the run holds it$/m);
  assert.equal(finishedWithAnUnknownKey.status, 1);
  assert.match(finishedWithAnUnknownKey.stdout, /^defect\tdecided-key-unknown\tShipment#trackingCode\t/m);
  assert.match(finishedWithAnUnknownKey.stdout, /^stopped\tdecided\t/m);
  assert.doesNotMatch(finishedWithAnUnknownKey.stdout, /^decided key not raised\t/m);
});

const SET_APART_DISPLAY_NAME = "OrderPayment#cardPayment";

// A copy of the run folder whose result on OrderPayment#cardPayment the render set apart as decided by the design.
const createRunWithASetApartResult = () => {
  const runFolder = createTemporaryFolder("design-plan-run-");
  fs.cpSync(RUN_FOLDER, runFolder, { recursive: true });
  const sarifPath = path.join(runFolder, "review.sarif");
  const sarif = readJson(sarifPath);
  const setApartResult = sarif.runs[0].results.find(result => result.properties.abstraction === SET_APART_DISPLAY_NAME);
  setApartResult.suppressions = [{ kind: "external", status: "accepted", justification: "the design keeps the name", properties: { reason: "fix apart" } }];
  fs.writeFileSync(sarifPath, JSON.stringify(sarif));
  return runFolder;
};

const writeDecidedList = (runFolder, fileName, displayNames) => {
  const decidedPath = path.join(runFolder, fileName);
  fs.writeFileSync(decidedPath, JSON.stringify(displayNames.map(displayName => ({ displayName, check: "S2", reason: "fix apart", says: "the receipt type is renamed in the payment module, outside this branch" }))));
  return decidedPath;
};

test("should find a decided entry whose result the render set apart as decided by the design and still report an entry that names no result", () => {
  // given
  const runFolder = createRunWithASetApartResult();
  const setApartOnlyPath = writeDecidedList(runFolder, "decided-set-apart.json", [SET_APART_DISPLAY_NAME]);
  const withAnUnknownKeyPath = writeDecidedList(runFolder, "decided-set-apart-and-unknown.json", [SET_APART_DISPLAY_NAME, "Shipment#trackingCode"]);
  const { shop, resultsFolder } = startTheSecondPlan(setApartOnlyPath);
  changeTheModel(resultsFolder, takeTheMethodsOfTheFindings);
  const modelPath = path.join(resultsFolder, MODEL_FILE);

  // when
  const checkedSetApartOnly = runScript("checkDesign.mjs", ["--model", modelPath, ...runTheReview(runFolder), "--decided", setApartOnlyPath]);
  startThePlanAgainWithTheList(resultsFolder, shop, withAnUnknownKeyPath);
  const checkedWithAnUnknownKey = runScript("checkDesign.mjs", ["--model", modelPath, ...runTheReview(runFolder), "--decided", withAnUnknownKeyPath]);

  // then
  assert.equal(readRunFolder(runFolder, false).decidedFindings.length, 1);
  assert.doesNotMatch(checkedSetApartOnly.stdout, /decided-key-unknown/);
  assert.deepEqual(checkedWithAnUnknownKey.stdout.split("\n").filter(line => line.includes("decided-key-unknown")), ["defect\tdecided-key-unknown\tShipment#trackingCode\tthe decided list names the finding key Shipment#trackingCode with the check S2, and no finding of the run holds it"]);
  assert.equal(checkedWithAnUnknownKey.status, 1);
});

// A copy of the run folder with 1 more item at the class scale, because the stored run judged only the method and variable scales.
const createRunWithAClassFinding = () => {
  const runFolder = createTemporaryFolder("design-plan-run-");
  fs.cpSync(RUN_FOLDER, runFolder, { recursive: true });
  const reviewPath = path.join(runFolder, "review.md");
  fs.writeFileSync(reviewPath, fs.readFileSync(reviewPath, "utf8").replace("## Limits", "6. Class `OrderPaymentService`\n   - Working Memory Overload: the class holds 3 collaborators.\n\n## Limits"));
  const sarifPath = path.join(runFolder, "review.sarif");
  const sarif = readJson(sarifPath);
  sarif.runs[0].results.push({ ruleId: "S8", message: { text: "Working Memory Overload: the class holds 3 collaborators" }, locations: [{ physicalLocation: { artifactLocation: { uri: "src/main/kotlin/com/example/shop/orderpayment/OrderPaymentService.kt" }, region: { startLine: 12 } } }], properties: { abstraction: "OrderPaymentService", check: "S8", scale: "CLASS", test_code: false } });
  fs.writeFileSync(sarifPath, JSON.stringify(sarif));
  const decidedPath = path.join(runFolder, "decided-class.json");
  fs.writeFileSync(decidedPath, JSON.stringify([{ displayName: "OrderPaymentService", check: "S8", reason: "question to the author", says: "the 3 collaborators are the 3 payments of the order", decidedBy: "user" }]));
  return { runFolder, decidedPath };
};

test("should report decided-not-carried until the object of a decided class finding holds the reason, says and decidedBy of the decided list", () => {
  // given
  const { runFolder, decidedPath } = createRunWithAClassFinding();
  const { resultsFolder } = startTheSecondPlan(decidedPath);
  const modelPath = path.join(resultsFolder, MODEL_FILE);
  const check = () => runScript("checkDesign.mjs", ["--model", modelPath, ...runTheReview(runFolder), "--decided", decidedPath]);

  // when
  changeTheModel(resultsFolder, given => given.decisions.findings.push({ number: 6, reason: "question to the author", says: "the 3 collaborators are the 3 payments of the order" }));
  const withNoDecidedBy = check();
  changeTheModel(resultsFolder, given => { given.decisions.findings.at(-1).decidedBy = "user"; });
  const carried = check();
  fs.writeFileSync(path.join(resultsFolder, "design.md"), "");
  const rendered = runScript("renderDesign.mjs", ["--model", modelPath, "--out", path.join(resultsFolder, "design.md")]);

  // then
  assert.match(withNoDecidedBy.stdout, /^defect\tdecided-not-carried\tOrderPaymentService\titem 6 is decided as question to the author by user, and its object of decisions.findings holds decidedBy null in place of "user"$/m);
  assert.doesNotMatch(carried.stdout, /decided-not-carried/);
  assert.equal(rendered.status, 0, rendered.stderr);
  assert.match(fs.readFileSync(path.join(resultsFolder, "design.md"), "utf8"), /^- 6: left, question to the author, decided by user: the 3 collaborators are the 3 payments of the order$/m);
});

test("should take a writer stop into the next plan with no run folder, plan its group and the groups that waited on it whole, and end autonomous mode at a second stop on the same abstraction", () => {
  // given
  const { shop, resultsFolder } = finishTheSecondPlan();
  const stopPath = path.join(FIXTURE, "stop.json");

  // when
  const thirdStart = runStartPlan(resultsFolder, shop, ["--base", shop.baseCommit, "--stop", stopPath]);
  const thirdFinish = runFinishModel(resultsFolder, shop, ["--classes", ""]);
  fs.copyFileSync(stopPath, path.join(resultsFolder, "plans/3/stops.json"));
  const fourthStart = runStartPlan(resultsFolder, shop, ["--base", shop.baseCommit, "--stop", stopPath, "--autonomous"]);

  // then
  assert.equal(thirdStart.status, 0, thirdStart.stdout + thirdStart.stderr);
  assert.match(thirdStart.stdout, /^plan: 3$/m);
  assert.equal(thirdFinish.status, 0, thirdFinish.stdout + thirdFinish.stderr);
  assert.deepEqual(readJson(path.join(resultsFolder, "plans/3", MODEL_FILE)).decisions.stops, [{ reason: "behavior-the-design-did-not-decide", at: "OrderPaymentService#pay", says: readJson(stopPath)[0].stop.says, plan: 2, group: 2 }]);
  const groupsOfThePlanBefore = JSON.parse(/^return (.*)$/m.exec(fs.readFileSync(path.join(resultsFolder, "plans/2/migration.workflow.js"), "utf8"))[1]).groups;
  assert.deepEqual(groupsOfThePlanBefore.find(group => group.group === 3).dependsOn, [2]);
  assert.match(fs.readFileSync(path.join(resultsFolder, "migration.md"), "utf8"), /^Planned groups: 2, 3; every other group is left out$/m);
  assert.deepEqual(JSON.parse(/^return (.*)$/m.exec(fs.readFileSync(path.join(resultsFolder, "migration.workflow.js"), "utf8"))[1]).groups.map(group => group.group), [2, 3]);
  assert.equal(fourthStart.status, 1);
  assert.match(fourthStart.stdout, /^second stop\tOrderPaymentService#pay\tplans 2 and 3\t/m);
  assert.equal(fourthStart.stdout.trimEnd().split("\n").at(-1), `plan 4 stop ${resultsFolder}`);
  assert.deepEqual(readJson(path.join(resultsFolder, "plans/4/outcome.json")).stop, { reason: "behavior-the-design-did-not-decide", at: "OrderPaymentService#pay", says: readJson(stopPath)[0].stop.says });
});

test("should write a class that the plan adds into the migration of the finish command when --classes leaves it out", () => {
  // given
  const { shop, resultsFolder } = finishTheSecondPlan();
  runStartPlan(resultsFolder, shop, ["--base", shop.baseCommit, "--stop", path.join(FIXTURE, "stop.json")]);
  changeTheModel(resultsFolder, given => {
    const orderService = given.classes.find(theClass => theClass.name === "OrderService");
    const orderFolder = path.posix.dirname(orderService.file);
    given.folders.find(folder => folder.path === orderFolder).innerAbstractions.push({ name: "OrderNumbers.kt", kind: "created" });
    given.classes.push({ file: path.posix.join(orderFolder, "OrderNumbers.kt"), kindWord: "interface", name: "OrderNumbers", represents: "contract", exposed: true, group: 1, methods: [{ visibility: "public", name: "createOrderNumber", parameters: [], returns: "String" }] });
  });

  // when
  const finished = runFinishModel(resultsFolder, shop, ["--classes", ""]);

  // then
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  assert.match(fs.readFileSync(path.join(resultsFolder, "migration.md"), "utf8"), /^Planned groups: 1, 2, 3; every other group is left out$/m);
  assert.match(fs.readFileSync(path.join(resultsFolder, "plans/3/migration.workflow.js"), "utf8"), /OrderNumbers\.kt/);
});

test("should stop on a malformed stop list before it writes the folder of the next plan", () => {
  // given
  const { shop, resultsFolder } = finishTheSecondPlan();
  const stopPath = path.join(createTemporaryFolder("design-plan-stop-"), "stop.json");
  fs.writeFileSync(stopPath, "{ \"stop\": ");

  // when
  const started = runStartPlan(resultsFolder, shop, ["--base", shop.baseCommit, "--stop", stopPath]);

  // then
  assert.equal(started.status, 2, started.stdout + started.stderr);
  assert.match(started.stderr, /^stop: cannot read /m);
  assert.equal(fs.existsSync(path.join(resultsFolder, "plans/3")), false);
});

test("should ask for the base where a run folder comes with none, and end autonomous mode with the outcome stop", () => {
  // given
  const shop = createShopRepository();
  const resultsFolder = createTemporaryFolder("design-plan-results-");

  // when
  const asked = runStartPlan(resultsFolder, shop, ["--run", RUN_FOLDER]);
  const ended = runStartPlan(resultsFolder, shop, ["--run", RUN_FOLDER, "--autonomous"]);
  const unresolved = runStartPlan(createTemporaryFolder("design-plan-results-"), shop, ["--run", RUN_FOLDER, "--base", "no-such-branch"]);

  // then
  assert.equal(asked.status, 2);
  assert.match(asked.stderr, /^base: a run folder needs the base commit, and the input gives no base/m);
  assert.equal(ended.status, 1);
  assert.equal(ended.stdout.trimEnd().split("\n").at(-1), `plan 1 stop ${resultsFolder}`);
  assert.equal(readJson(path.join(resultsFolder, "plans/1/outcome.json")).stop.reason, "base-missing");
  assert.equal(unresolved.status, 2);
});

test("should say that a model with no plans/ folder was taken as plan 1 of an older results folder, and say it on that start only", () => {
  // given
  const shop = createShopRepository();
  const resultsFolder = createEarlierResults(shop.baseCommit);

  // when
  const first = runStartPlan(resultsFolder, shop, ["--autonomous"]);
  const again = runStartPlan(resultsFolder, shop, ["--autonomous"]);

  // then
  assert.equal(first.status, 0, first.stdout + first.stderr);
  assert.match(first.stdout, /^older results folder: the folder held design-model\.json and no plans\/ folder, so its model is plan 1 and this start is plan 2; a new design starts in an empty results folder, and the model is written after the start command$/m);
  assert.match(first.stdout, /^plan: 2$/m);
  assert.doesNotMatch(again.stdout, /^older results folder:/m);
});

test("should stop on a malformed model of an older results folder before it writes a plan, so a start after the fix takes the model as plan 1", () => {
  // given
  const shop = createShopRepository();
  const resultsFolder = createEarlierResults(shop.baseCommit);
  const modelPath = path.join(resultsFolder, MODEL_FILE);
  fs.writeFileSync(modelPath, "{ \"classes\": ");

  // when
  const stopped = runStartPlan(resultsFolder, shop, ["--autonomous"]);
  const hasPlansAfterTheStop = fs.existsSync(path.join(resultsFolder, "plans"));
  fs.copyFileSync(path.join(FIXTURE, "results/design-model.json"), modelPath);
  const fixed = runStartPlan(resultsFolder, shop, ["--autonomous"]);

  // then
  assert.equal(stopped.status, 2);
  assert.equal(hasPlansAfterTheStop, false);
  assert.equal(fixed.status, 0, fixed.stdout + fixed.stderr);
  assert.match(fixed.stdout, /^older results folder:/m);
  assert.match(fixed.stdout, /^plan: 2$/m);
  assert.equal(readJson(path.join(resultsFolder, "plans/1/outcome.json")).outcome, "ready");
});

test("should write the base and the plan commit of a described change as the head, and keep the number of a plan in progress on a second start", () => {
  // given
  const shop = createShopRepository();
  const resultsFolder = createTemporaryFolder("design-plan-results-");

  // when
  const first = runStartPlan(resultsFolder, shop);
  const again = runStartPlan(resultsFolder, shop);

  // then
  assert.equal(first.status, 0, first.stderr);
  assert.match(again.stdout, /^plan: 1$/m);
  assert.equal(fs.readFileSync(path.join(resultsFolder, "base-commit.txt"), "utf8").trim(), shop.headCommit);
  assert.equal(fs.readFileSync(path.join(resultsFolder, "plans/1/plan-commit.txt"), "utf8").trim(), shop.headCommit);
});

test("should record the round of the plan before from the dispositions the plan wrote, and take a reason the calling session decided in autonomous mode", () => {
  // given
  const { resultsFolder } = finishTheSecondPlan();

  // when
  const recorded = runScript("recordRound.mjs", ["--results", resultsFolder, "--run", RUN_FOLDER, "--dispositions", path.join(resultsFolder, "plans/2/dispositions.json"), "--model", path.join(resultsFolder, MODEL_FILE), "--autonomous"]);

  // then
  assert.equal(recorded.status, 0, recorded.stdout + recorded.stderr);
  assert.doesNotMatch(recorded.stdout, /disposition-not-autonomous|disposition-missing/);
  assert.match(recorded.stdout, /^loop\tcontinue\tfirst-round\t/m);
});

// A copy of the run folder whose item 5, the method OrderPaymentService#pay, is an item to consider, as the review prints and marks it.
const createRunWithAMethodToConsider = () => {
  const runFolder = createTemporaryFolder("design-plan-run-");
  fs.cpSync(RUN_FOLDER, runFolder, { recursive: true });
  const reviewPath = path.join(runFolder, "review.md");
  fs.writeFileSync(reviewPath, fs.readFileSync(reviewPath, "utf8").replace("5. Method `pay` in `OrderPaymentService`", "## To consider\n\n5. Method `pay` in `OrderPaymentService`"));
  const sarifPath = path.join(runFolder, "review.sarif");
  const sarif = readJson(sarifPath);
  sarif.runs[0].results[4].properties.to_consider = true;
  fs.writeFileSync(sarifPath, JSON.stringify(sarif));
  return runFolder;
};

test("should give an item to consider at the method scale no step, a no-step line, a question to the author in the dispositions and a consideration of a ready plan", () => {
  // given
  const { shop, resultsFolder } = startTheSecondPlan();
  changeTheModel(resultsFolder, takeTheMethodsOfTheFindings);
  const runFolder = createRunWithAMethodToConsider();

  // when
  const finished = runFinishModel(resultsFolder, shop, [...runTheReview(runFolder), "--decided", path.join(FIXTURE, "decided.json"), "--classes", ""]);

  // then
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  const entry = readJson(path.join(resultsFolder, "findings.json")).find(other => other.number === 5);
  assert.equal(entry.toConsider, true);
  const migration = fs.readFileSync(path.join(resultsFolder, "migration.md"), "utf8");
  assert.doesNotMatch(migration, /fixes finding 5:/);
  assert.match(migration, /^- finding 5: S5 on OrderPaymentService#pay: to consider$/m);
  assert.deepEqual(readJson(path.join(resultsFolder, "plans/2/dispositions.json")).find(other => other.number === 5), { number: 5, reason: "question to the author", says: "an item to consider, which the plan leaves to the author" });
  assert.deepEqual(readJson(path.join(resultsFolder, "plans/2/outcome.json")).considerations, [{ number: 5, displayName: "OrderPaymentService#pay", check: "S5", says: "Unnamed Part Failure: The subtraction of the gift card amount from the total to get the card amount is a detail of splitting the payment, left among the parts with no name." }]);
  assert.equal(readJson(path.join(resultsFolder, "plans/2/outcome.json")).outcome, "ready");
});

test("should carry a finding that a finished group of the plan before fixed, plan again only the stopped group, and print no defect for it", () => {
  // given
  const { shop, resultsFolder } = finishTheSecondPlan();
  const stopPath = path.join(createTemporaryFolder("design-plan-stop-"), "stop.json");
  fs.writeFileSync(stopPath, JSON.stringify([{ group: 3, stop: { reason: "behavior-the-design-did-not-decide", at: "OrderService#createOrderLines", says: "no rule says the order of the lines" }, leftFiles: ["src/main/kotlin/com/example/shop/order/OrderService.kt"] }]));

  // when
  const started = runStartPlan(resultsFolder, shop, ["--base", shop.baseCommit, "--stop", stopPath, "--decided", DECIDED_PATH]);
  const finished = runFinishModel(resultsFolder, shop, [...runTheReview(), "--decided", DECIDED_PATH, "--classes", ""]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  const entries = readJson(path.join(resultsFolder, "findings.json"));
  assert.deepEqual(entries.map(entry => [entry.number, entry.fixedBy ?? null]), [[1, null], [2, null], [3, null], [4, null], [5, { plan: 2, group: 2 }]]);
  const migration = fs.readFileSync(path.join(resultsFolder, "migration.md"), "utf8");
  assert.match(migration, /^Planned groups: 3; every other group is left out$/m);
  assert.match(migration, /^- finding 5: S5 on OrderPaymentService#pay: fixed by plan 2 group 2$/m);
  assert.match(migration, /fixes finding 4: S5 on OrderService#createOrderLines/);
});

const PAYMENT_SERVICE_FILE = "src/main/kotlin/com/example/shop/orderpayment/OrderPaymentService.kt";

const ORDER_SERVICE_FILE = "src/main/kotlin/com/example/shop/order/OrderService.kt";

const STOP_OF_GROUP_3 = { group: 3, stop: { reason: "behavior-the-design-did-not-decide", at: "OrderService#createOrderLines", says: "no rule says the order of the lines" }, leftFiles: [ORDER_SERVICE_FILE] };

const ANSWER_OF_COMMITTED_GROUP_2 = { group: 2, committed: true, stop: { reason: "fix-changes-the-model", at: "OrderPaymentService#pay", says: "the gift card rule needs a name that design.md does not give" }, leftFiles: [] };

const writeStopList = stopList => {
  const stopPath = path.join(createTemporaryFolder("design-plan-stop-"), "stop.json");
  fs.writeFileSync(stopPath, JSON.stringify(stopList));
  return stopPath;
};

test("should keep the group of an answer of a committed group finished, so the finding it fixed reads fixed by plan 2 group 2 and only the stopped group is planned again", () => {
  // given
  const { shop, resultsFolder } = finishTheSecondPlan();
  const stopPath = writeStopList([STOP_OF_GROUP_3, ANSWER_OF_COMMITTED_GROUP_2]);

  // when
  const started = runStartPlan(resultsFolder, shop, ["--base", shop.baseCommit, "--stop", stopPath, "--decided", DECIDED_PATH]);
  const finished = runFinishModel(resultsFolder, shop, [...runTheReview(), "--decided", DECIDED_PATH, "--classes", ""]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  const { says } = ANSWER_OF_COMMITTED_GROUP_2.stop;
  assert.deepEqual(readJson(path.join(resultsFolder, MODEL_FILE)).decisions.stops.at(-1), { reason: "fix-changes-the-model", at: "OrderPaymentService#pay", says, plan: 2, group: 2, committed: true });
  const entries = readJson(path.join(resultsFolder, "findings.json"));
  assert.deepEqual(entries.find(entry => entry.number === 5).fixedBy, { plan: 2, group: 2 });
  const migration = fs.readFileSync(path.join(resultsFolder, "migration.md"), "utf8");
  assert.match(migration, /^Planned groups: 3; every other group is left out$/m);
  assert.match(migration, /^- finding 5: S5 on OrderPaymentService#pay: fixed by plan 2 group 2$/m);
  const design = fs.readFileSync(path.join(resultsFolder, "design.md"), "utf8");
  assert.match(design, /^\| 2 \| fix-changes-the-model, answer of committed group 2 \| `OrderPaymentService#pay` \| /m);
});

test("should carry the fixed findings where the last plan of the round takes an answer of a committed group and no group stopped", () => {
  // given
  const { shop, resultsFolder } = finishTheSecondPlan();
  const stopPath = writeStopList([ANSWER_OF_COMMITTED_GROUP_2]);

  // when
  const started = runStartPlan(resultsFolder, shop, ["--base", shop.baseCommit, "--stop", stopPath, "--decided", DECIDED_PATH, "--last"]);
  const finished = runFinishModel(resultsFolder, shop, [...runTheReview(), "--decided", DECIDED_PATH, "--classes", ""]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  const migration = fs.readFileSync(path.join(resultsFolder, "migration.md"), "utf8");
  assert.match(migration, /^- finding 5: S5 on OrderPaymentService#pay: fixed by plan 2 group 2$/m);
  assert.doesNotMatch(migration, /fixes finding 5:/);
  assert.doesNotMatch(migration, /^Planned groups: 2\b/m);
});

test("should stop with exit 2 on an answer of a committed group whose committed is not true or that holds left files", () => {
  // given
  const { shop, resultsFolder } = finishTheSecondPlan();
  const notTruePath = writeStopList([{ ...ANSWER_OF_COMMITTED_GROUP_2, committed: "yes" }]);
  const withFilesPath = writeStopList([{ ...ANSWER_OF_COMMITTED_GROUP_2, leftFiles: [PAYMENT_SERVICE_FILE] }]);

  // when
  const notTrue = runStartPlan(resultsFolder, shop, ["--base", shop.baseCommit, "--stop", notTruePath]);
  const withFiles = runStartPlan(resultsFolder, shop, ["--base", shop.baseCommit, "--stop", withFilesPath]);

  // then
  assert.equal(notTrue.status, 2, notTrue.stdout + notTrue.stderr);
  assert.match(notTrue.stderr, /stops\[0\]: committed is "yes", and only true or no committed is allowed/);
  assert.equal(withFiles.status, 2, withFiles.stdout + withFiles.stderr);
  assert.match(withFiles.stderr, /stops\[0\]: the answer of a committed group holds leftFiles/);
  assert.equal(fs.existsSync(path.join(resultsFolder, "plans/3")), false);
});

// A copy of the run folder with 1 item to consider at the class scale.
const createRunWithAClassToConsider = () => {
  const runFolder = createTemporaryFolder("design-plan-run-");
  fs.cpSync(RUN_FOLDER, runFolder, { recursive: true });
  const reviewPath = path.join(runFolder, "review.md");
  fs.writeFileSync(reviewPath, fs.readFileSync(reviewPath, "utf8").replace("## Limits", "## To consider\n\n6. Class `OrderPaymentService`\n   - Working Memory Overload: does the class hold 3 collaborators for 1 reason?\n\n## Limits"));
  const sarifPath = path.join(runFolder, "review.sarif");
  const sarif = readJson(sarifPath);
  sarif.runs[0].results.push({ ruleId: "S8", message: { text: "Working Memory Overload: does the class hold 3 collaborators for 1 reason?" }, locations: [{ physicalLocation: { artifactLocation: { uri: "src/main/kotlin/com/example/shop/orderpayment/OrderPaymentService.kt" }, region: { startLine: 12 } } }], properties: { abstraction: "OrderPaymentService", check: "S8", scale: "CLASS", test_code: false, to_consider: true } });
  fs.writeFileSync(sarifPath, JSON.stringify(sarif));
  return runFolder;
};

test("should report a reason the designer gave outside the 2 checked classes in autonomous mode, and pass an item to consider on as a consideration of a ready plan", () => {
  // given
  const { shop, resultsFolder } = startTheSecondPlan();
  changeTheModel(resultsFolder, takeTheMethodsOfTheFindings);
  const runFolder = createRunWithAClassToConsider();
  const finish = () => runFinishModel(resultsFolder, shop, [...runTheReview(runFolder), "--decided", path.join(FIXTURE, "decided.json"), "--classes", "", "--autonomous"]);

  // when
  changeTheModel(resultsFolder, given => given.decisions.findings.push({ number: 6, reason: "fix apart", says: "the collaborators move in another change" }));
  const withAReasonOfTheDesigner = finish();
  changeTheModel(resultsFolder, given => { Object.assign(given.decisions.findings.at(-1), { reason: "question to the author", says: "the author decides whether 3 collaborators serve 1 reason" }); });
  const withAConsideration = finish();
  const designText = fs.readFileSync(path.join(resultsFolder, "design.md"), "utf8");
  changeTheModel(resultsFolder, given => given.decisions.questions.push({ id: "gift-card-first", fact: "no rule says which payment the order takes first", options: [{ name: "gift card first", shape: "OrderPaymentService#pay charges the gift card before the cash" }, { name: "cash first", shape: "OrderPaymentService#pay charges the cash before the gift card" }], recommendation: "gift card first, because the card covers the whole total more often", autonomous: "stop" }));
  const withAnOpenQuestion = finish();

  // then
  assert.equal(withAReasonOfTheDesigner.status, 1);
  assert.match(withAReasonOfTheDesigner.stdout, /^defect\treason-not-autonomous\t[^\t]*\tthe item 6 takes fix apart, and autonomous mode takes only outside the change or shown by the code or project convention, /m);
  assert.equal(withAConsideration.status, 0, withAConsideration.stdout + withAConsideration.stderr);
  assert.equal(withAConsideration.stdout.trimEnd().split("\n").at(-1), `plan 2 ready ${resultsFolder}`);
  assert.match(designText, /^## To consider\n\n- 6: left, question to the author: the author decides whether 3 collaborators serve 1 reason$/m);
  assert.equal(withAnOpenQuestion.stdout.trimEnd().split("\n").at(-1), `plan 2 question ${resultsFolder}`, withAnOpenQuestion.stdout + withAnOpenQuestion.stderr);
  const outcome = readJson(path.join(resultsFolder, "plans/2/outcome.json"));
  assert.deepEqual(outcome.questions, ["gift-card-first"]);
  assert.deepEqual(outcome.considerations, [{ number: 6, displayName: "OrderPaymentService", check: "S8", says: "the author decides whether 3 collaborators serve 1 reason" }]);
});

const RENTAL_PLAN_FILE = "src/rental/RentalPlan.java";

// A model whose only class is an enum of a modified file, and a shape run that keeps 1 item on a constant the base already declares.
const createRentalPlanResults = () => {
  const repositoryRoot = createTemporaryFolder("design-plan-rental-repo-");
  fs.mkdirSync(path.join(repositoryRoot, path.dirname(RENTAL_PLAN_FILE)), { recursive: true });
  fs.writeFileSync(path.join(repositoryRoot, RENTAL_PLAN_FILE), "public enum RentalPlan {\n  HOURLY(1), DAYPASS(24);\n\n  private final int hours;\n\n  RentalPlan(int hours) { this.hours = hours; }\n}\n");
  const resultsFolder = createTemporaryFolder("design-plan-rental-results-");
  const shapeReviewPath = path.join(resultsFolder, "shape-runs/1/review.md");
  fs.mkdirSync(path.dirname(shapeReviewPath), { recursive: true });
  fs.writeFileSync(shapeReviewPath, "# Review\n\n1. Variable `DAYPASS` in `RentalPlan`\n   - Prediction Failure: the name hides the length of the rental.\n");
  const given = {
    version: 1,
    folders: [{ path: path.dirname(RENTAL_PLAN_FILE), kind: "modified", innerAbstractions: [{ name: path.basename(RENTAL_PLAN_FILE), kind: "modified" }] }],
    classes: [{ file: RENTAL_PLAN_FILE, kindWord: "enum", name: "RentalPlan", zone: "domain", exposed: true, does: "computes", fields: [{ name: "HOURLY" }, { name: "DAYPASS" }, { name: "hours", type: "int" }],
      methods: [{ visibility: "public", name: "getHours", parameters: [], returns: "int", body: "return hours;" }] }],
    decisions: {
      conventions: { folder: ".claude/rules/conventions", found: false, files: [], zoneOrder: "default" },
      referencesRead: REFERENCES_READ,
      owners: [], entries: [], exits: [], tests: { integration: [], unit: [] }, questions: [], stops: [], scriptCases: [], existingDefects: [],
      findings: [{ run: 1, number: 1, reason: "outside the change", says: "the constant DAYPASS of RentalPlan stands in the base commit, and the change leaves it as it is" }],
    },
  };
  fs.writeFileSync(path.join(resultsFolder, MODEL_FILE), JSON.stringify(given, null, 2));
  return { shop: { repositoryRoot }, resultsFolder, shapeReviewPath };
};

test("should finish a ready plan in autonomous mode with outside the change on an existing enum constant and print the item under the findings of design.md", () => {
  // given
  const { shop, resultsFolder, shapeReviewPath } = createRentalPlanResults();

  // when
  const finished = runFinishModel(resultsFolder, shop, ["--shape-review", shapeReviewPath, "--autonomous"]);

  // then
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  assert.doesNotMatch(finished.stdout, /reason-not-autonomous|outside-the-change-but-changed/);
  assert.equal(finished.stdout.trimEnd().split("\n").at(-1), `plan 1 ready ${resultsFolder}`);
  const designText = fs.readFileSync(path.join(resultsFolder, "design.md"), "utf8");
  assert.match(designText, /^## Findings\n\n- shape run 1, item 1: left, outside the change: the constant DAYPASS of RentalPlan stands in the base commit, and the change leaves it as it is$/m);
});

test("should plan again a stopped group that holds no class, by the group of its stop, from the start command through the check to the finish command", () => {
  // given
  const { shop, resultsFolder } = startTheSecondPlan();
  changeTheModel(resultsFolder, given => {
    takeTheMethodsOfTheFindings(given);
    const [existingDefect] = given.decisions.existingDefects;
    delete existingDefect.notFixed;
    Object.assign(existingDefect, { fix: "gives the gift card amount back where a save after the payments fails", group: 4 });
  });
  const finishedSecond = runFinishModel(resultsFolder, shop, [...runTheReview(), "--decided", path.join(FIXTURE, "decided.json"), "--classes", ""]);
  const stopPath = path.join(createTemporaryFolder("design-plan-stop-"), "stop.json");
  fs.writeFileSync(stopPath, JSON.stringify([{ group: 4, stop: { reason: "stopped-without-a-reason", at: "migration group 4", says: "the writer stopped without a reason" }, leftFiles: [] }]));

  // when
  const started = runStartPlan(resultsFolder, shop, ["--base", shop.baseCommit, "--stop", stopPath]);
  const finished = runFinishModel(resultsFolder, shop, ["--classes", ""]);

  // then
  assert.equal(finishedSecond.status, 0, finishedSecond.stdout + finishedSecond.stderr);
  assert.equal(started.status, 0, started.stdout + started.stderr);
  assert.equal(finished.status, 0, finished.stdout + finished.stderr);
  assert.match(fs.readFileSync(path.join(resultsFolder, "migration.md"), "utf8"), /^Planned groups: 4; every other group is left out$/m);
  assert.match(fs.readFileSync(path.join(resultsFolder, "migration.md"), "utf8"), /fixes placeOrder of OrderService: gives the gift card amount back/);
});

// Each finding of a run folder against the item it joins: the sarif property to_consider and the heading of review.md say the same.
const listToConsiderPairs = runFolder => {
  const run = readRunFolder(runFolder, false);
  const itemOfNumberMap = new Map(readNamedReviewItems(fs.readFileSync(path.join(runFolder, "review.md"), "utf8")).map(item => [item.number, item]));
  return run.items.flatMap(item => item.findings.map(finding => [item.number, finding.toConsider, itemOfNumberMap.get(item.number).toConsider]));
};

test("should read the same items to consider from the sarif property to_consider and from the heading of review.md", () => {
  // given
  const runFolders = [RUN_FOLDER, createRunWithAMethodToConsider()];

  // when
  const pairsOfTheRuns = runFolders.map(listToConsiderPairs);

  // then
  for (const pairs of pairsOfTheRuns) assert.ok(pairs.length > 0 && pairs.every(([, fromTheSarif, fromTheHeading]) => fromTheSarif === fromTheHeading), JSON.stringify(pairs));
  assert.deepEqual(pairsOfTheRuns[1].filter(([, fromTheSarif]) => fromTheSarif).map(([number]) => number), [5]);
});

test("should number the groups of a new change anew when a plan with no run folder starts on another base than the ready plan before", () => {
  // given
  const shop = createShopRepository();
  const resultsFolder = createEarlierResults(shop.baseCommit);

  // when
  const started = runStartPlan(resultsFolder, shop, ["--base", shop.headCommit]);

  // then
  assert.equal(started.status, 0, started.stdout + started.stderr);
  const secondModel = readJson(path.join(resultsFolder, MODEL_FILE));
  assert.equal(secondModel.classes.find(theClass => theClass.name === "OrderPaymentService").group, undefined);
  assert.match(started.stdout, /^carried: .* · groupsCleared 22$/m);
});
