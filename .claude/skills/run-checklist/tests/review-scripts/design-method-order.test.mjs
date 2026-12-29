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
const { findMethodOrderDefects } = await import(path.join(scripts, "check/MethodOrder.mjs"));

const LOANS = "src/main/java/library/loans";

const LOAN_DESK_FILE = `${LOANS}/LoanDesk.java`;

const CONSTRUCTOR = { visibility: "public", name: "LoanDesk", parameters: [{ name: "loans", type: "Loans" }] };

const LEND_COPY = { visibility: "public", name: "lendCopy", parameters: [{ name: "copyId", type: "CopyId" }], returns: "Loan" };

const REQUIRE_FREE_COPY = { visibility: "private", name: "requireFreeCopy", parameters: [{ name: "copyId", type: "CopyId" }], returns: "void" };

const FIND_CARD_PROBLEM = { visibility: "package-private", name: "findCardProblem", parameters: [], returns: "String" };

const createTheModel = (methods, kind = "created", overrides = []) => createDesignModel({
  version: 1,
  folders: [{ path: LOANS, kind: "modified", innerAbstractions: [{ name: "LoanDesk.java", kind }] }],
  classes: [{ file: LOAN_DESK_FILE, kindWord: "class", name: "LoanDesk", methods }],
  decisions: { conventions: { overrides } },
});

const listSentences = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path} ${defect.sentence}`);

test("should report a defect when a created class lists a public method after a private method", () => {
  // given
  const model = createTheModel([CONSTRUCTOR, REQUIRE_FREE_COPY, LEND_COPY]);

  // when
  const defects = findMethodOrderDefects(model);

  // then
  assert.deepEqual(listSentences(defects), ["method-order-breaks-code-style false classes[0].methods[2] LoanDesk lists lendCopy, of the public methods, after requireFreeCopy, of the private methods; list the constructors, then the public methods, then the private methods, by code-style java.md §6"]);
});

test("should report a defect when a created class lists the constructor after a public method", () => {
  // given
  const model = createTheModel([LEND_COPY, CONSTRUCTOR]);

  // when
  const defects = findMethodOrderDefects(model);

  // then
  assert.deepEqual(defects.map(defect => defect.path), ["classes[0].methods[1]"]);
});

test("should report nothing when a package-private method stands after a private method, because java.md section 6 gives it no place", () => {
  // given
  const model = createTheModel([CONSTRUCTOR, LEND_COPY, REQUIRE_FREE_COPY, FIND_CARD_PROBLEM]);

  // when
  const defects = findMethodOrderDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the project overrides java.md section 6", () => {
  // given
  const model = createTheModel([CONSTRUCTOR, REQUIRE_FREE_COPY, LEND_COPY], "created", [{ kind: "override", project: "members.md §1", codeStyle: "java.md §6", says: "private methods stand under the method they serve" }]);

  // when
  const defects = findMethodOrderDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should leave a class of a modified file alone with no current tree", () => {
  // given
  const model = createTheModel([CONSTRUCTOR, REQUIRE_FREE_COPY, LEND_COPY], "modified");

  // when
  const defects = findMethodOrderDefects(model);

  // then
  assert.deepEqual(defects, []);
});

const writeTheTree = text => {
  const repositoryRoot = createTemporaryFolder("method-order-");
  fs.mkdirSync(path.join(repositoryRoot, LOANS), { recursive: true });
  fs.writeFileSync(path.join(repositoryRoot, LOAN_DESK_FILE), text);
  return readCurrentTree(repositoryRoot);
};

test("should report nothing when the current file already holds the 2 methods in that order", () => {
  // given
  const tree = writeTheTree("public class LoanDesk {\n    private void requireFreeCopy(CopyId copyId) {\n    }\n\n    public Loan lendCopy(CopyId copyId) {\n        return null;\n    }\n}\n");
  const model = createTheModel([REQUIRE_FREE_COPY, { ...LEND_COPY, body: "lendCopy(CopyId copyId) {\n    requireFreeCopy(copyId);\n    return loans.lend(copyId);\n}" }], "modified");

  // when
  const defects = findMethodOrderDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report a recheck case when a modified class lists a new public method after a private method", () => {
  // given
  const tree = writeTheTree("public class LoanDesk {\n    private void requireFreeCopy(CopyId copyId) {\n    }\n}\n");
  const model = createTheModel([{ ...REQUIRE_FREE_COPY, unchanged: true }, LEND_COPY], "modified");

  // when
  const defects = findMethodOrderDefects(model, tree);

  // then
  assert.deepEqual(defects.map(defect => `${defect.recheck} ${defect.path}`), ["true classes[0].methods[1]"]);
});
