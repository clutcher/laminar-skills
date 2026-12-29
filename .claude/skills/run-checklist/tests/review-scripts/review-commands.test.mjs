import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const { parseCommandOptions } = await import(path.join(scripts, "cli/commands/CommandOptions.mjs"));
const { runReviewCommandLine } = await import(path.join(scripts, "cli/commands/ReviewCommandLine.mjs"));

const DOCUMENT = "# Shop design\n\n## Order Reader\n\nThe Order Reader reads an order from the store.\n";

async function runTheCommand(words, workingFolder, readStandardInput = () => "") {
  const lines = [];
  const errorLines = [];
  const exitCode = await runReviewCommandLine(words, workingFolder, readStandardInput, line => lines.push(line), line => errorLines.push(line));
  return { exitCode, errorText: errorLines.join("\n"), result: lines.length === 0 ? undefined : JSON.parse(lines.at(-1).slice("RESULT ".length)) };
}

function createDocumentFolder() {
  const folder = createTemporaryFolder("review-commands-");
  fs.writeFileSync(path.join(folder, "shop.md"), DOCUMENT);
  return folder;
}

const readFacts = runFolder => JSON.parse(fs.readFileSync(path.join(runFolder, "run-facts.json"), "utf8"));

const writeFactsOfADefaultRun = folder => fs.writeFileSync(path.join(folder, "run-facts.json"), JSON.stringify({ mode: "PATCH", modeReason: "a patch", target: "shop.patch", counts: {}, excluded: [], notParsed: [], dependencies: { identity: "", files: [] }, publicChangeKinds: { kindBase: null, files: [], folders: [] } }));

for (const [condition, command, words, expected] of [
  ["several files, each with its comma", "extract", ["--repo", "/shop", "--files", "a,b.md", "c.md", "--run", "r"], { repository: "/shop", files: ["a,b.md", "c.md"], run: "r" }],
  ["a source by failure", "extract", ["--by-failure", "--document", "shop.md"], { isAskedByFailure: true, document: "shop.md" }],
  ["the text on standard input", "extract", ["--by-failure", "--text", "-", "--title", "Shop"], { isAskedByFailure: true, text: "-", title: "Shop" }],
  ["a document with no word on the review", "extract", ["--document", "shop.md"], { isAskedByFailure: true, document: "shop.md" }],
  ["a text with no word on the review", "extract", ["--text", "-", "--title", "Shop"], { isAskedByFailure: true, text: "-", title: "Shop" }],
  ["a document for the judges", "extract", ["--by-judges", "--document", "shop.md", "--run", "r"], { document: "shop.md", run: "r" }],
  ["a text for the judges", "extract", ["--by-judges", "--text", "-", "--run", "r"], { text: "-", run: "r" }],
  ["a folder of documents with no word on the review", "extract", ["--documents", "docs", "--run", "r"], { documents: "docs", run: "r" }],
  ["an abstractions file with no word on the review", "extract", ["--abstractions", "shop.json", "--run", "r"], { abstractions: "shop.json", run: "r" }],
  ["code with no word on the review", "extract", ["--diff", "shop.patch", "--run", "r"], { diff: "shop.patch", run: "r" }],
  ["code by failure", "extract", ["--by-failure", "--diff", "shop.patch"], { isAskedByFailure: true, diff: "shop.patch" }],
  ["1 step alone", "plan", ["--run", "r", "--only", "PF/misleadingName/predict", "--answers", "a.json"], { run: "r", only: { checkId: "PF/misleadingName", stepName: "predict" }, answersFile: "a.json" }],
]) {
  test(`should read ${condition} from the options of ${command}`, () => {
    // when
    const options = parseCommandOptions(command, words);

    // then
    assert.deepEqual(options, expected);
  });
}

for (const [fault, command, words, named] of [
  ["an option that the command lacks", "next", ["--run", "r", "--judges", "x"], /next takes no option --judges/],
  ["a document and code", "extract", ["--document", "a.md", "--diff", "b.patch", "--run", "r"], /never both/],
  ["2 documents", "extract", ["--document", "a.md", "--text", "-", "--run", "r"], /--document and --text exclude each other/],
  ["a return beside a source", "extract", ["--by-failure", "--document", "a.md", "--return", "x"], /--return goes with/],
  ["no source", "extract", ["--run", "r"], /no source was given/],
  ["both reviews at once", "extract", ["--by-failure", "--by-judges", "--document", "a.md", "--run", "r"], /--by-failure and --by-judges exclude each other/],
  ["a document for the judges with no run folder", "extract", ["--by-judges", "--document", "a.md"], /extract needs --run/],
  ["a return for the judges", "extract", ["--by-judges", "--run", "r", "--return", "x"], /--return goes with/],
  ["answers with no step", "plan", ["--run", "r", "--answers", "x"], /--answers goes with --only/],
  ["a shape with no repository", "plan", ["--shape", "s.json"], /--shape needs --repo/],
  ["an option with no value", "plan", ["--run"], /--run of plan needs a value/],
]) {
  test(`should stop on ${fault}`, () => {
    // when
    const parse = () => parseCommandOptions(command, words);

    // then
    assert.throws(parse, named);
  });
}

test("should keep the choice by failure in the facts of the run and take the options of the small questions", async () => {
  // given
  const folder = createDocumentFolder();
  const runFolder = path.join(createTemporaryFolder("review-commands-run-"), "run");

  // when
  const extracted = await runTheCommand(["extract", "--by-failure", "--document", "shop.md", "--run", runFolder], folder);
  await runTheCommand(["extract", "--by-failure", "--run", runFolder], folder);
  const refused = await runTheCommand(["plan", "--run", runFolder, "--judges", "simplicity-class"], folder);

  // then
  assert.deepEqual([extracted.exitCode, extracted.result.step], [0, "extract"]);
  assert.deepEqual([readFacts(runFolder).mode, readFacts(runFolder).isAskedByFailure], ["DOCUMENT", true]);
  assert.equal(refused.exitCode, 2);
  assert.match(refused.errorText, /--judges chooses among the judges, and this run asks the small questions; extract with --by-judges/);
});

for (const [review, words, isAskedByFailure] of [["the small questions", [], true], ["the judges", ["--by-judges"], undefined]]) {
  test(`should keep in the facts of the run that ${review} are asked when a document with a code block comes ${words.length === 0 ? "with no word on the review" : `with ${words[0]}`}`, async () => {
    // given
    const folder = createDocumentFolder();
    fs.appendFileSync(path.join(folder, "shop.md"), "\n```java\nclass OrderReader {}\n```\n");
    const runFolder = path.join(createTemporaryFolder("review-commands-run-"), "run");

    // when
    const extracted = await runTheCommand(["extract", ...words, "--document", path.join(folder, "shop.md"), "--run", runFolder], folder);

    // then
    assert.equal(extracted.exitCode, 0);
    assert.deepEqual([readFacts(runFolder).mode, readFacts(runFolder).isAskedByFailure], ["DOCUMENT", isAskedByFailure]);
  });
}

test("should refuse the options of the small questions in a run of the judges", async () => {
  // given
  const runFolder = createTemporaryFolder("review-commands-run-");
  writeFactsOfADefaultRun(runFolder);

  // when
  const refused = await runTheCommand(["plan", "--run", runFolder, "--checks", "PF"], runFolder);

  // then
  assert.equal(refused.exitCode, 2);
  assert.match(refused.errorText, /--checks goes only with a run that asks the small questions/);
});

for (const command of ["plan", "next", "results"]) {
  test(`should stop ${command} on the run folder of an earlier version before it writes anything`, async () => {
    // given
    const runFolder = createTemporaryFolder("review-commands-run-");
    fs.writeFileSync(path.join(runFolder, "prepare-return.json"), "{}");

    // when
    const stopped = await runTheCommand([command, "--run", runFolder], runFolder);

    // then
    assert.equal(stopped.exitCode, 1);
    assert.match(stopped.errorText, /start the review again with a new run folder/);
    assert.deepEqual(fs.readdirSync(runFolder), ["prepare-return.json"]);
  });
}
