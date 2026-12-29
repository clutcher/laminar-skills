import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { FixtureRepository } from "../../run-checklist/tests/rules/support/FixtureRepository.mjs";

const CHECK_RANGE = path.join(import.meta.dirname, "../scripts/check-range.mjs");
const PROJECT_WORD = "Northwind";
const BANNED_STRING = "copied out of the vendor program";
const MANIFEST = `${JSON.stringify({ name: "laminar", version: "1.0.0", plugins: [{ name: "laminar", version: "1.0.0" }] })}\n`;
const HOME_PATH_LINE = `The cache stands in ${["", "home", "ana", "cache"].join("/")} on the machine.\n`;

function createRepositoryWithAFirstCommit() {
  const repository = new FixtureRepository()
    .writeProjectFolder("shop", { words: [PROJECT_WORD] })
    .writeSettingsIntoTheRepository()
    .writeExcludedFiles(["review-prompt.md"])
    .writeFile("README.md", "A readme.\n")
    .writeFile("plugins/laminar/.claude-plugin/plugin.json", MANIFEST)
    .writeFile("plugins/laminar/plugin.json", MANIFEST)
    .writeFile(".claude-plugin/marketplace.json", MANIFEST);

  return repository;
}

function commitPaths(repository, message, ...paths) {
  const git = (...gitArguments) => execFileSync("git", ["-c", "user.name=Fixture", "-c", "user.email=fixture@example.com", "-c", "commit.gpgsign=false", ...gitArguments], { cwd: repository.repositoryRoot, stdio: "pipe" });
  git("add", "-f", "--", ...paths);
  git("commit", "--quiet", "--no-verify", "-m", message);
}

function runCheckRange(repository) {
  const result = spawnSync(process.execPath, [CHECK_RANGE, "--from", "HEAD~2", "--to", "HEAD", "--root", repository.repositoryRoot], { encoding: "utf8", env: repository.environment });

  return { status: result.status, output: result.stdout, error: result.stderr };
}

function createRepositoryWithAFlawedRange(context) {
  const repository = createRepositoryWithAFirstCommit();
  context.after(() => repository.remove());
  commitPaths(repository, "chore: start the fixture", "README.md", "plugins", ".claude-plugin");
  repository.writeFile("docs/clean.md", "A clean line.\n");
  commitPaths(repository, "docs: add a clean file", "docs/clean.md");
  repository.writeFile("docs/flawed.md", `The ${PROJECT_WORD} orders.\nA ${BANNED_STRING} text.\n${HOME_PATH_LINE}`);
  commitPaths(repository, "docs: add a flawed file", "docs/flawed.md");

  return repository;
}

test("should pass the commit that adds a clean line and fail the commit that adds a project word, a banned string and a home path", (context) => {
  const repository = createRepositoryWithAFlawedRange(context);

  const { status, output } = runCheckRange(repository);

  assert.equal(status, 1);
  assert.match(output, /^#1 \w{8} PASS/m);
  assert.match(output, /^#2 \w{8} DEFECT \(client-word=1, banned-string=1, machine-path=1\)/m);
});

test("should pass a line where a project word sits inside a longer word", (context) => {
  const repository = createRepositoryWithAFirstCommit();
  context.after(() => repository.remove());
  commitPaths(repository, "chore: start the fixture", "README.md", "plugins", ".claude-plugin");
  repository.writeFile("docs/clean.md", "A clean line.\n");
  commitPaths(repository, "docs: add a clean file", "docs/clean.md");
  repository.writeFile("docs/longer.md", `The ${PROJECT_WORD}ern orders and ${PROJECT_WORD}s.\n`);
  commitPaths(repository, "docs: add a longer word", "docs/longer.md");

  const { output } = runCheckRange(repository);

  assert.equal(output.includes("client-word"), false);
  assert.match(output, /^#2 \w{8} PASS/m);
});

test("should print no matched text", (context) => {
  const repository = createRepositoryWithAFlawedRange(context);

  const { output } = runCheckRange(repository);

  assert.equal(output.includes(PROJECT_WORD), false);
  assert.equal(output.includes(BANNED_STRING), false);
});

test("should report a file of the local settings that stands in the range as a private path", (context) => {
  const repository = createRepositoryWithAFirstCommit();
  context.after(() => repository.remove());
  commitPaths(repository, "chore: start the fixture", "README.md", "plugins", ".claude-plugin");
  repository.writeFile("docs/clean.md", "A clean line.\n");
  commitPaths(repository, "docs: add a clean file", "docs/clean.md");
  commitPaths(repository, "chore: track the local settings", ".claude/maintainer-settings.local.json");

  const { output } = runCheckRange(repository);

  assert.match(output, /^ {4}private-path {2}\.claude\/maintainer-settings\.local\.json \(A\)/m);
});

test("should treat a file of the published set under .claude as published", (context) => {
  const repository = createRepositoryWithAFirstCommit();
  context.after(() => repository.remove());
  commitPaths(repository, "chore: start the fixture", "README.md", "plugins", ".claude-plugin");
  repository.writeFile("docs/clean.md", "A clean line.\n");
  commitPaths(repository, "docs: add a clean file", "docs/clean.md");
  repository.writeFile(".claude/skills/hook-scripts/SKILL.md", "A skill.\n");
  commitPaths(repository, "docs: add a skill", ".claude/skills/hook-scripts/SKILL.md");

  const { output } = runCheckRange(repository);

  assert.doesNotMatch(output, /^ {4}private-path/m);
});

test("should report the private design-text-designer and A/B arm agent files and treat another agent file under .claude as published", (context) => {
  const repository = createRepositoryWithAFirstCommit();
  context.after(() => repository.remove());
  commitPaths(repository, "chore: start the fixture", "README.md", "plugins", ".claude-plugin");
  repository.writeFile("docs/clean.md", "A clean line.\n");
  commitPaths(repository, "docs: add a clean file", "docs/clean.md");
  repository.writeFile(".claude/agents/design-text-designer.md", "A private agent.\n");
  repository.writeFile(".claude/agents/ab-arm-judge-b.md", "A private arm.\n");
  repository.writeFile(".claude/agents/reviewer.md", "A shared agent.\n");
  commitPaths(repository, "docs: add 3 agents", ".claude/agents/design-text-designer.md", ".claude/agents/ab-arm-judge-b.md", ".claude/agents/reviewer.md");

  const { output } = runCheckRange(repository);

  assert.match(output, /^ {4}private-path {2}\.claude\/agents\/design-text-designer\.md \(A\)/m);
  assert.match(output, /^ {4}private-path {2}\.claude\/agents\/ab-arm-judge-b\.md \(A\)/m);
  assert.doesNotMatch(output, /private-path {2}\.claude\/agents\/reviewer\.md/);
});

test("should treat the pull request template under .github as published", (context) => {
  const repository = createRepositoryWithAFirstCommit();
  context.after(() => repository.remove());
  commitPaths(repository, "chore: start the fixture", "README.md", "plugins", ".claude-plugin");
  repository.writeFile(".github/pull_request_template.md", "A template line.\n");
  commitPaths(repository, "docs: add the template", ".github/pull_request_template.md");

  const { output } = runCheckRange(repository);

  assert.doesNotMatch(output, /private-path/);
});

function commitAs(repository, email, fileName) {
  repository.writeFile(fileName, "A clean line.\n");
  execFileSync("git", ["-C", repository.repositoryRoot, "add", "-f", "--", fileName], { stdio: "pipe" });
  execFileSync("git", ["-C", repository.repositoryRoot, "-c", "user.name=Other", "-c", `user.email=${email}`, "-c", "commit.gpgsign=false", "commit", "--quiet", "--no-verify", "-m", "docs: add a file"], { stdio: "pipe" });
}

test("should accept the author of another pull request whose email stands in the published history, and report a new real-looking email", (context) => {
  const repository = createRepositoryWithAFirstCommit();
  context.after(() => repository.remove());
  commitPaths(repository, "chore: start the fixture", "README.md", "plugins", ".claude-plugin");
  commitAs(repository, "teammate@example.org", "docs/a.md");
  commitAs(repository, "teammate@company.test", "docs/b.md");

  const fictionalOnly = runCheckRange(repository);

  // built from parts so that this file holds no real-looking address itself
  const newRealEmail = ["someone", "realmail.io"].join("@");
  commitAs(repository, newRealEmail, "docs/c.md");
  const withNewEmail = spawnSync(process.execPath, [CHECK_RANGE, "--from", "HEAD~3", "--to", "HEAD", "--root", repository.repositoryRoot], { encoding: "utf8", env: repository.environment });

  assert.doesNotMatch(fictionalOnly.output, /author-email/);
  assert.match(withNewEmail.stdout, /author-email/);
});

test("should accept GitHub noreply addresses in content and report another address in content", (context) => {
  const repository = createRepositoryWithAFirstCommit();
  context.after(() => repository.remove());
  commitPaths(repository, "chore: start the fixture", "README.md", "plugins", ".claude-plugin");
  repository.writeFile("docs/noreply.md", "Allowed: noreply@github.com and 12345+someone@users.noreply.github.com.\n");
  commitPaths(repository, "docs: add the noreply addresses", "docs/noreply.md");

  const noReplyOnly = runCheckRange(repository);

  // built from parts so that this file holds no real-looking address itself
  repository.writeFile("docs/real.md", `Contact ${["someone", "realmail.io"].join("@")}.\n`);
  commitPaths(repository, "docs: add a real address", "docs/real.md");
  const withRealEmail = runCheckRange(repository);

  assert.doesNotMatch(noReplyOnly.output, /email/);
  assert.match(withRealEmail.output, /DEFECT \(email=1\)/);
});

function createRepositoryWithAnAddedLine(context, line) {
  const repository = createRepositoryWithAFirstCommit();
  context.after(() => repository.remove());
  commitPaths(repository, "chore: start the fixture", "README.md", "plugins", ".claude-plugin");
  repository.writeFile("docs/clean.md", "A clean line.\n");
  commitPaths(repository, "docs: add a clean file", "docs/clean.md");
  repository.writeFile("docs/line.md", `${line}\n`);
  commitPaths(repository, "docs: add a line", "docs/line.md");

  return repository;
}

test("should pass a relative path whose folder name ends a system path name", (context) => {
  const repository = createRepositoryWithAnAddedLine(context, "Write scratch files to .workspace/tmp/x/ only.");

  const { output } = runCheckRange(repository);

  assert.doesNotMatch(output, /machine-path/);
});

test("should report a system temp path that starts after a backtick", (context) => {
  const repository = createRepositoryWithAnAddedLine(context, `Write scratch files to \`${["", "tmp", "x"].join("/")}\` only.`);

  const { output } = runCheckRange(repository);

  assert.match(output, /machine-path/);
});

test("should pass the user name in docs/CODEOWNERS and report it in README.md", (context) => {
  const userName = os.userInfo().username;
  const repository = createRepositoryWithAFirstCommit();
  context.after(() => repository.remove());
  commitPaths(repository, "chore: start the fixture", "README.md", "plugins", ".claude-plugin");
  repository.writeFile("docs/CODEOWNERS", `* @${userName}\n`);
  commitPaths(repository, "docs: add the code owner", "docs/CODEOWNERS");
  repository.writeFile("README.md", `Owned by ${userName}.\n`);
  commitPaths(repository, "docs: name the owner in the readme", "README.md");

  const { output } = runCheckRange(repository);

  assert.match(output, /^#1 \w{8} PASS/m);
  assert.match(output, /^#2 \w{8} DEFECT \(user-name=1\)/m);
});

test("should pass the user name as the domain of a website and report it in the path of another one", (context) => {
  const userName = os.userInfo().username;
  const repository = createRepositoryWithAFirstCommit();
  context.after(() => repository.remove());
  commitPaths(repository, "chore: start the fixture", "README.md", "plugins", ".claude-plugin");
  repository.writeFile("README.md", `The [book](https://${userName}.dev/book/) tells more.\n`);
  commitPaths(repository, "docs: link the book", "README.md");
  repository.writeFile("README.md", `See https://pages.example/${userName}/notes too.\n`);
  commitPaths(repository, "docs: link a page of a person", "README.md");

  const { output } = runCheckRange(repository);

  assert.match(output, /^#1 \w{8} PASS/m);
  assert.match(output, /^#2 \w{8} DEFECT \(user-name=1\)/m);
});

test("should not report the user name inside a longer word and should report it as a whole word", (context) => {
  const userName = os.userInfo().username;
  const repository = createRepositoryWithAFirstCommit();
  context.after(() => repository.remove());
  commitPaths(repository, "chore: start the fixture", "README.md", "plugins", ".claude-plugin");
  repository.writeFile("README.md", `The ${userName}ing and un${userName} words are ordinary text.\n`);
  commitPaths(repository, "docs: write ordinary words", "README.md");
  repository.writeFile("README.md", `Written by ${userName}, a person.\n`);
  commitPaths(repository, "docs: name the login", "README.md");

  const { output } = runCheckRange(repository);

  assert.match(output, /^#1 \w{8} PASS/m);
  assert.match(output, /^#2 \w{8} DEFECT \(user-name=1\)/m);
});
