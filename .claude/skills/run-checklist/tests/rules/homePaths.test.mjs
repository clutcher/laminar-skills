import test from "node:test";
import assert from "node:assert/strict";
import os from "node:os";
import path from "node:path";
import { FixtureRepository } from "./support/FixtureRepository.mjs";

const NOTE_PATH = ".claude/rules/note.md";
const RUNNER_HOME = path.join(os.tmpdir(), "runner-home-fixture");

function getUnixHomePath(rootName, personName) {
  return ["", rootName, personName, "cache"].join("/");
}

function getWindowsHomePath(personName) {
  return ["C:", "Users", personName, "cache"].join("\\");
}

function createRepositoryWithNote(noteLine) {
  return new FixtureRepository().writeFile(NOTE_PATH, `${noteLine}\n`);
}

test("should report a path under a Linux home folder", (context) => {
  // given
  const repository = createRepositoryWithNote(`The cache stands in ${getUnixHomePath("home", "ana")} here.`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("home-paths");

  // then
  assert.deepEqual(result.places, [`${NOTE_PATH}:1 home-path`]);
  assert.equal(result.exitCode, 1);
});

test("should report a path under a macOS home folder", (context) => {
  // given
  const repository = createRepositoryWithNote(`The cache stands in ${getUnixHomePath("Users", "ana")} here.`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("home-paths");

  // then
  assert.deepEqual(result.places, [`${NOTE_PATH}:1 home-path`]);
});

test("should report a path under a Windows home folder", (context) => {
  // given
  const repository = createRepositoryWithNote(`The cache stands in ${getWindowsHomePath("ana")} here.`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("home-paths");

  // then
  assert.deepEqual(result.places, [`${NOTE_PATH}:1 home-path`]);
});

test("should report the home folder of the person who runs the check", (context) => {
  // given
  const repository = createRepositoryWithNote(`The cache stands in ${RUNNER_HOME}/cache here.`);
  repository.environment.HOME = RUNNER_HOME;
  context.after(() => repository.remove());

  // when
  const result = repository.check("home-paths");

  // then
  assert.deepEqual(result.places, [`${NOTE_PATH}:1 home-path`]);
});

test("should report nothing for a bare tilde path and a path from the repository root", (context) => {
  // given
  const repository = createRepositoryWithNote("The default stands in ~/projects/work and the rule in .claude/rules/note.md.");
  context.after(() => repository.remove());

  // when
  const result = repository.check("home-paths");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should leave out the local settings, the worktrees and the node modules", (context) => {
  // given
  const flawedLine = `The cache stands in ${getUnixHomePath("home", "ana")} here.\n`;
  const repository = new FixtureRepository()
    .writeFile(".claude/settings.local.json", flawedLine)
    .writeFile(".claude/maintainer-settings.local.json", flawedLine)
    .writeFile(".claude/worktrees/track/note.md", flawedLine)
    .writeFile(".claude/node_modules/tool/readme.md", flawedLine);
  context.after(() => repository.remove());

  // when
  const result = repository.check("home-paths");

  // then
  assert.deepEqual(result.places, []);
  assert.equal(result.exitCode, 0);
});

test("should report a home path in a file outside .claude that the scope names", (context) => {
  // given
  const repository = new FixtureRepository().writeFile("docs/records/decisions.md", `The cache stands in ${getUnixHomePath("home", "ana")} here.\n`);
  context.after(() => repository.remove());

  // when
  const result = repository.check("home-paths");

  // then
  assert.deepEqual(result.places, ["docs/records/decisions.md:1 home-path"]);
});

test("should leave out a git-ignored file of a tool folder and report its tracked file", (context) => {
  // given
  const flawedLine = `The cache stands in ${getUnixHomePath("home", "ana")} here.\n`;
  const repository = new FixtureRepository()
    .writeFile(".gitignore", "/_bmad/*\n!/_bmad/custom/\n")
    .writeFile("_bmad/render/agent/note.md", flawedLine)
    .writeFile("_bmad/custom/rules.md", flawedLine);
  context.after(() => repository.remove());

  // when
  const result = repository.check("home-paths");

  // then
  assert.deepEqual(result.places, ["_bmad/custom/rules.md:1 home-path"]);
});

test("should report a home path in the root README and in a file under .github", (context) => {
  // given
  const flawedLine = `The cache stands in ${getUnixHomePath("home", "ana")} here.\n`;
  const repository = new FixtureRepository().writeFile("README.md", flawedLine).writeFile(".github/pull_request_template.md", flawedLine);
  context.after(() => repository.remove());

  // when
  const result = repository.check("home-paths");

  // then
  assert.deepEqual(result.places, [".github/pull_request_template.md:1 home-path", "README.md:1 home-path"]);
});
