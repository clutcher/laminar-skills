import test, { after } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { removeScratchRepositories, scratchChange, scripts } from "./scratch-change.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const { readAbstractionsAskedByFailure } = await import(path.join(scripts, "run-files/abstractions/AbstractionsWithTheirEnrichments.mjs"));
const { readAbstractionsFileOfTheRun } = await import(path.join(scripts, "enrichments/file/AbstractionsFileReading.mjs"));
const { extractTheCode, extractTheDocuments } = await import(path.join(scripts, "cli/commands/ExtractOfTheReview.mjs"));
const { buildFilesOfThePlan, writeFilesOfThePlan } = await import(path.join(scripts, "review/prepare/FilesOfThePlan.mjs"));

const SHOP = "src/main/java/com/example/shop";
const ORDER = `${SHOP}/order/Order.java`;
const DISCOUNT = `${SHOP}/order/Discount.java`;
const ORDER_TEST = "src/test/java/com/example/shop/order/OrderTest.java";

const createOrder = body => ["package com.example.shop.order;", "", "public class Order {", "  private final int weight;", "", "  public Order(int weight) {", "    this.weight = weight;", "  }", "", "  public int price() {", ...body, "  }", "}"];

const BASE = Object.freeze({
  [ORDER]: createOrder(["    return weight;"]),
  [DISCOUNT]: ["package com.example.shop.order;", "", "public class Discount {", "  public int percent() {", "    return 5;", "  }", "}"],
});
const CHANGE = Object.freeze({
  [ORDER]: createOrder(["    int shipping = 4;", "    return weight + shipping;"]),
  [DISCOUNT]: null,
  [ORDER_TEST]: ["package com.example.shop.order;", "", "import org.junit.jupiter.api.Test;", "", "class OrderTest {", "  @Test", "  void shouldAddTheShipping() {", "    assertEquals(9, new Order(5).price());", "  }", "}"],
});

// The choice of the judges adds these facts, and no test here asks a judge.
const NO_JUDGE_CALLS = Object.freeze({ judgeCalls: [], ioRuleKey: "" });

after(removeScratchRepositories);

const createRunFolder = () => path.join(createTemporaryFolder("files-of-the-plan-"), "run");

function planTheChange(source, options = {}) {
  const { repository } = scratchChange(BASE, CHANGE);
  const run = createRunFolder();
  extractTheCode({ run, repository, ...source }, repository);
  const built = buildFilesOfThePlan(run, { options, workingFolder: repository });
  writeFilesOfThePlan(run, { ...built, runFacts: { ...built.runFacts, ...(source.isAskedByFailure ? {} : NO_JUDGE_CALLS) } });
  return { run, repository, ...built, file: readAbstractionsFileOfTheRun(path.join(run, "abstractions.json")) };
}

const findNamed = ({ abstractions }, name, scale) => abstractions.find(abstraction => abstraction.name === name && abstraction.scale === scale);

test("should give each judged abstraction its text and its change and a context none", () => {
  // when
  const { file } = planTheChange({ revisions: "main...change" });

  // then
  const price = findNamed(file, "price", "method");
  const changeOf = id => file.changes.find(({ abstractionId }) => abstractionId === id);
  assert.equal(price.visiblePart.text, "public int price()");
  assert.equal(price.body.availability, "must be opened");
  assert.equal(changeOf(price.id).kind, "internals modified");
  const contextIds = file.abstractions.filter(({ reviewScope }) => reviewScope === "context only").map(({ id }) => id);
  assert.ok(contextIds.length > 0);
  assert.deepEqual(contextIds.filter(changeOf), []);
});

test("should give a removed class its file and no lines", () => {
  // when
  const { file } = planTheChange({ revisions: "main...change" });

  // then
  const discount = findNamed(file, "Discount", "class");
  assert.deepEqual([discount.namePlace, discount.places], [{ source: DISCOUNT }, [{ source: DISCOUNT }]]);
  assert.equal(file.changes.find(({ abstractionId }) => abstractionId === discount.id).kind, "removed");
});

test("should write no change when files are named", () => {
  // when
  const { run, abstractionsFile } = planTheChange({ files: [ORDER] });

  // then
  assert.equal("changes" in abstractionsFile, false);
  assert.equal("changes" in JSON.parse(fs.readFileSync(path.join(run, "abstractions.json"), "utf8")), false);
});

test("should write the files of a plan with a copy and a hash of each source", () => {
  // when
  const { run, file } = planTheChange({ revisions: "main...change" });

  // then
  assert.deepEqual(["abstractions.json", "enrichments.json", "prepare.json", "run-facts.json", "sources.json"].filter(name => !fs.existsSync(path.join(run, name))), []);
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(run, "prepare.json"), "utf8"))), ["mode", "target"]);
  assert.deepEqual(file.sources.filter(source => !fs.existsSync(path.join(run, file.sourceRoot, source.path))), []);
  assert.equal(JSON.parse(fs.readFileSync(path.join(run, "sources.json"), "utf8")).sourceHashes.length, file.sources.length);
});

test("should write the same files when the run is planned a second time", () => {
  // given
  const { run, repository, runFacts, ...first } = planTheChange({ revisions: "main...change" });

  // when
  const second = buildFilesOfThePlan(run, { options: {}, workingFolder: repository });
  writeFilesOfThePlan(run, { ...second, runFacts: { ...runFacts, ...NO_JUDGE_CALLS } });

  // then
  assert.deepEqual(readAbstractionsFileOfTheRun(path.join(run, "abstractions.json")), first.file);
});

test("should ask the small questions about no test and nothing that the change removes", () => {
  // given
  const { run, file } = planTheChange({ revisions: "main...change", isAskedByFailure: true });

  // when
  const asked = readAbstractionsAskedByFailure(run);

  // then
  const names = asked.createAbstractionsFile().abstractions.map(({ name }) => name);
  assert.ok(names.includes("price"));
  assert.deepEqual(["OrderTest", "Discount"].filter(name => names.includes(name)), []);
  assert.deepEqual(["OrderTest", "Discount"].filter(name => !file.abstractions.some(abstraction => abstraction.name === name)), []);
  const reasonByNameMap = new Map(asked.createCoverageReport().createCoverageJson().skippedAbstractions.map(({ name, reason }) => [name, reason]));
  assert.deepEqual([reasonByNameMap.get("OrderTest"), reasonByNameMap.get("Discount")], ["it is test code", "the change removes it"]);
});

test("should make the sections of a document in memory and copy the document", () => {
  // given
  const folder = createTemporaryFolder("document-of-the-plan-");
  const document = path.join(folder, "loyalty.md");
  fs.writeFileSync(document, "# Loyalty card\n\nA customer collects a stamp.\n\n## Rewards\n\nTen stamps give a pen.\n");
  const run = createRunFolder();
  extractTheDocuments({ run, document }, folder, () => "");

  // when
  const built = buildFilesOfThePlan(run, { options: {}, workingFolder: folder });
  writeFilesOfThePlan(run, { ...built, runFacts: { ...built.runFacts, ...NO_JUDGE_CALLS } });

  // then
  assert.deepEqual(built.abstractionsFile.abstractions.map(({ id, name, scale }) => [id, name, scale]), [["A1", "Loyalty card", undefined], ["A2", "Rewards", undefined]]);
  assert.equal("changes" in built.abstractionsFile, false);
  assert.equal(fs.readFileSync(path.join(run, "source", "loyalty.md"), "utf8"), fs.readFileSync(document, "utf8").trimEnd());
});
