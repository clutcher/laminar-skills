// Reads the stored folders of a compare: a design results folder, with its shape runs
// and its plans, and a review run folder of a closing review. Each gives its rounds
// in order, so a row can say which round came first.

import fs from "node:fs";
import path from "node:path";
import {
  readCodeReviewEvents,
  readConventionsReportEvents,
  readGroupCheckEvents,
  readSarifEvents,
  readStops,
  readWriterStopEvents,
} from "./FindingEvents.mjs";

const PLAN_ORDER_BASE = 1000;
const REVIEW_ORDER_BASE = 100000;
const REVIEW_SEARCH_DEPTH = 4;
const FOLDERS_NEVER_SEARCHED = new Set(["node_modules", ".git"]);

/**
 * @typedef {import("./FindingEvents.mjs").DirectionEvent} DirectionEvent
 * @typedef {import("./ModelChanges.mjs").RoundModel} RoundModel
 * @typedef {{ name: string, roundModels: RoundModel[], events: DirectionEvent[] }} DesignRecord
 */

/**
 * A results folder holds 1 design per subfolder with shape runs, or is itself 1 design.
 * @param {string} resultsFolder
 * @returns {DesignRecord[]}
 */
export function readDesignFolder(resultsFolder) {
  const designFolders = isADesignFolder(resultsFolder)
    ? [resultsFolder]
    : listSubfolders(resultsFolder).filter(isADesignFolder);

  return designFolders.map(readDesign);
}

function isADesignFolder(folder) {
  return fs.existsSync(path.join(folder, "shape-runs")) || fs.existsSync(path.join(folder, "plans"));
}

function readDesign(designFolder) {
  const name = path.basename(designFolder);
  const roundModels = [];
  const events = [];

  for (const runNumber of listNumberedSubfolders(path.join(designFolder, "shape-runs"))) {
    const runFolder = path.join(designFolder, "shape-runs", String(runNumber));
    const round = { label: `${name} shape run ${runNumber}`, order: runNumber };
    const modelPath = path.join(runFolder, "shape-model.json");
    if (fs.existsSync(modelPath)) roundModels.push({ round, model: JSON.parse(fs.readFileSync(modelPath, "utf8")) });
    events.push(...readSarifEvents(path.join(runFolder, "review.sarif"), round, `shape run ${runNumber}`));
  }

  const lastModel = roundModels[roundModels.length - 1]?.model ?? readPlanModel(designFolder);
  const findMemberInFile = createMemberFinder(lastModel);

  for (const planNumber of listNumberedSubfolders(path.join(designFolder, "plans"))) {
    events.push(...readPlanEvents(path.join(designFolder, "plans", String(planNumber)), { name, planNumber, findMemberInFile }));
  }

  return { name, roundModels, events };
}

function readPlanModel(designFolder) {
  const modelPath = path.join(designFolder, "design-model.json");
  return fs.existsSync(modelPath) ? JSON.parse(fs.readFileSync(modelPath, "utf8")) : { classes: [] };
}

function readPlanEvents(planFolder, { name, planNumber, findMemberInFile }) {
  const stops = readStops(path.join(planFolder, "stops.json"));
  const planRound = { label: `${name} plan ${planNumber}`, order: PLAN_ORDER_BASE + planNumber };
  const events = readWriterStopEvents(stops, planRound, `plan ${planNumber} writer stop`);
  const selfCheckFolder = path.join(planFolder, "self-check");

  for (const groupFolderName of listSubfolders(selfCheckFolder).map((folder) => path.basename(folder))) {
    const group = Number(groupFolderName.replace(/^group-/, ""));
    if (!Number.isInteger(group)) continue;
    const round = { label: `${name} plan ${planNumber} group ${group}`, order: PLAN_ORDER_BASE + planNumber };
    const groupFolder = path.join(selfCheckFolder, groupFolderName);
    events.push(...readSarifEvents(path.join(groupFolder, "review.sarif"), round, `plan ${planNumber} group ${group} self-check`));
    events.push(...readGroupCheckEvents(path.join(groupFolder, "group-check", "review.md"), { group, round, sourceName: `plan ${planNumber} group ${group} group check`, stops, findMemberInFile }));
  }

  return events;
}

// A group check finding names a file and a line; its member is the first member of that file's classes that its text names.
function createMemberFinder(model) {
  return (file, text) => {
    for (const theClass of model.classes ?? []) {
      if (theClass.file !== file) continue;
      for (const member of [...(theClass.methods ?? []), ...(theClass.fields ?? [])]) {
        if (new RegExp(`\\b${member.name}\\b`).test(text)) return `${theClass.name}#${member.name}`;
      }
    }
    return path.basename(file).replace(/\.\w+$/, "");
  };
}

/**
 * @param {string} reviewFolder a folder that holds a review.sarif, a code-review-findings.json or a check-conventions-report.md
 * @param {number} index the place of the folder among the review folders given
 * @returns {DirectionEvent[]}
 */
export function readReviewFolder(reviewFolder, index) {
  const round = { label: `review ${path.basename(reviewFolder)}`, order: REVIEW_ORDER_BASE + index };
  const events = [];

  for (const sarifPath of listFilesNamed(reviewFolder, "review.sarif", REVIEW_SEARCH_DEPTH)) {
    events.push(...readSarifEvents(sarifPath, round, `${round.label} laminar review`));
  }

  for (const findingsPath of listFilesNamed(reviewFolder, "code-review-findings.json", REVIEW_SEARCH_DEPTH)) {
    events.push(...readCodeReviewEvents(findingsPath, round));
  }

  for (const reportPath of listFilesNamed(reviewFolder, "check-conventions-report.md", REVIEW_SEARCH_DEPTH)) {
    events.push(...readConventionsReportEvents(reportPath, round));
  }

  return events;
}

function listFilesNamed(folder, fileName, depth) {
  if (depth < 0 || !fs.existsSync(folder)) return [];
  const found = [];

  for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
    if (entry.isFile() && entry.name === fileName) found.push(path.join(folder, entry.name));
    if (entry.isDirectory() && !FOLDERS_NEVER_SEARCHED.has(entry.name)) found.push(...listFilesNamed(path.join(folder, entry.name), fileName, depth - 1));
  }

  return found;
}

function listSubfolders(folder) {
  if (!fs.existsSync(folder)) return [];
  return fs.readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => path.join(folder, entry.name)).sort();
}

function listNumberedSubfolders(folder) {
  return listSubfolders(folder).map((subfolder) => Number(path.basename(subfolder))).filter(Number.isInteger).sort((first, second) => first - second);
}
