import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const LIST_REVIEW_SCOPE = path.join(import.meta.dirname, "../scripts/list-review-scope.mjs");
const LEFTOVER_LINE = "Write the rest. TODO\n";
const STATUS_DATE_LINE = "Status on 2026-01-02.\n";

function createRepositoryWithARange(context) {
  const repositoryRoot = fs.mkdtempSync(path.join(os.tmpdir(), "review-scope-test-"));
  context.after(() => fs.rmSync(repositoryRoot, { recursive: true, force: true }));
  const git = (...gitArguments) => execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", "-c", "commit.gpgsign=false", ...gitArguments], { cwd: repositoryRoot, stdio: "pipe" });
  const writeFile = (relativePath, text) => {
    fs.mkdirSync(path.dirname(path.join(repositoryRoot, relativePath)), { recursive: true });
    fs.writeFileSync(path.join(repositoryRoot, relativePath), text);
  };

  git("init", "--quiet");
  writeFile("README.md", "A readme.\n");
  writeFile("docs/old.md", "An old record.\n");
  git("add", "--", "README.md", "docs/old.md");
  git("commit", "--quiet", "--no-verify", "-m", "chore: start the fixture");
  writeFile("README.md", `A readme.\n${LEFTOVER_LINE}`);
  writeFile(".claude/skills/shop/SKILL.md", `# Shop\n\n${STATUS_DATE_LINE}`);
  writeFile(".claude/skills/shop/scripts/list-orders.mjs", "export const orders = [];\n");
  writeFile(".claude/skills/shop/tests/list-orders.test.mjs", "// test\n");
  writeFile(".claude/skills/shop/tests/fixtures/order.md", "Fixture note. TODO\n");
  fs.rmSync(path.join(repositoryRoot, "docs/old.md"));
  git("add", "-A");
  git("commit", "--quiet", "--no-verify", "-m", "feat: add the shop skill");

  return repositoryRoot;
}

function runListReviewScope(repositoryRoot, ...extraArguments) {
  const result = spawnSync(process.execPath, [LIST_REVIEW_SCOPE, "--from", "HEAD~1", "--to", "HEAD", "--root", repositoryRoot, ...extraArguments], { encoding: "utf8" });

  return { status: result.status, output: result.stdout };
}

test("should group the added and changed files by area and kind and leave out a deleted file when a range is listed", (context) => {
  const repositoryRoot = createRepositoryWithARange(context);

  const { status, output } = runListReviewScope(repositoryRoot);

  assert.equal(status, 0);
  assert.match(output, /^## maintainer \/ prose: files=1, added=1, changed=0$/m);
  assert.match(output, /^## maintainer \/ script: files=1, added=1, changed=0$/m);
  assert.match(output, /^## maintainer \/ test: files=1, added=1, changed=0$/m);
  assert.match(output, /^## maintainer \/ fixture: files=1, added=1, changed=0$/m);
  assert.match(output, /^## root \/ prose: files=1, added=0, changed=1$/m);
  assert.doesNotMatch(output, /docs\/old\.md/);
  assert.match(output, /^FILES 5$/m);
});

test("should print the place and class of each swept line and skip the fixtures when the sweep is asked", (context) => {
  const repositoryRoot = createRepositoryWithARange(context);

  const { status, output } = runListReviewScope(repositoryRoot, "--sweep");

  assert.equal(status, 0);
  assert.match(output, /^SWEEP leftover README\.md:2$/m);
  assert.match(output, /^SWEEP date \.claude\/skills\/shop\/SKILL\.md:3$/m);
  assert.doesNotMatch(output, /SWEEP leftover .*fixtures/);
  assert.doesNotMatch(output, /TODO|2026-01-02/);
  assert.match(output, /^SWEEP TOTAL .*leftover=1, .*$/m);
});

test("should print no sweep line when the sweep is not asked", (context) => {
  const repositoryRoot = createRepositoryWithARange(context);

  const { output } = runListReviewScope(repositoryRoot);

  assert.doesNotMatch(output, /^SWEEP/m);
});
