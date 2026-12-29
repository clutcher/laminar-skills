import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const { UsageStop } = await import(path.join(scripts, "cli/UsageStop.mjs"));
const { RunFileStop } = await import(path.join(scripts, "files/runFile.mjs"));
const { extractTheCode, extractTheDocuments } = await import(path.join(scripts, "cli/commands/ExtractOfTheReview.mjs"));
const { readRunFacts } = await import(path.join(scripts, "run-files/RunFactsFile.mjs"));

const BASE = Object.freeze({ "src/orders.js": ["export function countOrders(orders) {", "  return orders.length;", "}"] });
const CHANGE = Object.freeze({ "src/carts.js": ["export function countCarts(carts) {", "  return carts.length;", "}"] });

after(removeScratchRepositories);

const createRunFolder = () => path.join(createTemporaryFolder("extract-of-the-review-"), "run");

const readNoInput = () => "";

test("should write the code graph and the facts of the run when a range is given", () => {
  // given
  const { repository } = scratchChange(BASE, CHANGE);
  const run = createRunFolder();

  // when
  const { lines, result } = extractTheCode({ run, repository, revisions: "main...change" }, repository);

  // then
  assert.equal(result.step, "extract");
  assert.ok(lines[1].startsWith("extract: mode REPOSITORY because "));
  assert.deepEqual(fs.readdirSync(run).sort(), ["code-graph.json", "run-facts.json"]);
  const facts = readRunFacts(run);
  assert.equal(facts.counts.files, 1);
  assert.equal("isAskedByFailure" in facts, false);
});

test("should keep the choice of the small questions in the facts", () => {
  // given
  const { repository } = scratchChange(BASE, CHANGE);
  const run = createRunFolder();

  // when
  extractTheCode({ run, repository, revisions: "main...change", isAskedByFailure: true }, repository);

  // then
  assert.equal(readRunFacts(run).isAskedByFailure, true);
});

test("should leave nothing of the first run when the folder is used again", () => {
  // given
  const { repository } = scratchChange(BASE, CHANGE);
  const run = createRunFolder();
  const copy = path.join(run, "source", "src", "old.js");
  fs.mkdirSync(path.dirname(copy), { recursive: true });
  fs.writeFileSync(copy, "old");
  fs.writeFileSync(path.join(run, "sources.json"), JSON.stringify({ sourceHashes: [{ sourceFile: copy, sha256: "" }] }));
  fs.writeFileSync(path.join(run, "abstractions.json"), "{}");

  // when
  extractTheCode({ run, repository, revisions: "main...change" }, repository);

  // then
  assert.deepEqual([copy, path.join(run, "abstractions.json"), path.join(run, "sources.json")].filter(file => fs.existsSync(file)), []);
});

test("should name the option that is missing when an extract cannot start", () => {
  const run = createRunFolder();
  const extract = options => () => extractTheCode({ run, ...options }, process.cwd());
  assert.throws(extract({ files: ["a.js"] }), error => error instanceof UsageStop && error.message.includes("--repo"));
  assert.throws(extract({ repository: ".", files: ["a.js"], kindBase: "main" }), error => error instanceof UsageStop && error.message.includes("--kind-base needs --range"));
  assert.throws(extract({ repository: ".", files: ["a.js"], wholeFiles: ["a.js"] }), error => error instanceof UsageStop && error.message.includes("--whole-files needs --range"));
});

test("should write only the list of the documents when a document is given", () => {
  // given
  const folder = createTemporaryFolder("document-of-the-review-");
  const document = path.join(folder, "loyalty.md");
  fs.writeFileSync(document, "# Loyalty card\n\nA customer collects a stamp.\n\n## Rewards\n\nTen stamps give a pen.\n");
  const run = createRunFolder();

  // when
  const { lines, result } = extractTheDocuments({ run, document }, folder, readNoInput);

  // then
  assert.deepEqual(result.counts, { files: 1, sections: 2, leftOut: 0 });
  assert.ok(lines.includes("extract: loyalty.md, 2 section(s)"));
  assert.deepEqual(fs.readdirSync(run).sort(), ["documents.json", "run-facts.json"]);
  assert.equal(readRunFacts(run).mode, "DOCUMENT");
});

test("should keep the text of the request and warn when it has no name", () => {
  // given
  const run = createRunFolder();

  // when
  const { lines } = extractTheDocuments({ run, text: "-" }, process.cwd(), () => "A customer collects a stamp for each order.");

  // then
  assert.ok(lines.some(line => line.includes("the text has no name")));
  assert.ok(fs.readFileSync(path.join(run, "source", "request.md"), "utf8").includes("collects a stamp"));
});

test("should stop when the document does not exist", () => {
  const extract = () => extractTheDocuments({ run: createRunFolder(), document: "/no/such/document.md" }, process.cwd(), readNoInput);
  assert.throws(extract, error => error instanceof RunFileStop && error.message.includes("no document stands at"));
});
