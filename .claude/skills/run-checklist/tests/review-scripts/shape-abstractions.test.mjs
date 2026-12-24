import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { readShapeModel } = await import(path.join(scripts, "code/inputs/shape/ShapeModel.mjs"));
const { ShapeAbstractions } = await import(path.join(scripts, "review/prepare/abstractions/shape/ShapeAbstractions.mjs"));
const { listTracks } = await import(path.join(scripts, "review/prepare/selection/TrackSelection.mjs"));
const { TRACKS } = await import(path.join(scripts, "checks/CheckCatalog.mjs"));

const LIBRARY = "src/main/kotlin/org/library";
const CATALOG = `${LIBRARY}/catalog`;
const LENDING = `${LIBRARY}/lending`;

const BASE_FILES = {
  [`${LIBRARY}/LibraryApplication.kt`]: "package org.library\n\nclass LibraryApplication\n",
  [`${CATALOG}/Book.kt`]: "package org.library.catalog\n\ndata class Book(val isbn: String)\n",
  [`${CATALOG}/LoanPolicy.kt`]: "package org.library.catalog\n\ninterface LoanPolicy {\n    fun allowedDays(book: Book): Int\n}\n",
};

function writeTheLibraryRepository() {
  const repository = createTemporaryFolder("shape-library-");
  for (const [filePath, text] of Object.entries(BASE_FILES)) {
    fs.mkdirSync(path.join(repository, path.dirname(filePath)), { recursive: true });
    fs.writeFileSync(path.join(repository, filePath), text);
  }
  return repository;
}

const RENEW_BODY = "fun renew(loan: Loan): Loan {\n    val days = policy.allowedDays(loan.book)\n    return loan.extend(days)\n}";

const THE_LENDING_SHAPE = {
  version: 1,
  folders: [{
    path: LENDING, kind: "created",
    children: [
      { name: "Loan.kt", kind: "created" },
      { name: "LoanPolicy.kt", kind: "moved", oldPath: `${CATALOG}/LoanPolicy.kt` },
      { name: "LoanDesk.kt", kind: "created" },
    ],
  }],
  classes: [
    { file: `${LENDING}/Loan.kt`, kindWord: "class", name: "Loan", fields: [{ name: "book", type: "Book" }, { name: "due", type: "Date" }], methods: [{ name: "extend", parameters: [{ name: "days", type: "Int" }], returns: "Loan" }] },
    { file: `${LENDING}/LoanDesk.kt`, kindWord: "class", name: "LoanDesk", fields: [{ name: "policy", type: "LoanPolicy" }], methods: [{ name: "renew", parameters: [{ name: "loan", type: "Loan" }], returns: "Loan", body: RENEW_BODY }] },
  ],
};

const listEveryAbstraction = abstractions => abstractions.flatMap(abstraction => [abstraction, ...listEveryAbstraction(abstraction.children)]);

const findNamed = (reviewAbstractions, displayName) => listEveryAbstraction(reviewAbstractions.abstractions).find(abstraction => abstraction.displayName === displayName);

const readSectionLines = (abstraction, sectionName) => (abstraction.slice.sections.find(section => section.section === sectionName) || { lines: null }).lines;

const buildTheLendingRun = () => {
  const repository = writeTheLibraryRepository();
  return { repository, reviewAbstractions: new ShapeAbstractions(readShapeModel(THE_LENDING_SHAPE), repository, "lending.json").buildReviewAbstractions() };
};

test("should write a shape run with no walk and no relation, read in the shape mode", () => {
  const { reviewAbstractions, repository } = buildTheLendingRun();

  assert.equal(reviewAbstractions.mode, "SHAPE");
  assert.equal(reviewAbstractions.target, repository);
  assert.deepEqual([reviewAbstractions.chainGroups, reviewAbstractions.parameterRelations, reviewAbstractions.coreOperations, reviewAbstractions.entryBoundaries, reviewAbstractions.boundaryPaths], [[], [], [], [], []]);
});

test("should judge the created folder as created and the folder it joins as a changed boundary", () => {
  const { reviewAbstractions } = buildTheLendingRun();

  assert.equal(findNamed(reviewAbstractions, LENDING).changeKind, "CREATED");
  assert.equal(findNamed(reviewAbstractions, LIBRARY).changeKind, "BOUNDARY_CHANGED");
  assert.deepEqual(readSectionLines(findNamed(reviewAbstractions, LIBRARY), "createdSubfolders"), [`subfolder: ${LENDING}/`, `${LENDING}/Loan.kt`, `${LENDING}/LoanDesk.kt`, `${LENDING}/LoanPolicy.kt`]);
});

test("should list the children of a created folder from the repository and the shape, with their count", () => {
  const { reviewAbstractions } = buildTheLendingRun();
  const lending = findNamed(reviewAbstractions, LENDING);

  assert.deepEqual(readSectionLines(lending, "childCount"), ["children: 3 · files: 3 · folders: 0"]);
  assert.deepEqual(readSectionLines(lending, "fileList"), [`${LENDING}/Loan.kt`, `${LENDING}/LoanDesk.kt`, `${LENDING}/LoanPolicy.kt`]);
});

test("should judge the folder a file left as a changed boundary, and leave the moved file out of its list", () => {
  const { reviewAbstractions } = buildTheLendingRun();
  const catalog = findNamed(reviewAbstractions, CATALOG);

  assert.equal(catalog.changeKind, "BOUNDARY_CHANGED");
  assert.deepEqual(readSectionLines(catalog, "fileList"), [`${CATALOG}/Book.kt`]);
});

test("should give a created class its signature lines, numbered as the rendered text of its file", () => {
  const { reviewAbstractions } = buildTheLendingRun();
  const loan = findNamed(reviewAbstractions, "Loan");

  assert.equal(loan.changeKind, "CREATED");
  assert.equal(loan.slice.need, "THE_FILE_WHOLE");
  assert.deepEqual(readSectionLines(loan, "ownLines"), ["1: class Loan {", "2:     book: Book", "3:     due: Date", "4: ", "5:     extend(days: Int): Loan", "6: }"]);
});

test("should build a method only where the shape gives its body", () => {
  const { reviewAbstractions } = buildTheLendingRun();

  assert.equal(findNamed(reviewAbstractions, "Loan#extend"), undefined);
  assert.deepEqual(readSectionLines(findNamed(reviewAbstractions, "LoanDesk#renew"), "ownLines"), ["4:     fun renew(loan: Loan): Loan {", "5:         val days = policy.allowedDays(loan.book)", "6:         return loan.extend(days)", "7:     }"]);
});

test("should plan no performance unit for a class whose methods the shape gives with no body", () => {
  const { reviewAbstractions } = buildTheLendingRun();

  assert.equal(listTracks(findNamed(reviewAbstractions, "Loan")).includes(TRACKS.PERFORMANCE), false);
});

test("should plan the performance unit of a class and of a method where the shape gives a method body", () => {
  const { reviewAbstractions } = buildTheLendingRun();

  assert.ok(listTracks(findNamed(reviewAbstractions, "LoanDesk")).includes(TRACKS.PERFORMANCE));
  assert.ok(listTracks(findNamed(reviewAbstractions, "LoanDesk#renew")).includes(TRACKS.PERFORMANCE));
});

test("should mark every line of a created file as added and changed", () => {
  const { reviewAbstractions } = buildTheLendingRun();

  assert.deepEqual(reviewAbstractions.changedLines[`${LENDING}/Loan.kt`], { lines: [[1, 6]], removedAfter: [], added: true });
  assert.equal(reviewAbstractions.changedLines[`${LENDING}/LoanPolicy.kt`].added, false);
});

test("should prepare a shape run outside the repository and leave the repository as it was", () => {
  const repository = writeTheLibraryRepository();
  const shapeFolder = createTemporaryFolder("shape-model-");
  const shapeModelPath = path.join(shapeFolder, "lending.json");
  fs.writeFileSync(shapeModelPath, JSON.stringify(THE_LENDING_SHAPE));
  const runFolder = path.join(createTemporaryFolder("shape-run-"), "run");
  const before = fs.readdirSync(repository, { recursive: true }).sort();

  execFileSync("node", [path.join(scripts, "runReview.mjs"), "prepare", "--run", runFolder, "--repo", repository, "--shape", shapeModelPath], { encoding: "utf8" });

  assert.deepEqual(fs.readdirSync(repository, { recursive: true }).sort(), before);
  assert.deepEqual(fs.readdirSync(path.join(runFolder, "code-under-review")).sort(), ["U1-judge-simplicity-module.md", "U10-judge-performance-abstraction.md", "U11-judge-simplicity-variable.md", "U12-judge-simplicity-method.md", "U13-judge-correctness-prevention.md", "U14-judge-performance-abstraction.md", "U15-judge-simplicity-variable.md", "U16-judge-simplicity-module.md", "U17-judge-simplicity-module-inner-abstractions.md", "U18-judge-simplicity-module.md", "U19-judge-simplicity-module-inner-abstractions.md", "U2-judge-simplicity-module-inner-abstractions.md", "U3-judge-simplicity-class.md", "U4-judge-simplicity-class-inner-abstractions.md", "U5-judge-correctness-prevention.md", "U6-judge-simplicity-variable.md", "U7-judge-simplicity-class.md", "U8-judge-simplicity-class-inner-abstractions.md", "U9-judge-correctness-prevention.md"]);
});

test("should refuse a run folder inside the repository", () => {
  const repository = writeTheLibraryRepository();
  const shapeModelPath = path.join(createTemporaryFolder("shape-model-"), "lending.json");
  fs.writeFileSync(shapeModelPath, JSON.stringify(THE_LENDING_SHAPE));

  assert.throws(() => execFileSync("node", [path.join(scripts, "runReview.mjs"), "prepare", "--run", path.join(repository, "run"), "--repo", repository, "--shape", shapeModelPath], { stdio: "pipe" }), /outside --repo/);
  assert.equal(fs.existsSync(path.join(repository, "run")), false);
});

test("should give a shape class the head and the members of each existing type its lines name", () => {
  const { reviewAbstractions } = buildTheLendingRun();

  assert.deepEqual(readSectionLines(findNamed(reviewAbstractions, "Loan"), "existingTypeHeads"), [`${CATALOG}/Book.kt:3: data class Book(val isbn: String)`]);
});

test("should read an existing type of a moved file from its old path and name it by its new path", () => {
  const { reviewAbstractions } = buildTheLendingRun();

  assert.deepEqual(readSectionLines(findNamed(reviewAbstractions, "LoanDesk"), "existingTypeHeads"), [`${LENDING}/LoanPolicy.kt:3: interface LoanPolicy {`, `${LENDING}/LoanPolicy.kt:4: fun allowedDays(book: Book): Int`]);
});

test("should give no existing type head for a type the shape itself declares", () => {
  const { reviewAbstractions } = buildTheLendingRun();

  assert.equal(readSectionLines(findNamed(reviewAbstractions, "LoanDesk#renew"), "existingTypeHeads"), null);
});

test("should give a shape method the head and the members of each type the shape declares that its lines name", () => {
  const { reviewAbstractions } = buildTheLendingRun();

  assert.deepEqual(readSectionLines(findNamed(reviewAbstractions, "LoanDesk#renew"), "shapeTypeHeads"), [`${LENDING}/Loan.kt:1: class Loan {`, `${LENDING}/Loan.kt:2: book: Book`, `${LENDING}/Loan.kt:3: due: Date`, `${LENDING}/Loan.kt:5: extend(days: Int): Loan`]);
});

test("should give a shape class no head of its own type", () => {
  const { reviewAbstractions } = buildTheLendingRun();

  assert.equal(readSectionLines(findNamed(reviewAbstractions, "Loan"), "shapeTypeHeads"), null);
});

const CATALOG_TYPE_NAMES = ["Book", "Author", "Genre", "Shelf", "Publisher"];

const writeTheCatalogRepository = () => {
  const repository = createTemporaryFolder("shape-catalog-");
  fs.mkdirSync(path.join(repository, CATALOG), { recursive: true });
  for (const name of CATALOG_TYPE_NAMES) fs.writeFileSync(path.join(repository, CATALOG, `${name}.kt`), `package org.library.catalog\n\nclass ${name}\n`);
  return repository;
};

const createdClass = (name, fields, methods = []) => ({ file: `${LENDING}/${name}.kt`, kindWord: "class", name, fields, methods });

const buildTheLedgerShape = ledgerTypeNames => ({
  version: 1,
  folders: [{ path: LENDING, kind: "created", children: ["Loan", "Reader", "Fine", "LoanLedger"].map(name => ({ name: `${name}.kt`, kind: "created" })) }],
  classes: [
    createdClass("Loan", [{ name: "due", type: "Date" }]),
    createdClass("Reader", [{ name: "cardNumber", type: "String" }]),
    createdClass("Fine", [{ name: "amount", type: "Money" }], [
      { name: "waive", parameters: [], returns: "Fine" },
      { name: "countLateDays", parameters: [], returns: "Int", visibility: "private" },
    ]),
    createdClass("LoanLedger", ledgerTypeNames.map(type => ({ name: `the${type}`, type }))),
  ],
});

const THE_LEDGER_TYPE_NAMES = ["Book", "Loan", "Author", "Genre", "Shelf", "Publisher", "Reader", "Fine"];

const buildTheLedgerRun = (ledgerTypeNames = THE_LEDGER_TYPE_NAMES) => new ShapeAbstractions(readShapeModel(buildTheLedgerShape(ledgerTypeNames)), writeTheCatalogRepository(), "ledger.json").buildReviewAbstractions();

const readTypeNamesOfHeads = lines => (lines || []).filter(line => / class /.test(line)).map(line => line.split(" class ")[1].replace(" {", ""));

test("should give the heads to the types its lines name first when they pass the cap, whichever kind heads them", () => {
  const ledger = findNamed(buildTheLedgerRun(), "LoanLedger");

  assert.deepEqual(readTypeNamesOfHeads(readSectionLines(ledger, "shapeTypeHeads")), ["Loan"]);
  assert.deepEqual(readTypeNamesOfHeads(readSectionLines(ledger, "existingTypeHeads")), ["Book", "Author", "Genre", "Shelf", "Publisher"]);
});

test("should leave a private method out of the head of a type the shape declares", () => {
  const ledger = findNamed(buildTheLedgerRun(["Fine", ...CATALOG_TYPE_NAMES]), "LoanLedger");

  assert.deepEqual(readSectionLines(ledger, "shapeTypeHeads").filter(line => line.startsWith(`${LENDING}/Fine.kt`)), [`${LENDING}/Fine.kt:1: class Fine {`, `${LENDING}/Fine.kt:2: amount: Money`, `${LENDING}/Fine.kt:4: waive(): Fine`]);
});

test("should show the existing type heads before the heads of the types the shape declares", () => {
  const ledger = findNamed(buildTheLedgerRun(), "LoanLedger");

  assert.deepEqual(ledger.slice.sections.map(section => section.section).slice(-2), ["existingTypeHeads", "shapeTypeHeads"]);
});
