import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { missingChecklistRefusalOf } from "../../../hook-scripts/scripts/rules/ChecklistBeforePush.mjs";
import { FixtureRepository } from "../rules/support/FixtureRepository.mjs";

const SCRIPTS_PATH = ".claude/skills/run-checklist/scripts";
const LIVE_SCRIPTS_FOLDER = path.join(import.meta.dirname, "../../scripts");
const COPIED_SCRIPTS = ["checklist.mjs", "files", "report", "settings"];
const CLEAN_RULES_CHECKS = "console.log(\"TOTAL     0 defects, 0 informational, 0 advisory\");\n";
const RULES_CHECKS_THAT_CHANGE_A_FILE = `import fs from "node:fs";\nfs.writeFileSync("README.md", "Changed during the run.\\n");\n${CLEAN_RULES_CHECKS}`;

function createRepositoryWithStandInCommands(context, { rulesChecks = CLEAN_RULES_CHECKS } = {}) {
  const repository = new FixtureRepository();
  context.after(() => repository.remove());
  COPIED_SCRIPTS.forEach((name) => fs.cpSync(path.join(LIVE_SCRIPTS_FOLDER, name), path.join(repository.repositoryRoot, SCRIPTS_PATH, name), { recursive: true }));

  return repository
    .writeSettingsIntoTheRepository()
    .writeFile(".gitignore", "/.workspace/\n")
    .writeFile("README.md", "# Laminar\n")
    .writeFile(`${SCRIPTS_PATH}/check.mjs`, rulesChecks)
    .writeFile(`${SCRIPTS_PATH}/fake-run/workflow-fake-run.mjs`, "console.log(\"PASS  the stand-in\");\n")
    .writeFile(`${SCRIPTS_PATH}/decisions/decisions.py`, "print('TOTAL     0 defects, 0 informational, 0 advisory')\n")
    .writeFile(".claude/skills/run-checklist/tests/stand-in.test.mjs", "import test from \"node:test\";\ntest(\"should pass\", () => {});\n")
    .stage(["."])
    .commit();
}

function runChecklist(repository) {
  const { NODE_TEST_CONTEXT, ...environment } = repository.environment;

  return spawnSync(process.execPath, [path.join(repository.repositoryRoot, SCRIPTS_PATH, "checklist.mjs")], { cwd: repository.repositoryRoot, env: environment, encoding: "utf8" });
}

test("should write a stamp that the push rule accepts for the commit that the clean checklist read", (context) => {
  // given
  const repository = createRepositoryWithStandInCommands(context);
  const refusalBeforeTheRun = missingChecklistRefusalOf(repository.repositoryRoot, "HEAD");

  // when
  const run = runChecklist(repository);

  // then
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /STAMP written to \.workspace\/state\/last-clean-check\.json for the \d+ file\(s\) of this working tree/);
  assert.match(refusalBeforeTheRun, /records no clean run/);
  assert.equal(missingChecklistRefusalOf(repository.repositoryRoot, "HEAD"), null);
});

test("should write no stamp and name the file when a file changed during the run", (context) => {
  // given
  const repository = createRepositoryWithStandInCommands(context, { rulesChecks: RULES_CHECKS_THAT_CHANGE_A_FILE });

  // when
  const run = runChecklist(repository);

  // then
  assert.equal(run.status, 1);
  assert.match(run.stdout, /STAMP not written: README\.md changed during the run/);
  assert.match(missingChecklistRefusalOf(repository.repositoryRoot, "HEAD"), /records no clean run/);
});
