import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { removeScratchRepositories, scratchChange, scripts, WalkedExtract } from "./scratch-change.mjs";

const { ChangeReader } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { PrepareStep } = await import(path.join(scripts, "review/prepare/PrepareStep.mjs"));

test.after(removeScratchRepositories);

const LIBRARY = "library/src/main/java/com/example/library";
const CATALOG = `${LIBRARY}/catalog`;
const LENDING = `${LIBRARY}/lending`;
const LIBRARY_TESTS = "library/src/test/java/com/example/library";
const CATALOG_TESTS = `${LIBRARY_TESTS}/catalog`;

const JUDGES_A_SHAPE_ALLOWS = new Set(["judge-simplicity-module", "judge-simplicity-class"]);

const loanPolicyJava = ({ packageName, name = "LoanPolicy" }) => [
  `package ${packageName};`,
  "",
  `public class ${name} {`,
  "    private final int days;",
  "",
  `    public ${name}(int days) {`,
  "        this.days = days;",
  "    }",
  "",
  "    public int allowedDays() {",
  "        return days;",
  "    }",
  "}",
];

const loanPolicyTestJava = name => [
  "package com.example.library.catalog;",
  "",
  "import org.junit.jupiter.api.Test;",
  "",
  `class ${name} {`,
  "    @Test",
  "    void shouldAllowTheDaysItWasGiven() {",
  "        int allowed = new LoanPolicy(14).allowedDays();",
  "        org.junit.jupiter.api.Assertions.assertEquals(14, allowed);",
  "    }",
  "}",
];

const bookJava = [
  "package com.example.library.catalog;",
  "",
  "public class Book {",
  "    private final String isbn;",
  "",
  "    public Book(String isbn) {",
  "        this.isbn = isbn;",
  "    }",
  "}",
];

const deskJava = [
  "package com.example.library.lending;",
  "",
  "public class LoanDesk {",
  "    public int openLoans() {",
  "        return 0;",
  "    }",
  "}",
];

const BASE = {
  [`${CATALOG}/LoanPolicy.java`]: loanPolicyJava({ packageName: "com.example.library.catalog" }),
  [`${CATALOG}/Book.java`]: bookJava,
  [`${LENDING}/LoanDesk.java`]: deskJava,
  [`${CATALOG_TESTS}/LoanPolicyTest.java`]: loanPolicyTestJava("LoanPolicyTest"),
};

const loanPolicyClass = (file, name = "LoanPolicy") => ({
  file, name,
  fields: [{ name: "days", type: "int" }],
  methods: [{ name: "allowedDays", returns: "int" }],
});

const loanPolicyTestClass = (file, name) => ({ file, name, methods: [{ name: "shouldAllowTheDaysItWasGiven" }] });

function writeTheBaseFolder() {
  const repository = createTemporaryFolder("shape-moves-");
  for (const [filePath, lines] of Object.entries(BASE)) {
    fs.mkdirSync(path.join(repository, path.dirname(filePath)), { recursive: true });
    fs.writeFileSync(path.join(repository, filePath), `${lines.join("\n")}\n`);
  }
  return repository;
}

const formatScheduledCheck = codeUnderReview => `${codeUnderReview.judgeType} ${codeUnderReview.displayName} ${codeUnderReview.checks.map(check => check.id).join(",")}`;

const formatScriptCheck = scriptFinding => `script ${scriptFinding.codeUnderReview.displayName} ${scriptFinding.finding.check} ${scriptFinding.codeUnderReview.slice.sections.map(section => section.section).join(",")}`;

const listTheChecksOf = prepared => [
  ...prepared.codeUnderReview.filter(codeUnderReview => JUDGES_A_SHAPE_ALLOWS.has(codeUnderReview.judgeType)).map(formatScheduledCheck),
  ...(prepared.scriptFindings || []).map(formatScriptCheck),
].sort();

function listTheChecksOfTheShape(shapeModel) {
  const repository = writeTheBaseFolder();
  const shapeModelPath = path.join(createTemporaryFolder("shape-moves-model-"), "shape.json");
  fs.writeFileSync(shapeModelPath, JSON.stringify({ version: 1, ...shapeModel }));
  const runFolder = path.join(createTemporaryFolder("shape-moves-run-"), "run");
  execFileSync("node", [path.join(scripts, "runReview.mjs"), "prepare", "--run", runFolder, "--repo", repository, "--shape", shapeModelPath], { encoding: "utf8" });
  return listTheChecksOf(JSON.parse(fs.readFileSync(path.join(runFolder, "prepare.json"), "utf8")));
}

function listTheChecksOfTheRangeReview(change) {
  const { repository } = scratchChange(BASE, change);
  const step = new WalkedExtract(ChangeReader.createFromRevisions(repository, "main...change", [], []));
  step.run();
  const runFolder = createTemporaryFolder("shape-moves-range-");
  const extracted = step.writeTo(runFolder);
  const prepareStep = new PrepareStep(extracted);
  const { codeUnderReview } = prepareStep.run();
  return listTheChecksOf({ codeUnderReview, scriptFindings: prepareStep.scriptFindings });
}

const movedChild = (name, oldPath) => ({ name, kind: "moved", oldPath });

test("should judge the folder a file moved out of also where the folder keeps a changed file and the shape lists no removed child", () => {
  // given
  const shapeModel = {
    folders: [
      { path: LENDING, kind: "modified", children: [movedChild("LoanPolicy.java", `${CATALOG}/LoanPolicy.java`)] },
      { path: CATALOG, kind: "modified", children: [{ name: "Book.java", kind: "modified" }] },
    ],
  };

  // when
  const checks = listTheChecksOfTheShape(shapeModel);

  // then
  assert.ok(checks.includes(`judge-simplicity-module ${CATALOG} S2,S5`), checks.join("\n"));
});

test("should give no class check to a moved class whose path alone changes, as a review of code gives none", () => {
  // given
  const shapeModel = {
    folders: [{ path: LENDING, kind: "modified", children: [movedChild("LoanPolicy.java", `${CATALOG}/LoanPolicy.java`)] }],
    classes: [loanPolicyClass(`${LENDING}/LoanPolicy.java`)],
  };
  const change = { [`${CATALOG}/LoanPolicy.java`]: null, [`${LENDING}/LoanPolicy.java`]: loanPolicyJava({ packageName: "com.example.library.lending" }) };

  // when
  const fromTheShape = listTheChecksOfTheShape(shapeModel);
  const fromTheRangeReview = listTheChecksOfTheRangeReview(change);

  // then
  assert.deepEqual(fromTheShape, [`judge-simplicity-module ${CATALOG} S2,S5`, `judge-simplicity-module ${LENDING} S2,S5`]);
  assert.deepEqual(fromTheShape, fromTheRangeReview);
});

test("should give a moved and renamed class the name check alone, as a review of code gives a renamed class", () => {
  // given
  const shapeModel = {
    folders: [{ path: LENDING, kind: "modified", children: [movedChild("LendingPolicy.java", `${CATALOG}/LoanPolicy.java`)] }],
    classes: [loanPolicyClass(`${LENDING}/LendingPolicy.java`, "LendingPolicy")],
  };
  const change = { [`${CATALOG}/LoanPolicy.java`]: null, [`${LENDING}/LendingPolicy.java`]: loanPolicyJava({ packageName: "com.example.library.lending", name: "LendingPolicy" }) };

  // when
  const fromTheShape = listTheChecksOfTheShape(shapeModel);
  const fromTheRangeReview = listTheChecksOfTheRangeReview(change);

  // then
  assert.ok(fromTheShape.includes("judge-simplicity-class LendingPolicy S2"), fromTheShape.join("\n"));
  assert.deepEqual(fromTheShape, fromTheRangeReview);
});

test("should judge a moved class by every class check where the shape gives it as created and its old file as removed", () => {
  // given
  const shapeModel = {
    folders: [
      { path: LENDING, kind: "modified", children: [{ name: "LoanPolicy.java", kind: "created" }] },
      { path: CATALOG, kind: "modified", children: [{ name: "LoanPolicy.java", kind: "removed" }] },
    ],
    classes: [{ ...loanPolicyClass(`${LENDING}/LoanPolicy.java`), methods: [{ name: "allowedDays", returns: "int" }, { name: "renewalDays", returns: "int" }] }],
  };

  // when
  const checks = listTheChecksOfTheShape(shapeModel);

  // then
  assert.ok(checks.includes("judge-simplicity-class LoanPolicy S2,S5"), checks.join("\n"));
});

test("should give a renamed test file the test file name check of its folder and no class check, as a review of code gives it", () => {
  // given
  const shapeModel = {
    folders: [{ path: CATALOG_TESTS, kind: "modified", children: [movedChild("LendingRulesTest.java", `${CATALOG_TESTS}/LoanPolicyTest.java`)] }],
    classes: [loanPolicyTestClass(`${CATALOG_TESTS}/LendingRulesTest.java`, "LendingRulesTest")],
  };
  const change = { [`${CATALOG_TESTS}/LoanPolicyTest.java`]: null, [`${CATALOG_TESTS}/LendingRulesTest.java`]: loanPolicyTestJava("LendingRulesTest") };

  // when
  const fromTheShape = listTheChecksOfTheShape(shapeModel);
  const fromTheRangeReview = listTheChecksOfTheRangeReview(change);

  // then
  assert.ok(fromTheShape.includes("script LendingRulesTest.java S2 testFileName"), fromTheShape.join("\n"));
  assert.equal(fromTheShape.some(check => check.startsWith("judge-simplicity-class")), false);
  assert.deepEqual(fromTheShape, fromTheRangeReview);
});

test("should give no check to a renamed test file whose name starts with the file it tests in a mirror tree, as a review of code gives none", () => {
  // given
  const shapeModel = {
    folders: [{ path: CATALOG_TESTS, kind: "modified", children: [movedChild("LoanPolicyRenewalTest.java", `${CATALOG_TESTS}/LoanPolicyTest.java`)] }],
    classes: [loanPolicyTestClass(`${CATALOG_TESTS}/LoanPolicyRenewalTest.java`, "LoanPolicyRenewalTest")],
  };
  const change = { [`${CATALOG_TESTS}/LoanPolicyTest.java`]: null, [`${CATALOG_TESTS}/LoanPolicyRenewalTest.java`]: loanPolicyTestJava("LoanPolicyRenewalTest") };

  // when
  const fromTheShape = listTheChecksOfTheShape(shapeModel);
  const fromTheRangeReview = listTheChecksOfTheRangeReview(change);

  // then
  assert.deepEqual(fromTheShape, []);
  assert.deepEqual(fromTheShape, fromTheRangeReview);
});
