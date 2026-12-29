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
const { findKeptTestOfReplacedFailureDefects } = await import(path.join(scripts, "check/KeptTestsOfReplacedFailures.mjs"));

const LOANS = "src/main/java/library/loans";

const LOAN_TESTS = "src/test/java/library/loans";

const LOAN_DESK_FILE = `${LOANS}/LoanDesk.java`;

const LOAN_DESK_TEST_FILE = `${LOAN_TESTS}/LoanDeskTest.java`;

const LOAN_DESK_TEXT = `package library.loans;

public class LoanDesk {
    private final Map<String, Shelf> shelfByBranchMap;

    public Loan lendCopy(String branchName, CopyId copyId) {
        return findShelf(branchName).lend(copyId);
    }

    private Shelf findShelf(String branchName) {
        Shelf shelf = shelfByBranchMap.get(branchName);
        if (shelf == null) {
            String missingShelfMessage = "The branch " + branchName + " has no shelf";
            throw new IllegalStateException(missingShelfMessage);
        }
        return shelf;
    }

    private static void requireOneShelfPerBranch(List<Branch> branches) {
        for (Branch branch : branches) {
            if (branch.shelves().size() != 1) {
                throw new IllegalStateException("The branch " + branch.name() + " needs exactly 1 shelf");
            }
        }
    }
}
`;

const LOAN_DESK_TEST_TEXT = `package library.loans;

class LoanDeskTest {
    @Test
    void shouldFailNamingTheBranchWhenCopyOfBranchWithoutShelfIsLent() {
        Throwable thrown = catchThrowable(() -> loanDesk.lendCopy("harbor", COPY_ID));

        assertThat(thrown).isInstanceOf(IllegalStateException.class).hasMessage("The branch harbor has no shelf");
    }

    @Test
    void shouldLendCopyWhenBranchHasShelf() {
        assertThat(loanDesk.lendCopy("center", COPY_ID)).isNotNull();
    }
}
`;

const writeTheRepository = files => {
  const repositoryRoot = createTemporaryFolder("kept-tests-of-replaced-failures-");
  for (const [file, text] of files) {
    fs.mkdirSync(path.join(repositoryRoot, path.dirname(file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return readCurrentTree(repositoryRoot);
};

const LEND_COPY = { visibility: "public", name: "lendCopy", parameters: [{ name: "branchName", type: "String" }, { name: "copyId", type: "CopyId" }], returns: "Loan", body: "lendCopy(String branchName, CopyId copyId) {\n    return shelfByBranchMap.get(branchName).lend(copyId);\n}" };

const createTheLoanDesk = (methods, replacement) => ({ file: LOAN_DESK_FILE, kindWord: "class", name: "LoanDesk", methods, removed: ["findShelf"], ...replacement });

const createTheModel = (classes, testInnerAbstractions = [], tests = {}) => createDesignModel({
  version: 1,
  folders: [
    { path: LOANS, kind: "modified", innerAbstractions: [{ name: "LoanDesk.java", kind: "modified" }] },
    ...(testInnerAbstractions.length ? [{ path: LOAN_TESTS, kind: "modified", innerAbstractions: testInnerAbstractions }] : []),
  ],
  classes,
  decisions: { tests },
});

const REPLACED_BY_THE_START_CHECK = { replacedBy: [{ removed: "findShelf", by: "LoanDesk#requireOneShelfPerBranch" }] };

const KEPT_TEST_SENTENCE = `${LOAN_DESK_TEST_FILE}#shouldFailNamingTheBranchWhenCopyOfBranchWithoutShelfIsLent expects the text "has no shelf", which LoanDesk#findShelf raises in the current tree, and the model replaces findShelf by LoanDesk#requireOneShelfPerBranch and keeps the test, while no body of the model raises that failure any more; where LoanDesk stores the value that the failure refuses, keep a check in it that raises the failure, because an object refuses such a value also where an entry checks the request (code-style correctness.md, section 4); else move the test to the method that now refuses its input, or name it under \`tests.removed\` with the refusal that now stops its input before it reaches LoanDesk`;

const listSentences = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path} ${defect.sentence}`);

test("should report a recheck case when a kept test expects the text of a failure that only the replaced method raised", () => {
  // given
  const tree = writeTheRepository([[LOAN_DESK_FILE, LOAN_DESK_TEXT], [LOAN_DESK_TEST_FILE, LOAN_DESK_TEST_TEXT]]);
  const model = createTheModel([createTheLoanDesk([LEND_COPY], REPLACED_BY_THE_START_CHECK)], [{ name: "LoanDeskTest.java", kind: "unchanged" }]);

  // when
  const defects = findKeptTestOfReplacedFailureDefects(model, tree);

  // then
  assert.deepEqual(listSentences(defects), [`kept-test-of-replaced-failure true classes[0] ${KEPT_TEST_SENTENCE}`]);
});

test("should report the kept test when the model lists it in a test class marked unchanged", () => {
  // given
  const tree = writeTheRepository([[LOAN_DESK_FILE, LOAN_DESK_TEXT], [LOAN_DESK_TEST_FILE, LOAN_DESK_TEST_TEXT]]);
  const testClass = { file: LOAN_DESK_TEST_FILE, kindWord: "class", name: "LoanDeskTest", methods: [{ visibility: "package-private", name: "shouldFailNamingTheBranchWhenCopyOfBranchWithoutShelfIsLent", parameters: [], returns: "void", unchanged: true }] };
  const model = createTheModel([createTheLoanDesk([LEND_COPY], REPLACED_BY_THE_START_CHECK), testClass], [{ name: "LoanDeskTest.java", kind: "modified" }]);

  // when
  const defects = findKeptTestOfReplacedFailureDefects(model, tree);

  // then
  assert.deepEqual(listSentences(defects), [`kept-test-of-replaced-failure true classes[0] ${KEPT_TEST_SENTENCE}`]);
});

test("should report nothing when the model names the test under tests.removed", () => {
  // given
  const tree = writeTheRepository([[LOAN_DESK_FILE, LOAN_DESK_TEXT], [LOAN_DESK_TEST_FILE, LOAN_DESK_TEST_TEXT]]);
  const removedTest = { class: "LoanDesk", file: LOAN_DESK_TEST_FILE, test: "shouldFailNamingTheBranchWhenCopyOfBranchWithoutShelfIsLent", why: "the branch catalog refuses an unknown branch before the desk" };
  const model = createTheModel([createTheLoanDesk([LEND_COPY], REPLACED_BY_THE_START_CHECK)], [], { removed: [removedTest] });

  // when
  const defects = findKeptTestOfReplacedFailureDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when a body of the model still raises the failure text", () => {
  // given
  const tree = writeTheRepository([[LOAN_DESK_FILE, LOAN_DESK_TEXT], [LOAN_DESK_TEST_FILE, LOAN_DESK_TEST_TEXT]]);
  const shelfCatalog = { file: `${LOANS}/ShelfCatalog.java`, kindWord: "class", name: "ShelfCatalog", methods: [{ visibility: "public", name: "getShelf", parameters: [{ name: "branchName", type: "String" }], returns: "Shelf", body: "getShelf(String branchName) {\n    if (!shelfByBranchMap.containsKey(branchName)) {\n        throw new IllegalStateException(\"The branch \" + branchName + \" has no shelf\");\n    }\n    return shelfByBranchMap.get(branchName);\n}" }] };
  const model = createTheModel([createTheLoanDesk([LEND_COPY]), shelfCatalog]);

  // when
  const defects = findKeptTestOfReplacedFailureDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the kept test expects only a failure that a kept method of the class still raises", () => {
  // given
  const testText = LOAN_DESK_TEST_TEXT.replace('.hasMessage("The branch harbor has no shelf")', "");
  const tree = writeTheRepository([[LOAN_DESK_FILE, LOAN_DESK_TEXT], [LOAN_DESK_TEST_FILE, testText]]);
  const model = createTheModel([createTheLoanDesk([LEND_COPY], REPLACED_BY_THE_START_CHECK)]);

  // when
  const defects = findKeptTestOfReplacedFailureDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report a failure type that only the removed method raised in a test file of its class", () => {
  // given
  const loanDeskText = LOAN_DESK_TEXT.replace("throw new IllegalStateException(missingShelfMessage)", "throw new MissingShelfException(missingShelfMessage)");
  const testText = LOAN_DESK_TEST_TEXT.replace("isInstanceOf(IllegalStateException.class).hasMessage(\"The branch harbor has no shelf\")", "isInstanceOf(MissingShelfException.class)");
  const tree = writeTheRepository([[LOAN_DESK_FILE, loanDeskText], [LOAN_DESK_TEST_FILE, testText]]);
  const model = createTheModel([createTheLoanDesk([LEND_COPY])]);

  // when
  const defects = findKeptTestOfReplacedFailureDefects(model, tree);

  // then
  assert.deepEqual(defects.map(defect => defect.sentence.split(", which")[0]), [`${LOAN_DESK_TEST_FILE}#shouldFailNamingTheBranchWhenCopyOfBranchWithoutShelfIsLent expects the type MissingShelfException`]);
});

test("should report nothing when the removed method raises no failure", () => {
  // given
  const loanDeskText = LOAN_DESK_TEXT.replace(/if \(shelf == null\) \{[\s\S]*?\n {8}\}\n/, "");
  const tree = writeTheRepository([[LOAN_DESK_FILE, loanDeskText], [LOAN_DESK_TEST_FILE, LOAN_DESK_TEST_TEXT]]);
  const model = createTheModel([createTheLoanDesk([LEND_COPY])]);

  // when
  const defects = findKeptTestOfReplacedFailureDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});
