import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { ImportResolution } = await import(path.join(scripts, "code/extract/abstractions/module/generic/imports/ImportResolution.mjs"));

const invoiceFile = { path: "billing/invoices/invoice.go", folder: "billing/invoices" };
const reminderFile = { path: "billing/invoices/reminder.go", folder: "billing/invoices" };
const vendoredFile = { path: "vendor/payments/card.go", folder: "vendor/payments" };

const resolutionOver = files => {
  const filesByFolder = new Map();
  for (const file of files) filesByFolder.set(file.folder, [...(filesByFolder.get(file.folder) || []), file]);
  return Object.assign(Object.create(ImportResolution), { filesByFolderMap: filesByFolder, folderByImportPathMap: new Map() });
};

test("should give every file of the invoices folder when a module path ends with that folder", () => {
  // given
  const resolution = resolutionOver([invoiceFile, reminderFile]);

  // when
  const files = resolution.findFilesOfTheFolderOfImport("github.com/acme/shop/billing/invoices");

  // then
  assert.deepEqual(files.map(file => file.path), ["billing/invoices/invoice.go", "billing/invoices/reminder.go"]);
});

test("should give no files when the import names a folder the repository does not hold", () => {
  // given
  const resolution = resolutionOver([invoiceFile, reminderFile]);

  // when
  const files = resolution.findFilesOfTheFolderOfImport("github.com/acme/shop/shipping/labels");

  // then
  assert.deepEqual(files, []);
});

test("should give no files when the only matching folder is vendored code", () => {
  // given
  const resolution = resolutionOver([vendoredFile]);

  // when
  const files = resolution.findFilesOfTheFolderOfImport("vendor/payments");

  // then
  assert.deepEqual(files, []);
});

test("should give the files of the folder a dotted container names when the import is not by specifier", () => {
  // given
  const resolution = resolutionOver([invoiceFile, reminderFile]);

  // when
  const files = resolution.findFilesOfTheFolderAContainerNames({ full: "billing.invoices.Invoice", container: "billing.invoices", bySpecifier: false });

  // then
  assert.deepEqual(files.map(file => file.path), ["billing/invoices/invoice.go", "billing/invoices/reminder.go"]);
});

test("should give no folder files when the container is relative or named by a specifier", () => {
  // given
  const resolution = resolutionOver([invoiceFile, reminderFile]);

  // when
  const relative = resolution.findFilesOfTheFolderAContainerNames({ full: "./invoices", container: "./invoices", bySpecifier: false });
  const bySpecifier = resolution.findFilesOfTheFolderAContainerNames({ full: "billing/invoices.Invoice", container: "billing/invoices", bySpecifier: true });

  // then
  assert.deepEqual([relative, bySpecifier], [[], []]);
});
