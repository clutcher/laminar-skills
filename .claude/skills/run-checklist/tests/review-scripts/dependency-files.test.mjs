import { createTemporaryFolder } from "./temporary-folders.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const scripts = path.resolve(here, "../../../../../plugins/laminar/skills/review/scripts");

const { isADependencyFile } = await import(path.join(scripts, "code/extract/abstractions/application/generic/dependencies/DependencyFiles.mjs"));
const { readDependencies } = await import(path.join(scripts, "code/extract/abstractions/application/generic/dependencies/RepositoryDependencies.mjs"));
const { CHANGE_MODES } = await import(path.join(scripts, "code/inputs/change/ChangeReader.mjs"));
const { createRuleKey, IoRuleCache } = await import(path.join(scripts, "review/prepare/io/IoRuleCache.mjs"));

const leftovers = [];

test.after(() => {
  for (const folder of leftovers) fs.rmSync(folder, { recursive: true, force: true });
});

const temporaryFolder = prefix => {
  const folder = createTemporaryFolder(prefix);
  leftovers.push(folder);
  return folder;
};

const repositoryWith = files => {
  const repository = temporaryFolder("laminar-dependencies-");
  for (const [given, text] of Object.entries(files)) {
    fs.mkdirSync(path.join(repository, path.dirname(given)), { recursive: true });
    fs.writeFileSync(path.join(repository, given), text);
  }
  execFileSync("git", ["init", "--quiet", "--initial-branch=main"], { cwd: repository });
  execFileSync("git", ["add", "-A"], { cwd: repository });
  return repository;
};

const HARBOUR_FILES = {
  "berths/pom.xml": ["<project>", "  <dependencies>", "    <dependency>", "      <groupId>org.example</groupId>", "      <artifactId>store</artifactId>", "    </dependency>", "  </dependencies>", "</project>"].join("\n"),
  "ferries/build.gradle": ["plugins { id 'java' }", "dependencies {", "    implementation 'org.example:http:1.2'", "    // a note", "}"].join("\n"),
  "web/package.json": JSON.stringify({ name: "web", dependencies: { "remote-fetch": "^2.0.0" }, devDependencies: { "test-kit": "1.0.0" } }),
  "fares/requirements-dev.txt": ["# tools", "remote==2.1", "-r base.txt"].join("\n"),
  "fares/pyproject.toml": ["[project]", "name = \"fares\"", "dependencies = [", "  \"remote>=2\",", "  \"ledger\",", "]", "[tool.other]", "x = 1"].join("\n"),
  "tides/go.mod": ["module example.org/tides", "", "go 1.22", "", "require (", "\tgithub.com/example/querybuilder v1.5.4", ")", "require example.org/single v0.1.0"].join("\n"),
  "crates/Cargo.toml": ["[package]", "name = \"crates\"", "[dependencies]", "serde-like = \"1\"", "[dev-dependencies]", "bench-kit = \"0.3\""].join("\n"),
  "gems/Gemfile": ["source 'https://example.org'", "gem 'remote-client'", "ruby '3.2'"].join("\n"),
  "docks/Docks.csproj": ["<Project>", "  <ItemGroup>", "    <PackageReference Include=\"Example.Store\" Version=\"1.0\" />", "  </ItemGroup>", "</Project>"].join("\n"),
  "web/node_modules/left/package.json": JSON.stringify({ dependencies: { never: "1" } }),
  "berths/src/Berth.java": "class Berth {}",
};

test("should read the dependency lines of each kind of dependency file and leave out a vendored folder and every other file", () => {
  // given
  const repository = repositoryWith(HARBOUR_FILES);

  // when
  const { files } = readDependencies({ mode: CHANGE_MODES.REPOSITORY, repository });

  // then
  assert.deepEqual(files.map(file => `${file.path}: ${file.lines.join(" | ")}`), [
    "berths/pom.xml: org.example:store",
    "crates/Cargo.toml: serde-like = \"1\" | bench-kit = \"0.3\"",
    "docks/Docks.csproj: Example.Store",
    "fares/pyproject.toml: remote>=2 | ledger",
    "fares/requirements-dev.txt: remote==2.1",
    "ferries/build.gradle: implementation 'org.example:http:1.2'",
    "gems/Gemfile: gem 'remote-client'",
    "tides/go.mod: github.com/example/querybuilder v1.5.4 | example.org/single v0.1.0",
    "web/package.json: remote-fetch | test-kit",
  ]);
  assert.ok(files.every(file => /^[0-9a-f]{64}$/.test(file.sha256) && file.lineCount > 0));
  assert.equal(isADependencyFile("web/node_modules/left/package.json"), false);
});

test("should find no dependency file where the review has no tree", () => {
  // given
  const change = { mode: CHANGE_MODES.PATCH, repository: null };

  // when
  const dependencies = readDependencies(change);

  // then
  assert.deepEqual(dependencies, { identity: "", files: [] });
});

test("should keep the rule key while the dependency files stay the same, and change it when 1 of them changes", () => {
  // given
  const repository = repositoryWith(HARBOUR_FILES);
  const before = readDependencies({ mode: CHANGE_MODES.REPOSITORY, repository });
  fs.writeFileSync(path.join(repository, "berths/src/Berth.java"), "class Berth { int size; }");
  const afterACodeChange = readDependencies({ mode: CHANGE_MODES.REPOSITORY, repository });
  fs.writeFileSync(path.join(repository, "tides/go.mod"), "module example.org/tides\n\nrequire example.org/other v0.2.0\n");

  // when
  const afterADependencyChange = readDependencies({ mode: CHANGE_MODES.REPOSITORY, repository });

  // then
  assert.match(createRuleKey(before), /^[0-9a-f]{64}$/);
  assert.equal(createRuleKey(afterACodeChange), createRuleKey(before));
  assert.notEqual(createRuleKey(afterADependencyChange), createRuleKey(before));
  assert.equal(createRuleKey({ identity: "", files: [] }), "");
});

test("should keep the rule key apart for 2 repositories with the same dependency files", () => {
  // given
  const first = readDependencies({ mode: CHANGE_MODES.REPOSITORY, repository: repositoryWith(HARBOUR_FILES) });

  // when
  const second = readDependencies({ mode: CHANGE_MODES.REPOSITORY, repository: repositoryWith(HARBOUR_FILES) });

  // then
  assert.notEqual(createRuleKey(first), createRuleKey(second));
});

test("should give back the usable rules kept under a key, and nothing once they are older than their lifetime", () => {
  // given
  const folder = temporaryFolder("laminar-io-rules-");
  const cache = new IoRuleCache(folder);
  const key = "a".repeat(64);
  cache.write(key, [{ id: "R1", on: "org.example.store.*", callee: ["find*"], answer: "io" }]);
  const kept = cache.read(key);
  const longAgo = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000);
  for (const name of fs.readdirSync(folder)) fs.utimesSync(path.join(folder, name), longAgo, longAgo);

  // when
  const expired = cache.read(key);

  // then
  assert.deepEqual(kept, [{ id: "R1", on: "org.example.store.*", callee: ["find*"], answer: "io" }]);
  assert.equal(expired, null);
  assert.equal(cache.read("b".repeat(64)), null);
});
