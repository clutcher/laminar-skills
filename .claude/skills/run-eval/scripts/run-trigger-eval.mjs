#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { findGitTreeAround } from "./headless/GitTreePlaces.mjs";
import { prepareShopRepository } from "./headless/ShopRepository.mjs";
import { TriggerSession, Verdict } from "./headless/TriggerSession.mjs";
import { SpendingGuard } from "./headless/WorkflowSession.mjs";

const USAGE = [
  "usage: run-trigger-eval.mjs --plugin-dir <plugin folder> --out <folder outside every git tree> [--repeats <n>] [--cases <number,...>] [--model <name>] [--session-dollars <$>] [--round-dollars <$>] [--claude <command>] [--estimate-only]",
  "starts 1 paid session for each request of trigger-cases.json and reads which skill of the plugin starts",
  "--cases runs only the cases with these numbers, such as the failed ones; --estimate-only prints the price and starts no session",
  "a second call on the same folder keeps each finished session and starts only the others",
].join("\n");

const CASES_FILE = fileURLToPath(new URL("../../../../plugins/laminar/evals/abstraction-review/trigger-cases.json", import.meta.url));

const ESTIMATED_DOLLARS_PER_SESSION = 0.068;

const SUMMARY_FILE = "summary.json";

const OPTIONS = {
  "plugin-dir": { type: "string" },
  out: { type: "string" },
  repeats: { type: "string", default: "1" },
  cases: { type: "string" },
  model: { type: "string", default: "claude-sonnet-5-6" },
  "session-dollars": { type: "string", default: "0.30" },
  "round-dollars": { type: "string", default: "8" },
  claude: { type: "string", default: "claude" },
  "estimate-only": { type: "boolean", default: false },
};

class UsageError extends Error {}

function readOptions() {
  const { values } = parseArgs({ options: OPTIONS });
  if (values["estimate-only"]) return values;
  if (values["plugin-dir"] === undefined || values.out === undefined) throw new UsageError(USAGE);
  fs.mkdirSync(values.out, { recursive: true });
  const gitTree = findGitTreeAround(path.resolve(values.out));
  if (gitTree !== undefined) throw new UsageError(`${values.out} lies inside the git tree ${gitTree}, so the sessions would read its files; give a folder outside every git tree`);
  return values;
}

function readCases() {
  return JSON.parse(fs.readFileSync(CASES_FILE, "utf8")).map((triggerCase, index) => ({ ...triggerCase, number: index + 1 }));
}

function chooseCases(cases, givenNumbers) {
  if (givenNumbers === undefined) return cases;
  const chosenNumbers = givenNumbers.split(",").map(Number);
  const unknownNumbers = chosenNumbers.filter(number => !cases.some(triggerCase => triggerCase.number === number));
  if (unknownNumbers.length > 0) throw new UsageError(`${CASES_FILE} holds no case ${unknownNumbers.join(", ")}`);
  return cases.filter(({ number }) => chosenNumbers.includes(number));
}

function printEstimate(sessionCount) {
  console.log(`ESTIMATE  ${sessionCount} sessions, about $${(sessionCount * ESTIMATED_DOLLARS_PER_SESSION).toFixed(2)}`);
}

async function runSessions(options, cases, files) {
  const out = path.resolve(options.out);
  const startFolder = prepareShopRepository(out, files);
  const sessionDollars = Number(options["session-dollars"]);
  const guard = new SpendingGuard({ sessionDollars, roundDollars: Number(options["round-dollars"]), spentDollars: 0 });
  const session = { claude: options.claude, model: options.model, pluginFolder: path.resolve(options["plugin-dir"]), sessionDollars, startFolder, guard };
  const rows = [];
  for (let repeat = 1; repeat <= Number(options.repeats); repeat++) {
    for (const triggerCase of cases) {
      const triggerSession = new TriggerSession({ ...session, triggerCase, logFile: path.join(out, `session-${repeat}-${triggerCase.number}.jsonl`) });
      await triggerSession.finish();
      rows.push({ repeat, case: triggerCase.number, expected: triggerCase.skill, ...triggerSession.readResult(), request: triggerCase.request });
      fs.writeFileSync(path.join(out, SUMMARY_FILE), JSON.stringify({ model: options.model, spentDollars: guard.spentDollars, rows }, null, 1));
    }
  }
  return { rows, spentDollars: guard.spentDollars };
}

function printResult({ rows, spentDollars }) {
  const failedRows = rows.filter(({ verdict }) => verdict !== Verdict.PASSED);
  for (const row of failedRows) console.log(`${row.verdict}: run ${row.repeat}, case ${row.case}, expected ${row.expected ?? "no skill"}, started ${row.started ?? "no skill"}: ${row.request}`);
  for (const row of rows.filter(({ startedLater }) => startedLater.length > 0)) console.log(`note: run ${row.repeat}, case ${row.case}, started later [${row.startedLater.join(", ")}]`);
  console.log(`${rows.length - failedRows.length} of ${rows.length} sessions passed, $${spentDollars.toFixed(2)}: ${failedRows.length === 0 ? "PASSED" : "FAILED"}`);
  process.exitCode = failedRows.length === 0 ? 0 : 1;
}

try {
  const options = readOptions();
  const allCases = readCases();
  const cases = chooseCases(allCases, options.cases);
  printEstimate(cases.length * Number(options.repeats));
  if (!options["estimate-only"]) printResult(await runSessions(options, cases, allCases.flatMap(({ files = [] }) => files)));
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
