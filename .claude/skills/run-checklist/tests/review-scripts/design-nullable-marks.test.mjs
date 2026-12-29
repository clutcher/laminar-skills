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
const { findNullableMarkDroppedDefects } = await import(path.join(scripts, "check/NullableMarks.mjs"));

const LOANS = "src/main/java/library/loans";

const LOAN_DESK_FILE = `${LOANS}/LoanDesk.java`;

const LOAN_DESK_TEXT = `public class LoanDesk {
    public Loan lendCopy(CopyId copyId, @Nullable String note) {
        return loans.lend(copyId, note);
    }

    private @Nullable String findStoredNote(CopyId copyId) {
        return notes.find(copyId).orElse(null);
    }

    @Nullable
    private Loan findOpenLoan(CopyId copyId) {
        return loans.findOpen(copyId);
    }
}
`;

const writeTheTree = () => {
  const repositoryRoot = createTemporaryFolder("nullable-marks-");
  fs.mkdirSync(path.join(repositoryRoot, LOANS), { recursive: true });
  fs.writeFileSync(path.join(repositoryRoot, LOAN_DESK_FILE), LOAN_DESK_TEXT);
  return readCurrentTree(repositoryRoot);
};

const COPY_ID = { name: "copyId", type: "CopyId" };

const createTheModel = methods => createDesignModel({
  version: 1,
  folders: [{ path: LOANS, kind: "modified", innerAbstractions: [{ name: "LoanDesk.java", kind: "modified" }] }],
  classes: [{ file: LOAN_DESK_FILE, kindWord: "class", name: "LoanDesk", methods }],
  decisions: {},
});

const listSentences = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path} ${defect.sentence}`);

const describeTheCase = (displayName, dropped, currentName) => `${displayName} gives ${dropped} with no @Nullable, which the current tree declares for ${currentName}; keep the mark in the type where null can still reach it, because the mark tells the reader where a missing value can appear (code-style java.md §2), or answer under scriptCases why null no longer reaches it`;

test("should report a recheck case when a renamed method drops the nullable mark of its return type", () => {
  // given
  const model = createTheModel([{ visibility: "private", name: "findPreviousNote", oldName: "findStoredNote", parameters: [COPY_ID], returns: "String", body: "findPreviousNote(CopyId copyId) {\n    return notes.find(copyId).orElse(null);\n}" }]);

  // when
  const defects = findNullableMarkDroppedDefects(model, writeTheTree());

  // then
  assert.deepEqual(listSentences(defects), [`nullable-mark-dropped true classes[0].methods[0] ${describeTheCase("LoanDesk#findPreviousNote", "the returns String", "findStoredNote")}`]);
});

test("should report a recheck case when a method drops the nullable mark that stands on the line above its head", () => {
  // given
  const model = createTheModel([{ visibility: "private", name: "findOpenLoan", parameters: [COPY_ID], returns: "Loan", body: "" }]);

  // when
  const defects = findNullableMarkDroppedDefects(model, writeTheTree());

  // then
  assert.deepEqual(defects.map(defect => defect.path), ["classes[0].methods[0]"]);
});

test("should report a recheck case when a method drops the nullable mark of a parameter", () => {
  // given
  const model = createTheModel([{ visibility: "public", name: "lendCopy", parameters: [COPY_ID, { name: "note", type: "String" }], returns: "Loan", body: "lendCopy(CopyId copyId, String note) {\n    return loans.lend(copyId, note);\n}" }]);

  // when
  const defects = findNullableMarkDroppedDefects(model, writeTheTree());

  // then
  assert.deepEqual(listSentences(defects), [`nullable-mark-dropped true classes[0].methods[0] ${describeTheCase("LoanDesk#lendCopy", "the parameter note of the type String", "lendCopy")}`]);
});

test("should report nothing when the model keeps the nullable mark in the type", () => {
  // given
  const model = createTheModel([{ visibility: "private", name: "findStoredNote", parameters: [COPY_ID], returns: "@Nullable String", body: "" }]);

  // when
  const defects = findNullableMarkDroppedDefects(model, writeTheTree());

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the head of the body keeps the nullable mark", () => {
  // given
  const model = createTheModel([{ visibility: "private", name: "findStoredNote", parameters: [COPY_ID], returns: "String", body: "private @Nullable String findStoredNote(CopyId copyId) {\n    return notes.find(copyId).orElse(null);\n}" }]);

  // when
  const defects = findNullableMarkDroppedDefects(model, writeTheTree());

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the model marks the method unchanged", () => {
  // given
  const model = createTheModel([{ visibility: "private", name: "findStoredNote", parameters: [COPY_ID], returns: "String", unchanged: true }]);

  // when
  const defects = findNullableMarkDroppedDefects(model, writeTheTree());

  // then
  assert.deepEqual(defects, []);
});
