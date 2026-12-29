import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { scripts } from "./scratch-change.mjs";
import { createTemporaryFolder } from "./temporary-folders.mjs";

const { CopiesOfTheSources } = await import(path.join(scripts, "review/prepare/CopiesOfTheSources.mjs"));
const { RunFileStop } = await import(path.join(scripts, "files/runFile.mjs"));

const CART = "src/Cart.java";
const SETTINGS = "src/main/resources/application.yml";

const NOTHING_NAMED = Object.freeze({ isInTheChange: () => true, content: {} });

const createRunFolder = () => createTemporaryFolder("copies-of-the-sources-");

const readCopy = (runFolder, source) => fs.readFileSync(path.join(runFolder, "source", source), "utf8");

const writeHashes = (runFolder, sources) => fs.writeFileSync(path.join(runFolder, "sources.json"), JSON.stringify({ sourceHashes: sources.map(source => ({ sourceFile: path.join(runFolder, "source", source), sha256: "" })) }));

test("should copy only the named lines when a file stands outside the change", () => {
  // given
  const runFolder = createRunFolder();
  const content = { places: [{ source: SETTINGS, fromLine: 1, toLine: 1 }] };

  // when
  new CopiesOfTheSources(runFolder).write(new Map([[CART, ["class Cart {", "}"]], [SETTINGS, ["shop: open", "password: tulip"]]]), { isInTheChange: source => source === CART, content });

  // then
  assert.equal(readCopy(runFolder, CART), "class Cart {\n}");
  assert.equal(readCopy(runFolder, SETTINGS), "shop: open\n");
});

test("should let only the owner read a copy", () => {
  // given
  const runFolder = createRunFolder();

  // when
  new CopiesOfTheSources(runFolder).write(new Map([[CART, ["class Cart {}"]]]), NOTHING_NAMED);

  // then
  assert.equal(fs.statSync(path.join(runFolder, "source", CART)).mode & 0o777, 0o600);
});

test("should make the folder of the copies when the run has no source", () => {
  // given
  const runFolder = createRunFolder();

  // when
  new CopiesOfTheSources(runFolder).write(new Map(), NOTHING_NAMED);

  // then
  assert.equal(fs.statSync(path.join(runFolder, "source")).isDirectory(), true);
});

test("should remove only the copies of the earlier plan", () => {
  // given
  const runFolder = createRunFolder();
  const copies = new CopiesOfTheSources(runFolder);
  copies.write(new Map([[CART, ["class Cart {}"]]]), NOTHING_NAMED);
  writeHashes(runFolder, [CART]);
  fs.writeFileSync(path.join(runFolder, "source", "notes.md"), "of the user");

  // when
  copies.removeTheEarlierCopies();

  // then
  assert.equal(fs.existsSync(path.join(runFolder, "source", CART)), false);
  assert.equal(readCopy(runFolder, "notes.md"), "of the user");
});

test("should delete nothing outside the run folder when the list of the copies names it", () => {
  // given
  const runFolder = createRunFolder();
  const fileOfTheUser = path.join(createRunFolder(), "Cart.java");
  fs.writeFileSync(fileOfTheUser, "class Cart {}");
  fs.writeFileSync(path.join(runFolder, "sources.json"), JSON.stringify({ sourceHashes: [{ sourceFile: fileOfTheUser, sha256: "" }] }));

  // when
  new CopiesOfTheSources(runFolder).removeTheEarlierCopies();

  // then
  assert.equal(fs.existsSync(fileOfTheUser), true);
});

test("should stop and write nothing when a link leads out of the folder of the copies", () => {
  // given
  const runFolder = createRunFolder();
  const reviewedTree = createRunFolder();
  fs.mkdirSync(path.join(runFolder, "source"));
  fs.symlinkSync(reviewedTree, path.join(runFolder, "source", "src"));

  // when
  const write = () => new CopiesOfTheSources(runFolder).write(new Map([[CART, ["class Cart {}"]]]), NOTHING_NAMED);

  // then
  assert.throws(write, error => error instanceof RunFileStop && error.message.includes("is a link"));
  assert.deepEqual(fs.readdirSync(reviewedTree), []);
});

test("should stop when a file of the user stands at the place of a copy", () => {
  // given
  const runFolder = createRunFolder();
  fs.mkdirSync(path.join(runFolder, "source", "src"), { recursive: true });
  fs.writeFileSync(path.join(runFolder, "source", CART), "of the user");

  // when
  const write = () => new CopiesOfTheSources(runFolder).write(new Map([[CART, ["class Cart {}"]]]), NOTHING_NAMED);

  // then
  assert.throws(write, error => error instanceof RunFileStop && error.message.includes("is no copy of this review"));
  assert.equal(readCopy(runFolder, CART), "of the user");
});

test("should copy the other sources and name the one with no copy when the name of a file is too long", () => {
  // given
  const runFolder = createRunFolder();
  const longPath = `src/${"Cart".repeat(100)}.java`;

  // when
  const sourcesWithNoCopy = new CopiesOfTheSources(runFolder).write(new Map([[longPath, ["class Cart {}"]], [CART, ["class Cart {}"]]]), NOTHING_NAMED);

  // then
  assert.deepEqual(sourcesWithNoCopy, [longPath]);
  assert.equal(readCopy(runFolder, CART), "class Cart {}");
});
