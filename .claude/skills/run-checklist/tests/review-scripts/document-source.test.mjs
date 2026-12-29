import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createFolder, REVIEW_SCRIPTS_FOLDER } from "./documentsFixture.mjs";

const { DocumentSourceStop, readDocumentSource } = await import(path.join(REVIEW_SCRIPTS_FOLDER, "document/DocumentSource.mjs"));

const ORDERS = "# Order service\n\nTakes an order from the cart to the parcel.\n";

const readNoStandardInput = () => "";

test("should read 1 Markdown document with its lines", context => {
  // given
  const documents = createFolder(context, { "orders.md": ORDERS });

  // when
  const source = readDocumentSource({ document: path.join(documents, "orders.md") }, createFolder(context), readNoStandardInput);

  // then
  assert.equal(source.form, "document");
  assert.deepEqual(source.documents.map(document => [document.path, document.lines.length]), [["orders.md", 3]]);
});

test("should read every document of a folder", context => {
  // given
  const documents = createFolder(context, { "orders.md": ORDERS, "returns.md": ORDERS });

  // when
  const source = readDocumentSource({ documents }, createFolder(context), readNoStandardInput);

  // then
  assert.equal(source.form, "folder");
  assert.deepEqual(source.documents.map(document => document.path), ["orders.md", "returns.md"]);
});

test("should write the text of the request with its title into the run folder", context => {
  // given
  const runFolder = createFolder(context);

  // when
  const source = readDocumentSource({ text: "-", title: "Stock Keeper" }, runFolder, () => "Counts the books.\n");

  // then
  assert.equal(source.sourceRoot, runFolder);
  assert.deepEqual(source.documents, [{ path: "source/request.md", lines: ["# Stock Keeper", "", "Counts the books."] }]);
});

test("should read the sources of an abstractions file", context => {
  // given
  const documents = createFolder(context, { "orders.md": ORDERS });
  const abstractionsFile = { version: 5, sourceRoot: documents, sources: [{ path: "orders.md", lineCount: 3 }], abstractions: [], decisions: [], changes: [], relations: [] };
  const given = createFolder(context, { "abstractions.json": JSON.stringify(abstractionsFile) });

  // when
  const source = readDocumentSource({ abstractions: path.join(given, "abstractions.json") }, createFolder(context), readNoStandardInput);

  // then
  assert.equal(source.form, "abstractions");
  assert.equal(source.sourceRoot, documents);
});

test("should judge a section of a given file whose content is only the pieces that its enrichments file holds", context => {
  // given
  const documents = createFolder(context, { "orders.md": ORDERS });
  const place = fromLine => ({ source: "orders.md", heading: "Order service", fromLine, toLine: fromLine });
  const abstraction = { id: "design:/order-service", name: "Order service", namePlace: place(1), places: [place(1)] };
  const abstractionsFile = { version: 5, sourceRoot: documents, sources: [{ path: "orders.md", lineCount: 3 }], abstractions: [abstraction], decisions: [], changes: [], relations: [] };
  const piece = { role: "piece", place: place(3), text: "Takes an order from the cart to the parcel." };
  const enrichmentsFile = { enrichments: [{ name: "piecesOfTheInternals", target: { ids: [abstraction.id] }, items: [piece] }] };
  const given = createFolder(context, { "abstractions.json": JSON.stringify(abstractionsFile), "enrichments.json": JSON.stringify(enrichmentsFile) });
  const runFolder = createFolder(context);
  const runTheReview = commandArguments => spawnSync("node", [path.join(REVIEW_SCRIPTS_FOLDER, "runReview.mjs"), ...commandArguments], { encoding: "utf8" });

  // when
  runTheReview(["extract", "--run", runFolder, "--abstractions", path.join(given, "abstractions.json")]);
  runTheReview(["plan", "--run", runFolder]);

  // then
  const textsOfTheRun = fs.readdirSync(runFolder, { recursive: true, withFileTypes: true }).filter(entry => entry.isFile() && entry.name.endsWith(".md")).map(entry => fs.readFileSync(path.join(entry.parentPath, entry.name), "utf8"));
  assert.ok(textsOfTheRun.some(text => text.includes("Order service") && text.includes("Takes an order from the cart to the parcel.")), String(fs.readdirSync(runFolder)));
});

for (const place of ["the abstractions file", "a source of the abstractions file"]) {
  test(`should refuse the run folder and keep every file when ${place} stands inside it`, context => {
    // given
    const runFolder = createFolder(context);
    const documents = place === "the abstractions file" ? createFolder(context, { "orders.md": ORDERS }) : createFolder(context);
    const sourceRoot = place === "the abstractions file" ? documents : path.join(runFolder, "documents");
    fs.mkdirSync(sourceRoot, { recursive: true });
    fs.writeFileSync(path.join(sourceRoot, "orders.md"), ORDERS);
    const abstractionsFile = { version: 5, sourceRoot, sources: [{ path: "orders.md", lineCount: 3 }], abstractions: [], decisions: [], changes: [], relations: [] };
    const givenFolder = place === "the abstractions file" ? runFolder : createFolder(context);
    const abstractionsPath = path.join(givenFolder, "abstractions.json");
    fs.writeFileSync(abstractionsPath, JSON.stringify(abstractionsFile));
    fs.writeFileSync(path.join(givenFolder, "enrichments.json"), '{ "enrichments": [] }');

    // when
    const read = () => readDocumentSource({ abstractions: abstractionsPath }, runFolder, readNoStandardInput);

    // then
    assert.throws(read, error => error instanceof DocumentSourceStop && error.message.includes("stands inside the run folder"));
    assert.equal(fs.readFileSync(path.join(givenFolder, "enrichments.json"), "utf8"), '{ "enrichments": [] }');
  });
}

test("should name the enrichments file in the printed lines when the command takes a given file", context => {
  // given
  const documents = createFolder(context, { "orders.md": ORDERS });
  const abstractionsFile = { version: 5, sourceRoot: documents, sources: [{ path: "orders.md", lineCount: 3 }], abstractions: [], decisions: [], changes: [], relations: [] };
  const given = createFolder(context, { "abstractions.json": JSON.stringify(abstractionsFile), "enrichments.json": '{ "enrichments": [] }' });
  const commandArguments = ["extract", "--run", createFolder(context), "--abstractions", path.join(given, "abstractions.json")];

  // when
  const { stdout } = spawnSync("node", [path.join(REVIEW_SCRIPTS_FOLDER, "runReview.mjs"), ...commandArguments], { encoding: "utf8" });

  // then
  assert.match(stdout, /written to documents\.json/);
  assert.ok(stdout.includes(`extract: enrichments: read ${fs.realpathSync(path.join(given, "enrichments.json"))}`), stdout);
});

test("should stop when the command names 2 sources", context => {
  // given
  const parsed = { document: "orders.md", revisions: "main..HEAD" };

  // when
  const read = () => readDocumentSource(parsed, createFolder(context), readNoStandardInput);

  // then
  assert.throws(read, new DocumentSourceStop("1 run takes 1 source, and the command names --document and --range"));
});

test("should stop when the text is empty", context => {
  // given
  const parsed = { text: "-" };

  // when
  const read = () => readDocumentSource(parsed, createFolder(context), () => "  \n");

  // then
  assert.throws(read, DocumentSourceStop);
});

test("should stop when the named document is missing", context => {
  // given
  const parsed = { document: path.join(createFolder(context), "orders.md") };

  // when
  const read = () => readDocumentSource(parsed, createFolder(context), readNoStandardInput);

  // then
  assert.throws(read, DocumentSourceStop);
});

test("should stop when the run folder lies in the folder of the documents", context => {
  // given
  const documents = createFolder(context, { "orders.md": ORDERS });

  // when
  const read = () => readDocumentSource({ documents }, path.join(documents, "run"), readNoStandardInput);

  // then
  assert.throws(read, DocumentSourceStop);
});
