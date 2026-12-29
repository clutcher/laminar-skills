import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { runTheReview } from "./commandLineFixture.mjs";
import { createTemporaryFolder } from "../review-scripts/temporary-folders.mjs";
import { removeScratchRepositories, scratchChange, scripts } from "../review-scripts/scratch-change.mjs";

const { runReviewCommandLine } = await import(path.join(scripts, "cli/commands/ReviewCommandLine.mjs"));

const EXIT_CODE_OF_A_USAGE_ERROR = 2;

const CODE_BEFORE_THE_CHANGE = { "src/orders.js": ["export function countOrders(orders) {", "  return orders.length;", "}"] };

const CHANGE = { "src/carts.js": ["export function countCarts(carts) {", "  return carts.length;", "}"] };

const DOCUMENT_TEXT = "# Shop\n\n## Orders\n\nThe `Order` service writes orders.\n";

const FILES_THE_REVIEW_WRITES = ["report.md", "found.md", "findings.json", "coverage.md", "coverage.json", "abstractions.json"];

const createUserFolder = () => createTemporaryFolder("user-folder-");

function writeUserFile(folder, fileName, text = "the words of the user") {
  const filePath = path.join(folder, fileName);
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, text);
  return filePath;
}

const writeDocument = (folder = createUserFolder()) => writeUserFile(folder, "design.md", DOCUMENT_TEXT);

const outlineInto = (runFolder, sourcePath = writeDocument()) => runTheReview(["extract", "--by-failure", "--document", sourcePath, "--run", runFolder], path.dirname(sourcePath));

function stopTheWriteOf(context, stoppedFileName) {
  const openFile = fs.openSync;
  return context.mock.method(fs, "openSync", (filePath, ...rest) => {
    if (path.basename(String(filePath)) === stoppedFileName) throw new Error("the process stopped here");
    return openFile(filePath, ...rest);
  });
}

async function outlineAndStopEarly(context, runOutline) {
  const stoppedWrite = stopTheWriteOf(context, "outline.json");
  await assert.rejects(runOutline, /the process stopped here/);
  stoppedWrite.mock.restore();
}

async function extractTheCodeInto(runFolder, sourceWords) {
  const lines = [];
  const errorLines = [];
  const exitCode = await runReviewCommandLine(["extract", "--by-failure", "--run", runFolder, ...sourceWords], createUserFolder(), () => "", line => lines.push(line), line => errorLines.push(line));
  return { exitCode, lines, errorLines };
}

const readTexts = folder => fs.readdirSync(folder).sort().map(fileName => [fileName, fs.readFileSync(path.join(folder, fileName), "utf8")]);

after(removeScratchRepositories);

test("should refuse the folder and keep every file when the run folder holds files of the user", async () => {
  // given
  const userFolder = createUserFolder();
  for (const fileName of FILES_THE_REVIEW_WRITES) writeUserFile(userFolder, fileName);
  const textsBefore = readTexts(userFolder);

  // when
  const { exitCode, errorLines } = await outlineInto(userFolder);

  // then
  assert.equal(exitCode, EXIT_CODE_OF_A_USAGE_ERROR);
  assert.ok(errorLines[0].includes("is not empty and holds no earlier run of this review"), errorLines[0]);
  assert.deepEqual(readTexts(userFolder), textsBefore);
});

test("should write no source into the folder when the text of a request gets a folder of the user", async () => {
  // given
  const userFolder = createUserFolder();
  writeUserFile(userFolder, "notes.md");

  // when
  const { exitCode } = await runTheReview(["extract", "--by-failure", "--text", "-", "--run", userFolder], createUserFolder(), DOCUMENT_TEXT);

  // then
  assert.equal(exitCode, EXIT_CODE_OF_A_USAGE_ERROR);
  assert.deepEqual(fs.readdirSync(userFolder), ["notes.md"]);
});

test("should take no file name for the mark of a run when the user has a sources.json with other content", async () => {
  for (const text of ["not json", "{}", '{ "sourceHashes": [] }', '{ "sourceHashes": [{ "sourceFile": "a.md", "sha256": "none" }] }', "[]", "null"]) {
    // given
    const userFolder = createUserFolder();
    writeUserFile(userFolder, "sources.json", text);
    writeUserFile(userFolder, "report.md");

    // when
    const { exitCode } = await outlineInto(userFolder);

    // then
    assert.equal(exitCode, EXIT_CODE_OF_A_USAGE_ERROR, text);
    assert.ok(fs.existsSync(path.join(userFolder, "report.md")), text);
  }
});

test("should refuse the folder when the source stands inside the run folder of an earlier run", async () => {
  // given
  const runFolder = path.join(createUserFolder(), "run");
  await outlineInto(runFolder);
  const sourcePath = writeUserFile(runFolder, "report.md", DOCUMENT_TEXT);

  // when
  const { exitCode, errorLines } = await outlineInto(runFolder, sourcePath);

  // then
  assert.equal(exitCode, EXIT_CODE_OF_A_USAGE_ERROR);
  assert.ok(errorLines[0].includes(`the source ${sourcePath} stands inside the run folder`), errorLines[0]);
  assert.equal(fs.readFileSync(sourcePath, "utf8"), DOCUMENT_TEXT);
});

test("should find the source inside the run folder when 1 of the 2 paths is a symbolic link", async () => {
  // given
  const runFolder = path.join(createUserFolder(), "run");
  await outlineInto(runFolder);
  const sourcePath = writeUserFile(runFolder, "report.md", DOCUMENT_TEXT);
  const linkToTheRunFolder = path.join(createUserFolder(), "link");
  fs.symlinkSync(runFolder, linkToTheRunFolder);

  // when
  const { exitCode } = await outlineInto(linkToTheRunFolder, sourcePath);

  // then
  assert.equal(exitCode, EXIT_CODE_OF_A_USAGE_ERROR);
  assert.ok(fs.existsSync(sourcePath));
});

test("should refuse the folder when it holds the abstractions file or a source of it", async () => {
  // given
  const runFolder = path.join(createUserFolder(), "run");
  await outlineInto(runFolder);
  const sourcePath = writeDocument(runFolder);
  const abstractionsFile = { version: 5, sourceRoot: runFolder, sources: [{ path: path.basename(sourcePath), lineCount: 5 }], abstractions: [], decisions: [], changes: [], relations: [] };
  const pathInside = writeUserFile(runFolder, "abstractions.json", JSON.stringify(abstractionsFile));
  const pathOutside = writeUserFile(createUserFolder(), "shop.json", JSON.stringify(abstractionsFile));

  for (const abstractionsPath of [pathInside, pathOutside]) {
    // when
    const { exitCode, errorLines } = await runTheReview(["extract", "--by-failure", "--abstractions", abstractionsPath, "--run", runFolder], createUserFolder());

    // then
    assert.equal(exitCode, EXIT_CODE_OF_A_USAGE_ERROR, errorLines[0]);
    assert.ok(errorLines[0].includes("stands inside the run folder"), errorLines[0]);
  }
  assert.equal(fs.readFileSync(pathInside, "utf8"), JSON.stringify(abstractionsFile));
});

test("should use the folder when it is empty", async () => {
  const { exitCode, errorLines } = await outlineInto(createUserFolder());
  assert.equal(exitCode, 0, errorLines.join("\n"));
});

test("should say that the path is a file when the run folder or a folder above it is a file", async () => {
  // given
  const filePath = writeUserFile(createUserFolder(), "report.md");

  for (const runFolder of [filePath, path.join(filePath, "run")]) {
    // when
    const { exitCode, errorLines } = await outlineInto(runFolder);

    // then
    assert.equal(exitCode, EXIT_CODE_OF_A_USAGE_ERROR);
    assert.ok(errorLines[0].includes(`${filePath} is a file`), errorLines[0]);
  }
  assert.equal(fs.readFileSync(filePath, "utf8"), "the words of the user");
});

test("should refuse a run folder inside the reviewed tree when the shell stands in another folder", async () => {
  // given
  const { repository } = scratchChange(CODE_BEFORE_THE_CHANGE, CHANGE);
  const runFolder = path.join(repository, "runs", "1");

  // when
  const { exitCode, errorLines } = await extractTheCodeInto(runFolder, ["--repo", repository, "--range", "main...change"]);

  // then
  assert.equal(exitCode, EXIT_CODE_OF_A_USAGE_ERROR);
  assert.ok(errorLines[0].includes("inside the git working tree"), errorLines[0]);
  assert.equal(fs.existsSync(path.join(repository, "runs")), false);
});

test("should refuse a run folder inside the tree of the user when a review worktree of that tree is reviewed", async () => {
  // given
  const { repository } = scratchChange(CODE_BEFORE_THE_CHANGE, CHANGE);
  const worktreeFolder = path.join(repository, ".claude", "worktrees", "laminar-review-change");
  fs.mkdirSync(worktreeFolder, { recursive: true });
  fs.writeFileSync(path.join(worktreeFolder, ".git"), "gitdir: elsewhere");

  // when
  const { exitCode, errorLines } = await extractTheCodeInto(path.join(repository, "runs"), ["--repo", worktreeFolder, "--files", "."]);

  // then
  assert.equal(exitCode, EXIT_CODE_OF_A_USAGE_ERROR, errorLines[0]);
  assert.equal(fs.existsSync(path.join(repository, "runs")), false);
});

test("should start again in the same folder when an earlier outline stopped before its end", async context => {
  const sourcePath = writeDocument();
  const outlineTheText = runFolder => runTheReview(["extract", "--by-failure", "--text", "-", "--run", runFolder], createUserFolder(), DOCUMENT_TEXT);
  for (const runOutline of [runFolder => outlineInto(runFolder, sourcePath), outlineTheText]) {
    // given
    const runFolder = path.join(createUserFolder(), "run");
    await outlineAndStopEarly(context, () => runOutline(runFolder));

    // when
    const { exitCode, errorLines } = await runOutline(runFolder);

    // then
    assert.equal(exitCode, 0, errorLines.join("\n"));
  }
});

test("should never read the outline of the earlier source when a new outline in its folder stopped before its end", async context => {
  // given
  const runFolder = path.join(createUserFolder(), "run");
  await outlineInto(runFolder);
  await outlineAndStopEarly(context, () => outlineInto(runFolder));

  // when
  const { exitCode, errorLines } = await runTheReview(["extract", "--by-failure", "--run", runFolder], createUserFolder());

  // then
  assert.equal(exitCode, 1);
  assert.ok(errorLines[0].includes("outline.json"), errorLines[0]);
});

test("should refuse a run folder inside the reviewed folder when that folder is no git working tree", async () => {
  // given
  const reviewedFolder = createUserFolder();

  // when
  const { exitCode, errorLines } = await extractTheCodeInto(path.join(reviewedFolder, "runs"), ["--repo", reviewedFolder, "--files", "."]);

  // then
  assert.equal(exitCode, EXIT_CODE_OF_A_USAGE_ERROR, errorLines[0]);
  assert.ok(errorLines[0].includes(`inside the reviewed folder ${reviewedFolder}`), errorLines[0]);
  assert.deepEqual(fs.readdirSync(reviewedFolder), []);
});

const FILES_OF_THE_DOCUMENT_REVIEW = Object.freeze(["outline.json", "found.md", "findings.json", "report.md"]);

async function createRunFolderOfADocumentReview() {
  const runFolder = path.join(createUserFolder(), "run");
  await outlineInto(runFolder);
  for (const fileName of FILES_OF_THE_DOCUMENT_REVIEW) writeUserFile(runFolder, fileName, "of the earlier review");
  return runFolder;
}

const listLeftFiles = runFolder => FILES_OF_THE_DOCUMENT_REVIEW.filter(fileName => fs.existsSync(path.join(runFolder, fileName)));

function writeAbstractionsFileOfTheTill(name) {
  const sourcePath = writeUserFile(createUserFolder(), "till.md", "# Till\n");
  const namePlace = { source: "till.md", heading: "Till", fromLine: 1, toLine: 1 };
  const till = { id: "design:/till", name, namePlace, limits: [], places: [namePlace] };
  const abstractionsFile = { version: 5, sourceRoot: path.dirname(sourcePath), sources: [{ path: "till.md", lineCount: 1 }], abstractions: [till], decisions: [], changes: [], relations: [] };
  return writeUserFile(createUserFolder(), "till.json", JSON.stringify(abstractionsFile));
}

test("should remove the files of the earlier review when an abstractions file starts a review in its folder", async () => {
  // given
  const runFolder = await createRunFolderOfADocumentReview();

  // when
  const { exitCode, errorLines } = await runTheReview(["extract", "--by-failure", "--abstractions", writeAbstractionsFileOfTheTill("Till"), "--run", runFolder], createUserFolder());

  // then
  assert.equal(exitCode, 0, errorLines.join("\n"));
  assert.deepEqual(listLeftFiles(runFolder), []);
});

test("should remove the files of the earlier review when a code run starts a review in its folder", async () => {
  // given
  const runFolder = await createRunFolderOfADocumentReview();
  const { repository } = scratchChange(CODE_BEFORE_THE_CHANGE, CHANGE);

  // when
  const { exitCode, errorLines } = await extractTheCodeInto(runFolder, ["--repo", repository, "--range", "main...change"]);

  // then
  assert.equal(exitCode, 0, errorLines.join("\n"));
  assert.deepEqual(listLeftFiles(runFolder), []);
});

test("should keep the earlier review when the abstractions file is refused", async () => {
  // given
  const runFolder = await createRunFolderOfADocumentReview();

  // when
  const { exitCode } = await runTheReview(["extract", "--by-failure", "--abstractions", writeAbstractionsFileOfTheTill("Safe"), "--run", runFolder], createUserFolder());

  // then
  assert.equal(exitCode, 1);
  assert.deepEqual(listLeftFiles(runFolder), FILES_OF_THE_DOCUMENT_REVIEW);
});
