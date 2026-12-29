import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");
const FIXTURE = path.join(here, "fixtures/design/repair-jobs-design-model.json");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));

const readFixture = () => JSON.parse(fs.readFileSync(FIXTURE, "utf8"));

const findClassIn = (given, className) => given.classes.find(theClass => theClass.name === className);

const findMethodIn = (given, className, methodName) => findClassIn(given, className).methods.find(method => method.name === methodName);

const checkTheChangedFixture = (changeTheFixture, repositoryRoot = null) => {
  const given = readFixture();
  changeTheFixture(given);
  return checkDesignModel(createDesignModel(given), repositoryRoot);
};

const listCodes = result => result.defects.map(defect => defect.code);

const findDefect = (result, code) => result.defects.find(defect => defect.code === code);

const CURRENT_PARTS_CATALOGUE = { "src/main/java/com/example/workshop/parts/PartsCatalogue.java": "interface PartsCatalogue { Map<String, Part> findAllByPartNumber(Set<String> partNumbers); }" };

const KINDS_OF_A_FILE_IN_THE_TREE = new Set(["modified", "unchanged", "removed"]);

// The current tree holds each file that the fixture modifies, keeps or removes, empty where a test gives no text for it.
const listFilesOfTheFixtureInTheTree = () => readFixture().folders.flatMap(folder => folder.innerAbstractions.filter(innerAbstraction => KINDS_OF_A_FILE_IN_THE_TREE.has(innerAbstraction.kind)).map(innerAbstraction => `${folder.path}/${innerAbstraction.name}`));

const createRepository = filesByPath => {
  const repositoryRoot = createTemporaryFolder("design-check-");
  const textOfFileMap = { ...Object.fromEntries(listFilesOfTheFixtureInTheTree().map(file => [file, ""])), ...filesByPath };
  for (const [file, text] of Object.entries(textOfFileMap)) {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return repositoryRoot;
};

test("should report no defect when the fixture model is checked", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const result = checkDesignModel(model);

  // then
  assert.deepEqual(result.defects, []);
});

test("should name the edge sources and the zone order on the first line when the check runs", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const result = checkDesignModel(model);

  // then
  assert.match(result.headLines[0], /^cycle check: \d+ edges from field types, \d+ edges from calls, \d+ edges from implements and extends, between classes and between folders; the folder graph also holds \d+ edges from the parameter and return types of public members, and the class graph does not; zone order: the default zone order of the design skill, .*, out calls in of another module;/);
  assert.match(result.headLines[1], /^data-flow check: reads bodies in Java, JavaScript and TypeScript; 9 bodies checked$/);
  assert.match(result.headLines[2], /current tree: not read/);
});

test("should count each required key as held of needed when the fixture model is checked", () => {
  // given
  const model = createDesignModel(readFixture());

  // when
  const result = checkDesignModel(model);

  // then
  assert.deepEqual(result.keyCountMap.get("class.zone"), { present: 22, needed: 22 });
  assert.deepEqual(result.keyCountMap.get("failure.handledAt"), { present: 8, needed: 8 });
});

test("should report a missing key and lower its count when an exit has no handler", () => {
  // when
  const result = checkTheChangedFixture(given => { delete given.decisions.exits[0].failure.handledAt; });

  // then
  assert.equal(findDefect(result, "key-missing").path, "decisions.exits[0].failure.handledAt");
  assert.deepEqual(result.keyCountMap.get("failure.handledAt"), { present: 7, needed: 8 });
});

test("should stop with the path and the closed list when a forecast is not low, medium or high", () => {
  // given
  const given = readFixture();
  given.decisions.owners[0].forecast.sixMonths = "very high";

  // when
  const createModel = () => createDesignModel(given);

  // then
  assert.throws(createModel, /decisions\.owners\[0\]\.forecast\.sixMonths: "very high", where 1 of low, medium, high is expected/);
});

test("should report an unresolved name when an owner names a method the model does not hold", () => {
  // when
  const result = checkTheChangedFixture(given => { given.decisions.owners[0].owner = "RepairJob#isClosed"; });

  // then
  assert.ok(listCodes(result).includes("name-unresolved"));
});

test("should report an unresolved use when a method uses a member its class does not hold", () => {
  // when
  const result = checkTheChangedFixture(given => { findMethodIn(given, "JobCompletion", "completeJob").uses.push("invoiceArchive"); });

  // then
  assert.deepEqual(listCodes(result), ["use-unresolved"]);
});

test("should report a class name twice when 1 file declares the same class twice", () => {
  // when
  const result = checkTheChangedFixture(given => { given.classes.push({ ...findClassIn(given, "Part") }); });

  // then
  assert.ok(listCodes(result).includes("class-name-twice"));
});

const ARCHIVED_REPAIR_JOB_FILE = "src/main/java/com/example/workshop/archive/RepairJob.java";

const createArchiveFolder = () => ({ path: "src/main/java/com/example/workshop/archive", kind: "unchanged", innerAbstractions: [{ name: "RepairJob.java", kind: "unchanged" }] });

test("should report an ambiguous name when 2 files declare a class of 1 name and a display name is bare", () => {
  // when
  const result = checkTheChangedFixture(given => {
    given.folders.push(createArchiveFolder());
    given.classes.push({ ...findClassIn(given, "RepairJob"), file: ARCHIVED_REPAIR_JOB_FILE });
  });

  // then
  assert.ok(result.defects.some(defect => defect.code === "name-ambiguous" && defect.path === "decisions.owners[0].owner"));
  assert.equal(findDefect(result, "class-name-twice"), undefined);
});

test("should resolve a display name that starts with the file when 2 files declare a class of 1 name", () => {
  // given
  const repairJobFile = "src/main/java/com/example/workshop/repair/RepairJob.java";

  // when
  const result = checkTheChangedFixture(given => {
    given.folders.push(createArchiveFolder());
    given.classes.push({ ...findClassIn(given, "Part"), name: "RepairJob", file: ARCHIVED_REPAIR_JOB_FILE, zone: "domain", fields: [] });
    given.decisions.owners[0].owner = `${repairJobFile}#RepairJob#isOpen`;
    for (const method of given.classes.flatMap(theClass => theClass.methods)) method.calls = (method.calls || []).map(called => called.replace(/^RepairJob(#|$)/, `${repairJobFile}#RepairJob$1`));
    for (const response of given.decisions.entries.flatMap(entry => entry.responses)) response.type = response.type.replace(/^RepairJob$/, `${repairJobFile}#RepairJob`);
  });

  // then
  assert.deepEqual(listCodes(result), []);
});

test("should report a decision with 2 owners when 2 owners name the same decision", () => {
  // when
  const result = checkTheChangedFixture(given => { given.decisions.owners[1].decision = given.decisions.owners[0].decision; });

  // then
  assert.deepEqual(listCodes(result), ["decision-with-two-owners"]);
});

test("should report an owner without callers when an owner that is no entry has none", () => {
  // when
  const result = checkTheChangedFixture(given => { given.decisions.owners[0].callers = []; });

  // then
  assert.deepEqual(listCodes(result), ["owner-without-callers"]);
});

test("should report a missing owner placement and count its key when an owner states no placement", () => {
  // when
  const result = checkTheChangedFixture(given => { delete given.decisions.owners[0].placement; });

  // then
  assert.deepEqual(listCodes(result), ["owner-placement-missing"]);
  assert.equal(findDefect(result, "owner-placement-missing").path, "decisions.owners[0].placement");
  assert.deepEqual(result.keyCountMap.get("owner.placement"), { present: 4, needed: 5 });
});

test("should report a missing depth when the forecast is high within 1 year", () => {
  // when
  const result = checkTheChangedFixture(given => { delete given.decisions.owners[2].depth; });

  // then
  assert.deepEqual(listCodes(result), ["depth-missing"]);
});

test("should report an entry without validation when a changed entry validates nothing", () => {
  // when
  const result = checkTheChangedFixture(given => { given.decisions.entries[0].validates = []; });

  // then
  assert.deepEqual(listCodes(result), ["entry-without-validation"]);
});

test("should report an entry without integration tests when a changed entry has no integration object", () => {
  // when
  const result = checkTheChangedFixture(given => { given.decisions.tests.integration.pop(); });

  // then
  assert.deepEqual(listCodes(result), ["entry-without-integration-tests"]);
});

test("should report an exit not reached when the method it runs from does not reach it", () => {
  // when
  const result = checkTheChangedFixture(given => { given.decisions.exits[1].from = "RepairDesk#openJob"; });

  // then
  assert.deepEqual(listCodes(result), ["exit-not-reached-from"]);
});

test("should report unit tests of a coordinator when a unit object names a class that coordinates", () => {
  // when
  const result = checkTheChangedFixture(given => { given.decisions.tests.unit[0].class = "JobInvoicing"; });

  // then
  assert.deepEqual(listCodes(result), ["unit-tests-of-a-coordinator"]);
});

test("should report the test name form when a test name states 1 word of behavior and the model names no form", () => {
  // when
  const result = checkTheChangedFixture(given => { given.decisions.tests.unit[0].tests[0] = "shouldWork"; });

  // then
  assert.deepEqual(listCodes(result), ["test-name-form"]);
});

test("should report the test name form when a test name is test and the name of a method of the model", () => {
  // when
  const result = checkTheChangedFixture(given => { given.decisions.tests.unit[0].tests[0] = "test_price_lines"; });

  // then
  assert.deepEqual(listCodes(result), ["test-name-form"]);
});

test("should accept the test names of pytest and Go when the model names no form", () => {
  // when
  const result = checkTheChangedFixture(given => { given.decisions.tests.unit[0].tests = ["test_should_bill_one_quarter_hour_when_labour_is_one_minute", "TestBillsOneQuarterHour"]; });

  // then
  assert.deepEqual(listCodes(result), []);
});

test("should report each test name that fits no form when the conventions name the test name forms", () => {
  // when
  const result = checkTheChangedFixture(given => {
    given.decisions.conventions.testNameForms = ["should<Outcome>When<Condition>", "test_should_<outcome>_when_<condition>"];
    given.decisions.tests.unit[0].tests = ["shouldBillOneQuarterHourWhenLabourIsOneMinute", "test_should_bill_when_open", "shouldPriceAPartLine"];
  });

  // then
  assert.deepEqual(result.defects.map(defect => defect.path), ["decisions.tests.unit[0].tests[2]"]);
});

test("should report too few options when a question gives 1 option", () => {
  // when
  const result = checkTheChangedFixture(given => { given.decisions.questions[2].options.pop(); });

  // then
  assert.deepEqual(listCodes(result), ["question-options-too-few"]);
});

test("should report an unknown question when a failure line names no question id", () => {
  // when
  const result = checkTheChangedFixture(given => { given.decisions.exits[2].failure.question = "two-transactions"; });

  // then
  assert.deepEqual(listCodes(result), ["question-unknown"]);
});

test("should accept a question answered by default when no failure line names it", () => {
  // when
  const result = checkTheChangedFixture(given => { given.decisions.questions[1].autonomous = "default"; });

  // then
  assert.deepEqual(listCodes(result), []);
});

const ONE_TRANSACTION_AT = 2;

const leaveTheQuestionOpen = question => {
  question.autonomous = "open";
  delete question.answer;
};

test("should report an open question on written code when a failure line names a question with no answer that stays open", () => {
  // when
  const result = checkTheChangedFixture(given => { leaveTheQuestionOpen(given.decisions.questions[ONE_TRANSACTION_AT]); });

  // then
  assert.deepEqual(listCodes(result), ["open-question-on-written-code"]);
  const defect = findDefect(result, "open-question-on-written-code");
  assert.equal(defect.name, "one-transaction");
  assert.equal(defect.recheck, false);
  assert.match(defect.sentence, /^the question one-transaction holds no answer and its autonomous answer is open, and the failure line of the exit RepairJobRepository#save, InvoiceRepository#save names it/);
});

test("should report no open question on written code when the question a failure line names is answered by default", () => {
  // when
  const result = checkTheChangedFixture(given => {
    const question = given.decisions.questions[ONE_TRANSACTION_AT];
    question.autonomous = "default";
    question.answer = { option: question.recommendation, by: "default" };
  });

  // then
  assert.deepEqual(listCodes(result), []);
});

test("should report no open question on written code when no failure line names the open question", () => {
  // when
  const result = checkTheChangedFixture(given => {
    leaveTheQuestionOpen(given.decisions.questions[ONE_TRANSACTION_AT]);
    for (const exit of given.decisions.exits) {
      if (exit.failure.question === "one-transaction") delete exit.failure.question;
    }
  });

  // then
  assert.deepEqual(listCodes(result), []);
});

test("should report an unknown answer option when the answer names no option", () => {
  // when
  const result = checkTheChangedFixture(given => { given.decisions.questions[0].answer.option = "retry later"; });

  // then
  assert.deepEqual(listCodes(result), ["answer-option-unknown"]);
});

test("should report a body call not in calls when the body calls a class its calls list leaves out", () => {
  // when
  const result = checkTheChangedFixture(given => { findMethodIn(given, "JobInvoicing", "saveInvoice").calls = ["InvoiceRepository#save"]; });

  // then
  assert.equal(findDefect(result, "body-call-not-in-calls").recheck, false);
  assert.match(findDefect(result, "body-call-not-in-calls").sentence, /calls Invoice,/);
});

test("should report a class file unlisted when no folder lists the file of a class", () => {
  // when
  const result = checkTheChangedFixture(given => { given.classes.push({ ...findClassIn(given, "Part"), name: "ArchivedPart", file: "src/main/java/com/example/workshop/archive/ArchivedPart.java", fields: [] }); });

  // then
  assert.deepEqual(listCodes(result), ["class-file-unlisted"]);
  assert.equal(findDefect(result, "class-file-unlisted").path, `classes[${readFixture().classes.length}].file`);
});

test("should report an inner abstraction file not in the tree when a modified inner abstraction names a file the current tree lacks", () => {
  // given
  const repositoryRoot = createRepository(CURRENT_PARTS_CATALOGUE);

  // when
  const result = checkTheChangedFixture(given => { given.folders[3].innerAbstractions.push({ name: "PartPrice.java", kind: "modified" }); }, repositoryRoot);

  // then
  assert.deepEqual(listCodes(result), ["inner-abstraction-file-not-in-tree"]);
  assert.match(findDefect(result, "inner-abstraction-file-not-in-tree").sentence, /parts\/PartPrice\.java, which the model lists as an inner abstraction of the kind modified/);
});

test("should report no inner abstraction file not in the tree when a created inner abstraction names a file the current tree lacks", () => {
  // given
  const repositoryRoot = createRepository(CURRENT_PARTS_CATALOGUE);

  // when
  const result = checkTheChangedFixture(given => { given.folders[3].innerAbstractions.push({ name: "PartPrice.java", kind: "created" }); }, repositoryRoot);

  // then
  assert.equal(findDefect(result, "inner-abstraction-file-not-in-tree"), undefined);
});

test("should report an old path not in the tree when a moved file has no file at its old path", () => {
  // given
  const repositoryRoot = createRepository({});

  // when
  const result = checkTheChangedFixture(given => { given.folders[3].innerAbstractions.push({ name: "PartPrice.java", kind: "moved", oldPath: "src/main/java/com/example/workshop/pricing/PartPrice.java" }); }, repositoryRoot);

  // then
  assert.ok(listCodes(result).includes("old-path-not-in-tree"));
});

test("should report an old name not in the tree when the current file holds no method of the old name", () => {
  // given
  const repositoryRoot = createRepository({ "src/main/java/com/example/workshop/parts/PartsCatalogue.java": "interface PartsCatalogue { Map<String, Part> findParts(Set<String> partNumbers); }" });

  // when
  const result = checkTheChangedFixture(() => {}, repositoryRoot);

  // then
  assert.equal(findDefect(result, "old-name-not-in-tree").path, `classes[${readFixture().classes.findIndex(theClass => theClass.name === "PartsCatalogue")}].methods[0].oldName`);
});

test("should report a current class unaccounted when a changed file declares a class the model leaves out", () => {
  // given
  const repositoryRoot = createRepository({ "src/main/java/com/example/workshop/repair/RepairDesk.java": "class RepairDesk {}\nclass RepairDeskHelper {}" });

  // when
  const result = checkTheChangedFixture(() => {}, repositoryRoot);

  // then
  assert.match(findDefect(result, "current-class-unaccounted").sentence, /RepairDeskHelper/);
});

test("should report a conventions file unlisted when a file of the folder applies to every path", () => {
  // given
  const repositoryRoot = createRepository({ ...CURRENT_PARTS_CATALOGUE, ".claude/rules/conventions/naming.md": "# Naming\n" });

  // when
  const result = checkTheChangedFixture(() => {}, repositoryRoot);

  // then
  assert.deepEqual(listCodes(result), ["conventions-file-unlisted"]);
});

test("should report no conventions file when its paths match no folder of the model", () => {
  // given
  const repositoryRoot = createRepository({ ...CURRENT_PARTS_CATALOGUE, ".claude/rules/conventions/frontend.md": "---\npaths:\n  - \"web-app/**\"\n---\n# Frontend\n" });

  // when
  const result = checkTheChangedFixture(() => {}, repositoryRoot);

  // then
  assert.deepEqual(result.defects, []);
});

test("should report a conventions file unlisted when a comment and an empty line stand inside its paths list", () => {
  // given
  const backendConventions = "---\npaths:\n  - \"web-app/**\"\n  # the service\n\n  - \"src/main/java/**\"\n---\n# Backend\n";
  const repositoryRoot = createRepository({ ...CURRENT_PARTS_CATALOGUE, ".claude/rules/conventions/backend.md": backendConventions });

  // when
  const result = checkTheChangedFixture(() => {}, repositoryRoot);

  // then
  assert.deepEqual(listCodes(result), ["conventions-file-unlisted"]);
});

test("should stop with the file and the line when the paths key of a conventions file holds no path", () => {
  // given
  const repositoryRoot = createRepository({ ...CURRENT_PARTS_CATALOGUE, ".claude/rules/conventions/backend.md": "---\npaths:\n---\n# Backend\n" });

  // when
  const run = spawnSync(process.execPath, [path.join(scripts, "checkDesign.mjs"), "--model", FIXTURE, "--repo", repositoryRoot], { encoding: "utf8" });

  // then
  assert.equal(run.status, 2);
  assert.match(run.stderr, /^\.claude\/rules\/conventions\/backend\.md:2 has the key paths, but no path can be read under it/);
});

test("should report a broken zone order to recheck when a domain class holds an in class", () => {
  // when
  const result = checkTheChangedFixture(given => { findClassIn(given, "InvoicePricing").fields.push({ name: "controller", type: "RepairJobController" }); });

  // then
  const defect = findDefect(result, "zone-order-broken");
  assert.equal(defect.recheck, true);
  assert.match(defect.sentence, /InvoicePricing in zone domain reaches RepairJobController in zone in by its field type, which the zone order does not allow/);
});

const BILLING_ENTRY_FILE = "src/main/java/com/example/billing/in/modules/BillingEntry.java";

// An out class of the workshop module that calls the given method, beside the in class of a billing module that a module of another folder calls.
const addOutClassThatCalls = (given, calledMethod) => {
  given.folders.push({ path: "src/main/java/com/example/workshop/out/modules", kind: "created", innerAbstractions: [{ name: "InvoiceSenderUsingBillingModule.java", kind: "created" }] });
  given.folders.push({ path: "src/main/java/com/example/billing/in/modules", kind: "created", innerAbstractions: [{ name: "BillingEntry.java", kind: "created" }] });
  given.classes.push({ file: BILLING_ENTRY_FILE, kindWord: "class", name: "BillingEntry", zone: "in", exposed: true, fields: [], methods: [{ visibility: "public", name: "billInvoice", parameters: [], returns: "void" }] });
  given.classes.push({ file: "src/main/java/com/example/workshop/out/modules/InvoiceSenderUsingBillingModule.java", kindWord: "class", name: "InvoiceSenderUsingBillingModule", zone: "out", exposed: false, fields: [], methods: [{ visibility: "public", name: "sendInvoice", parameters: [], returns: "void", calls: [calledMethod] }] });
};

test("should allow a call from an out class into the in class of another module when the default zone order applies", () => {
  // when
  const result = checkTheChangedFixture(given => { addOutClassThatCalls(given, "BillingEntry#billInvoice"); });

  // then
  assert.equal(findDefect(result, "zone-order-broken"), undefined);
});

test("should report a broken zone order to recheck when an out class calls the in class of its own module", () => {
  // when
  const result = checkTheChangedFixture(given => { addOutClassThatCalls(given, "RepairJobController#openJob"); });

  // then
  const defect = findDefect(result, "zone-order-broken");
  assert.equal(defect.recheck, true);
  assert.match(defect.sentence, /InvoiceSenderUsingBillingModule in zone out reaches RepairJobController in zone in by its calls, which the zone order does not allow/);
});

const ZONE_ORDER_FILE = ".claude/rules/conventions/zones.md";

const ZONE_ORDER_ACROSS_MODULES_TEXT = "```zones\nin calls api\ndomain implements api\ndomain calls spi\nout implements spi\napi calls domain\nspi calls domain\nout calls domain\nout calls in of another module\nout implements in of another module\n```\n";

const useTheZoneOrderFile = given => { given.decisions.conventions = { ...given.decisions.conventions, found: true, files: [ZONE_ORDER_FILE], zoneOrder: ZONE_ORDER_FILE }; };

test("should read a relation of another module from the conventions file and keep the call inside 1 module a defect", () => {
  // given
  const repositoryRoot = createRepository({ [ZONE_ORDER_FILE]: ZONE_ORDER_ACROSS_MODULES_TEXT });

  // when
  const acrossResult = checkTheChangedFixture(given => { useTheZoneOrderFile(given); addOutClassThatCalls(given, "BillingEntry#billInvoice"); }, repositoryRoot);
  const insideResult = checkTheChangedFixture(given => { useTheZoneOrderFile(given); addOutClassThatCalls(given, "RepairJobController#openJob"); }, repositoryRoot);

  // then
  assert.match(acrossResult.headLines[0], /zone order: \.claude\/rules\/conventions\/zones\.md, .*out calls domain, out calls in of another module;/);
  assert.ok(acrossResult.headLines.includes("zone order: line not read: out implements in of another module"));
  assert.equal(findDefect(acrossResult, "zone-order-broken"), undefined);
  assert.ok(listCodes(insideResult).includes("zone-order-broken"));
});

test("should name the line it did not read when the only line of the zones block is not a relation it reads", () => {
  // given
  const repositoryRoot = createRepository({ [ZONE_ORDER_FILE]: "```zones\nout implements in of another module\n```\n" });

  // when
  const result = checkTheChangedFixture(useTheZoneOrderFile, repositoryRoot);

  // then
  assert.match(result.headLines[0], /zone order: none found/);
  assert.ok(result.headLines.includes("zone order: line not read: out implements in of another module"));
});

// Moves the class into the folder, and its file out of the folder that held it.
const moveTheClass = (given, className, folderPath) => {
  const theClass = findClassIn(given, className);
  const fileName = path.basename(theClass.file);
  given.folders = given.folders.filter(folder => !folder.innerAbstractions.some(innerAbstraction => innerAbstraction.name === fileName));
  given.folders.push({ path: folderPath, kind: "created", innerAbstractions: [{ name: fileName, kind: "created" }] });
  theClass.file = `${folderPath}/${fileName}`;
};

test("should report a broken zone order to recheck when an out class calls an in class of its own module under a channel folder named api", () => {
  // when
  const result = checkTheChangedFixture(given => {
    addOutClassThatCalls(given, "BillingEntry#billInvoice");
    moveTheClass(given, "BillingEntry", "src/main/java/com/example/workshop/in/api");
  });

  // then
  const defect = findDefect(result, "zone-order-broken");
  assert.equal(defect.recheck, true);
  assert.match(defect.sentence, /InvoiceSenderUsingBillingModule in zone out reaches BillingEntry in zone in by its calls, which the zone order does not allow/);
});

test("should allow a field type of an out class that names the in class of another module and report one of its own module", () => {
  // given
  const holdTheField = fieldType => given => {
    addOutClassThatCalls(given, "BillingEntry#billInvoice");
    findMethodIn(given, "InvoiceSenderUsingBillingModule", "sendInvoice").calls = [];
    findClassIn(given, "InvoiceSenderUsingBillingModule").fields.push({ name: "entry", type: fieldType });
  };

  // when
  const acrossResult = checkTheChangedFixture(holdTheField("BillingEntry"));
  const insideResult = checkTheChangedFixture(holdTheField("RepairJobController"));

  // then
  assert.equal(findDefect(acrossResult, "zone-order-broken"), undefined);
  assert.match(findDefect(insideResult, "zone-order-broken").sentence, /InvoiceSenderUsingBillingModule in zone out reaches RepairJobController in zone in by its field type, which the zone order does not allow/);
});

const NESTED_BILLING_FOLDER = "src/main/java/com/example/workshop/billing";

test("should allow a call from an out class into the in class of a module nested in its own module", () => {
  // when
  const result = checkTheChangedFixture(given => {
    addOutClassThatCalls(given, "BillingEntry#billInvoice");
    moveTheClass(given, "BillingEntry", `${NESTED_BILLING_FOLDER}/in/modules`);
  });

  // then
  assert.equal(findDefect(result, "zone-order-broken"), undefined);
});

test("should report a broken zone order to recheck when an out class of a nested module calls the in class of that nested module", () => {
  // when
  const result = checkTheChangedFixture(given => {
    addOutClassThatCalls(given, "BillingEntry#billInvoice");
    moveTheClass(given, "BillingEntry", `${NESTED_BILLING_FOLDER}/in/modules`);
    moveTheClass(given, "InvoiceSenderUsingBillingModule", `${NESTED_BILLING_FOLDER}/out/modules`);
  });

  // then
  assert.match(findDefect(result, "zone-order-broken").sentence, /InvoiceSenderUsingBillingModule in zone out reaches BillingEntry in zone in by its calls/);
});

test("should report a broken zone order to recheck when the in class of a relation of another module lies under no layout module", () => {
  // given
  const repositoryRoot = createRepository({ [ZONE_ORDER_FILE]: ZONE_ORDER_ACROSS_MODULES_TEXT });

  // when
  const result = checkTheChangedFixture(given => {
    useTheZoneOrderFile(given);
    addOutClassThatCalls(given, "BillingEntry#billInvoice");
    findClassIn(given, "BillingEntry").file = "src/main/java/com/example/billing/BillingEntry.java";
    given.folders.pop();
    given.folders.push({ path: "src/main/java/com/example/billing", kind: "created", innerAbstractions: [{ name: "BillingEntry.java", kind: "created" }] });
  }, repositoryRoot);

  // then
  assert.ok(listCodes(result).includes("zone-order-broken"));
});

test("should report a cycle as its path when 2 classes reach each other", () => {
  // when
  const result = checkTheChangedFixture(given => { findClassIn(given, "RepairJob").fields.push({ name: "desk", type: "RepairDesk" }); });

  // then
  const defect = findDefect(result, "cycle");
  assert.equal(defect.recheck, true);
  assert.match(defect.sentence, /RepairDesk -> RepairJob -> RepairDesk/);
});

test("should report cycles only and say so when the zone order file is not in the repository", () => {
  // given
  const repositoryRoot = createRepository({});

  // when
  const result = checkTheChangedFixture(given => {
    given.decisions.conventions.zoneOrder = ".claude/rules/conventions/zones.md";
    findClassIn(given, "InvoicePricing").fields.push({ name: "controller", type: "RepairJobController" });
  }, repositoryRoot);

  // then
  assert.match(result.headLines[0], /zone order: none found/);
  assert.equal(findDefect(result, "zone-order-broken"), undefined);
});

test("should read the zone order of the conventions file when it names the calls between zones", () => {
  // given
  const zoneOrder = ".claude/rules/conventions/zones.md";
  const repositoryRoot = createRepository({ [zoneOrder]: "# Zones\n\nNothing calls the repository directly.\n\n```zones\nin calls api\ndomain implements api\ndomain calls spi\napi calls domain\nspi calls domain\nin calls spi\n```\n" });

  // when
  const result = checkTheChangedFixture(given => {
    given.decisions.conventions = { ...given.decisions.conventions, found: true, files: [zoneOrder], zoneOrder };
    findMethodIn(given, "RepairJobController", "openJob").calls.push("RepairJobRepository#save");
  }, repositoryRoot);

  // then
  assert.match(result.headLines[0], /zone order: \.claude\/rules\/conventions\/zones\.md/);
  assert.equal(findDefect(result, "zone-order-broken"), undefined);
});

test("should report a computation that reaches an exit when a class that computes calls into the catalogue", () => {
  // when
  const result = checkTheChangedFixture(given => { findMethodIn(given, "InvoicePricing", "priceLines").calls.push("JobInvoicing#priceWork"); });

  // then
  const defect = findDefect(result, "computation-reaches-exit");
  assert.equal(defect.recheck, true);
  assert.match(defect.sentence, /InvoicePricing#priceLines -> JobInvoicing#priceWork -> JobInvoicing#findUsedPartByNumberMap -> PartsCatalogue#findPartByNumberMap/);
});

test("should report an exit in 2 zones when an in class and an app class reach the same exit", () => {
  // when
  const result = checkTheChangedFixture(given => { findMethodIn(given, "RepairJobController", "openJob").calls.push("CustomerMessenger#send"); });

  // then
  const defect = findDefect(result, "exit-in-two-zones");
  assert.equal(defect.recheck, true);
  assert.match(defect.sentence, /CustomerMessenger#send is reached from 2 zones/);
});

test("should report a missing data source when a body passes a value nothing provides", () => {
  // when
  const result = checkTheChangedFixture(given => {
    const completeJob = findMethodIn(given, "JobCompletion", "completeJob");
    completeJob.body = completeJob.body.replace("repairDesk.finishJob(jobId)", "repairDesk.finishJob(orderId)");
  });

  // then
  const defect = findDefect(result, "data-source-missing");
  assert.equal(defect.recheck, true);
  assert.match(defect.sentence, /passes orderId to repairDesk\.finishJob/);
});

const COMPLETE_JOB_SIGNATURE_LINE = "public CompletedJob completeJob(long jobId, WorkDone work) {";

const startCompleteJobWith = (given, firstLine) => {
  const completeJob = findMethodIn(given, "JobCompletion", "completeJob");
  completeJob.parameters[0].type = "long";
  if (firstLine) completeJob.body = `${firstLine}\n${completeJob.body}\n}`;
};

test("should report no data defect when a body without a signature line passes only its parameters", () => {
  // when
  const result = checkTheChangedFixture(given => startCompleteJobWith(given, null));

  // then
  assert.deepEqual(listCodes(result), []);
});

test("should read no call in the first line when a body starts with the signature line of its own method", () => {
  // when
  const result = checkTheChangedFixture(given => startCompleteJobWith(given, COMPLETE_JOB_SIGNATURE_LINE));

  // then
  assert.deepEqual(listCodes(result), []);
});

test("should read the first line as a call when its parameter names differ from those of the method", () => {
  // when
  const result = checkTheChangedFixture(given => startCompleteJobWith(given, COMPLETE_JOB_SIGNATURE_LINE.replace("jobId", "orderId")));

  // then
  assert.match(findDefect(result, "data-source-missing").sentence, /passes long to completeJob/);
});

test("should report a different argument count when a body passes more values than the part takes", () => {
  // when
  const result = checkTheChangedFixture(given => {
    const completeJob = findMethodIn(given, "JobCompletion", "completeJob");
    completeJob.body = completeJob.body.replace("jobInvoicing.priceWork(work)", "jobInvoicing.priceWork(work, jobId)");
  });

  // then
  assert.deepEqual(listCodes(result), ["argument-count-differs"]);
});

test("should report an unresolved body call when the body calls a member the class does not hold", () => {
  // when
  const result = checkTheChangedFixture(given => {
    const completeJob = findMethodIn(given, "JobCompletion", "completeJob");
    completeJob.body = completeJob.body.replace("job.customerId()", "job.ownerId()");
  });

  // then
  assert.deepEqual(listCodes(result), ["body-call-unresolved"]);
});

test("should print the defects and a RESULT line and exit 1 when the command checks a broken model", () => {
  // given
  const folder = createTemporaryFolder("design-check-cli-");
  const given = readFixture();
  given.decisions.owners[0].callers = [];
  const modelPath = path.join(folder, "design-model.json");
  fs.writeFileSync(modelPath, JSON.stringify(given));

  // when
  const run = spawnSync(process.execPath, [path.join(scripts, "checkDesign.mjs"), "--model", modelPath], { encoding: "utf8" });

  // then
  assert.equal(run.status, 1);
  assert.match(run.stdout, /^cycle check: /);
  assert.match(run.stdout, /^defect\towner-without-callers\tRepairJob#isOpen\tthe owner RepairJob#isOpen has no callers/m);
  assert.match(run.stdout, /^RESULT \{"defects":1,"recheck":0,/m);
});

test("should exit 0 when the command checks the fixture model", () => {
  // when
  const run = spawnSync(process.execPath, [path.join(scripts, "checkDesign.mjs"), "--model", FIXTURE], { encoding: "utf8" });

  // then
  assert.equal(run.status, 0);
  assert.match(run.stdout, /^RESULT \{"defects":0,"recheck":0,/m);
});
