import { test, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPT = fileURLToPath(new URL("../scripts/freeze-version.mjs", import.meta.url));
const HELD_OUT = "plugins/laminar/evals/abstraction-review/a-case/held-out.md";
const JUDGE_HELD_OUT = "plugins/laminar/evals/abstraction-review/judges/PF1-held-out.md";

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "freeze-version-"));
const repository = path.join(scratch, "repository");

const git = (...gitArguments) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...gitArguments], { cwd: repository, encoding: "utf8" });

const writeFile = (file, text) => {
  fs.mkdirSync(path.dirname(path.join(repository, file)), { recursive: true });
  fs.writeFileSync(path.join(repository, file), text);
};

fs.mkdirSync(repository);
git("init", "--quiet");
writeFile("plugins/laminar/skills/a.md", "committed\n");
writeFile("plugins/laminar/evals/abstraction-review/a-case/document.md", "document\n");
writeFile(HELD_OUT, "held\n");
writeFile(JUDGE_HELD_OUT, "held\n");
git("add", "plugins");
git("commit", "--quiet", "-m", "test: fixture");
writeFile("plugins/laminar/skills/a.md", "changed\n");

after(() => fs.rmSync(scratch, { recursive: true, force: true }));

const freeze = (into, ...extraArguments) => spawnSync("node", [SCRIPT, "--repository", repository, "--into", into, ...extraArguments], { encoding: "utf8" });

const readCopy = (into, file) => (fs.existsSync(path.join(into, file)) ? fs.readFileSync(path.join(into, file), "utf8") : undefined);

const readVersion = into => JSON.parse(fs.readFileSync(path.join(into, "version.json"), "utf8"));

test("should copy the commit without the evals and write its commit and hash", () => {
  // given
  const into = path.join(scratch, "of-commit");

  // when
  const result = freeze(into, "--commit", "HEAD");

  // then
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readCopy(into, "plugins/laminar/skills/a.md"), "committed\n");
  assert.equal(readCopy(into, HELD_OUT), undefined);
  assert.equal(readCopy(into, "plugins/laminar/evals/abstraction-review/a-case/document.md"), undefined);
  assert.equal(readVersion(into).commit, git("rev-parse", "HEAD").trim());
  assert.match(readVersion(into).hash, /^[0-9a-f]{64}$/);
});

test("should copy the tree and keep the evals without the held-out files", () => {
  // given
  const into = path.join(scratch, "of-tree");

  // when
  freeze(into, "--tree", "--keep-evals");

  // then
  assert.equal(readCopy(into, "plugins/laminar/skills/a.md"), "changed\n");
  assert.equal(readCopy(into, "plugins/laminar/evals/abstraction-review/a-case/document.md"), "document\n");
  assert.equal(readCopy(into, HELD_OUT), undefined);
  assert.equal(readCopy(into, JUDGE_HELD_OUT), undefined);
});

test("should apply a patch to a commit and change the hash", () => {
  // given
  const patch = path.join(scratch, "change.patch");
  fs.writeFileSync(patch, git("diff"));

  // when
  freeze(path.join(scratch, "plain"), "--commit", "HEAD");
  const result = freeze(path.join(scratch, "patched"), "--commit", "HEAD", "--patch", patch);

  // then
  assert.equal(result.status, 0, result.stderr);
  assert.equal(readCopy(path.join(scratch, "patched"), "plugins/laminar/skills/a.md"), "changed\n");
  assert.notEqual(readVersion(path.join(scratch, "patched")).hash, readVersion(path.join(scratch, "plain")).hash);
});

test("should refuse a run root inside a git tree", () => {
  // when
  const result = freeze(path.join(repository, "frozen"), "--tree");

  // then
  assert.equal(result.status, 1);
  assert.match(result.stderr, /inside the git working tree/);
});

test("should keep the held-out files when the run needs them", () => {
  // given
  const into = path.join(scratch, "with-held-out");

  // when
  freeze(into, "--tree", "--keep-held-out");

  // then
  assert.equal(readCopy(into, HELD_OUT), "held\n");
});
