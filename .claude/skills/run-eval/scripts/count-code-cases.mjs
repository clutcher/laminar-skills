#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { addMeantIdsOfTheCode, listCheckIdsOfTheLine, listCodeCases, listLinesOfTheCodeCase, readHalfOfTheCase } from "../../../../plugins/laminar/evals/code-case-lines.mjs";
import { CasePart } from "../../../../plugins/laminar/evals/grade-document.mjs";
import { ABSTRACTIONS_FILE } from "../../../../plugins/laminar/skills/review/scripts/abstractions/Abstraction.mjs";
import { PlannedRun } from "../../../../plugins/laminar/skills/review/scripts/cli/PlannedRun.mjs";
import { readRunPlan, RUN_PLAN_FILE } from "../../../../plugins/laminar/skills/review/scripts/cli/RunPlan.mjs";
import { readJsonOfTheFile, readTheRound, RoundStop } from "./headless/Round.mjs";

const USAGE = [
  "usage: count-code-cases.mjs [--run-root <run root of run-headless.mjs>]...",
  "counts the case lines of the code review on the failures that the review of any abstraction checks, by half, failure, scale and expectation; it prints counts, and the name of each case with no line to ask",
  "with a run root that run-headless.mjs --prepare-only made, it also counts the lines whose abstraction a check asks about, and the longest message of the first stage",
].join("\n");

const CODE_CASES_FOLDER = fileURLToPath(new URL("../../../../plugins/laminar/evals/review", import.meta.url));

const HALF_BY_PART_MAP = Object.freeze({ [CasePart.REST]: "tuning", [CasePart.HELD_OUT]: "confirming" });

const EXIT_CODE_OF_A_STOP = 1;

function readSetOfTheLine({ leftOutReason, isOpen, doubt }) {
  if (leftOutReason !== undefined) return "left out";
  if (isOpen) return "open";
  return doubt === undefined ? "sure" : "not sure";
}

const listCaseFolders = () => fs.readdirSync(CODE_CASES_FOLDER).map(caseName => path.join(CODE_CASES_FOLDER, caseName)).filter(folder => fs.existsSync(path.join(folder, "expected.md")));

async function listAskedLines(runFolder, caseFolder) {
  const plan = readRunPlan(runFolder);
  const abstractionsFile = readJsonOfTheFile(path.join(runFolder, ABSTRACTIONS_FILE));
  const isAsked = caseLine => {
    const [meantIds] = addMeantIdsOfTheCode(caseLine, abstractionsFile).meantIdsOfEachName;
    return plan.pairs.some(({ checkId, target }) => listCheckIdsOfTheLine(caseLine).includes(checkId) && target.ids.some(id => meantIds.includes(id)));
  };
  const plannedRun = await PlannedRun.readFromTheChoices(runFolder, plan);
  return { askedLabels: listLinesOfTheCodeCase(caseFolder).filter(isAsked).map(({ label }) => label), messageLengths: plannedRun.createCalls(1).map(({ message }) => message.length) };
}

async function readPreparedRuns(runRoots) {
  const runs = runRoots.flatMap(runRoot => readTheRound(runRoot).runs.filter(run => run.isACodeCase && run.repeat === 1).map(run => ({ caseFolder: run.caseFolder, runFolder: path.join(runRoot, run.folder, "run") })));
  const prepared = runs.filter(({ runFolder }) => fs.existsSync(path.join(runFolder, RUN_PLAN_FILE)));
  return Promise.all(prepared.map(({ runFolder, caseFolder }) => listAskedLines(runFolder, caseFolder)));
}

function formatTheCounts(caseLines, askedLabels) {
  const groups = Map.groupBy(caseLines, caseLine => [HALF_BY_PART_MAP[caseLine.part], caseLine.failure, caseLine.abstractions[0].kind, caseLine.expectation].join(" | "));
  const rows = [...groups].sort(([left], [right]) => (left < right ? -1 : 1)).map(([key, lines]) => {
    const counts = ["sure", "not sure", "open", "left out"].map(set => lines.filter(line => readSetOfTheLine(line) === set).length);
    const asked = lines.filter(line => ["sure", "not sure"].includes(readSetOfTheLine(line)) && askedLabels.has(line.label)).length;
    return `| ${key} | ${lines.length} | ${counts.join(" | ")} | ${asked} |`;
  });
  return ["| Half | Failure | Scale | Expectation | Lines | Sure | Not sure | Open | Left out | Asked |", "|---|---|---|---|---|---|---|---|---|---|", ...rows];
}

const { values } = parseArgs({ options: { "run-root": { type: "string", multiple: true, default: [] }, help: { type: "boolean" } } });
if (values.help) {
  console.log(USAGE);
  process.exit(0);
}

try {
  const caseLines = listCaseFolders().flatMap(listLinesOfTheCodeCase);
  const preparedRuns = await readPreparedRuns(values["run-root"].map(runRoot => path.resolve(runRoot)));
  for (const line of formatTheCounts(caseLines, new Set(preparedRuns.flatMap(({ askedLabels }) => askedLabels)))) console.log(line);

  const foldersWithALineToAsk = listCodeCases(CODE_CASES_FOLDER);
  const casesWithALine = foldersWithALineToAsk.map(folder => HALF_BY_PART_MAP[readHalfOfTheCase(path.basename(folder))]);
  console.log(`cases with a line to ask: ${casesWithALine.filter(half => half === "tuning").length} tuning, ${casesWithALine.filter(half => half === "confirming").length} confirming`);
  const casesNotChecked = listCaseFolders().filter(folder => listLinesOfTheCodeCase(folder).length > 0 && !foldersWithALineToAsk.includes(folder));
  for (const caseFolder of casesNotChecked) console.log(`not checked, so neither passed nor failed: ${path.basename(caseFolder)}`);
  if (preparedRuns.length > 0) console.log(`the longest message of the first stage holds ${Math.max(...preparedRuns.flatMap(({ messageLengths }) => messageLengths))} characters`);
} catch (error) {
  if (!(error instanceof RoundStop)) throw error;
  console.error(error.message);
  process.exitCode = EXIT_CODE_OF_A_STOP;
}
