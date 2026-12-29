import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const FIND_FIXUP_TARGETS = path.join(import.meta.dirname, "../scripts/find-fixup-targets.mjs");
const CART_TITLE = "feat(cart): add the cart";
const ORDER_TITLE = "feat(order): add the order";

class ShopRepository {
  constructor(context) {
    this.folder = fs.mkdtempSync(path.join(os.tmpdir(), "fixup-targets-"));
    context.after(() => fs.rmSync(this.folder, { recursive: true, force: true }));
    this.git("init", "--quiet", "-b", "main");
    this.commitFile("README.md", "The shop.\n", "docs: start");
    this.git("branch", "published");
  }

  git(...gitArguments) {
    return execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", "-c", "commit.gpgsign=false", ...gitArguments], { cwd: this.folder, encoding: "utf8", stdio: "pipe" }).trim();
  }

  writeFile(relativePath, text) {
    fs.writeFileSync(path.join(this.folder, relativePath), text);
    return this;
  }

  commitFile(relativePath, text, title) {
    this.writeFile(relativePath, text);
    this.git("add", relativePath);
    this.git("commit", "--quiet", "-m", title);
    return this;
  }

  hashOf(revision) {
    return this.git("rev-parse", "--short=8", revision);
  }

  findFixupTargets() {
    return execFileSync(process.execPath, [FIND_FIXUP_TARGETS, "--root", this.folder, "--base", "published"], { encoding: "utf8" });
  }
}

test("should name the unpushed commit when it holds every changed line", (context) => {
  // given
  const repository = new ShopRepository(context).commitFile("cart.txt", "items\n", CART_TITLE);
  const cartCommit = repository.hashOf("HEAD");
  repository.commitFile("order.txt", "lines\n", ORDER_TITLE).writeFile("cart.txt", "cart items\n");

  // when
  const output = repository.findFixupTargets();

  // then
  assert.match(output, new RegExp(`FIXUP +git commit --fixup=${cartCommit}  feat\\(cart\\): add the cart\\n  cart\\.txt`));
});

test("should name the original commit when an earlier fixup holds the changed line", (context) => {
  // given
  const repository = new ShopRepository(context).commitFile("cart.txt", "items\n", CART_TITLE);
  const cartCommit = repository.hashOf("HEAD");
  repository.commitFile("cart.txt", "cart items\n", `fixup! ${CART_TITLE}`).writeFile("cart.txt", "the cart items\n");

  // when
  const output = repository.findFixupTargets();

  // then
  assert.match(output, new RegExp(`--fixup=${cartCommit} `));
});

test("should ask for a new commit when only published lines change", (context) => {
  // given
  const repository = new ShopRepository(context).commitFile("cart.txt", "items\n", CART_TITLE).writeFile("README.md", "The new shop.\n");

  // when
  const output = repository.findFixupTargets();

  // then
  assert.match(output, /NEW COMMIT[^\n]*\n {2}README\.md/);
  assert.doesNotMatch(output, /FIXUP/);
});

test("should leave the choice to a person when the changed lines belong to 2 commits", (context) => {
  // given
  const repository = new ShopRepository(context)
    .commitFile("stock.txt", "items\n", CART_TITLE)
    .commitFile("stock.txt", "items\nlines\n", ORDER_TITLE)
    .writeFile("stock.txt", "cart items\norder lines\n");

  // when
  const output = repository.findFixupTargets();

  // then
  assert.match(output, /BY HAND[^\n]*\n {2}stock\.txt: 1 line\(s\) .*; 1 line\(s\) /);
});

test("should list a file that git does not track as a new file", (context) => {
  // given
  const repository = new ShopRepository(context).writeFile("coupon.txt", "percent\n");

  // when
  const output = repository.findFixupTargets();

  // then
  assert.match(output, /NEW FILE[^\n]*\n {2}coupon\.txt/);
});

test("should name the commit of the line above when a line is only added", (context) => {
  // given
  const repository = new ShopRepository(context).commitFile("cart.txt", "items\n", CART_TITLE);
  const cartCommit = repository.hashOf("HEAD");
  repository.writeFile("cart.txt", "items\ntotal\n");

  // when
  const output = repository.findFixupTargets();

  // then
  assert.match(output, new RegExp(`--fixup=${cartCommit} `));
});

test("should say that nothing waits when the working tree is clean", (context) => {
  // given
  const repository = new ShopRepository(context);

  // when
  const output = repository.findFixupTargets();

  // then
  assert.equal(output, "nothing to commit\n");
});
