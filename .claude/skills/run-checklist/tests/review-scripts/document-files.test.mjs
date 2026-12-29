import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createFolder, REVIEW_SCRIPTS_FOLDER } from "./documentsFixture.mjs";

const { listDocumentsIn } = await import(path.join(REVIEW_SCRIPTS_FOLDER, "document/DocumentFiles.mjs"));

const TEXT = "# Orders\n\nOrders of the shop.\n";

test("should leave out a file that git ignores", context => {
  // given
  const shop = createFolder(context, { "docs/orders.md": TEXT, "docs/notes.md": TEXT, ".gitignore": "notes.md\n" });
  execFileSync("git", ["init", "--quiet", shop]);

  // when
  const listed = listDocumentsIn(path.join(shop, "docs"), []);

  // then
  assert.equal(listed.sourceRoot, shop);
  assert.deepEqual(listed.paths, ["docs/orders.md"]);
});

test("should read no file of a hidden folder or of a folder never walked", context => {
  // given
  const shop = createFolder(context, { "orders.md": TEXT, ".drafts/returns.md": TEXT, "node_modules/cart/readme.md": TEXT });

  // when
  const listed = listDocumentsIn(shop, []);

  // then
  assert.deepEqual(listed.paths, ["orders.md"]);
});

test("should name each left out file with its reason", context => {
  // given
  const shop = createFolder(context, { "orders.md": TEXT, "CHANGELOG.md": TEXT, "api.md": "<!-- DO NOT EDIT -->\n", "states.drawio": "", "returns.md": TEXT });

  // when
  const listed = listDocumentsIn(shop, ["returns.md"]);

  // then
  assert.deepEqual(listed.leftOut, [
    { path: "CHANGELOG.md", reason: "a changelog or a licence" },
    { path: "api.md", reason: "a generated file" },
    { path: "returns.md", reason: "left out by --exclude" },
    { path: "states.drawio", reason: "not a Markdown document" },
  ]);
});

test("should not follow a link", context => {
  // given
  const shop = createFolder(context, { "orders.md": TEXT });
  fs.symlinkSync(path.join(shop, "orders.md"), path.join(shop, "linked.md"));

  // when
  const listed = listDocumentsIn(shop, []);

  // then
  assert.deepEqual(listed.paths, ["orders.md"]);
  assert.deepEqual(listed.leftOut, [{ path: "linked.md", reason: "a link, which is not followed" }]);
});

test("should list the inner abstractions of each folder with documents", context => {
  // given
  const shop = createFolder(context, { "orders.md": TEXT, "states.drawio": "", "returns/refunds.md": TEXT });

  // when
  const listed = listDocumentsIn(shop, []);

  // then
  assert.deepEqual(listed.folders, [
    { path: "", innerAbstractions: ["orders.md", "returns/", "states.drawio"] },
    { path: "returns", innerAbstractions: ["returns/refunds.md"] },
  ]);
});

test("should list no document when the folder holds none", context => {
  // given
  const shop = createFolder(context, { "Cart.java": "class Cart {}\n" });

  // when
  const listed = listDocumentsIn(shop, []);

  // then
  assert.deepEqual([listed.paths, listed.folders], [[], []]);
});
