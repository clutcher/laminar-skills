// Finds the judge calls of a suite that returned without a read of their unit file, from the transcripts of the workflows of its batches.
// It writes <suite>/unread-units.json, which suite-grade.mjs reads. Each call names its answer file, and README.md says how to ask just those again.
// usage: node suite-unread.mjs --suite <folder> --transcripts <session folder>/subagents/workflows/<runId>[,<more>] [--suites-folder <folder>]
import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { SUITES_FOLDER_OPTION, getRunsRoot, readCaseNamesMap, readSuitesFolder } from "./suite-layout.mjs";
import { findUnreadUnitCalls } from "./unread-units.mjs";

const USAGE = "usage: node suite-unread.mjs --suite <folder> --transcripts <session folder>/subagents/workflows/<runId>[,<more>] [--suites-folder <folder>]";
const UNREAD_UNITS_FILE = "unread-units.json";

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

const { suite, transcriptFolders, suitesFolder } = readOptions();
const runsRoot = getRunsRoot(suite, suitesFolder);
const caseNamesMap = readCaseNamesMap(suite);
const workflowScans = transcriptFolders.map(folder => findUnreadUnitCalls(folder, runsRoot));
const unitCallCount = workflowScans.reduce((total, scan) => total + scan.unitCallCount, 0);
const unreadCalls = workflowScans.flatMap(scan => scan.unreadCalls).map(call => ({ caseName: caseNamesMap.get(call.caseFolder) || call.caseFolder, ...call }));
fs.writeFileSync(path.join(suite, UNREAD_UNITS_FILE), `${JSON.stringify({ transcriptFolders, unitCallCount, unreadCalls }, null, 2)}\n`);

const unreadCaseFolders = [...new Set(unreadCalls.map(call => call.caseFolder))].sort();

for (const call of unreadCalls) console.log(`unit not read: ${call.caseName} (${call.caseFolder}) ${call.unit} ${call.judge}, ${call.workflowId} agent-${call.agentId}, read ${call.readPaths.join(", ") || "nothing"}`);
console.log(`suite-unread: ${unreadCalls.length} of ${unitCallCount} unit calls returned without a read of their unit, in ${unreadCaseFolders.length} case(s)`);
