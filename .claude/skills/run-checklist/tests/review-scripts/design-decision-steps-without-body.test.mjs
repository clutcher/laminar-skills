import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { findDecisionStepWithoutBodyDefects } = await import(path.join(scripts, "check/DecisionStepsWithoutBody.mjs"));

const LOANS = "src/library/loans";

const LOAN_DESK_FILE = `${LOANS}/LoanDesk.java`;

const RENEWAL_RULES_FILE = `${LOANS}/RenewalRules.java`;

const RENEWAL_LIMIT_ENTRY = { number: 4, check: "S1", displayName: "LoanDesk#refuseRenewalOverLimit", scale: "method", file: LOAN_DESK_FILE, testCode: false, group: 2 };

const createTheModelText = refuseRenewal => ({
  version: 1,
  folders: [{ path: LOANS, kind: "modified", innerAbstractions: [{ name: "LoanDesk.java", kind: "modified" }, { name: "RenewalRules.java", kind: "modified" }] }],
  classes: [
    { file: LOAN_DESK_FILE, kindWord: "class", name: "LoanDesk", exposed: true, methods: [{ visibility: "public", name: "renewLoan", unchanged: true, parameters: [{ name: "loanId", type: "String" }], returns: "Loan" }, refuseRenewal] },
    { file: RENEWAL_RULES_FILE, kindWord: "class", name: "RenewalRules", exposed: true, methods: [{ visibility: "public", name: "isOverTheLimit", unchanged: true, parameters: [{ name: "loan", type: "Loan" }], returns: "boolean" }] },
  ],
  decisions: {},
});

const createTheModel = refuseRenewal => createDesignModel(createTheModelText(refuseRenewal));

const REFUSE_RENEWAL = { visibility: "private", name: "refuseRenewalOverLimit", parameters: [{ name: "loan", type: "Loan" }], returns: "void" };

test("should report a decision step without body when a finding step of S1 names a method the model gives no body and no calls", () => {
  // given
  const model = createTheModel(REFUSE_RENEWAL);

  // when
  const defects = findDecisionStepWithoutBodyDefects(model, [RENEWAL_LIMIT_ENTRY]);

  // then
  assert.deepEqual(defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path}`), ["decision-step-without-body false classes[0].methods[1]"]);
  assert.match(defects[0].sentence, /^the finding 4 \(S1, a decision in 2 places\) on LoanDesk#refuseRenewalOverLimit gives a writer a finding step in group 2, and the model gives LoanDesk#refuseRenewalOverLimit no body and no calls; write its body or its calls that reach the 1 owner of the decision/);
});

test("should report nothing when the method of the S1 step calls the owner of the decision", () => {
  // given
  const model = createTheModel({ ...REFUSE_RENEWAL, calls: ["RenewalRules#isOverTheLimit"] });

  // when
  const defects = findDecisionStepWithoutBodyDefects(model, [RENEWAL_LIMIT_ENTRY]);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the S1 entry gets no finding step, because it is decided, to consider, fixed by an earlier plan or of no group", () => {
  // given
  const model = createTheModel(REFUSE_RENEWAL);
  const entries = [
    { ...RENEWAL_LIMIT_ENTRY, reason: "outside the change", says: "the limit stays in 2 places", decidedBy: "caller" },
    { ...RENEWAL_LIMIT_ENTRY, toConsider: true },
    { ...RENEWAL_LIMIT_ENTRY, group: null, fixedBy: { plan: 1, group: 2 } },
    { ...RENEWAL_LIMIT_ENTRY, group: null },
  ];

  // when
  const defects = findDecisionStepWithoutBodyDefects(model, entries);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the bodiless step is of another check or the model marks its method unchanged", () => {
  // given
  const model = createTheModel({ ...REFUSE_RENEWAL, unchanged: true });
  const entries = [{ ...RENEWAL_LIMIT_ENTRY, check: "S2" }, RENEWAL_LIMIT_ENTRY];

  // when
  const defects = findDecisionStepWithoutBodyDefects(model, entries);

  // then
  assert.deepEqual(defects, []);
});

test("should print the defect decision-step-without-body from the design check when it is given the findings file", () => {
  // given
  const results = fs.mkdtempSync(path.join(os.tmpdir(), "decision-step-"));
  fs.writeFileSync(path.join(results, "design-model.json"), JSON.stringify(createTheModelText(REFUSE_RENEWAL)));
  fs.writeFileSync(path.join(results, "findings.json"), JSON.stringify([RENEWAL_LIMIT_ENTRY]));

  // when
  const withFindings = spawnSync(process.execPath, [path.join(scripts, "checkDesign.mjs"), "--model", path.join(results, "design-model.json"), "--findings", path.join(results, "findings.json")], { encoding: "utf8" });
  const withoutFindings = spawnSync(process.execPath, [path.join(scripts, "checkDesign.mjs"), "--model", path.join(results, "design-model.json")], { encoding: "utf8" });

  // then
  assert.match(withFindings.stdout, /^defect\tdecision-step-without-body\tLoanDesk#refuseRenewalOverLimit\tthe finding 4 /m);
  assert.doesNotMatch(withoutFindings.stdout, /decision-step-without-body/);
});

test("should report a decision step without body when the finding follows its method into a created class and its entry has no group", () => {
  // given
  const createTheMovedModel = calls => createDesignModel({
    version: 1,
    folders: [{ path: LOANS, kind: "modified", innerAbstractions: [{ name: "LoanDesk.java", kind: "removed" }, { name: "RenewalDesk.java", kind: "created" }] }],
    classes: [{ file: `${LOANS}/RenewalDesk.java`, kindWord: "class", name: "RenewalDesk", group: 3, methods: [{ ...REFUSE_RENEWAL, ...calls }] }],
    decisions: {},
  });
  const models = [createTheMovedModel({}), createTheMovedModel({ calls: ["RenewalRules#isOverTheLimit"] })];

  // when
  const sentences = models.map(model => findDecisionStepWithoutBodyDefects(model, [{ ...RENEWAL_LIMIT_ENTRY, group: null }]).map(defect => defect.sentence));

  // then
  assert.deepEqual(sentences.map(list => list.length), [1, 0]);
  assert.match(sentences[0][0], /gives a writer a finding step in group 3, and the model gives RenewalDesk#refuseRenewalOverLimit no body and no calls/);
});
