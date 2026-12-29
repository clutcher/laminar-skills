import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel, DesignModelStop } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findUnknownKeyDefects } = await import(path.join(scripts, "check/UnknownKeys.mjs"));
const { checkDesignModel } = await import(path.join(scripts, "check/DesignDefects.mjs"));

const HOLD_LIMIT_MODEL = path.resolve(here, "../../../../../plugins/laminar/evals/design/hold-limit-checked-over-a-cached-catalogue/design-model.json");

const LOANS = "src/main/java/library/loans";

const UNKNOWN_KEY = "noteOfTheDesigner";

const createTheLoanModel = () => ({
  version: 1,
  folders: [{ path: `${LOANS}/domain`, kind: "modified", innerAbstractions: [{ name: "Loan.java", kind: "created" }] }],
  classes: [{
    file: `${LOANS}/domain/Loan.java`, kindWord: "class", name: "Loan", zone: "domain", does: "computes", exposed: true,
    represents: "domain object", madeWhen: "a member borrows a copy",
    fields: [{ name: "dueDate", type: "LocalDate" }],
    methods: [{ visibility: "public", name: "renew", parameters: [{ name: "today", type: "LocalDate" }], returns: "Loan" }],
  }],
  decisions: {
    conventions: { folder: ".claude/rules/conventions", found: false, overrides: [{ kind: "override", project: "loans.md §1", codeStyle: "naming.md §8", says: "keep the suffix Dto" }] },
    owners: [{ decision: "the loan period", owner: "Loan#renew", forecast: { sixMonths: "low", reason: "the period is fixed by the library" }, depth: { shape: "1 method", takenBy: "designer" } }],
    entries: [{ entry: "LoanDesk#renewLoan", validates: [{ data: "loanId", check: "a known loan" }], invariants: [{ type: "Loan", carries: "a due date" }], responses: [{ outcome: "renewed", status: 200 }] }],
    exits: [{ exit: "LoanStore#save", failure: { failed: "LoanStoreException" } }],
    tests: { integration: [{ entry: "LoanDesk#renewLoan", file: "LoanDeskTest.java" }], unit: [{ class: "Loan", file: "LoanTest.java" }], removed: [{ class: "Loan", file: "OldLoanTest.java", test: "shouldRenew", why: "moved" }] },
    questions: [{ id: "loan-period", fact: "the period", options: [{ name: "fixed", shape: "a constant" }], answer: { option: "fixed", by: "user" } }],
    stops: [{ reason: "build-failed", at: "Loan" }],
    findings: [{ number: 1, closedBy: "Loan" }],
    existingDefects: [{ class: "Loan", member: "renew", defect: "a long body" }],
    scriptCases: [{ code: "kind-does-not-fit", name: "Loan", text: "a text", reason: "a reason" }],
  },
});

// Each object of the model with a closed form, by the path of 1 such object in the loan model and the noun the line gives it.
const OBJECT_OF_PATH_LIST = [
  ["", "the top level of the model"],
  ["classes[0]", "a class"],
  ["classes[0].fields[0]", "a field"],
  ["classes[0].methods[0]", "a method"],
  ["classes[0].methods[0].parameters[0]", "a parameter"],
  ["folders[0]", "a folder"],
  ["folders[0].innerAbstractions[0]", "an inner abstraction of a folder"],
  ["decisions", "an object of decisions"],
  ["decisions.conventions", "an object of decisions.conventions"],
  ["decisions.conventions.overrides[0]", "an object of decisions.conventions.overrides[]"],
  ["decisions.owners[0]", "an object of decisions.owners[]"],
  ["decisions.owners[0].forecast", "an object of decisions.owners[].forecast"],
  ["decisions.owners[0].depth", "an object of decisions.owners[].depth"],
  ["decisions.entries[0]", "an object of decisions.entries[]"],
  ["decisions.entries[0].validates[0]", "an object of decisions.entries[].validates[]"],
  ["decisions.entries[0].invariants[0]", "an object of decisions.entries[].invariants[]"],
  ["decisions.entries[0].responses[0]", "an object of decisions.entries[].responses[]"],
  ["decisions.exits[0]", "an object of decisions.exits[]"],
  ["decisions.exits[0].failure", "an object of decisions.exits[].failure"],
  ["decisions.tests", "an object of decisions.tests"],
  ["decisions.tests.integration[0]", "an object of decisions.tests.integration[]"],
  ["decisions.tests.unit[0]", "an object of decisions.tests.unit[]"],
  ["decisions.tests.removed[0]", "an object of decisions.tests.removed[]"],
  ["decisions.questions[0]", "an object of decisions.questions[]"],
  ["decisions.questions[0].options[0]", "an object of decisions.questions[].options[]"],
  ["decisions.questions[0].answer", "an object of decisions.questions[].answer"],
  ["decisions.stops[0]", "an object of decisions.stops[]"],
  ["decisions.findings[0]", "an object of decisions.findings[]"],
  ["decisions.existingDefects[0]", "an object of decisions.existingDefects[]"],
  ["decisions.scriptCases[0]", "an object of decisions.scriptCases[]"],
];

const findTheObject = (given, objectPath) => objectPath
  .split(/\.|(?=\[)/)
  .filter(Boolean)
  .reduce((parent, step) => (step.startsWith("[") ? parent[Number(step.slice(1, -1))] : parent[step]), given);

const addTheUnknownKey = objectPath => {
  const given = createTheLoanModel();
  findTheObject(given, objectPath)[UNKNOWN_KEY] = "a fact no script reads";
  return given;
};

const describeTheLine = (objectPath, noun) => `key-unknown false ${objectPath ? `${objectPath}.` : ""}${UNKNOWN_KEY} the key ${UNKNOWN_KEY} is no key of ${noun} in the design model, so no script reads it; write its fact under the key that holds it, or remove the key`;

const listLines = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path} ${defect.sentence}`);

test("should report no unknown key when every key of the loan model stands in the form", () => {
  // given
  const model = createDesignModel(createTheLoanModel());

  // when
  const defects = findUnknownKeyDefects(model);

  // then
  assert.deepEqual(defects, []);
});

for (const [objectPath, noun] of OBJECT_OF_PATH_LIST) {
  test(`should report the unknown key with its object when ${noun} at ${objectPath || "the top level"} holds a key the form does not know`, () => {
    // given
    const model = createDesignModel(addTheUnknownKey(objectPath));

    // when
    const defects = findUnknownKeyDefects(model);

    // then
    assert.deepEqual(listLines(defects), [describeTheLine(objectPath, noun)]);
  });
}

test("should report nothing when a generic class lists its type parameters", () => {
  // given
  const given = createTheLoanModel();
  given.classes[0].typeParameters = ["E"];
  const model = createDesignModel(given);

  // when
  const defects = findUnknownKeyDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should stop on a malformed model when a class lists its type parameters as 1 text", () => {
  // given
  const given = createTheLoanModel();
  given.classes[0].typeParameters = "E";

  // when
  const createTheModel = () => createDesignModel(given);

  // then
  assert.throws(createTheModel, /classes\[0\]\.typeParameters: "E", where a list is expected/);
});

test("should stop on a malformed model that names the retired key when a folder lists its files under children", () => {
  // given
  const given = createTheLoanModel();
  given.folders[0].children = given.folders[0].innerAbstractions;
  delete given.folders[0].innerAbstractions;

  // when
  const createTheModel = () => createDesignModel(given);

  // then
  assert.throws(createTheModel, error => error instanceof DesignModelStop
    && error.message.startsWith("design model: the design model is malformed:")
    && error.message.includes("folders[0].children: the key children is retired, as a design model of 0.80.2 or earlier writes it; write it as innerAbstractions"));
});

test("should report nothing when a method states that it is static", () => {
  // given
  const given = createTheLoanModel();
  given.classes[0].methods[0].static = true;
  const model = createDesignModel(given);

  // when
  const defects = findUnknownKeyDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should stop on a malformed model when a method states that it is static as a text", () => {
  // given
  const given = createTheLoanModel();
  given.classes[0].methods[0].static = "true";

  // when
  const createTheModel = () => createDesignModel(given);

  // then
  assert.throws(createTheModel, /classes\[0\]\.methods\[0\]\.static: "true", where true or false is expected/);
});

test("should print the defect under the class display name when the design check reads a class with the key change", () => {
  // given
  const given = createTheLoanModel();
  given.classes[0].change = "created";
  const model = createDesignModel(given);

  // when
  const { defects } = checkDesignModel(model);

  // then
  const unknownKeyLines = defects.filter(defect => defect.code === "key-unknown").map(defect => `${defect.name} ${defect.foundWrong} ${defect.sentence}`);
  assert.deepEqual(unknownKeyLines, ["Loan false the key change is no key of a class in the design model, so no script reads it; write its fact under the key that holds it, or remove the key"]);
});

test("should report no unknown key when the design check reads the hold limit model of the eval suite", () => {
  // given
  const model = createDesignModel(JSON.parse(fs.readFileSync(HOLD_LIMIT_MODEL, "utf8")));

  // when
  const defects = findUnknownKeyDefects(model);

  // then
  assert.deepEqual(defects, []);
});
