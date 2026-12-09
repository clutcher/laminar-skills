import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { main, buildTextIndex, countMatches, isImportLine, listExcludedFiles, normalizeLine, readExcludedTexts, readManuscriptTexts, readTreeTexts, removePublicText } from "../scripts/excluded-content-check.mjs";

// The expected counts were produced by the Python file excluded-content-check.py on these same fixtures, before that file left the move.
const FIRST_EXCLUDED_TEXT = "# Prompt\n\n- The reviewer reads every changed file before it writes the first finding.\nShort line here.\nIn the middle of a sentence the agent must never skip the one hard rule about quoting the book when it files a finding.\n";
const SECOND_EXCLUDED_TEXT = "> Compare the comments of the developers with the verdicts that the tool gave on each pull request in the sample.\nAnother line of text that is long enough to be counted by the line rule of the check.\n";
const NOT_EXCLUDED_NAMES = ["README.md"];

function createFixture(context) {
  const folder = fs.mkdtempSync(path.join(os.tmpdir(), "excluded-content-"));
  const excludedFolder = path.join(folder, "excluded");
  const repository = path.join(folder, "repository");
  fs.mkdirSync(excludedFolder);
  fs.mkdirSync(repository);
  fs.writeFileSync(path.join(excludedFolder, "first.txt"), FIRST_EXCLUDED_TEXT);
  fs.writeFileSync(path.join(excludedFolder, "second.md"), SECOND_EXCLUDED_TEXT);
  fs.writeFileSync(path.join(excludedFolder, "README.md"), "Why these files are here; this README is no excluded file and is left out.\n");
  context.after(() => {
    if (path.dirname(folder) === os.tmpdir() && path.basename(folder).startsWith("excluded-content-")) {
      fs.rmSync(folder, { recursive: true, force: true });
    }
  });
  runGit(repository, "init", "--quiet");

  return { excludedFolder, repository };
}

function runGit(repository, ...gitArguments) {
  execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", "-c", "commit.gpgsign=false", ...gitArguments], { cwd: repository, stdio: "pipe" });
}

function commitFile(repository, fileName, text, message) {
  fs.writeFileSync(path.join(repository, fileName), text);
  runGit(repository, "add", fileName);
  runGit(repository, "commit", "--quiet", "-m", message);
}

function createFixtureWith6Commits(context) {
  const fixture = createFixture(context);
  commitFile(fixture.repository, "a.md", "A clean first file.\n", "docs: add the first file");
  commitFile(fixture.repository, "b.md", "1. THE REVIEWER reads every changed file before it writes the first finding!\n", "docs: line match in a list item");
  commitFile(fixture.repository, "c.md", "Short line here.\nSomething else entirely.\n", "docs: a short line only");
  commitFile(fixture.repository, "d.md", "We agree that in the middle of a sentence the agent must never skip the one hard rule about quoting the book, whatever the case.\n", "docs: a run of 12 words");
  commitFile(fixture.repository, "e.md", "Nothing here.\n", "docs: reuse the sentence the agent must never skip the one hard rule about quoting the book when");
  commitFile(fixture.repository, "f.md", "Compare the comments of the developers with the verdicts that the tool gave on each pull request in the sample.\n", "docs: both kinds in 1 commit");

  return fixture;
}

function countInFixture(fixture, commitRange) {
  const excludedFiles = listExcludedFiles({ folder: fixture.excludedFolder, namesThatAreNotExcludedFiles: NOT_EXCLUDED_NAMES });

  return countMatches(fixture.repository, commitRange, readExcludedTexts(excludedFiles));
}

test("should normalize a line by case, leading marks and runs of other characters", () => {
  assert.equal(normalizeLine("1. THE Reviewer -- reads!"), "the reviewer reads");
  assert.equal(normalizeLine("> # Heading, with: marks"), "heading with marks");
});

test("should read the files of the excluded folder except the names that are not excluded files", (context) => {
  const fixture = createFixture(context);

  const fileNames = listExcludedFiles({ folder: fixture.excludedFolder, namesThatAreNotExcludedFiles: NOT_EXCLUDED_NAMES }).map((file) => path.basename(file));

  assert.deepEqual(fileNames, ["first.txt", "second.md"]);
});

test("should count the line matches and the shingle matches of 5 commits as the Python check did", (context) => {
  const fixture = createFixtureWith6Commits(context);

  const result = countInFixture(fixture, "HEAD~5..HEAD");

  assert.equal(result.commitCount, 5);
  assert.deepEqual(result.lineMatches, [1, 1]);
  assert.deepEqual(result.shingleMatches, [3, 1]);
  assert.deepEqual(result.commitsWithAMatch.map((commitWithAMatch) => commitWithAMatch.split("=")[1]), ["2", "1", "1", "2"]);
});

test("should count only the last commit of a range of 1 commit as the Python check did", (context) => {
  const fixture = createFixtureWith6Commits(context);

  const result = countInFixture(fixture, "HEAD~1..HEAD");

  assert.equal(result.commitCount, 1);
  assert.deepEqual(result.lineMatches, [0, 1]);
  assert.deepEqual(result.shingleMatches, [0, 1]);
  assert.equal(result.commitsWithAMatch.length, 1);
});

test("should count nothing in a range of commits that repeat no excluded text", (context) => {
  const fixture = createFixtureWith6Commits(context);

  const result = countInFixture(fixture, "HEAD~5");

  assert.deepEqual([result.lineMatches, result.shingleMatches, result.commitsWithAMatch], [[0, 0], [0, 0], []]);
});

test("should not count a short line that equals a short excluded line", (context) => {
  const fixture = createFixtureWith6Commits(context);

  const result = countInFixture(fixture, "HEAD~3..HEAD~2");

  assert.deepEqual(result.lineMatches, [0, 0]);
});

const IMPORT_LINE = "import org.springframework.web.bind.annotation.RequestParam;";
const PUBLIC_RUN = "Every invoice number stands in 1 counter that the billing module owns and that no other module may advance by hand.";

function addExcludedFile(fixture, fileName, text) {
  fs.writeFileSync(path.join(fixture.excludedFolder, fileName), text);
}

function countOutsidePublicText(fixture, commitRange, publicTexts) {
  const excludedTexts = readExcludedTexts(listExcludedFiles({ folder: fixture.excludedFolder, namesThatAreNotExcludedFiles: NOT_EXCLUDED_NAMES }));
  const { remainingTexts, removedCounts } = removePublicText(excludedTexts, buildTextIndex(publicTexts));

  return { result: countMatches(fixture.repository, commitRange, remainingTexts), removedCounts };
}

test("should read an import, a package and a using line as a line that names a library", () => {
  assert.equal(isImportLine(`  ${IMPORT_LINE}`), true);
  assert.equal(isImportLine("import static org.assertj.core.api.Assertions.assertThat;"), true);
  assert.equal(isImportLine("from collections.abc import Mapping, Sequence"), true);
  assert.equal(isImportLine("import { readFileSync } from \"node:fs\";"), true);
  assert.equal(isImportLine("Package the files before the review reads every changed file."), false);
});

test("should pass an added import line that equals an import line of an excluded file", (context) => {
  const fixture = createFixture(context);
  addExcludedFile(fixture, "imports.java", `${IMPORT_LINE}\n`);
  commitFile(fixture.repository, "a.md", "A clean first file.\n", "docs: add the first file");
  commitFile(fixture.repository, "Controller.java", `package com.example.shop;\n${IMPORT_LINE}\n`, "feat: add the import");

  const { result } = countOutsidePublicText(fixture, "HEAD~1..HEAD", []);

  assert.deepEqual([result.lineMatches[0], result.shingleMatches[0], result.commitsWithAMatch], [0, 0, []]);
});

test("should pass a run of 12 words that stands in the tree at the start of the range and fail the same run where the tree has not got it", (context) => {
  const fixture = createFixture(context);
  addExcludedFile(fixture, "billing.md", `${PUBLIC_RUN}\n`);
  commitFile(fixture.repository, "public.md", `${PUBLIC_RUN}\n`, "docs: publish the run");
  commitFile(fixture.repository, "copy.md", `We repeat: ${PUBLIC_RUN}\n`, "docs: repeat the run");

  const outsideTheTree = countOutsidePublicText(fixture, "HEAD~1..HEAD", []);
  const insideTheTree = countOutsidePublicText(fixture, "HEAD~1..HEAD", readTreeTexts(fixture.repository, "HEAD~1"));

  assert.equal(outsideTheTree.result.commitsWithAMatch.length, 1);
  assert.deepEqual(insideTheTree.result.commitsWithAMatch, []);
  assert.ok(insideTheTree.removedCounts.some((removed) => removed.shingles > 0));
});

test("should pass a run of 12 words that stands in the manuscript of the book", (context) => {
  const fixture = createFixture(context);
  addExcludedFile(fixture, "billing.md", `${PUBLIC_RUN}\n`);
  commitFile(fixture.repository, "a.md", "A clean first file.\n", "docs: add the first file");
  commitFile(fixture.repository, "copy.md", `${PUBLIC_RUN}\n`, "docs: repeat the run");
  const manuscriptFolder = path.join(fixture.repository, "..", "manuscript");
  fs.mkdirSync(manuscriptFolder);
  fs.writeFileSync(path.join(manuscriptFolder, "100-chapter.md"), `# Chapter\n\n${PUBLIC_RUN}\n`);

  const { result } = countOutsidePublicText(fixture, "HEAD~1..HEAD", readManuscriptTexts(manuscriptFolder));

  assert.deepEqual(result.commitsWithAMatch, []);
});

test("should print SKIPPED and exit 0 where the local settings have no excluded list", (context) => {
  const fixture = createFixture(context);
  const writtenTexts = [];
  const write = process.stdout.write;
  process.stdout.write = (text) => writtenTexts.push(text);

  try {
    var exitCode = main([fixture.repository, "HEAD~1..HEAD"], () => ({}));
  } finally {
    process.stdout.write = write;
  }

  assert.equal(exitCode, 0);
  assert.match(writtenTexts.join(""), /^SKIPPED: no excluded list/);
});

test("should stop with exit 2 where the excluded folder of the local settings is missing", (context) => {
  const fixture = createFixture(context);
  const write = process.stderr.write;
  process.stderr.write = () => true;

  try {
    var exitCode = main([fixture.repository, "HEAD~1..HEAD"], () => ({ excluded: { folder: path.join(fixture.repository, "absent") } }));
  } finally {
    process.stderr.write = write;
  }

  assert.equal(exitCode, 2);
});

function runMainAndReadOutput(argumentList, config) {
  const writtenTexts = [];
  const write = process.stdout.write;
  process.stdout.write = (text) => writtenTexts.push(text);

  try {
    const exitCode = main(argumentList, () => config);

    return { exitCode, output: writtenTexts.join("") };
  } finally {
    process.stdout.write = write;
  }
}

test("should print the commit, the path and line and the excluded file of each match with --locate and never the matched text", (context) => {
  // given
  const fixture = createFixture(context);
  commitFile(fixture.repository, "a.md", "A clean first file.\n", "docs: add the first file");
  commitFile(fixture.repository, "notes.md", "Line one.\nThe reviewer reads every changed file before it writes the first finding.\n", "docs: reuse the sentence the agent must never skip the one hard rule about quoting the book when");
  const config = { excluded: { folder: fixture.excludedFolder, namesThatAreNotExcludedFiles: NOT_EXCLUDED_NAMES }, book: { found: false, reason: "no book in the fixture" } };

  // when
  const { exitCode, output } = runMainAndReadOutput([fixture.repository, "HEAD~1..HEAD", "--locate"], config);

  // then
  const matchLines = output.split("\n").filter((line) => line.startsWith("MATCH "));
  assert.equal(exitCode, 1);
  assert.deepEqual(matchLines.map((line) => line.replace(/^MATCH \w{8} /, "")), [
    "commit message: shingle match of excluded file 1",
    "notes.md:2: line match of excluded file 1",
    "notes.md:2: shingle match of excluded file 1",
  ]);
  assert.doesNotMatch(output, /reviewer reads every changed file/i);
});

test("should compare a line of the commit message that starts with a dash", (context) => {
  // given
  const fixture = createFixture(context);
  commitFile(fixture.repository, "a.md", "A clean first file.\n", "docs: add the first file");
  commitFile(fixture.repository, "b.md", "Nothing here.\n", "docs: add b\n\n- The reviewer reads every changed file before it writes the first finding.");
  const config = { excluded: { folder: fixture.excludedFolder, namesThatAreNotExcludedFiles: NOT_EXCLUDED_NAMES }, book: { found: false, reason: "no book in the fixture" } };

  // when
  const { exitCode, output } = runMainAndReadOutput([fixture.repository, "HEAD~1..HEAD", "--locate"], config);

  // then
  const matchLines = output.split("\n").filter((line) => line.startsWith("MATCH "));
  assert.equal(exitCode, 1);
  assert.deepEqual(matchLines.map((line) => line.replace(/^MATCH \w{8} /, "")), ["commit message: line match of excluded file 1", "commit message: shingle match of excluded file 1"]);
});

test("should print no place without --locate", (context) => {
  // given
  const fixture = createFixture(context);
  commitFile(fixture.repository, "a.md", "A clean first file.\n", "docs: add the first file");
  commitFile(fixture.repository, "notes.md", "The reviewer reads every changed file before it writes the first finding.\n", "docs: repeat a line");
  const config = { excluded: { folder: fixture.excludedFolder, namesThatAreNotExcludedFiles: NOT_EXCLUDED_NAMES }, book: { found: false, reason: "no book in the fixture" } };

  // when
  const { exitCode, output } = runMainAndReadOutput([fixture.repository, "HEAD~1..HEAD"], config);

  // then
  assert.equal(exitCode, 1);
  assert.doesNotMatch(output, /^MATCH /m);
});
