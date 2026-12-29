import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/design/scripts");

const { createDesignModel } = await import(path.join(scripts, "model/DesignModel.mjs"));
const { readCurrentTree } = await import(path.join(scripts, "migration/CurrentTree.mjs"));
const { findUnchangedCallerOfANewAnswerDefects } = await import(path.join(scripts, "check/UnchangedCallersOfANewAnswer.mjs"));

const LOANS = "src/main/java/library/loans";

const TEXT_BY_NAME = {
  LoanDesk: "public class LoanDesk {\n    public void renewLoan(LoanId loanId) {\n        loans.renew(loanId);\n    }\n\n    public Loan findLoan(LoanId loanId) {\n        return loans.get(loanId);\n    }\n\n    public Renewal tryRenewal(LoanId loanId) {\n        return Renewal.DONE;\n    }\n}\n",
  Renewal: "public enum Renewal {\n    DONE\n}\n",
  LoanPage: "public class LoanPage {\n    private final LoanDesk loanDesk;\n\n    public String showRenewal(LoanId loanId) {\n        loanDesk.renewLoan(loanId);\n        return \"renewed\";\n    }\n\n    public String showLoan(LoanId loanId) {\n        loanDesk.findLoan(loanId);\n        loanDesk.tryRenewal(loanId);\n        return \"shown\";\n    }\n}\n",
};

const writeTheTree = () => {
  const repositoryRoot = createTemporaryFolder("unchanged-callers-");
  fs.mkdirSync(path.join(repositoryRoot, LOANS), { recursive: true });
  for (const [name, text] of Object.entries(TEXT_BY_NAME)) fs.writeFileSync(path.join(repositoryRoot, LOANS, `${name}.java`), text);
  return readCurrentTree(repositoryRoot);
};

const LOAN_ID = { name: "loanId", type: "LoanId" };

const createTheMethod = (name, returns, more = {}) => ({ visibility: "public", name, parameters: [LOAN_ID], returns, ...more });

const createTheModel = (method, pageMethods = null) => createDesignModel({
  version: 1,
  folders: [{ path: LOANS, kind: "modified", innerAbstractions: [{ name: "LoanDesk.java", kind: "modified" }, { name: "Renewal.java", kind: "modified" }, ...(pageMethods ? [{ name: "LoanPage.java", kind: "modified" }] : [])] }],
  classes: [
    { file: `${LOANS}/LoanDesk.java`, kindWord: "class", name: "LoanDesk", methods: [method] },
    { file: `${LOANS}/Renewal.java`, kindWord: "enum", name: "Renewal", fields: [{ name: "DONE", type: "Renewal" }, { name: "REFUSED", type: "Renewal" }], methods: [] },
    ...(pageMethods ? [{ file: `${LOANS}/LoanPage.java`, kindWord: "class", name: "LoanPage", methods: pageMethods }] : []),
  ],
  decisions: {},
});

const RENEWAL_WITH_AN_ANSWER = createTheMethod("renewLoan", "Renewal");

const findDefects = model => findUnchangedCallerOfANewAnswerDefects(model, writeTheTree());

test("should report a recheck case with the file and the line of a caller that the model does not hold", () => {
  // given
  const model = createTheModel(RENEWAL_WITH_AN_ANSWER);

  // when
  const defects = findDefects(model);

  // then
  assert.deepEqual(defects.map(({ code, recheck, path: place }) => [code, recheck, place]), [["unchanged-caller-of-a-new-answer", true, "classes[0].methods[0].returns"]]);
  assert.match(defects[0].sentence, /^LoanDesk#renewLoan returns Renewal and returned nothing before, and the model leaves LoanPage#showRenewal \(src\/main\/java\/library\/loans\/LoanPage\.java line 5\) as it is,/);
});

test("should report a caller that the model marks unchanged and leave out a caller that the model changes", () => {
  // given
  const unchangedCallerModel = createTheModel(RENEWAL_WITH_AN_ANSWER, [createTheMethod("showRenewal", "String", { unchanged: true })]);
  const changedCallerModel = createTheModel(RENEWAL_WITH_AN_ANSWER, [createTheMethod("showRenewal", "String", { body: "return loanDesk.renewLoan(loanId).name();" })]);

  // when
  const counts = [unchangedCallerModel, changedCallerModel].map(model => findDefects(model).length);

  // then
  assert.deepEqual(counts, [1, 0]);
});

test("should report a method that can now return a missing value or a new refusing value", () => {
  // given
  const nullableModel = createTheModel(createTheMethod("findLoan", "@Nullable Loan"));
  const refusingModel = createTheModel(createTheMethod("tryRenewal", "Renewal", { body: "return loans.isHeld(loanId) ? Renewal.REFUSED : Renewal.DONE;" }));

  // when
  const sentences = [nullableModel, refusingModel].flatMap(findDefects).map(defect => defect.sentence.split(", and the model")[0]);

  // then
  assert.deepEqual(sentences, ["LoanDesk#findLoan returns @Nullable Loan and could not return a missing value before", "LoanDesk#tryRenewal can return REFUSED, which Renewal did not hold before"]);
});

test("should report nothing when the method keeps its return type", () => {
  // given
  const model = createTheModel(createTheMethod("renewLoan", "void", { body: "loans.renewOnce(loanId);" }));

  // when
  const defects = findDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should take only an answer that names each caller", () => {
  // given
  const [{ answerTest }] = findDefects(createTheModel(RENEWAL_WITH_AN_ANSWER));

  // when
  const marks = ["The caller needs no answer.", "showRenewal shows the same page for each answer."].map(reason => answerTest(null, null, reason));

  // then
  assert.deepEqual(marks, [false, true]);
});
