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
const { findMethodWiderThanItsCallersDefects } = await import(path.join(scripts, "check/MethodVisibilities.mjs"));

const LOANS = "src/main/java/library/loans";

const MEMBER_CARD_FILE = `${LOANS}/MemberCard.java`;

const LOAN_DESK_FILE = `${LOANS}/LoanDesk.java`;

const MEMBER_CARD_TEST_FILE = "src/test/java/library/loans/MemberCardTest.java";

const REQUIRE_VALID_CARD = { visibility: "public", name: "requireValidCard", parameters: [], returns: "void", uses: ["findCardProblem", "rejectCardProblem"] };

const createTheCardMethod = (visibility, name) => ({ visibility, name, parameters: [], returns: "String", static: true });

const createTheMemberCard = (methods, extra = {}) => ({ file: MEMBER_CARD_FILE, kindWord: "class", name: "MemberCard", methods, ...extra });

const createTheModel = (classes, kind = "created", decisions = {}) => createDesignModel({
  version: 1,
  folders: [{ path: LOANS, kind: "modified", innerAbstractions: [{ name: "MemberCard.java", kind }, { name: "LoanDesk.java", kind: "modified" }] }],
  classes,
  decisions,
});

const listSentences = defects => defects.map(defect => `${defect.code} ${defect.recheck} ${defect.path} ${defect.sentence}`);

const describeTheCase = (displayName, visibility) => `${displayName} is ${visibility}, and every user that the model gives it is a method of MemberCard; make it private, by code-style SKILL.md, section 5: "Expose only what callers need", or answer under scriptCases with the caller outside the class that needs it, such as a framework; where only a test needs it, move its logic into a class of its own, by code-style tests.md, section 11`;

test("should report a recheck case for each package-private method whose every user is a method of its own class", () => {
  // given
  const model = createTheModel([createTheMemberCard([REQUIRE_VALID_CARD, createTheCardMethod("package-private", "findCardProblem"), createTheCardMethod("package-private", "rejectCardProblem")])]);

  // when
  const defects = findMethodWiderThanItsCallersDefects(model);

  // then
  assert.deepEqual(listSentences(defects), [
    `method-wider-than-its-callers true classes[0].methods[1] ${describeTheCase("MemberCard#findCardProblem", "package-private")}`,
    `method-wider-than-its-callers true classes[0].methods[2] ${describeTheCase("MemberCard#rejectCardProblem", "package-private")}`,
  ]);
});

test("should report nothing when a method of another class calls the method", () => {
  // given
  const lendCopy = { visibility: "public", name: "lendCopy", parameters: [], returns: "Loan", calls: ["MemberCard#findCardProblem"] };
  const loanDesk = { file: LOAN_DESK_FILE, kindWord: "class", name: "LoanDesk", methods: [lendCopy] };
  const model = createTheModel([createTheMemberCard([REQUIRE_VALID_CARD, createTheCardMethod("package-private", "findCardProblem")]), loanDesk]);

  // when
  const defects = findMethodWiderThanItsCallersDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the body of a method of another class calls the method", () => {
  // given
  const lendCopy = { visibility: "public", name: "lendCopy", parameters: [], returns: "Loan", body: "lendCopy() {\n    String problem = MemberCard.findCardProblem();\n    return loans.lend(problem);\n}" };
  const loanDesk = { file: LOAN_DESK_FILE, kindWord: "class", name: "LoanDesk", methods: [lendCopy] };
  const model = createTheModel([createTheMemberCard([REQUIRE_VALID_CARD, createTheCardMethod("package-private", "findCardProblem")]), loanDesk]);

  // when
  const defects = findMethodWiderThanItsCallersDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the model gives the method no user", () => {
  // given
  const model = createTheModel([createTheMemberCard([createTheCardMethod("public", "findCardProblem")])]);

  // when
  const defects = findMethodWiderThanItsCallersDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report nothing when the class implements a type outside the model and the method is public", () => {
  // given
  const model = createTheModel([createTheMemberCard([REQUIRE_VALID_CARD, createTheCardMethod("public", "findCardProblem")], { implements: ["CardCheck"] })]);

  // when
  const defects = findMethodWiderThanItsCallersDefects(model);

  // then
  assert.deepEqual(defects, []);
});

test("should report a method whose only user is the outer class of its nested class in Java", () => {
  // given
  const cardRules = { file: MEMBER_CARD_FILE, kindWord: "class", name: "MemberCard.CardRules", methods: [createTheCardMethod("package-private", "findCardProblem")] };
  const model = createTheModel([createTheMemberCard([{ ...REQUIRE_VALID_CARD, uses: [], calls: ["MemberCard.CardRules#findCardProblem"] }]), cardRules]);

  // when
  const defects = findMethodWiderThanItsCallersDefects(model);

  // then
  assert.deepEqual(defects.map(defect => defect.path), ["classes[1].methods[0]"]);
});

test("should leave a class of a modified file alone with no current tree", () => {
  // given
  const model = createTheModel([createTheMemberCard([REQUIRE_VALID_CARD, createTheCardMethod("package-private", "findCardProblem")])], "modified");

  // when
  const defects = findMethodWiderThanItsCallersDefects(model);

  // then
  assert.deepEqual(defects, []);
});

const writeTheRepository = files => {
  const repositoryRoot = createTemporaryFolder("method-visibilities-");
  for (const [file, text] of files) {
    fs.mkdirSync(path.join(repositoryRoot, path.dirname(file)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, file), text);
  }
  return readCurrentTree(repositoryRoot);
};

test("should report nothing when another file of the current tree calls a method of that name", () => {
  // given
  const tree = writeTheRepository([
    [MEMBER_CARD_FILE, "public class MemberCard {\n    static String findCardProblem() {\n        return null;\n    }\n}\n"],
    [`${LOANS}/ReturnDesk.java`, "class ReturnDesk {\n    void returnCopy() {\n        MemberCard.findCardProblem();\n    }\n}\n"],
  ]);
  const model = createTheModel([createTheMemberCard([REQUIRE_VALID_CARD, createTheCardMethod("package-private", "findCardProblem")])], "modified");

  // when
  const defects = findMethodWiderThanItsCallersDefects(model, tree);

  // then
  assert.deepEqual(defects, []);
});

test("should report the method of a modified file when no other file of the current tree calls it", () => {
  // given
  const tree = writeTheRepository([[MEMBER_CARD_FILE, "public class MemberCard {\n    public void requireValidCard() {\n    }\n}\n"]]);
  const model = createTheModel([createTheMemberCard([REQUIRE_VALID_CARD, createTheCardMethod("package-private", "findCardProblem")])], "modified");

  // when
  const defects = findMethodWiderThanItsCallersDefects(model, tree);

  // then
  assert.deepEqual(defects.map(defect => defect.path), ["classes[0].methods[1]"]);
});

test("should report the method when the only user outside its class is a method of a test class", () => {
  // given
  const shouldFindExpiredCard = { visibility: "package-private", name: "shouldFindExpiredCard", parameters: [], returns: "void", calls: ["MemberCard#findCardProblem"] };
  const memberCardTest = { file: MEMBER_CARD_TEST_FILE, kindWord: "class", name: "MemberCardTest", methods: [shouldFindExpiredCard] };
  const model = createTheModel([createTheMemberCard([REQUIRE_VALID_CARD, createTheCardMethod("package-private", "findCardProblem")]), memberCardTest]);

  // when
  const defects = findMethodWiderThanItsCallersDefects(model);

  // then
  assert.deepEqual(listSentences(defects), [`method-wider-than-its-callers true classes[0].methods[1] ${describeTheCase("MemberCard#findCardProblem", "package-private")}`]);
});

test("should report the method of a modified file when only a test file of the current tree calls it", () => {
  // given
  const tree = writeTheRepository([
    [MEMBER_CARD_FILE, "public class MemberCard {\n    static String findCardProblem() {\n        return null;\n    }\n}\n"],
    [MEMBER_CARD_TEST_FILE, "class MemberCardTest {\n    void shouldFindExpiredCard() {\n        MemberCard.findCardProblem();\n    }\n}\n"],
  ]);
  const model = createTheModel([createTheMemberCard([REQUIRE_VALID_CARD, createTheCardMethod("package-private", "findCardProblem")])], "modified");

  // when
  const defects = findMethodWiderThanItsCallersDefects(model, tree);

  // then
  assert.deepEqual(defects.map(defect => defect.path), ["classes[0].methods[1]"]);
});
