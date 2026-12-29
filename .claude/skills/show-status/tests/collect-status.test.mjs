import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { SHARED_SETTINGS_PATH } from "../../run-checklist/scripts/settings/MaintainerSettings.mjs";
import { FixtureRepository } from "../../run-checklist/tests/rules/support/FixtureRepository.mjs";

const COLLECT_STATUS = path.join(import.meta.dirname, "../scripts/collect-status.mjs");

function createRepository(context) {
  const repository = new FixtureRepository().writeSettingsIntoTheRepository().writeFile("README.md", "The shop.\n");
  context.after(() => repository.remove());
  runGit(repository, "add", "-f", "README.md", SHARED_SETTINGS_PATH);
  commit(repository, "docs: start");
  runGit(repository, "branch", "published");

  return repository;
}

function commit(repository, title) {
  runGit(repository, "-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", "-c", "commit.gpgsign=false", "commit", "--quiet", "--allow-empty", "-m", title);
}

function runGit(repository, ...gitArguments) {
  execFileSync("git", gitArguments, { cwd: repository.repositoryRoot, stdio: "pipe" });
}

function collectStatus(repository) {
  return execFileSync(process.execPath, [COLLECT_STATUS, "--root", repository.repositoryRoot, "--base", "published"], { encoding: "utf8" });
}

test("should count the commits and the fixups after the base", (context) => {
  // given
  const repository = createRepository(context);
  commit(repository, "feat(cart): add the cart");
  commit(repository, "fixup! feat(cart): add the cart");

  // when
  const status = collectStatus(repository);

  // then
  assert.match(status, /published does not hold, so this work is committed and not merged: 2, of them 1 fixup\(s\)/);
});

test("should count the files with no commit by their area", (context) => {
  // given
  const repository = createRepository(context).writeFile("docs/cart/items.md", "Items.\n").writeFile("docs/cart/total.md", "Total.\n");

  // when
  const status = collectStatus(repository);

  // then
  assert.match(status, /Files with no commit: \d+ \(.*2 in docs\/cart/);
});

test("should say that no clean checklist is recorded when the stamp is missing", (context) => {
  // given
  const repository = createRepository(context);

  // when
  const status = collectStatus(repository);

  // then
  assert.match(status, /Checklist \(the checks and tests of this repository\): no clean run is recorded/);
});

test("should name the file that changed since the last clean checklist and say that a push needs a new run", (context) => {
  // given
  const repository = createRepository(context).writeFile(".gitignore", "/.workspace/\n").writeChecklistStamp().writeFile("README.md", "The shop with a cart.\n");

  // when
  const status = collectStatus(repository);

  // then
  assert.match(status, /1 file\(s\) changed since, so it must run again before a push: README\.md/);
});

test("should count the ruling files that wait for the decisions record with their dates", (context) => {
  // given
  const repository = createRepository(context).writeFile(".workspace/rulings-pending/2026-12-09-order-names.md", "A ruling.\n");

  // when
  const status = collectStatus(repository);

  // then
  assert.match(status, /decisions record: 1 in \.workspace\/rulings-pending\/, written on 2026-12-09;/);
});
