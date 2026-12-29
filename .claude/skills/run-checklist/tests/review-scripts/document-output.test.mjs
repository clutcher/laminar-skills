import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { createFolder, readRunJson, REVIEW_SCRIPTS_FOLDER } from "./documentsFixture.mjs";

const { createAbstractionsOfTheDocuments, writeDocumentsFile } = await import(path.join(REVIEW_SCRIPTS_FOLDER, "document/DocumentOutput.mjs"));
const { readDocumentSource } = await import(path.join(REVIEW_SCRIPTS_FOLDER, "document/DocumentSource.mjs"));

const ORDERS = "# Orders\n\nOrders of the shop.\n\n## Rollout\n\nShop by shop.\n";

const readSource = (context, named) => readDocumentSource(named, createFolder(context), () => "");

const listAbstractions = source => createAbstractionsOfTheDocuments(source).abstractionsFile.abstractions;

test("should give the ids of 1 document no segment of the document", context => {
  // given
  const documents = createFolder(context, { "orders.md": ORDERS });

  // when
  const abstractions = listAbstractions(readSource(context, { document: path.join(documents, "orders.md") }));

  // then
  assert.deepEqual(abstractions.map(({ id }) => id), ["document:/", "document:/rollout"]);
});

test("should keep the sections of the same name in 2 documents apart and count those of each document", context => {
  // given
  const documents = createFolder(context, { "orders.md": ORDERS, "returns.md": ORDERS });
  const runFolder = createFolder(context);
  const source = readSource(context, { documents });

  // when
  writeDocumentsFile(runFolder, source);

  // then
  assert.deepEqual(listAbstractions(source).map(({ id }) => id), ["document:/orders-md", "document:/orders-md/rollout", "document:/returns-md", "document:/returns-md/rollout"]);
  assert.deepEqual(readRunJson(runFolder, "documents.json").documents, [{ path: "orders.md", sections: 2 }, { path: "returns.md", sections: 2 }]);
});

test("should name a document with no title by its file name", context => {
  // given
  const documents = createFolder(context, { "orders.md": "Orders of the shop.\n" });

  // when
  const [document] = listAbstractions(readSource(context, { document: path.join(documents, "orders.md") }));

  // then
  assert.equal(document.name, "orders.md");
});
