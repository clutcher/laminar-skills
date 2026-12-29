#!/usr/bin/env node
import { fork } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { writeJsonFile } from "../../../../plugins/laminar/skills/review/scripts/files/jsonFile.mjs";
import { findFoldersFileOfTheEvidence, ProofStop, readProofFolders } from "./proof/ProofFolders.mjs";
import { listJobs, ROWS } from "./proof/ProofRows.mjs";
import { ProofReport } from "./proof/ProofReport.mjs";

const PLUGIN = fileURLToPath(new URL("../../../../plugins/laminar", import.meta.url));

const WORKER = fileURLToPath(new URL("./proof/ProofWorker.mjs", import.meta.url));

const DEFAULT_WORKER_COUNT = "3";

const USAGE = [
  "usage: prove-code-review.mjs --out <new folder> [--folders <file.json>] [--row <name,...>] [--runs <text in the name of a run>] [--sample | --sample-files] [--plant] [--plugin <plugin folder>] [--processes <n>]",
  "runs every row of the proof of the move of the code review at no model cost, prints 1 line for each row, and fails on a difference that the plan does not name",
  "  --folders       the file that names each stored folder, by default tmp/laminar-evidence/proof-folders.json in the nearest folder above the repository; the command stops where a folder that a row needs is missing",
  "  --sample        proves the rows on the sample of the packages only",
  "  --sample-files  the same from the 3 files of each run of the sample, with no extract and no plan of the review",
  "  --plant         plants 1 fault in each row and fails where a row stays green",
  `the rows are ${ROWS.map(({ name }) => name).join(", ")}`,
].join("\n");

const EXIT_CODE_OF_A_USAGE_ERROR = 2;

function readOptions() {
  try {
    const { values } = parseArgs({
      options: {
        out: { type: "string" }, folders: { type: "string" }, row: { type: "string" }, runs: { type: "string", default: "" }, sample: { type: "boolean" }, "sample-files": { type: "boolean" },
        plant: { type: "boolean", default: false }, plugin: { type: "string", default: PLUGIN }, processes: { type: "string", default: DEFAULT_WORKER_COUNT },
      },
    });
    if (values.out === undefined) throw new ProofStop("--out is needed");
    if (fs.existsSync(values.out) && fs.readdirSync(values.out).length > 0) throw new ProofStop(`--out names a folder that is not empty: ${values.out}`);

    const folders = values.folders ?? findFoldersFileOfTheEvidence(PLUGIN);
    if (folders === undefined) throw new ProofStop("no folder above the repository holds tmp/laminar-evidence/proof-folders.json, so give --folders");
    return { ...values, folders };
  } catch (error) {
    throw error instanceof ProofStop ? error : new ProofStop(error.message);
  }
}

function chooseRows({ row, sample, "sample-files": startsFromTheFiles }) {
  const names = row === undefined ? ROWS.map(({ name }) => name) : row.split(",");
  const unknown = names.filter(name => !ROWS.some(each => each.name === name));
  if (unknown.length > 0) throw new ProofStop(`no row is named ${unknown.join(", ")}`);

  const isOnTheSample = sample === true || startsFromTheFiles === true;
  return ROWS.filter(({ name, source, cannotStartFromTheFiles }) => names.includes(name) && !(isOnTheSample && source.folderNamesOfTheSample === undefined) && !(startsFromTheFiles && cannotStartFromTheFiles));
}

const listNeededFolders = (rows, isOnTheSample) => [...new Set(rows.flatMap(({ source, folderNames = [] }) => [...(isOnTheSample ? source.folderNamesOfTheSample : source.folderNames), ...folderNames]))];

function runTheJobs(jobs, context, report, processCount) {
  const waiting = [...jobs];
  return Promise.all(Array.from({ length: Math.min(processCount, jobs.length) }, () => new Promise((resolve, reject) => {
    const worker = fork(WORKER, [], { stdio: ["ignore", "inherit", "inherit", "ipc"] });
    const sendTheNextJob = () => (waiting.length === 0 ? worker.disconnect() : worker.send(waiting.shift()));
    worker.on("message", result => {
      if (result.isReady) return sendTheNextJob();
      report.add(result);
      return sendTheNextJob();
    });
    worker.on("exit", code => (code === 0 ? resolve() : reject(new Error(`a process of the proof ended with ${code}`))));
    worker.send({ context });
  })));
}

async function prove() {
  const options = readOptions();
  const isOnTheSample = options.sample === true || options["sample-files"] === true;
  const rows = chooseRows(options);
  const folders = readProofFolders(options.folders, listNeededFolders(rows, isOnTheSample));
  const context = { folders, out: path.resolve(options.out), plugin: path.resolve(options.plugin), isOnTheSample, startsFromTheFiles: options["sample-files"] === true, plantsAFault: options.plant, rowNames: rows.map(({ name }) => name) };
  fs.mkdirSync(context.out, { recursive: true });

  for (const source of new Set(rows.map(row => row.source))) await source.prepare?.(context);
  const report = new ProofReport(rows);
  await runTheJobs(listJobs(rows, context).filter(({ run }) => run.name.includes(options.runs)), context, report, Number(options.processes));

  writeJsonFile(path.join(context.out, "differences.json"), report.listDifferences());
  console.log(report.formatLines().join("\n"));
  console.log(`each difference stands in ${path.join(context.out, "differences.json")}`);
  return options.plant ? report.isRedInEachRow() : report.isGreen();
}

try {
  process.exitCode = (await prove()) ? 0 : 1;
} catch (error) {
  if (!(error instanceof ProofStop)) throw error;
  console.error(`${error.message}\n${USAGE}`);
  process.exitCode = EXIT_CODE_OF_A_USAGE_ERROR;
}
