import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ChangedFile, FILE_STATUS } = await import(path.join(scripts, "code/inputs/change/Hunk.mjs"));
const { DeclarationTags } = await import(path.join(scripts, "code/inputs/change/DeclarationTags.mjs"));
const { findDriver } = await import(path.join(scripts, "code/inputs/source/drivers/LanguageRegistry.mjs"));

const INVOICE_SERVICE = [
  "public class InvoiceService {",
  "  private final int dueDays = 30;",
  "",
  "  public Invoice createInvoice(Order order) {",
  "    int total = order.total();",
  "    return new Invoice(order.id(), total);",
  "  }",
  "}",
];

const tagsOfAWholeFile = (filePath, lines) => {
  const changedFile = new ChangedFile(filePath, null, FILE_STATUS.CREATED);
  changedFile.lines = lines;
  return new DeclarationTags(changedFile, findDriver(filePath));
};

test("should name the invoice service class and its create invoice method as the places that hold code", () => {
  // given
  const tags = tagsOfAWholeFile("src/billing/InvoiceService.java", INVOICE_SERVICE);

  // when
  const places = tags.namedPlaceTags.map(tag => tag.name);

  // then
  assert.deepEqual(places, ["InvoiceService", "createInvoice"]);
});

test("should leave the due days field and the local total out of the places that hold code", () => {
  // given
  const tags = tagsOfAWholeFile("src/billing/InvoiceService.java", INVOICE_SERVICE);

  // when
  const places = tags.namedPlaceTags.map(tag => tag.name);

  // then
  assert.ok(!places.includes("dueDays"));
  assert.ok(!places.includes("total"));
});
