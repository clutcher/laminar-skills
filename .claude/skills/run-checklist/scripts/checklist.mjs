#!/usr/bin/env node
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { findRepositoryRoot, readMaintainerSettings } from "./settings/MaintainerSettings.mjs";
import { readShippedChanges } from "./files/ShippedFiles.mjs";
import { skippedChecksOf, stampRefusalOf } from "./report/ChecklistStampDecision.mjs";
import { writeCleanCheckStamp } from "./report/CleanCheckStamp.mjs";

const EXIT_CLEAN = 0;
const EXIT_NOT_CLEAN = 1;
const SKILLS_FOLDER = ".claude/skills";
const TESTS_FOLDER_NAME = "tests";
const RULES_CHECK_SCRIPT = ".claude/skills/run-checklist/scripts/check.mjs";
const FAKE_RUN_SCRIPT = ".claude/skills/run-checklist/scripts/fake-run/workflow-fake-run.mjs";
const TEST_FILE_SUFFIX = ".test.mjs";
const NODE_MODULES_FOLDER_NAME = "node_modules";
const FIXTURES_FOLDER_NAME = "fixtures";
const PYTHON_EXECUTABLE = "python3";
const DECISIONS_SCRIPT = ".claude/skills/run-checklist/scripts/decisions/decisions.py";
const SKIPPED_TEST_LINE = /^\s*﹣ .* \([\d.]+ms\) # (.+)$/gm;
const repositoryRoot = findRepositoryRoot(path.dirname(fileURLToPath(import.meta.url)));

const CHECKLIST_COMMANDS = [
  {
    shownCommand: `node ${RULES_CHECK_SCRIPT} --all`,
    argumentsOf: () => [RULES_CHECK_SCRIPT, "--all"],
    readVerdict: readRulesCheckVerdict,
  },
  {
    shownCommand: `node ${FAKE_RUN_SCRIPT}`,
    argumentsOf: () => [FAKE_RUN_SCRIPT],
    readVerdict: readFakeRunVerdict,
  },
  {
    shownCommand: `node --test ${SKILLS_FOLDER}/*/${TESTS_FOLDER_NAME}/**/*${TEST_FILE_SUFFIX}`,
    argumentsOf: () => ["--test", "--test-reporter=spec", ...getSkillTestFiles()],
    readVerdict: readTestsVerdict,
  },
  {
    shownCommand: `${PYTHON_EXECUTABLE} ${DECISIONS_SCRIPT} check`,
    executable: PYTHON_EXECUTABLE,
    argumentsOf: () => [DECISIONS_SCRIPT, "check"],
    readVerdict: readDecisionsVerdict,
  },
];

const config = readMaintainerSettings({ repositoryRoot });
const shippedChangesBeforeTheRun = readShippedChanges(repositoryRoot, config.shipped, config.checklist.gatedPaths);
const commandResults = [];

for (const command of CHECKLIST_COMMANDS) {
  commandResults.push(await runChecklistCommand(command));
}

const shippedChangesAfterTheRun = readShippedChanges(repositoryRoot, config.shipped, config.checklist.gatedPaths);
const stampLine = writeStampWhenClean(commandResults, shippedChangesBeforeTheRun, shippedChangesAfterTheRun);

printSummary(commandResults, stampLine.text);
process.exitCode = stampLine.written ? EXIT_CLEAN : EXIT_NOT_CLEAN;

function runChecklistCommand(command) {
  process.stdout.write(`\n>>> ${command.shownCommand}\n`);
  const startedAt = Date.now();
  const outputChunks = [];

  return new Promise((resolve) => {
    const child = spawn(command.executable ?? process.execPath, command.argumentsOf(), { cwd: repositoryRoot, stdio: ["ignore", "pipe", "pipe"] });

    child.stdout.on("data", (chunk) => {
      process.stdout.write(chunk);
      outputChunks.push(chunk);
    });
    child.stderr.on("data", (chunk) => {
      process.stderr.write(chunk);
      outputChunks.push(chunk);
    });
    child.on("close", (exitCode) => {
      const output = Buffer.concat(outputChunks).toString("utf8");
      const seconds = (Date.now() - startedAt) / 1000;

      resolve({ shownCommand: command.shownCommand, seconds, verdict: command.readVerdict({ exitCode, output }), skippedChecks: skippedChecksOf(output) });
    });
  });
}

function readRulesCheckVerdict({ exitCode, output }) {
  const totalLine = output.match(/^TOTAL\s+(\d+) defects/m);

  if (!totalLine) {
    return { clean: false, summary: `no TOTAL line, exit ${exitCode}` };
  }

  const defectCount = Number(totalLine[1]);

  return { clean: exitCode === EXIT_CLEAN && defectCount === 0, summary: `${defectCount} defect(s)` };
}

function readFakeRunVerdict({ exitCode, output }) {
  const passCount = output.match(/^PASS\b/gm)?.length ?? 0;
  const failCount = output.match(/^FAIL\b/gm)?.length ?? 0;

  return { clean: exitCode === EXIT_CLEAN && failCount === 0 && passCount > 0, summary: `${passCount} PASS, ${failCount} FAIL, exit ${exitCode}` };
}

function readTestsVerdict({ exitCode, output }) {
  const passLine = output.match(/^ℹ pass (\d+)$/m);
  const failLine = output.match(/^ℹ fail (\d+)$/m);

  if (!passLine || !failLine) {
    return { clean: false, summary: `no pass and fail lines, exit ${exitCode}` };
  }

  const skipLine = output.match(/^ℹ skipped (\d+)$/m);
  const skipNote = skipLine && Number(skipLine[1]) > 0 ? `, skipped ${skipLine[1]} (${getSkipReasons(output).join("; ")})` : "";

  return { clean: exitCode === EXIT_CLEAN && Number(failLine[1]) === 0, summary: `pass ${passLine[1]}, fail ${failLine[1]}${skipNote}` };
}

function readDecisionsVerdict({ exitCode, output }) {
  const totalLine = output.match(/^TOTAL\s+(\d+) defects/m);

  if (!totalLine) {
    return { clean: exitCode === EXIT_CLEAN && /^SKIPPED\b/m.test(output), summary: `no TOTAL line, exit ${exitCode}` };
  }

  const defectCount = Number(totalLine[1]);

  return { clean: exitCode === EXIT_CLEAN && defectCount === 0, summary: `${defectCount} defect(s)` };
}

function getSkipReasons(output) {
  const reasonCounts = new Map();

  for (const skipLine of output.matchAll(SKIPPED_TEST_LINE)) {
    reasonCounts.set(skipLine[1], (reasonCounts.get(skipLine[1]) ?? 0) + 1);
  }

  return [...reasonCounts].map(([reason, count]) => `${count} x ${reason}`);
}

function getSkillTestFiles() {
  const skillsFolder = path.join(repositoryRoot, SKILLS_FOLDER);

  return fs.readdirSync(skillsFolder)
    .flatMap((skillName) => getTestFilesUnder(path.join(skillsFolder, skillName, TESTS_FOLDER_NAME)))
    .map((testFile) => path.relative(repositoryRoot, testFile))
    .sort();
}

function getTestFilesUnder(folder) {
  if (!fs.existsSync(folder)) {
    return [];
  }

  return fs.readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(folder, entry.name);

    if (entry.isDirectory()) {
      return entry.name === NODE_MODULES_FOLDER_NAME || entry.name === FIXTURES_FOLDER_NAME ? [] : getTestFilesUnder(entryPath);
    }

    return entry.name.endsWith(TEST_FILE_SUFFIX) ? [entryPath] : [];
  });
}

function writeStampWhenClean(commandResults, shippedChangesBeforeTheRun, shippedChangesAfterTheRun) {
  const refusal = stampRefusalOf({
    commandResults,
    fingerprintBeforeTheRun: shippedChangesBeforeTheRun.fingerprint,
    fingerprintAfterTheRun: shippedChangesAfterTheRun.fingerprint,
  });

  if (refusal) {
    return { written: false, text: refusal };
  }

  const skippedChecks = commandResults.flatMap((result) => result.skippedChecks);
  writeCleanCheckStamp(path.join(repositoryRoot, config.checklist.stampFile), shippedChangesAfterTheRun, skippedChecks);

  return { written: true, text: `STAMP written to ${config.checklist.stampFile} for ${shippedChangesAfterTheRun.changedPaths.length} changed shipped file(s)${bookSkipNoteOf(skippedChecks)}` };
}

function printSummary(commandResults, stampText) {
  const resultLines = commandResults.map((result) => `${result.verdict.clean ? "CLEAN    " : "NOT CLEAN"}  ${result.shownCommand}: ${result.verdict.summary}${skippedNoteOf(result.skippedChecks)} (${result.seconds.toFixed(1)} s)`);

  process.stdout.write(`\n>>> Summary\n${[...resultLines, stampText].join("\n")}\n`);
}

function skippedNoteOf(skippedChecks) {
  return skippedChecks.length > 0 ? `, SKIPPED ${namesOf(skippedChecks)}` : "";
}

function bookSkipNoteOf(skippedChecks) {
  return skippedChecks.length > 0 ? `, with SKIPPED ${namesOf(skippedChecks)} because the book was not found, so the commit gate refuses a change of a book quote` : "";
}

function namesOf(skippedChecks) {
  return skippedChecks.map((skippedCheck) => skippedCheck.check).join(", ");
}
