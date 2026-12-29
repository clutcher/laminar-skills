import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const SCRIPTS = fileURLToPath(new URL("../scripts/", import.meta.url));

const FAKE_CLAUDE = fileURLToPath(new URL("fixtures/fakeClaude.mjs", import.meta.url));

const scratch = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "headless-code-cases-")));

const version = path.join(scratch, "version");

const claude = path.join(scratch, "claude");

const createChange = (filePath, lines) => [
  `diff --git a/${filePath} b/${filePath}`,
  "new file mode 100644",
  "index 0000000..1111111",
  "--- /dev/null",
  `+++ b/${filePath}`,
  `@@ -0,0 +1,${lines.length} @@`,
  ...lines.map(line => `+${line}`),
  "",
].join("\n");

const createClassLines = (className, firstMethod, secondMethod) => [
  `public class ${className} {`,
  "",
  "    private int bales;",
  "",
  `    public int ${firstMethod}(int added) {`,
  "        bales = bales + added;",
  "        return bales;",
  "    }",
  "",
  `    public int ${secondMethod}(int removed) {`,
  "        bales = bales - removed;",
  "        return bales;",
  "    }",
  "}",
];

const createExpectation = (caseName, className, method) => [
  `# ${caseName}`, "", "## Simplicity", "", "### Production code", "",
  `1. Method \`${className}#${method}\``, "   - Prediction Failure", "",
  "## Must not appear", "",
  `Class \`${className}\`, Prediction Failure, because the name says what the class holds`, "",
].join("\n");

function writeCodeCase(caseName, className, methods) {
  const caseFolder = path.join(scratch, "cases", caseName);
  fs.mkdirSync(caseFolder, { recursive: true });
  fs.writeFileSync(path.join(caseFolder, "change.diff"), createChange(`src/main/java/com/farm/${className}.java`, createClassLines(className, ...methods)));
  fs.writeFileSync(path.join(caseFolder, "expected.md"), createExpectation(caseName, className, methods[0]));
  return caseFolder;
}

const runScript = (name, scriptArguments, environment = {}) => spawnSync("node", [path.join(SCRIPTS, name), ...scriptArguments], { encoding: "utf8", env: { ...process.env, ...environment } });

const runTheRound = (runRoot, caseFolders, extraArguments = [], environment = {}) => runScript("run-headless.mjs", [
  "--run-root", runRoot, "--version", version, ...caseFolders.flatMap(caseFolder => ["--case", caseFolder]), "--session-dollars", "1", "--round-dollars", "5", "--claude", claude, ...extraArguments,
], environment);

const readJson = (...names) => JSON.parse(fs.readFileSync(path.join(...names), "utf8"));

function listSourcesOfTheAskedAbstractions(runFolder) {
  const sourceByIdMap = new Map(readJson(runFolder, "abstractions.json").abstractions.map(({ id, namePlace }) => [id, namePlace.source]));
  return [...new Set(readJson(runFolder, "results.json").checkResults.filter(({ state }) => state !== "not asked").map(({ target }) => sourceByIdMap.get(target.ids[0])))];
}

const countSessions = callsFile => (fs.existsSync(callsFile) ? fs.readFileSync(callsFile, "utf8").trim().split("\n").length : 0);

let caseFolders;

before(() => {
  execFileSync("node", [path.join(SCRIPTS, "freeze-version.mjs"), "--into", version, "--tree"]);
  fs.writeFileSync(claude, `#!/bin/sh\nexec node "${FAKE_CLAUDE}" "$@"\n`, { mode: 0o755 });
  caseFolders = [writeCodeCase("hay-barn", "HayBarn", ["readBales", "removeBales"]), writeCodeCase("straw-loft", "StrawLoft", ["countStraw", "takeStraw"])];
});

after(() => fs.rmSync(scratch, { recursive: true, force: true }));

test("should ask 2 code cases in 1 session and keep the answers of each run apart", () => {
  // given
  const runRoot = path.join(scratch, "shared");
  const calls = path.join(scratch, "calls.jsonl");

  // when
  const round = runTheRound(runRoot, caseFolders, [], { FAKE_CLAUDE_CALLS: calls });
  const sums = runScript("sum-repeats.mjs", ["--run-root", runRoot, "--code-lines", "--show-confirming"]);

  // then
  assert.equal(round.status, 0, round.stdout + round.stderr);
  assert.match(round.stdout, /code cases: 2 run\(s\) prepared.* in 1 shared session\(s\)/);
  assert.match(round.stdout, /sum: 1 session\(s\), \$0\.10; 2 of 2 run\(s\) finished/);
  assert.equal(countSessions(calls), 1);
  assert.deepEqual(["run-001", "run-002"].map(run => listSourcesOfTheAskedAbstractions(path.join(runRoot, run, "run"))), [["src/main/java/com/farm/HayBarn.java"], ["src/main/java/com/farm/StrawLoft.java"]]);
  assert.equal(sums.status, 0, sums.stderr);
  assert.match(sums.stdout, /hay-barn: expected Prediction Failure, Method `HayBarn#readBales`/);
  assert.match(sums.stdout, /straw-loft: forbidden Prediction Failure, Class `StrawLoft`/);
});

test("should start no session for a second call on a finished round", () => {
  // given
  const runRoot = path.join(scratch, "resumed");
  const calls = path.join(scratch, "resumed.jsonl");
  runTheRound(runRoot, caseFolders, [], { FAKE_CLAUDE_CALLS: calls });

  // when
  const second = runTheRound(runRoot, caseFolders, [], { FAKE_CLAUDE_CALLS: calls });

  // then
  assert.equal(second.status, 0, second.stdout + second.stderr);
  assert.equal(countSessions(calls), 1);
});

test("should ask only about the abstractions that the case lines name", () => {
  // given
  const readAskedNames = runRoot => {
    const nameByIdMap = new Map(readJson(runRoot, "run-001", "run", "abstractions.json").abstractions.map(({ id, name }) => [id, name]));
    return [...new Set(readJson(runRoot, "run-001", "run", "plan.json").pairs.map(({ target }) => nameByIdMap.get(target.ids[0])))].sort();
  };
  const namedRoot = path.join(scratch, "named");
  const wholeRoot = path.join(scratch, "whole");

  // when
  runTheRound(namedRoot, [caseFolders[0]], ["--prepare-only"]);
  runTheRound(wholeRoot, [caseFolders[0]], ["--prepare-only", "--whole-cases"]);

  // then
  assert.deepEqual(readAskedNames(namedRoot), ["HayBarn", "readBales"]);
  assert.ok(readAskedNames(wholeRoot).includes("removeBales"));
});

test("should start no session when only the plan is asked", () => {
  // given
  const calls = path.join(scratch, "prepared.jsonl");

  // when
  const prepared = runTheRound(path.join(scratch, "prepared"), caseFolders, ["--prepare-only"], { FAKE_CLAUDE_CALLS: calls });

  // then
  assert.equal(prepared.status, 0, prepared.stdout + prepared.stderr);
  assert.equal(countSessions(calls), 0);
});

const readLines = file => fs.readFileSync(file, "utf8").trim().split("\n");

test("should ask no call again when a second start follows a session that died after its workflow", () => {
  // given
  const runRoot = path.join(scratch, "died");
  const asked = path.join(scratch, "died-asked.txt");
  const dying = runTheRound(runRoot, caseFolders, ["--round-dollars", "1"], { FAKE_CLAUDE_ASKED: asked, FAKE_DIES_AFTER_THE_WORKFLOW: "1" });

  // when
  const second = runTheRound(runRoot, caseFolders, [], { FAKE_CLAUDE_ASKED: asked });

  // then
  assert.notEqual(dying.status, 0);
  assert.equal(second.status, 0, second.stdout + second.stderr);
  assert.match(second.stdout, /saved \d+ answer\(s\) of a workflow that an earlier session did not return/);
  assert.match(second.stdout, /2 of 2 run\(s\) finished/);
  assert.deepEqual(readLines(asked), [...new Set(readLines(asked))]);
});

test("should prepare a code case again and keep the cause when an earlier preparation failed", () => {
  // given
  const caseFolder = writeCodeCase("seed-store", "SeedStore", ["readSeeds", "takeSeeds"]);
  const brokenBase = path.join(caseFolder, "base.diff");
  fs.writeFileSync(brokenBase, "no patch\n");
  const runRoot = path.join(scratch, "failed-preparation");
  const first = runTheRound(runRoot, [caseFolder], ["--prepare-only"]);
  fs.rmSync(brokenBase);

  // when
  const second = runTheRound(runRoot, [caseFolder], ["--prepare-only"]);

  // then
  assert.match(first.stdout, /run-001.*failed: .*its folder stands at .*run-001\.failed-1/s);
  assert.equal(second.status, 0, second.stdout + second.stderr);
  assert.ok(fs.existsSync(path.join(runRoot, "run-001.failed-1", "preparation-failed.txt")));
  assert.ok(fs.existsSync(path.join(runRoot, "run-001", "run", "plan.json")));
});
