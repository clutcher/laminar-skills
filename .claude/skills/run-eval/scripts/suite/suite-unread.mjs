// Finds the judge calls of a suite that returned without a read of their unit file, from the transcripts of the judge batch workflows.
// It writes <suite>/unread-units.json, which suite-grade.mjs reads, and <suite>/unread-judge-items.json, the judge items of the runs that hold such a call, for 1 rerun of just them.
// It only lists that rerun and never starts it.
// usage: node suite-unread.mjs --suite <folder> --transcripts <session folder>/subagents/workflows/<runId>[,<more>] [--suites-folder <folder>]
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { SUITES_FOLDER_OPTION, getRunFolder, getRunsRoot, readCaseNamesMap, readSuitesFolder } from "./suite-layout.mjs";
import { findUnreadUnitCalls } from "./unread-units.mjs";

const USAGE = "usage: node suite-unread.mjs --suite <folder> --transcripts <session folder>/subagents/workflows/<runId>[,<more>] [--suites-folder <folder>]";
const UNREAD_UNITS_FILE = "unread-units.json";
const UNREAD_JUDGE_ITEMS_FILE = "unread-judge-items.json";
const JUDGE_ITEMS_FILE_PATTERN = /^judge-items-\d+\.json$/;

function readOptions() {
  const { values } = parseArgs({ options: { suite: { type: "string" }, transcripts: { type: "string" }, ...SUITES_FOLDER_OPTION } });
  if (!values.suite || !values.transcripts) {
    console.error(USAGE);
    process.exit(2);
  }

  const transcriptFolders = values.transcripts.split(",").filter(Boolean).map(folder => path.resolve(folder));
  const missingFolders = transcriptFolders.filter(folder => !fs.existsSync(folder));
  if (missingFolders.length) {
    console.error(`suite-unread: no transcript folder ${missingFolders.join(", ")}`);
    process.exit(2);
  }

  return { suite: path.resolve(values.suite), transcriptFolders, suitesFolder: readSuitesFolder(values) };
}

// The judge items of the earlier batch files, so a rerun keeps the waves of each run.
function readJudgeItemsByCaseFolderMap(suite) {
  const judgeItemsByCaseFolderMap = new Map();
  for (const name of fs.readdirSync(suite).filter(name => JUDGE_ITEMS_FILE_PATTERN.test(name))) {
    for (const item of JSON.parse(fs.readFileSync(path.join(suite, name), "utf8"))) judgeItemsByCaseFolderMap.set(path.basename(item.runFolder), item);
  }

  return judgeItemsByCaseFolderMap;
}

const { suite, transcriptFolders, suitesFolder } = readOptions();
const runsRoot = getRunsRoot(suite, suitesFolder);
const caseNamesMap = readCaseNamesMap(suite);
const workflowScans = transcriptFolders.map(folder => findUnreadUnitCalls(folder, runsRoot));
const unitCallCount = workflowScans.reduce((total, scan) => total + scan.unitCallCount, 0);
const unreadCalls = workflowScans.flatMap(scan => scan.unreadCalls).map(call => ({ caseName: caseNamesMap.get(call.caseFolder) || call.caseFolder, ...call }));
fs.writeFileSync(path.join(suite, UNREAD_UNITS_FILE), `${JSON.stringify({ transcriptFolders, unitCallCount, unreadCalls }, null, 2)}\n`);

const unreadCaseFolders = [...new Set(unreadCalls.map(call => call.caseFolder))].sort();
const judgeItemsByCaseFolderMap = readJudgeItemsByCaseFolderMap(suite);
const rerunItems = unreadCaseFolders.map(caseFolder => judgeItemsByCaseFolderMap.get(caseFolder) || { runFolder: getRunFolder(suite, caseFolder, suitesFolder), waves: 1 });
fs.writeFileSync(path.join(suite, UNREAD_JUDGE_ITEMS_FILE), `${JSON.stringify(rerunItems, null, 2)}\n`);

for (const call of unreadCalls) console.log(`unit not read: ${call.caseName} (${call.caseFolder}) ${call.unit} ${call.judge}, ${call.workflowId} agent-${call.agentId}, read ${call.readPaths.join(", ") || "nothing"}`);
console.log(`suite-unread: ${unreadCalls.length} of ${unitCallCount} unit calls returned without a read of their unit, in ${unreadCaseFolders.length} case(s); ${UNREAD_JUDGE_ITEMS_FILE} lists their runs for 1 rerun, which this tool does not start`);
