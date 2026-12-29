#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { listCodeCases } from "../../../../plugins/laminar/evals/code-case-lines.mjs";
import { CasePart } from "../../../../plugins/laminar/evals/grade-document.mjs";
import { VERSION_FILE } from "./headless/FrozenVersion.mjs";
import { findGitTreeAround, isIgnoredByGit } from "./headless/GitTreePlaces.mjs";
import { CodeCaseRun } from "./headless/CodeCaseRun.mjs";
import { HeadlessRun } from "./headless/HeadlessRun.mjs";
import { RunFailure } from "./headless/ReviewCommands.mjs";
import { isFinished, planTheRound, readDocumentOfTheCase, readDocumentOfTheFile, readJsonOfTheFile, RoundStop, saveTheRound } from "./headless/Round.mjs";
import { sumCostsOfTheRound } from "./headless/SessionLogs.mjs";
import { findNextSharedFolderNumber, groupIntoSessions, SharedSession } from "./headless/SharedSession.mjs";
import { finishAtOnce } from "./headless/SharedStage.mjs";
import { DEFAULT_SESSION_MINUTES, RoundStopReached, SpendingGuard } from "./headless/WorkflowSession.mjs";
import { lockTheRunRoot } from "./headless/RunRootLock.mjs";

const USAGE = [
  "usage: run-headless.mjs --run-root <folder> --version <frozen folder> (--document <file> | --case <case folder> | --code-cases <tuning or confirming>)... --session-dollars <$> --round-dollars <$>",
  "  [--checks <id,...>] [--repeats <n>] [--at-once <n>] [--private] [--model <name>] [--session-minutes <n>] [--claude <command>] [--estimate-only] [--prepare-only] [--whole-cases]",
  "runs each document n times (default 1) through the abstraction review, at most --at-once runs (default 2) side by side, each with at most 1 session at a time",
  "--session-dollars stops 1 session; --round-dollars starts no new session once the cost of all sessions of the run root reaches it",
  "a second call on the same run root skips each finished run and goes on with the others",
  "--private sets umask 077, keeps every output in the run root, saves no session, and allows a run root in a git tree only where git ignores it",
  "the review scripts refuse a run folder inside the git working tree of its source, so give a run root outside every git tree",
  "a case folder gives its document.md, and its abstractions.json where it holds one",
  "a case folder of the code review gives its change.diff; --code-cases gives every such case of 1 half that has a line to ask",
  "the runs of code cases share sessions, and each run keeps its own answers; each asks only about the abstractions that its case lines name, and --whole-cases asks about every changed abstraction",
  "--prepare-only makes the abstractions and the plan of each code case at $0, prints the calls and the planned dollars, and starts no session",
].join("\n");

const CODE_CASES_FOLDER = fileURLToPath(new URL("../../../../plugins/laminar/evals/review", import.meta.url));

const PART_BY_HALF_MAP = new Map([["tuning", CasePart.REST], ["confirming", CasePart.HELD_OUT]]);

const PREPARED_AT_ONCE = 6;

const DEFAULT_AT_ONCE = "2";

const DEFAULT_MODEL = "haiku";

const SESSIONS_PER_RUN = 2;

const PRIVATE_UMASK = 0o077;

const EXIT_CODE_OF_A_STOP = 1;

const EXIT_CODE_OF_A_USAGE_ERROR = 2;

const OPTIONS = {
  "run-root": { type: "string" },
  version: { type: "string" },
  document: { type: "string", multiple: true, default: [] },
  case: { type: "string", multiple: true, default: [] },
  "code-cases": { type: "string", multiple: true, default: [] },
  checks: { type: "string" },
  repeats: { type: "string", default: "1" },
  "at-once": { type: "string", default: DEFAULT_AT_ONCE },
  "session-dollars": { type: "string" },
  "round-dollars": { type: "string" },
  private: { type: "boolean" },
  model: { type: "string", default: DEFAULT_MODEL },
  "session-minutes": { type: "string", default: DEFAULT_SESSION_MINUTES },
  claude: { type: "string", default: "claude" },
  "estimate-only": { type: "boolean" },
  "prepare-only": { type: "boolean" },
  "whole-cases": { type: "boolean" },
  help: { type: "boolean" },
};

const formatDollars = dollars => `$${dollars.toFixed(2)}`;

const isPositive = value => Number.isFinite(value) && value > 0;

function listGivenCodeCases(halves) {
  const unknownHalf = halves.find(half => !PART_BY_HALF_MAP.has(half));
  if (unknownHalf !== undefined) throw new RoundStop(`--code-cases takes ${[...PART_BY_HALF_MAP.keys()].join(" or ")}, and not ${unknownHalf}`);
  return halves.flatMap(half => listCodeCases(CODE_CASES_FOLDER, PART_BY_HALF_MAP.get(half)));
}

function readTheChoices(values) {
  const choices = {
    runRoot: values["run-root"],
    versionFolder: values.version,
    documents: [...values.document.map(readDocumentOfTheFile), ...[...values.case, ...listGivenCodeCases(values["code-cases"])].map(readDocumentOfTheCase)],
    checks: values.checks,
    repeats: Number(values.repeats),
    atOnce: Number(values["at-once"]),
    sessionDollars: Number(values["session-dollars"]),
    roundDollars: Number(values["round-dollars"]),
  };
  const counts = [choices.repeats, choices.atOnce, Number(values["session-minutes"])];
  const isComplete = choices.runRoot !== undefined && choices.versionFolder !== undefined && choices.documents.length > 0
    && counts.every(count => Number.isInteger(count) && count > 0) && isPositive(choices.sessionDollars) && isPositive(choices.roundDollars);
  if (!isComplete) return undefined;
  return { ...choices, runRoot: path.resolve(choices.runRoot), versionFolder: path.resolve(choices.versionFolder) };
}

function stopOnARunRootInTheWrongPlace(runRoot, isPrivate) {
  const workingTree = findGitTreeAround(runRoot);
  if (workingTree === undefined) return;
  if (!isPrivate) throw new RoundStop(`the run root ${runRoot} lies inside the git working tree ${workingTree}; give a folder outside every git tree`);
  if (!isIgnoredByGit(runRoot, workingTree)) throw new RoundStop(`the run root ${runRoot} lies inside the git working tree ${workingTree} and git does not ignore it`);
}

function createSession(values, runRoot) {
  const temporaryFolder = path.join(runRoot, "tmp");
  fs.mkdirSync(temporaryFolder, { recursive: true });
  return {
    claude: values.claude,
    model: values.model,
    minutes: Number(values["session-minutes"]),
    environment: { ...process.env, TMPDIR: temporaryFolder, CLAUDE_CODE_TMPDIR: temporaryFolder },
    extraArguments: values.private ? ["--no-session-persistence"] : [],
  };
}

function formatTheEstimate(openRuns, choices, spent) {
  const documentRuns = openRuns.filter(run => !run.isACodeCase);
  const codeCaseCount = openRuns.length - documentRuns.length;
  const bound = documentRuns.length * SESSIONS_PER_RUN * choices.sessionDollars;
  const measured = spent.sessions === 0 ? "" : `; the ${spent.sessions} session(s) so far cost ${formatDollars(spent.dollars / spent.sessions)} on average`;
  const codeCases = codeCaseCount === 0 ? "" : `; ${codeCaseCount} open run(s) of code cases, whose calls --prepare-only plans at $0`;
  return `estimate: ${documentRuns.length} open run(s) of at most ${SESSIONS_PER_RUN} sessions, at most ${formatDollars(bound)}, round stop ${formatDollars(choices.roundDollars)}, spent ${formatDollars(spent.dollars)}${measured}${codeCases}`;
}

const formatTheRun = run => `${run.folder} repeat ${run.repeat}`;

const isAStopOfTheRun = error => error instanceof RunFailure || error instanceof RoundStopReached;

async function finishTheParts(parts, atOnce) {
  await finishAtOnce(parts, atOnce, async ({ label, finish }) => {
    try {
      await finish();
      console.log(`${label}: done`);
    } catch (error) {
      if (!isAStopOfTheRun(error)) throw error;
      console.log(`${label}: ${error instanceof RunFailure ? "failed" : "not started"}: ${error.message}`);
    }
  });
}

async function prepareTheCodeCases(codeCaseRuns) {
  const prepared = await finishAtOnce(codeCaseRuns, PREPARED_AT_ONCE, async codeCaseRun => {
    try {
      await codeCaseRun.prepare();
      return codeCaseRun;
    } catch (error) {
      if (!(error instanceof RunFailure)) throw error;
      console.log(`${formatTheRun(codeCaseRun.run)}: failed: ${error.message}`);
      return undefined;
    }
  });
  return prepared.filter(codeCaseRun => codeCaseRun !== undefined);
}

const addUp = numbers => numbers.reduce((sum, number) => sum + number, 0);

function formatThePlansOfTheCodeCases(codeCaseRuns, groups) {
  const stageCosts = codeCaseRuns.flatMap(codeCaseRun => codeCaseRun.readPlan().stageCosts);
  return `code cases: ${codeCaseRuns.length} run(s) prepared, at most ${addUp(stageCosts.map(({ calls }) => calls))} call(s), planned ${formatDollars(addUp(stageCosts.map(({ dollars }) => dollars)))} without the sessions, in ${groups.length} shared session(s)`;
}

async function runTheRound(argv) {
  let values;
  try {
    values = parseArgs({ args: argv, options: OPTIONS }).values;
  } catch (error) {
    console.error(`${error.message}\n${USAGE}`);
    return EXIT_CODE_OF_A_USAGE_ERROR;
  }
  if (values.help) {
    console.log(USAGE);
    return 0;
  }
  if (values.private) process.umask(PRIVATE_UMASK);
  const choices = readTheChoices(values);
  if (choices === undefined) {
    console.error(USAGE);
    return EXIT_CODE_OF_A_USAGE_ERROR;
  }

  const { runRoot, versionFolder, checks, sessionDollars, roundDollars } = choices;
  stopOnARunRootInTheWrongPlace(runRoot, values.private);
  const versionFile = path.join(versionFolder, VERSION_FILE);
  if (!fs.existsSync(versionFile)) throw new RoundStop(`${versionFile} is missing; freeze a version with freeze-version.mjs first`);
  const { round, chosenRuns } = planTheRound({ ...choices, versionHash: readJsonOfTheFile(versionFile).hash });
  fs.mkdirSync(runRoot, { recursive: true });
  if (!values["estimate-only"]) lockTheRunRoot(runRoot);
  const openRuns = chosenRuns.filter(run => !isFinished(runRoot, run));
  const spent = sumCostsOfTheRound(runRoot, sessionDollars);
  console.log(formatTheEstimate(openRuns, choices, spent));
  console.log(SpendingGuard.formatBound(choices));
  if (values["estimate-only"]) return 0;

  saveTheRound(runRoot, round);
  const codeCaseRuns = await prepareTheCodeCases(openRuns.filter(run => run.isACodeCase).map(run => new CodeCaseRun({ run, runRoot, versionFolder, checks, asksWholeCases: values["whole-cases"], temporaryFolder: path.join(runRoot, "tmp") })));
  const groups = groupIntoSessions(codeCaseRuns);
  if (codeCaseRuns.length > 0) console.log(formatThePlansOfTheCodeCases(codeCaseRuns, groups));
  if (values["prepare-only"]) return 0;

  const session = createSession(values, runRoot);
  const guard = new SpendingGuard({ sessionDollars, roundDollars, spentDollars: spent.dollars });
  const firstNumber = findNextSharedFolderNumber(runRoot);
  const sharedSessions = groups.map((group, index) => new SharedSession({ codeCaseRuns: group, number: firstNumber + index, runRoot, versionFolder, session, guard }));
  const documentRuns = openRuns.filter(run => !run.isACodeCase).map(run => new HeadlessRun({ run, runRoot, versionFolder, checks, session, guard }));
  await finishTheParts([
    ...documentRuns.map(headlessRun => ({ label: formatTheRun(headlessRun.run), finish: () => headlessRun.finish() })),
    ...sharedSessions.map(sharedSession => ({ label: `${path.basename(sharedSession.folder)}, ${sharedSession.codeCaseRuns.length} run(s)`, finish: () => sharedSession.finish() })),
  ], choices.atOnce);
  const unfinished = chosenRuns.filter(run => !isFinished(runRoot, run));

  const total = sumCostsOfTheRound(runRoot, sessionDollars);
  const unmeasured = total.unmeasured === 0 ? "" : `, ${total.unmeasured} of them with no cost in the log and counted at the session stop, so ${formatDollars(total.unmeasured * sessionDollars)} of the sum is assumed`;
  console.log(`sum: ${total.sessions} session(s), ${formatDollars(total.dollars)}${unmeasured}; ${chosenRuns.length - unfinished.length} of ${chosenRuns.length} run(s) finished`);
  return unfinished.length === 0 ? 0 : EXIT_CODE_OF_A_STOP;
}

try {
  process.exitCode = await runTheRound(process.argv.slice(2));
} catch (error) {
  if (!(error instanceof RoundStop)) throw error;
  console.error(error.message);
  process.exitCode = EXIT_CODE_OF_A_STOP;
}
